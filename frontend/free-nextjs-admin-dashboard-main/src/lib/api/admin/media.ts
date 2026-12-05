import { API_BASE_URL } from "../config";
import { getAccessToken } from "../auth";

export interface MediaUploadResponse {
  url: string;
  originalName: string;
  size: number;
  contentType?: string;
}

export interface MultipleMediaUploadResponse {
  urls: string[];
  files: MediaUploadResponse[];
}

/**
/// Upload a single file from the local device to wwwroot/uploads/{folder}
*/
export async function uploadMedia(
  file: File,
  folder: string = "exhibitions"
): Promise<MediaUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const headers: Record<string, string> = {
    "X-Requested-With": "XMLHttpRequest",
  };
  const token = getAccessToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/v1/admin/media/upload?folder=${encodeURIComponent(folder)}`,
    {
      method: "POST",
      headers,
      credentials: "include",
      body: formData,
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.detail || errorData?.title || "فشل رفع الصورة إلى الخادم."
    );
  }

  return await response.json();
}

/**
/// Upload multiple files from the local device to wwwroot/uploads/{folder}
*/
export async function uploadMultipleMedia(
  files: File[],
  folder: string = "exhibitions/gallery"
): Promise<string[]> {
  const formData = new FormData();
  files.forEach((f) => formData.append("files", f));

  const headers: Record<string, string> = {
    "X-Requested-With": "XMLHttpRequest",
  };
  const token = getAccessToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(
    `${API_BASE_URL}/api/v1/admin/media/upload-multiple?folder=${encodeURIComponent(folder)}`,
    {
      method: "POST",
      headers,
      credentials: "include",
      body: formData,
    }
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    throw new Error(
      errorData?.detail || errorData?.title || "فشل رفع الصور إلى الخادم."
    );
  }

  const data: MultipleMediaUploadResponse = await response.json();
  return data.urls;
}

/**
/// Helper to resolve media URL for displaying in <img> or next/image
*/
export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  // If it's a relative path from backend (e.g. /uploads/...)
  const cleanPath = url.startsWith("/") ? url : `/${url}`;
  return `${API_BASE_URL}${cleanPath}`;
}
