import type { ComposedComplaint } from "@agentic-workflow/shared";
import { apiGet } from "./api-client";
import { endpoints } from "./urls";

export const backofficeApi = {
  getComposedComplaints: () =>
    apiGet<ComposedComplaint[]>(endpoints.backoffice.composedComplaints),
};
