import {
  AdminExhibitionDetail,
  AdminExhibitionListItem,
  CreateExhibitionPayload,
  PagedResult,
  ProblemDetails
} from "@/types/adminExhibitions";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5239";
const ADMIN_EXHIBITIONS_ENDPOINT = `${API_BASE_URL}/api/v1/admin/exhibitions`;

export class ApiError extends Error {
  status: number;
  problemDetails?: ProblemDetails;

  constructor(status: number, message: string, problemDetails?: ProblemDetails) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.problemDetails = problemDetails;
  }
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (res.status === 204) {
    return {} as T;
  }

  if (!res.ok) {
    let problemDetails: ProblemDetails | undefined;
    let message = `Request failed with status ${res.status}`;

    try {
      problemDetails = await res.json();
      if (problemDetails?.detail) {
        message = problemDetails.detail;
      }
    } catch {
      // response was not JSON
    }

    throw new ApiError(res.status, message, problemDetails);
  }

  return res.json();
}

export const adminExhibitionsService = {
  async getExhibitions(params: {
    pageNumber?: number;
    pageSize?: number;
    status?: number;
    search?: string;
    lang?: string;
  }): Promise<PagedResult<AdminExhibitionListItem>> {
    const query = new URLSearchParams();
    if (params.pageNumber) query.append("pageNumber", params.pageNumber.toString());
    if (params.pageSize) query.append("pageSize", params.pageSize.toString());
    if (params.status !== undefined && params.status !== -1) {
      query.append("status", params.status.toString());
    }
    if (params.search && params.search.trim()) {
      query.append("search", params.search.trim());
    }
    if (params.lang) {
      query.append("lang", params.lang);
    }

    const url = `${ADMIN_EXHIBITIONS_ENDPOINT}?${query.toString()}`;
    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
      headers: {
        "Accept": "application/json",
        ...(params.lang ? { "Accept-Language": params.lang } : {})
      }
    });

    return handleResponse<PagedResult<AdminExhibitionListItem>>(res);
  },

  async getById(id: string): Promise<AdminExhibitionDetail> {
    const res = await fetch(`${ADMIN_EXHIBITIONS_ENDPOINT}/${id}`, {
      method: "GET",
      cache: "no-store",
      headers: {
        "Accept": "application/json"
      }
    });

    return handleResponse<AdminExhibitionDetail>(res);
  },

  async create(payload: CreateExhibitionPayload): Promise<{ id: string }> {
    const res = await fetch(ADMIN_EXHIBITIONS_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload)
    });

    return handleResponse<{ id: string }>(res);
  },

  async update(id: string, payload: CreateExhibitionPayload): Promise<void> {
    const res = await fetch(`${ADMIN_EXHIBITIONS_ENDPOINT}/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload)
    });

    return handleResponse<void>(res);
  },

  async delete(id: string): Promise<void> {
    const res = await fetch(`${ADMIN_EXHIBITIONS_ENDPOINT}/${id}`, {
      method: "DELETE",
      headers: {
        "Accept": "application/json"
      }
    });

    return handleResponse<void>(res);
  },

  async publish(id: string): Promise<{ message: string }> {
    const res = await fetch(`${ADMIN_EXHIBITIONS_ENDPOINT}/${id}/publish`, {
      method: "POST",
      headers: {
        "Accept": "application/json"
      }
    });

    return handleResponse<{ message: string }>(res);
  },

  async archive(id: string): Promise<{ message: string }> {
    const res = await fetch(`${ADMIN_EXHIBITIONS_ENDPOINT}/${id}/archive`, {
      method: "POST",
      headers: {
        "Accept": "application/json"
      }
    });

    return handleResponse<{ message: string }>(res);
  },

  async seed(): Promise<{ message: string }> {
    const res = await fetch(`${ADMIN_EXHIBITIONS_ENDPOINT}/seed`, {
      method: "POST",
      headers: {
        "Accept": "application/json"
      }
    });

    return handleResponse<{ message: string }>(res);
  }
};
