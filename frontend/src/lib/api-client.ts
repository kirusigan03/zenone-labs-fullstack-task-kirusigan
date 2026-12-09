import type { ProblemDetail } from "@/types/api";

export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail: string;
  readonly fieldErrors?: Record<string, string>;

  constructor(
    status: number,
    title: string,
    detail: string,
    fieldErrors?: Record<string, string>
  ) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.title = title;
    this.detail = detail;
    this.fieldErrors = fieldErrors;
  }
}

const MUTATION_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

export function readCookie(name: string): string | null {
  if (typeof document === "undefined") {
    return null;
  }
  const encodedName = encodeURIComponent(name) + "=";
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(encodedName)) {
      return decodeURIComponent(trimmed.slice(encodedName.length));
    }
  }
  return null;
}

async function fetchCsrfToken(): Promise<string | null> {
  const response = await fetch("/api/auth/csrf", {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!response.ok) {
    return readCookie("XSRF-TOKEN");
  }
  try {
    const data = (await response.json()) as { token?: string };
    return data.token ?? readCookie("XSRF-TOKEN");
  } catch {
    return readCookie("XSRF-TOKEN");
  }
}

async function ensureCsrfToken(): Promise<string | null> {
  return readCookie("XSRF-TOKEN") ?? (await fetchCsrfToken());
}

async function parseError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ProblemDetail;
    const title = body.title || "Request Failed";
    const detail = body.detail || `Request failed with status ${response.status}.`;
    return new ApiError(response.status, title, detail, body.errors);
  } catch {
    return new ApiError(
      response.status,
      "Request Failed",
      `Request failed with status ${response.status}.`
    );
  }
}

export interface ApiRequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  skipUnauthorizedRedirect?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const method = options.method ?? "GET";
  const isMutation = MUTATION_METHODS.has(method);

  const buildHeaders = async (forceRefreshCsrf = false): Promise<Headers> => {
    const headers = new Headers(options.headers);
    if (options.body !== undefined) {
      headers.set("Content-Type", "application/json");
    }
    if (isMutation) {
      const csrfToken = forceRefreshCsrf
        ? await fetchCsrfToken()
        : await ensureCsrfToken();
      if (csrfToken) {
        headers.set("X-XSRF-TOKEN", csrfToken);
      }
    }
    return headers;
  };

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: "include",
      headers: await buildHeaders(false),
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      0,
      "Network Error",
      "Unable to reach the server. Please check your connection and try again."
    );
  }

  // Retry once on 403 if the CSRF cookie was stale or rotated
  if (response.status === 403 && isMutation) {
    try {
      response = await fetch(`/api${path}`, {
        method,
        credentials: "include",
        headers: await buildHeaders(true),
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        cache: "no-store",
      });
    } catch {
      throw new ApiError(
        0,
        "Network Error",
        "Unable to reach the server. Please check your connection and try again."
      );
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !options.skipUnauthorizedRedirect && unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw await parseError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  if (!text) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}
