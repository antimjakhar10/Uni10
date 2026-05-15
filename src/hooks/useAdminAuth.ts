import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";

type MeResponse = {
  ok: boolean;
  user?: { id: string; name: string; email: string; role?: "admin" | "user" };
};

export function useAdminAuth() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<MeResponse['user'] | null>(null);
  const { user: authUser, loading: authLoading, refreshKey } = useAuth();

  console.log('[ADMIN_AUTH] Hook state:', { 
    isAdmin, 
    loading, 
    user: authUser, 
    authLoading, 
    refreshKey,
    hasAdminUser: !!user 
  });

  useEffect(() => {
    console.log('[ADMIN_AUTH] useEffect triggered:', {
      authUser: !!authUser,
      authLoading,
      refreshKey,
      currentAdminStatus: isAdmin
    });

    // If auth user is null and auth is not loading, clear admin status immediately
    if (!authUser && !authLoading) {
      console.log('[ADMIN_AUTH] User logged out, clearing admin status');
      setIsAdmin(false);
      setUser(null);
      setLoading(false);
      return;
    }

    // Only check admin status if we have an authenticated user
    if (authUser && !authLoading) {
      console.log('[ADMIN_AUTH] User authenticated, checking admin status');
      checkAdminStatus();
    } else {
      console.log('[ADMIN_AUTH] Skipping admin check - authLoading:', authLoading, 'authUser:', !!authUser);
    }
  }, [refreshKey, authUser, authLoading]);

  const checkAdminStatus = async () => {
    console.log('[ADMIN_AUTH] checkAdminStatus() called');
    try {
      const { ok, json } = await api("/api/auth/me");
      const data = (json || {}) as MeResponse;
      
      console.log('[ADMIN_AUTH] API response:', { ok, dataOk: data.ok, hasUser: !!data.user, user: data.user });

      if (!ok || !data.ok || !data.user) {
        console.log('[ADMIN_AUTH] API response invalid, clearing admin status');
        setIsAdmin(false);
        setUser(null);
        setLoading(false);
        return;
      }
      
      console.log('[ADMIN_AUTH] API response valid, setting user and admin status:', data.user.role === "admin");
      setUser(data.user);
      setIsAdmin(data.user.role === "admin");
      setLoading(false);
    } catch (error) {
      console.log('[ADMIN_AUTH] API call failed, clearing admin status:', error);
      setIsAdmin(false);
      setUser(null);
      setLoading(false);
    }
  };

  return { isAdmin, loading, user };
}
