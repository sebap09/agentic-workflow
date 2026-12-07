import { apiPost } from "./api-client";
import { endpoints } from "./urls";

export const webhooksApi = {
  postComplaintCreated: (complaint: string) =>
    apiPost(endpoints.webhooks.complaint, {
      event: "complaint.created",
      data: { complaint },
    }),
};
