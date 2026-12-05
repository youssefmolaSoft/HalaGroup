export interface CurrentUser {
  id: string;
  fullName: string;
  email: string;
  roles: string[];
  permissions: string[];
  phoneNumber?: string | null;
  jobTitle?: string | null;
  avatarUrl?: string | null;
  avatarThumbnailUrl?: string | null;
  preferredLocale?: string | null;
  preferredTheme?: string | null;
  createdAtUtc?: string | null;
  lastLoginAtUtc?: string | null;
  lastLoginIp?: string | null;
  lastLoginUserAgent?: string | null;
}

export interface AvatarUploadResponse {
  avatarUrl: string;
  avatarThumbnailUrl: string;
}

export interface UserSession {
  id: string;
  deviceName: string;
  browser: string;
  os: string;
  ipAddress: string;
  userAgent: string;
  createdAtUtc: string;
  lastUsedAtUtc: string;
  expiresAtUtc: string;
  isCurrent: boolean;
}

export interface UserActivity {
  id: string;
  eventType: string;
  ipAddress: string;
  userAgent: string;
  details?: string | null;
  timestampUtc: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresInSeconds: number;
  user: CurrentUser;
}

export interface UserListItem {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  invitedAtUtc?: string | null;
  inviteAcceptedAtUtc?: string | null;
  createdAtUtc: string;
  avatarUrl?: string | null;
  avatarThumbnailUrl?: string | null;
}

export interface PagedUsersResponse {
  items: UserListItem[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}
