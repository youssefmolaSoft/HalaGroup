export interface ProblemDetails {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
}

export class ApiError extends Error {
  status: number;
  problemDetails?: ProblemDetails;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, problemDetails?: ProblemDetails) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.problemDetails = problemDetails;
    this.errors = problemDetails?.errors;
  }
}

export interface ApiFetchOptions extends Omit<RequestInit, "headers"> {
  headers?: Record<string, string>;
  params?: Record<string, string | number | boolean | undefined | null>;
  lang?: string;
  token?: string;
  retries?: number;
  retryDelay?: number;
  tags?: string[];
  revalidate?: number | false;
}

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5239";

// Registered auth hooks to avoid circular dependencies between config.ts and auth.ts
let tokenGetter: (() => string | null) | null = null;
let tokenRefresher: (() => Promise<string | null>) | null = null;
let authFailureHandler: (() => void) | null = null;

export function registerAuthInterceptor(
  getter: () => string | null,
  refresher: () => Promise<string | null>,
  onFailure?: () => void
) {
  tokenGetter = getter;
  tokenRefresher = refresher;
  authFailureHandler = onFailure || null;
}

/**
 * Core apiFetch helper with:
 * - Base URL prefixing
 * - Default headers (Content-Type, Accept-Language, Authorization)
 * - Automatic in-memory JWT injection and single-flight refresh on 401
 * - Query string building
 * - Next.js Cache & ISR Tags support
 * - Automatic exponential retry for transient 5xx & network failures
 * - Typed ProblemDetails error handling
 */
export async function apiFetch<T>(
  endpoint: string,
  options: ApiFetchOptions = {}
): Promise<T> {
  const {
    params,
    lang = "ar",
    token,
    retries = 2,
    retryDelay = 500,
    tags,
    revalidate,
    headers = {},
    ...customConfig
  } = options;

  // Build query parameters
  const url = new URL(
    endpoint.startsWith("http") ? endpoint : `${API_BASE_URL}${endpoint}`
  );

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.append(key, String(value));
      }
    });
  }

  // Ensure language parameter is present if not already in URL
  if (lang && !url.searchParams.has("lang")) {
    url.searchParams.append("lang", lang);
  }

  const method = (customConfig.method || "GET").toUpperCase();
  const hasBody = customConfig.body !== undefined && customConfig.body !== null;
  const isFormData = typeof FormData !== "undefined" && customConfig.body instanceof FormData;
  const needsJsonContentType =
    !isFormData && (hasBody || (method !== "GET" && method !== "HEAD"));
  const isProtectedEndpoint =
    /\/(admin|auth|me)(\/|$|\?)/i.test(endpoint) ||
    Boolean(token) ||
    (method !== "GET" && method !== "HEAD");

  // Build standard headers (omit Content-Type on bodyless GET/HEAD so public browser fetches stay CORS simple requests without OPTIONS preflight)
  const reqHeaders: Record<string, string> = {
    ...(needsJsonContentType ? { "Content-Type": "application/json" } : {}),
    "Accept": "application/json",
    "Accept-Language": lang,
    ...headers,
  };

  // Add Bearer token: explicit token takes precedence; only auto-inject in-memory token on protected/mutation endpoints
  let activeToken = token;
  if (!activeToken && isProtectedEndpoint && typeof window !== "undefined" && tokenGetter) {
    activeToken = tokenGetter() || undefined;
  }

  if (activeToken) {
    reqHeaders["Authorization"] = `Bearer ${activeToken}`;
  }

  // Only include cross-origin cookies on protected/mutation endpoints unless explicitly overridden
  const credentials =
    customConfig.credentials ??
    (typeof window !== "undefined" && isProtectedEndpoint ? "include" : undefined);

  // Build Next.js fetch options (caching / ISR tags)
  const nextConfig: { tags?: string[]; revalidate?: number | false } = {};
  if (tags && tags.length > 0) {
    nextConfig.tags = tags;
  }
  if (revalidate !== undefined) {
    nextConfig.revalidate = revalidate;
  }

  const fetchConfig: RequestInit = {
    ...customConfig,
    ...(credentials ? { credentials } : {}),
    headers: reqHeaders,
    ...(Object.keys(nextConfig).length > 0 ? { next: nextConfig } : {}),
  };

  let attempts = 0;
  while (true) {
    try {
      attempts++;
      const response = await fetch(url.toString(), fetchConfig);

      // Handle 401 Unauthorized with single-flight refresh on browser
      if (
        response.status === 401 &&
        typeof window !== "undefined" &&
        tokenRefresher &&
        !endpoint.includes("/auth/login") &&
        !endpoint.includes("/auth/refresh")
      ) {
        const refreshedToken = await tokenRefresher();
        if (refreshedToken) {
          reqHeaders["Authorization"] = `Bearer ${refreshedToken}`;
          fetchConfig.headers = reqHeaders;
          const retryResponse = await fetch(url.toString(), fetchConfig);
          if (retryResponse.status === 204) return {} as T;
          if (retryResponse.ok) {
            return (await retryResponse.json()) as T;
          }
          return handleFailedResponse<T>(retryResponse);
        } else {
          if (authFailureHandler) authFailureHandler();
        }
      }

      // Handle 204 No Content
      if (response.status === 204) {
        return {} as T;
      }

      // Handle Non-2xx responses
      if (!response.ok) {
        // Retry only on server errors (500, 502, 503, 504) if attempts remain
        if (
          attempts <= retries &&
          (response.status >= 500 || response.status === 429) &&
          (!customConfig.method || customConfig.method === "GET")
        ) {
          await new Promise((resolve) =>
            setTimeout(resolve, retryDelay * Math.pow(2, attempts - 1))
          );
          continue;
        }

        return handleFailedResponse<T>(response);
      }

      return (await response.json()) as T;
    } catch (err: unknown) {
      if (err instanceof ApiError) {
        throw err;
      }

      // Network or connection failure
      if (attempts <= retries && (!customConfig.method || customConfig.method === "GET")) {
        await new Promise((resolve) =>
          setTimeout(resolve, retryDelay * Math.pow(2, attempts - 1))
        );
        continue;
      }

      throw new ApiError(
        0,
        err instanceof Error ? err.message : "Failed to connect to backend server."
      );
    }
  }
}

async function handleFailedResponse<T>(response: Response): Promise<T> {
  let problemDetails: ProblemDetails | undefined;
  let errorMessage = `Request failed with status ${response.status}`;

  try {
    const errorData = await response.json();
    problemDetails = errorData as ProblemDetails;
    if (problemDetails.detail) {
      errorMessage = problemDetails.detail;
    } else if (problemDetails.title) {
      errorMessage = problemDetails.title;
    }
  } catch {
    // Non-JSON response
  }

  throw new ApiError(response.status, errorMessage, problemDetails);
}

export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    // Request a web-sized variant for bare Google Drive lh3 URLs instead of full 1600px+ originals
    if (/^https?:\/\/lh3\.googleusercontent\.com\/d\/[A-Za-z0-9_-]+$/i.test(trimmed)) {
      return `${trimmed}=w900`;
    }
    return trimmed;
  }
  if (trimmed.startsWith("data:")) {
    return trimmed;
  }
  const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${API_BASE_URL}${cleanPath}`;
}

export function isLocalMediaUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.startsWith("http://localhost") || url.startsWith("http://127.0.0.1");
}
