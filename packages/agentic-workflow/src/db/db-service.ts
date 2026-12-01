import { insertExtractedComplaintStmt, insertSuggestedNextStepsStmt, selectExtractedComplaintsStmt, selectSuggestedNextStepsStmt, selectSuggestedNextStepsByComplaintIdStmt, selectOrderNumberByComplaintId } from "./db.js";
import type { AgentExtractedComplaint } from "../agents/data-extraction-agent.js";
import { type AgentSuggestedNextStepsDto } from "../agents/customer-complaint-assistant.js";
import type { ExtractedComplaint, SuggestedNextSteps } from "./types.js";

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

export function saveSuggestedNextSteps(suggestedNextSteps: AgentSuggestedNextStepsDto, relatedComplaintId: number): SuggestedNextSteps {
  const { loyaltyLevel, orderTotal, currency, steps } = suggestedNextSteps;
  return insertSuggestedNextStepsStmt.get(
    relatedComplaintId,
    loyaltyLevel,
    orderTotal,
    currency,
    steps.firstStep,
    steps.secondStep,
    steps.thirdStep
  ) as unknown as SuggestedNextSteps;
}

export function listComplaints(): ExtractedComplaint[] {
  return selectExtractedComplaintsStmt.all() as unknown as ExtractedComplaint[];
}

export function listSuggestedNextSteps(): SuggestedNextSteps[] {
  return selectSuggestedNextStepsStmt.all() as unknown as SuggestedNextSteps[];
}

export function getSuggestedNextSteps(relatedComplaintId: number): SuggestedNextSteps {
  return selectSuggestedNextStepsByComplaintIdStmt.get(relatedComplaintId) as unknown as SuggestedNextSteps;
}

export function getOrderNumberByComplaintId(
  complaintId: number
): string {
  const row = selectOrderNumberByComplaintId.get(complaintId) as { orderNumber: string };
  return row.orderNumber;
}