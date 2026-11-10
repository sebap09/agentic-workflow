import { z } from 'zod';
import { logger } from "../logger.js";
import axios from "axios";
import { DataExtractionAgent } from "../agents/data-extraction-agent.js";
import { type ComplaintResponse } from "../agents/data-extraction-agent.js";
import { ComplaintResponseSchema } from "../agents/data-extraction-agent.js";

const ExtractedComplaintResponseSchema = z.object({
    title: z.string(),
    orderNumber: z.number(),
    isUrgent: z.boolean(),
    customerDetails: z.object({
        firstName: z.string(),
        surname: z.string(),
        email: z.string(),
        phone: z.string()
    }),
    issueSummary: z.string()
});

export type ExtractedComplaintResponseDto = z.infer<typeof ExtractedComplaintResponseSchema>;

export class WorkflowService {
    readonly complaintApiUrl: string = "https:localhost:3001/";

    readonly dataExtractionAgent: DataExtractionAgent;

    constructor(){
        this.dataExtractionAgent = new DataExtractionAgent();
    }

    getExtractedComplaint = async (): Promise<ExtractedComplaintResponseDto> => {
        const email: string = (await this.getComplaint()).data.content;

        const agentRespose = await this.dataExtractionAgent.extractData(email);
            
        return ExtractedComplaintResponseSchema.parse(agentRespose);
    }

    getComplaint = async (): Promise<ComplaintResponse> => {
        const response = await axios.get(`${this.complaintApiUrl}`);
        
        const validationResult = ComplaintResponseSchema.safeParse(response.data);

        if (!validationResult.success) {
        throw new Error(`External API schema mismatch: ${validationResult.error.message}`);
        }

        return validationResult.data;
    }
}