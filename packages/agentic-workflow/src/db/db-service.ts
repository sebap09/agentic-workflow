import { insertComplaintStmt,selectComplaintsStmt,selectOrderNumberByComplaintId, insertComplaintAssistantOutputStmt, selectComplaintAssistantOutputByComplaintIdStmt, insertEmailStmt, insertComplaintToQueueStmt, selectFirstFromQueueStmt, updateItemStatusByComplaintIdStmt, selectEmailByIdStmt } from "./db.js";
import type { AgentExtractedComplaint } from "../agents/data-extraction-agent.js";
import { type AgentSuggestedNextStepsDto } from "../agents/customer-complaint-assistant.js";
import type { Complaint, ComplaintAssistantOutput, ComplaintStatus, Email, QueueItem } from "./types.js";

// emails
export function saveEmail(title: string, body: string): Email {
  return insertEmailStmt.get(
    title,
    body
  ) as unknown as Email;
}

export function getComplaintDetails(complaintId: number) {
  return selectEmailByIdStmt.get(complaintId) as unknown as Email;
}

// extracted_complaints
export function saveComplaint(emailComplaintId: number, complaint: AgentExtractedComplaint): Complaint {
  const { orderNumber, isUrgent, customerDetails, issueSummary } = complaint;
  return insertComplaintStmt.get(
    emailComplaintId,
    orderNumber,
    isUrgent,
    customerDetails.firstName,
    customerDetails.surname,
    customerDetails.email,
    customerDetails.prefix,
    customerDetails.phone,
    issueSummary
  ) as unknown as Complaint;
}

export function listComplaints(): Complaint[] {
  return selectComplaintsStmt.all() as unknown as Complaint[];
}

export function getOrderNumberByComplaintId(
  complaintId: number
): string {
  const row = selectOrderNumberByComplaintId.get(complaintId) as { order_number: string };
  return row.order_number;
}

//complaint_queue
export function addComplaintToQueue(complaintId: number, status: ComplaintStatus): void {
  insertComplaintToQueueStmt.get(
    complaintId,
    status
  );
}

export function selectFirstItemFromQueue(): QueueItem {
  return selectFirstFromQueueStmt.get() as unknown as QueueItem;
}

export function updateItemStatus(complaintId: number, status: ComplaintStatus): QueueItem {
  return updateItemStatusByComplaintIdStmt.get(status, complaintId) as unknown as QueueItem;
}

//complaint_assistant_outputs
export function saveComplaintAssistantOutput(suggestedNextSteps: AgentSuggestedNextStepsDto, complaintId: number): ComplaintAssistantOutput {
  const { reasoning, steps } = suggestedNextSteps;
  return insertComplaintAssistantOutputStmt.get(
    complaintId,
    reasoning.loyaltyLevel,
    reasoning.orderTotal,
    reasoning.currency,
    steps.firstStep,
    steps.secondStep,
    steps.thirdStep
  ) as unknown as ComplaintAssistantOutput;
}

export function getComplaintAssistantOutputByComplaintId(relatedComplaintId: number): ComplaintAssistantOutput | undefined {
  return selectComplaintAssistantOutputByComplaintIdStmt.get(relatedComplaintId) as unknown as ComplaintAssistantOutput;
}