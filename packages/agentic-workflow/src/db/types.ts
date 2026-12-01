// Types for the SQLite tables created in db.ts.

/** Row in `extracted_complaints`, as stored. */
export interface ExtractedComplaint {
  id: number;
  title: string;
  order_number: number;
  is_urgent: string;
  customer_first_name: string;
  customer_surname: string;
  customer_email: string;
  customer_prefix: string;
  customer_phone: string;
  issue_summary: string;
  created_at: string;
}

/** Row in `complaint_assistant_outputs`, as stored. `related_complaint_id` references `extracted_complaints.id`. */
export interface ComplaintAssistantOutput {
  id: number;
  related_complaint_id: number;
  loyalty_level: string;
  order_total: number;
  currency: string;
  first_step: string;
  second_step: string;
  third_step: string;
  created_at: string;
}