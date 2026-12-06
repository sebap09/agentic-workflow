import { insertExtractedComplaintStmt,selectExtractedComplaintsStmt,selectOrderNumberByComplaintId, insertComplaintAssistantOutputStmt, selectComplaintAssistantOutputByComplaintIdStmt, insertEmailComplaintStmt } from "./db.js";
import type { AgentExtractedComplaint } from "../agents/data-extraction-agent.js";
import { type AgentSuggestedNextStepsDto } from "../agents/customer-complaint-assistant.js";
import type { ExtractedComplaint, ComplaintAssistantOutput, EmailComplaint } from "./types.js";

// email_complaints
export function saveIncomingEmailComplaint(title: string, body: string): EmailComplaint {
  return insertEmailComplaintStmt.get(
    title,
    body
  ) as unknown as EmailComplaint;
}

// extracted_complaints
export function saveExtractedComplaint(emailComplaintId: number, complaint: AgentExtractedComplaint): ExtractedComplaint {
  const { orderNumber, isUrgent, customerDetails, issueSummary } = complaint;
  return insertExtractedComplaintStmt.get(
    emailComplaintId,
    orderNumber,
    isUrgent,
    customerDetails.firstName,
    customerDetails.surname,
    customerDetails.email,
    customerDetails.prefix,
    customerDetails.phone,
    issueSummary
  ) as unknown as ExtractedComplaint;
}

export function listExtractedComplaints(): ExtractedComplaint[] {
  return selectExtractedComplaintsStmt.all() as unknown as ExtractedComplaint[];
}

export function getOrderNumberByComplaintId(
  complaintId: number
): string {
  const row = selectOrderNumberByComplaintId.get(complaintId) as { order_number: string };
  return row.order_number;
}

//complaint_assistant_outputs
export function saveComplaintAssistantOutput(suggestedNextSteps: AgentSuggestedNextStepsDto, relatedComplaintId: number): ComplaintAssistantOutput {
  const { reasoning, steps } = suggestedNextSteps;
  return insertComplaintAssistantOutputStmt.get(
    relatedComplaintId,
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