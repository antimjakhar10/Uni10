const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

// In-memory cache with 5-minute TTL
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Request deduplication - tracks in-flight requests
const pendingRequests = new Map<string, Promise<any>>();

function isLocalhost(url: string) {
  try {
    return url.includes("localhost") || url.includes("127.0.0.1");
  } catch {
    return false;
  }
}

function joinUrl(base: string, p: string) {
  if (!base) return p;
  if (p.startsWith("http")) return p;
  if (!base.endsWith("/") && !p.startsWith("/")) return `${base}/${p}`;
  if (base.endsWith("/") && p.startsWith("/")) return `${base}${p.slice(1)}`;
  return `${base}${p}`;
}

function getCacheKey(url: string, method: string, body?: any): string {
  // Only cache GET requests
  if (method.toUpperCase() !== "GET") return "";
  
  // For GET, URL is sufficient as cache key
  return url;
}

function getCachedData(key: string): any {
  if (!key) return null;
  const cached = cache.get(key);
  if (!cached) return null;
  
  // Check if cache is still valid
  if (Date.now() - cached.timestamp > CACHE_TTL) {
    cache.delete(key);
    return null;
  }
  
  return cached.data;
}

function setCachedData(key: string, data: any): void {
  if (!key) return;
  cache.set(key, { data, timestamp: Date.now() });
}

export async function api(path: string, options: RequestInit = {}) {
  const url = path.startsWith("http") ? path : joinUrl(API_BASE, path);
  const method = (options.method || "GET").toUpperCase();
  const cacheKey = getCacheKey(url, method, options.body);
  
  // Check cache for GET requests
  if (cacheKey) {
    const cached = getCachedData(cacheKey);
    if (cached) {
      return cached;
    }
    
    // Check for in-flight request (deduplication)
    const inFlight = pendingRequests.get(cacheKey);
    if (inFlight) {
      return inFlight;
    }
  }

  // Create the request promise
  const requestPromise = (async () => {
    if (
      API_BASE &&
      isLocalhost(API_BASE) &&
      !location.hostname.includes("localhost") &&
      !location.hostname.includes("127.0.0.1")
    ) {
      const relUrl = path.startsWith("http")
        ? path
        : (path.startsWith("/api") ? path : `/api${path.startsWith("/") ? path : `/${path}`}`);

      try {
        const token = (typeof window !== 'undefined') ? localStorage.getItem('token') : null;
        const relHeaders = options.body instanceof FormData
          ? { ...(options.headers || {}) } as Record<string,string>
          : { "Content-Type": "application/json", ...(options.headers || {}) } as Record<string,string>;
        if (token) relHeaders['Authorization'] = `Bearer ${token}`;

        const { headers: _, ...optionsWithoutHeaders } = options;
        const relRes = await fetch(relUrl, {
          credentials: "include",
          headers: relHeaders,
          cache: method === "GET" ? "default" : "no-store",
          ...optionsWithoutHeaders,
        });
        const relJson = await relRes.json().catch(() => ({}));
        const result = relRes.ok 
          ? { ok: true, status: relRes.status, json: relJson }
          : { ok: relRes.ok, status: relRes.status, json: relJson };
        
        // Cache successful GET responses
        if (cacheKey && result.ok) {
          setCachedData(cacheKey, result);
        }
        
        return result;
      } catch (relErr) {
        // Re-throwing the error to propagate it.
        throw relErr;
      }
    }

    try {
      const token = (typeof window !== 'undefined') ? localStorage.getItem('token') : null;
      const headers = options.body instanceof FormData
        ? { ...(options.headers || {}) } as Record<string,string>
        : { "Content-Type": "application/json", ...(options.headers || {}) } as Record<string,string>;
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const { headers: _, ...optionsWithoutHeaders } = options;
      const res = await fetch(url, {
        credentials: "include",
        headers,
        cache: method === "GET" ? "default" : "no-store",
        ...optionsWithoutHeaders,
      });

      const json = await res.json().catch(() => ({}));
      const result = { ok: res.ok, status: res.status, json };
      
      // Cache successful GET responses
      if (cacheKey && result.ok) {
        setCachedData(cacheKey, result);
      }
      
      return result;
    } catch (error: any) {
      // Re-throwing the error to propagate it.
      throw error;
    }
  })();

  // Track in-flight request for deduplication
  if (cacheKey) {
    pendingRequests.set(cacheKey, requestPromise);
    requestPromise.finally(() => {
      pendingRequests.delete(cacheKey);
    });
  }

  return requestPromise;
}
