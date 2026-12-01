import { insertExtractedComplaintStmt,selectExtractedComplaintsStmt,selectOrderNumberByComplaintId, insertComplaintAssistantOutputStmt, selectComplaintAssistantOutputStmt, selectComplaintAssistantOutputByComplaintIdStmt } from "./db.js";
import type { AgentExtractedComplaint } from "../agents/data-extraction-agent.js";
import { type AgentSuggestedNextStepsDto } from "../agents/customer-complaint-assistant.js";
import type { ExtractedComplaint, ComplaintAssistantOutput } from "./types.js";

// extracted_complaints
export function saveExtractedComplaint(complaint: AgentExtractedComplaint): ExtractedComplaint {
  const { title, orderNumber, isUrgent, customerDetails, issueSummary } = complaint;
  return insertExtractedComplaintStmt.get(
    title,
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
  const row = selectOrderNumberByComplaintId.get(complaintId) as { orderNumber: string };
  return row.orderNumber;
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

export function listComplaintAssistantOutputs(): ComplaintAssistantOutput[] {
  return selectComplaintAssistantOutputStmt.all() as unknown as ComplaintAssistantOutput[];
}

export function getComplaintAssistantOutputByComplaintId(relatedComplaintId: number): ComplaintAssistantOutput | undefined {
  return selectComplaintAssistantOutputByComplaintIdStmt.get(relatedComplaintId) as unknown as ComplaintAssistantOutput;
}