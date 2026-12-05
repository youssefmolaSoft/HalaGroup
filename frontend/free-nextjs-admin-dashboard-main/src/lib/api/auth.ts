import { API_BASE_URL, ApiError, ProblemDetails, registerAuthInterceptor } from "./config";
import { AuthResponse, AvatarUploadResponse, CurrentUser, PagedUsersResponse, UserActivity, UserSession } from "@/types/auth";

export { ApiError };

// Strict in-memory access token storage (Never in localStorage or sessionStorage)
let inMemoryAccessToken: string | null = null;
let onAuthFailureCallback: (() => void) | null = null;

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
}

export function setOnAuthFailure(callback: () => void) {
  onAuthFailureCallback = callback;
}

// Single-Flight Mutex for refresh token rotation
let isRefreshing = false;
let refreshSubscribers: ((token: string | null) => void)[] = [];

function subscribeTokenRefresh(cb: (token: string | null) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed(token: string | null) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

// Automatically register auth interceptors with the global apiFetch in config.ts
registerAuthInterceptor(
  getAccessToken,
  () => silentRefreshToken(),
  () => onAuthFailureCallback?.()
);

/**
 * Perform a single-flight silent refresh request with anti-CSRF headers and credentials.
 */
export async function silentRefreshToken(): Promise<string | null> {
  if (isRefreshing) {
    return new Promise((resolve) => {
      subscribeTokenRefresh((token) => resolve(token));
    });
  }

  isRefreshing = true;

  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      credentials: "include",
    });

    if (!res.ok) {
      setAccessToken(null);
      onRefreshed(null);
      if (onAuthFailureCallback) onAuthFailureCallback();
      return null;
    }

    const data: AuthResponse = await res.json();
    setAccessToken(data.accessToken);
    onRefreshed(data.accessToken);
    return data.accessToken;
  } catch {
    setAccessToken(null);
    onRefreshed(null);
    if (onAuthFailureCallback) onAuthFailureCallback();
    return null;
  } finally {
    isRefreshing = false;
  }
}

/**
 * Authenticated API Fetch wrapper with:
 * 1. Automatic In-Memory Bearer token attachment
 * 2. Automatic credentials: "include" for HttpOnly cookies
 * 3. Anti-CSRF X-Requested-With header
 * 4. Automatic 401 interception and single-flight token refresh retry
 */
export async function authFetch<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = endpoint.startsWith("http") ? endpoint : `${API_BASE_URL}${endpoint}`;
  const token = getAccessToken();

  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    "Accept": "application/json",
    "X-Requested-With": "XMLHttpRequest",
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "include",
  });

  // Handle 401 Unauthorized with Single-Flight Refresh (except for login/refresh itself)
  if (response.status === 401 && !endpoint.includes("/auth/login") && !endpoint.includes("/auth/refresh")) {
    const newToken = await silentRefreshToken();
    if (newToken) {
      // Retry original request with newly rotated token
      headers["Authorization"] = `Bearer ${newToken}`;
      const retryResponse = await fetch(url, {
        ...options,
        headers,
        credentials: "include",
      });

      if (!retryResponse.ok) {
        return handleFailedResponse<T>(retryResponse);
      }
      if (retryResponse.status === 204) return {} as T;
      return (await retryResponse.json()) as T;
    } else {
      if (onAuthFailureCallback) onAuthFailureCallback();
      throw new ApiError(401, "انتهت صلاحية جلستك، يرجى تسجيل الدخول مجدداً.");
    }
  }

  if (!response.ok) {
    return handleFailedResponse<T>(response);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return (await response.json()) as T;
}

async function handleFailedResponse<T>(response: Response): Promise<T> {
  let problemDetails: ProblemDetails | undefined;
  let errorMessage = `Request failed with status ${response.status}`;

  try {
    const errorData = await response.json();
    problemDetails = errorData as ProblemDetails;
    const fieldMessages =
      problemDetails.errors && typeof problemDetails.errors === "object"
        ? Object.values(problemDetails.errors).flat().filter(Boolean)
        : [];

    if (fieldMessages.length > 0) {
      errorMessage = fieldMessages.join(" • ");
    } else if (problemDetails.detail) {
      errorMessage = problemDetails.detail;
    } else if (problemDetails.title) {
      errorMessage = problemDetails.title;
    }
  } catch {
    // Non-JSON response
  }

  throw new ApiError(response.status, errorMessage, problemDetails);
}

// Auth API Methods
export async function apiLogin(email: string, password: string): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/v1/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    return handleFailedResponse<AuthResponse>(res);
  }

  const data: AuthResponse = await res.json();
  setAccessToken(data.accessToken);
  return data;
}

export async function apiLogout(): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      credentials: "include",
    });
  } finally {
    setAccessToken(null);
  }
}

export async function apiLogoutAll(): Promise<void> {
  try {
    await authFetch<void>("/api/v1/auth/logout-all", { method: "POST" });
  } finally {
    setAccessToken(null);
  }
}

export async function apiGetMe(): Promise<CurrentUser> {
  return await authFetch<CurrentUser>("/api/v1/auth/me");
}

export async function apiForgotPassword(email: string): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE_URL}/api/v1/auth/forgot-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    return handleFailedResponse(res);
  }

  return await res.json();
}

export async function apiResetPassword(email: string, token: string, newPassword: string): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE_URL}/api/v1/auth/reset-password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    body: JSON.stringify({ email, token, newPassword }),
  });

  if (!res.ok) {
    return handleFailedResponse(res);
  }

  return await res.json();
}

export async function apiAcceptInvite(email: string, token: string, password: string, fullName?: string): Promise<{ message: string }> {
  const res = await fetch(`${API_BASE_URL}/api/v1/auth/accept-invite`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
    body: JSON.stringify({ email, token, password, fullName }),
  });

  if (!res.ok) {
    return handleFailedResponse(res);
  }

  return await res.json();
}

export async function apiChangePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
  return await authFetch<{ message: string }>("/api/v1/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

// Admin Users API
export async function apiGetUsers(params?: {
  pageNumber?: number;
  pageSize?: number;
  search?: string;
  role?: string;
  isActive?: boolean;
  status?: string;
}): Promise<PagedUsersResponse> {
  const query = new URLSearchParams();
  if (params?.pageNumber) query.append("pageNumber", String(params.pageNumber));
  if (params?.pageSize) query.append("pageSize", String(params.pageSize));
  if (params?.search) query.append("search", params.search);
  if (params?.role) query.append("role", params.role);
  if (params?.isActive !== undefined) query.append("isActive", String(params.isActive));
  if (params?.status) query.append("status", params.status);

  return await authFetch<PagedUsersResponse>(`/api/v1/admin/users?${query.toString()}`);
}

export async function apiInviteUser(data: { email: string; fullName: string; role: string; password?: string }): Promise<{ id: string; message: string }> {
  return await authFetch<{ id: string; message: string }>("/api/v1/admin/users/invite", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function apiUpdateUserRole(userId: string, role: string): Promise<{ message: string }> {
  return await authFetch<{ message: string }>(`/api/v1/admin/users/${userId}/role`, {
    method: "PUT",
    body: JSON.stringify({ role }),
  });
}

export async function apiToggleUserStatus(userId: string): Promise<{ message: string }> {
  return await authFetch<{ message: string }>(`/api/v1/admin/users/${userId}/toggle-status`, {
    method: "POST",
  });
}

export async function apiResendInvite(userId: string): Promise<{ message: string }> {
  return await authFetch<{ message: string }>(`/api/v1/admin/users/${userId}/resend-invite`, {
    method: "POST",
  });
}

// My Profile & Security (/api/v1/me)
export async function apiUpdateMyProfile(data: {
  fullName: string;
  phoneNumber?: string | null;
  jobTitle?: string | null;
}): Promise<CurrentUser> {
  return await authFetch<CurrentUser>("/api/v1/me/profile", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function apiUploadMyAvatar(file: File): Promise<AvatarUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return await authFetch<AvatarUploadResponse>("/api/v1/me/avatar", {
    method: "POST",
    body: formData,
  });
}

export async function apiDeleteMyAvatar(): Promise<void> {
  await authFetch<void>("/api/v1/me/avatar", {
    method: "DELETE",
  });
}

export async function apiUpdateMyPreferences(data: {
  preferredLocale: string;
  preferredTheme: string;
}): Promise<CurrentUser> {
  return await authFetch<CurrentUser>("/api/v1/me/preferences", {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function apiGetMySessions(): Promise<UserSession[]> {
  return await authFetch<UserSession[]>("/api/v1/me/sessions");
}

export async function apiRevokeMySession(sessionId: string): Promise<void> {
  await authFetch<void>(`/api/v1/me/sessions/${sessionId}`, {
    method: "DELETE",
  });
}

export async function apiRevokeOtherSessions(): Promise<void> {
  await authFetch<void>("/api/v1/me/sessions/revoke-others", {
    method: "POST",
  });
}

export async function apiGetMyActivity(limit = 20): Promise<UserActivity[]> {
  return await authFetch<UserActivity[]>(`/api/v1/me/activity?limit=${limit}`);
}
