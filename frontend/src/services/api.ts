const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
}

function getAuthHeader(): Record<string, string> {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      return { Authorization: `Bearer ${token}` };
    }
  }
  return {};
}

export async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { params, headers, ...restOptions } = options;
  
  // 1. Build URL with query params if provided
  let url = `${BASE_URL}${endpoint}`;
  if (params) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, val]) => {
      if (val !== undefined) {
        query.append(key, String(val));
      }
    });
    url += `?${query.toString()}`;
  }

  // 2. Configure default headers
  const reqHeaders: Record<string, string> = {
    ...getAuthHeader(),
    ...((headers as Record<string, string>) || {}),
  };

  // Do not set Content-Type if we're sending FormData (e.g. file uploads)
  if (!(restOptions.body instanceof FormData)) {
    reqHeaders["Content-Type"] = "application/json";
  }

  const response = await fetch(url, {
    headers: reqHeaders,
    ...restOptions,
  });

  if (!response.ok) {
    let errorDetail = "An unexpected error occurred.";
    try {
      const errorJson = await response.json();
      errorDetail = errorJson.detail || JSON.stringify(errorJson);
    } catch {
      errorDetail = await response.text();
    }
    throw new Error(errorDetail);
  }

  // Handle empty or JSON responses
  if (response.status === 204) {
    return {} as T;
  }
  
  return response.json() as Promise<T>;
}

export const api = {
  get: <T>(endpoint: string, options?: RequestOptions) => 
    request<T>(endpoint, { method: "GET", ...options }),
    
  post: <T>(endpoint: string, body?: any, options?: RequestOptions) => 
    request<T>(endpoint, { method: "POST", body: body instanceof FormData ? body : JSON.stringify(body), ...options }),
    
  put: <T>(endpoint: string, body?: any, options?: RequestOptions) => 
    request<T>(endpoint, { method: "PUT", body: JSON.stringify(body), ...options }),
    
  delete: <T>(endpoint: string, options?: RequestOptions) => 
    request<T>(endpoint, { method: "DELETE", ...options }),
};
