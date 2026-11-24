import { insertExtractedComplaintStmt } from "./db.js";
import type { ExtractedComplaintResponseDto } from "../agents/data-extraction-agent.js";

export function saveExtractedComplaint(complaint: ExtractedComplaintResponseDto): number | bigint {
  const { title, orderNumber, isUrgent, customerDetails, issueSummary } = complaint;
  const result = insertExtractedComplaintStmt.run(
    title,
    orderNumber,
    isUrgent,
    customerDetails.firstName,
    customerDetails.surname,
    customerDetails.email,
    customerDetails.prefix,
    customerDetails.phone,
    issueSummary
  );
  return result.lastInsertRowid;
}
