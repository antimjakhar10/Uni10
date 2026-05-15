import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api } from "@/lib/api";

type Role = "user" | "admin";
type User = { id: string; name: string; email: string; role: Role } | null;

type AuthContextType = {
  user: User;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any; user?: User }>;
  signUp: (email: string, password: string, name: string, phone: string, otp?: string) => Promise<{ error: any; user?: User }>;
  signOut: () => Promise<void>;
  refreshKey?: number;
};

const AuthContext = createContext<AuthContextType>({} as any);

const parseJwt = (token: string) => {
  try {
    const p = token.split('.')[1];
    const json = JSON.parse(
      decodeURIComponent(
        atob(p.replace(/-/g, '+').replace(/_/g, '/'))
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      )
    );
    return json;
  } catch {
    return null;
  }
};

const isTokenValid = (): boolean => {
  try {
    const token = localStorage.getItem('token');
    if (!token) return false;
    const payload = parseJwt(token);
    if (!payload) return false;
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      localStorage.removeItem('token');
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  console.log('[AUTH_CONTEXT] AuthProvider initialized');
  const [refreshKey, setRefreshKey] = useState(0);
  const [user, setUser] = useState<User | null>(null);

  // ALWAYS start loading=true — never render with unverified user data.
  // The /me call is the only source of truth for user identity.
  const [loading, setLoading] = useState(true);

  const signOut = async () => {
    console.log('[AUTH_CONTEXT] signOut() called');
    try {
      await api("/api/auth/logout", { method: "POST" });
      console.log('[AUTH_CONTEXT] Logout API call completed');
    } catch (error) {
      console.log('[AUTH_CONTEXT] Logout API call failed:', error);
    }

    console.log('[AUTH_CONTEXT] Setting user to null');
    setUser(null);
    console.log('[AUTH_CONTEXT] Incrementing refreshKey from', refreshKey, 'to', refreshKey + 1);
    setRefreshKey(prev => prev + 1); // Trigger refresh for dependent hooks

    try {
      localStorage.removeItem('token');
      localStorage.removeItem('uni_add_intent');
      localStorage.removeItem('admin_token');
      localStorage.removeItem('user_role');
      console.log('[AUTH_CONTEXT] Local storage cleared');
    } catch (error) {
      console.log('[AUTH_CONTEXT] Error clearing localStorage:', error);
    }

    try { sessionStorage.clear(); console.log('[AUTH_CONTEXT] Session storage cleared'); } catch (error) { console.log('[AUTH_CONTEXT] Error clearing sessionStorage:', error); }

    try {
      document.cookie.split(";").forEach((c) => {
        document.cookie = c
          .replace(/^ +/, "")
          .replace(/=.*/, "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/");
      });
      console.log('[AUTH_CONTEXT] Cookies cleared');
    } catch (error) {
      console.log('[AUTH_CONTEXT] Error clearing cookies:', error);
    }
    
    console.log('[AUTH_CONTEXT] signOut() completed');
  };

  const refresh = async () => {
    console.log('[AUTH_CONTEXT] refresh() called');
    
    // Skip network call entirely if no valid token exists
    if (!isTokenValid()) {
      console.log('[AUTH_CONTEXT] No valid token, setting user to null');
      setUser(null);
      return;
    }

    try {
      console.log('[AUTH_CONTEXT] Making /api/auth/me request...');
      // Add cache-busting timestamp to prevent cached responses
      const cacheBuster = new Date().getTime();
      const res = await api(`/api/auth/me?t=${cacheBuster}`);

      if (res.ok && res.json?.ok && res.json?.user) {
        const serverUser = res.json.user;
        console.log('[AUTH_CONTEXT] Server response user:', serverUser);

        if (!serverUser.id || !serverUser.email || !serverUser.role) {
          console.error('[AUTH] Invalid user data from server:', serverUser);
          await signOut();
          return;
        }

        console.log('[AUTH_CONTEXT] Setting user state to:', serverUser);
        
        // Force re-render by creating new object reference
        const newUser = { ...serverUser };
        console.log('[AUTH_CONTEXT] New user object created:', newUser);
        setUser(newUser);
      } else {
        console.log('[AUTH_CONTEXT] Token rejected by server, signing out');
        // Token rejected by server — clear everything
        await signOut();
      }
    } catch (error) {
      console.error('[AUTH_CONTEXT] Network error in refresh():', error);
      // Network error: keep user null rather than showing stale data.
      // This prevents the wrong user showing on a hard refresh with a bad connection.
      setUser(null);
    }
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await refresh();
      setLoading(false);
    })();
  }, [refreshKey]);

  const signIn = async (email: string, password: string) => {
    console.log('[AUTH_CONTEXT] signIn FUNCTION CALLED with:', email);
    
    // Complete cleanup before login to prevent token contamination
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('uni_add_intent');
      localStorage.removeItem('admin_token');
      localStorage.removeItem('user_role');
    } catch {}

    try { sessionStorage.clear(); } catch {}

    try {
      document.cookie.split(";").forEach((c) => {
        document.cookie = c
          .replace(/^ +/, "")
          .replace(/=.*/, "=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/");
      });
    } catch {}

    const { ok, json } = await api("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    console.log('[AUTH_CONTEXT] Login response:', { ok, json });

    if (ok) {
      try {
        if (json?.token) {
          localStorage.setItem('token', json.token);
          console.log('[AUTH_CONTEXT] Token stored:', json.token?.substring(0, 20) + '...');
        }
      } catch {}

      // Always fetch the full verified user from the server after login
      // so name/email/role are guaranteed to be correct, not from JWT payload.
      console.log('[AUTH_CONTEXT] About to call refresh()...');
      await refresh();
      console.log('[AUTH_CONTEXT] refresh() completed');
    }

    return { error: ok ? null : json, user: json?.user };
  };

  const signUp = async (email: string, password: string, name: string, phone: string, otp?: string) => {
    const { ok, json } = await api("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ name, email, password, phone, otp }),
    });
    return { error: ok ? null : json, user: json?.user };
  };

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, refreshKey }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  try {
    return useContext(AuthContext);
  } catch (error) {
    console.error('useAuth error:', error);
    // Return a safe default to prevent crashes during HMR or initialization
    return {
      user: null,
      loading: true,
      signIn: async () => ({ error: new Error('Auth not initialized'), user: undefined }),
      signUp: async () => ({ error: new Error('Auth not initialized'), user: undefined }),
      signOut: async () => {},
      refreshKey: 0,
    } as AuthContextType;
  }
};