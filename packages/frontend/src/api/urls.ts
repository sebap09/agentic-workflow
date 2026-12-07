// All backend URLs used by the frontend. Base URLs come from .env (VITE_* variables).
export const BACKEND_BASE_URL = import.meta.env.VITE_BACKEND_BASE_URL;
export const MOCK_ECOMMERCE_URL = import.meta.env.VITE_MOCK_ECOMMERCE_URL;

export const endpoints = {
  backoffice: {
    composedComplaints: "/backoffice/api/v1/composed-complaints",
  },
  webhooks: {
    complaint: "/webhooks/v1/complaint",
  },
  stream: {
    streamedComplaint: "/streamed-complaint",
  },
} as const;
