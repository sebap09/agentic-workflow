// Types for the SQLite tables created in db.ts.

/** Row in `emails`, as stored. */
export interface Email {
  id: number;
  title: string;
  body: string;
}

/** Row in `complaints`, as stored. */
export interface Complaint {
  id: number;
  email_id: number;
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

/** Row in `complaint_queue`, as stored. */
export interface QueueItem {
  complaint_id: number;
  status: string;
}

/** Row in `complaint_assistant_outputs`, as stored. `related_complaint_id` references `extracted_complaints.id`. */
export interface ComplaintAssistantOutput {
  id: number;
  complaint_id: number;
  loyalty_level: string;
  order_total: number;
  currency: string;
  first_step: string;
  second_step: string;
  third_step: string;
  created_at: string;
}

export enum ComplaintStatus {
  CREATED = 'CREATED',
  AWAITING_HUMAN_INPUT = 'AWAITING_HUMAN_INPUT',
  FAILED = 'FAILED'
}