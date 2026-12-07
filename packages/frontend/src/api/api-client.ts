import axios, { AxiosError, type AxiosRequestConfig } from "axios";
import { BACKEND_BASE_URL } from "./urls";

export class ApiError extends Error {
  status?: number;
  data?: unknown;

  constructor(message: string, status?: number, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

const apiClient = axios.create({
  baseURL: BACKEND_BASE_URL,
  timeout: 10_000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

const toApiError = (error: unknown): ApiError => {
  if (error instanceof AxiosError) {
    const status = error.response?.status;
    const data = error.response?.data;
    const message =
      (typeof data === "object" && data !== null && "message" in data && typeof data.message === "string"
        ? data.message
        : undefined) ??
      error.message ??
      "Request failed";
    return new ApiError(message, status, data);
  }
  return new ApiError(error instanceof Error ? error.message : "Unknown error");
};

const request = async <T>(config: AxiosRequestConfig): Promise<T> => {
  try {
    const response = await apiClient.request<T>(config);
    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const apiGet = <T>(url: string, config?: AxiosRequestConfig): Promise<T> =>
  request<T>({ ...config, method: "GET", url });

export const apiPost = <T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> =>
  request<T>({ ...config, method: "POST", url, data: body });

export const apiPut = <T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> =>
  request<T>({ ...config, method: "PUT", url, data: body });

export const apiPatch = <T, B = unknown>(url: string, body?: B, config?: AxiosRequestConfig): Promise<T> =>
  request<T>({ ...config, method: "PATCH", url, data: body });

export const apiDelete = <T>(url: string, config?: AxiosRequestConfig): Promise<T> =>
  request<T>({ ...config, method: "DELETE", url });
