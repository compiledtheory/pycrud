const API_BASE_URL =
  process.env.REACT_APP_API_URL ?? "http://localhost:8000/api/v1";

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
}

interface FastApiValidationItem {
  msg?: string;
}

interface FastApiErrorPayload {
  detail?: string | FastApiValidationItem[];
}

export class ApiError extends Error {
  public readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function extractErrorMessage(payload: FastApiErrorPayload | null): string {
  if (!payload || !payload.detail) {
    return "Wystąpił błąd podczas komunikacji z serwerem.";
  }

  if (typeof payload.detail === "string") {
    return payload.detail;
  }

  if (Array.isArray(payload.detail)) {
    const messages = payload.detail
      .map((item) => item.msg)
      .filter((msg): msg is string => Boolean(msg));
    if (messages.length > 0) {
      return messages.join(", ");
    }
  }

  return "Wystąpił błąd podczas komunikacji z serwerem.";
}

export async function apiRequest<TResponse>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<TResponse> {
  const { method = "GET", body, headers = {} } = options;

  const requestHeaders: Record<string, string> = {
    ...headers,
  };

  const fetchOptions: RequestInit = {
    method,
    credentials: "include",
    headers: requestHeaders,
  };

  if (body !== undefined) {
    requestHeaders["Content-Type"] = "application/json";
    fetchOptions.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, fetchOptions);

  if (!response.ok) {
    const errorPayload = (await response
      .json()
      .catch(() => null)) as FastApiErrorPayload | null;
    throw new ApiError(extractErrorMessage(errorPayload), response.status);
  }

  if (response.status === 204) {
    return undefined as TResponse;
  }

  return (await response.json()) as TResponse;
}

export function apiGet<TResponse>(
  path: string,
  headers?: Record<string, string>
): Promise<TResponse> {
  return apiRequest<TResponse>(path, { method: "GET", headers });
}

export function apiPost<TResponse, TBody = undefined>(
  path: string,
  body?: TBody,
  headers?: Record<string, string>
): Promise<TResponse> {
  return apiRequest<TResponse>(path, { method: "POST", body, headers });
}

export function apiPatch<TResponse, TBody>(
  path: string,
  body: TBody,
  headers?: Record<string, string>
): Promise<TResponse> {
  return apiRequest<TResponse>(path, { method: "PATCH", body, headers });
}

export function apiDelete<TResponse = void>(
  path: string,
  headers?: Record<string, string>
): Promise<TResponse> {
  return apiRequest<TResponse>(path, { method: "DELETE", headers });
}
