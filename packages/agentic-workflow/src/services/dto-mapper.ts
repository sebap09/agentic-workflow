import z from "zod";
import type { Complaint } from "../db/types.js";

export interface ExtractedComplaintDto {
  id: number;
  emailComplaintId: number;
  orderNumber: number;
  isUrgent: string;
  customerDetails: {
    firstName: string;
    surname: string;
    email: string;
    prefix: string;
    phone: string;
  };
  issueSummary: string;
}

const ExtractedComplaintDbToDtoSchema = z
  .object({
    id: z.number(),
    email_complaint_id: z.number(),
    order_number: z.number(),
    is_urgent: z.string(),
    customer_first_name: z.string(),
    customer_surname: z.string(),
    customer_email: z.string(),
    customer_prefix: z.string(),
    customer_phone: z.string(),
    issue_summary: z.string(),
  })
  .transform((row): ExtractedComplaintDto => ({
    id: row.id,
    emailComplaintId: row.email_complaint_id,
    orderNumber: row.order_number,
    isUrgent: row.is_urgent,
    customerDetails: {
      firstName: row.customer_first_name,
      surname: row.customer_surname,
      email: row.customer_email,
      prefix: row.customer_prefix,
      phone: row.customer_phone,
    },
    issueSummary: row.issue_summary,
  }));

 export const mapExtractedComplaintDbToDto = (extractedComplaint: Complaint): ExtractedComplaintDto =>{
    return ExtractedComplaintDbToDtoSchema.parse(extractedComplaint);
  }

  export const NewComplaintEventSchema = z.object({
    event: z.string(),
    data: z.object({
      complaint: z.string().trim().min(1)
    })
  });

  export type NewComplaintEvent= z.infer<typeof NewComplaintEventSchema>;