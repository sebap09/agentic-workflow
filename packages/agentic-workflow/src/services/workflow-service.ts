import { z } from 'zod';
import { logger } from '@agentic-workflow/shared';
import axios from "axios";
import { type Readable } from 'node:stream';
import { DataExtractionAgent } from "../agents/data-extraction-agent.js";
import { type ExtractedComplaintResponseDto } from '../agents/data-extraction-agent.js';
import { ExtractedComplaintResponseSchema } from '../agents/data-extraction-agent.js';
import { saveExtractedComplaint } from '../db/db-service.js';
import { CustomerComplaintAssistant } from '../agents/customer-complaint-assistant.js';
import { type SuggestedNextStepsDto } from '../agents/customer-complaint-assistant.js';
import { SuggestedNextStepsSchema } from '../agents/customer-complaint-assistant.js';

const ComplaintApiResponseSchema = z.object({
    success: z.boolean(),
    data: z.object({
        title: z.string(),
        content: z.string()
    }),
    meta: z.object({
        timestamp: z.string()
    })
});

export type ComplaintResponseApiDto = z.infer<typeof ComplaintApiResponseSchema>;

export class WorkflowService {
    readonly complaintApiUrl: string = "http://localhost:4000";

    readonly dataExtractionAgent: DataExtractionAgent;
    readonly customerComplaintAssistant: CustomerComplaintAssistant;

    constructor(){
        this.dataExtractionAgent = new DataExtractionAgent();
        this.customerComplaintAssistant = new CustomerComplaintAssistant();
    }

    public getExtractedComplaint = async (orderNumber?: number): Promise<ExtractedComplaintResponseDto> => {
        const complaint: ComplaintResponseApiDto = await this.getComplaint(orderNumber);
        const title: string = complaint.data.title;
        const email: string = complaint.data.content;

        const agentRespose = (await this.dataExtractionAgent.extractData(this.concatTitleWithEmail(title, email)));
        
        const parsedResponse = ExtractedComplaintResponseSchema.parse(agentRespose);
        saveExtractedComplaint(parsedResponse);

        return parsedResponse;
    }

    public extractComplaint = async (complaint: ComplaintResponseApiDto): Promise<ExtractedComplaintResponseDto> => {
        const title: string = complaint.data.title;
        const email: string = complaint.data.content;

        const agentRespose = (await this.dataExtractionAgent.extractData(this.concatTitleWithEmail(title, email)));
        
        const parsedResponse = ExtractedComplaintResponseSchema.parse(agentRespose);
        saveExtractedComplaint(parsedResponse);

        return parsedResponse;
    }

    public getStreamedComplaint = async (orderNumber?: number): Promise<Readable> => {
        const response = await axios.get<Readable>(
            `${this.complaintApiUrl}/streamed-complaint?order=${orderNumber}`,
            { responseType: 'stream' }
        );
        return response.data;
    }

    public getComplaint = async (orderNumber?: number): Promise<ComplaintResponseApiDto> => {
        const response = await axios.get(`${this.complaintApiUrl}/complaint?order=${orderNumber}`);

        const validationResult = ComplaintApiResponseSchema.safeParse(response.data);
        if (!validationResult.success) {
            throw new Error(`External API schema mismatch: ${validationResult.error.message}`);
        }

        return validationResult.data;
    }

    public getSuggestedNextSteps = async (complaint: ComplaintResponseApiDto): Promise<SuggestedNextStepsDto> => {
        const title: string = complaint.data.title;
        const email: string = complaint.data.content;

        const agentRespose = (await this.customerComplaintAssistant.suggestNextSteps(this.concatTitleWithEmail(title, email)));
        
        const parsedResponse = SuggestedNextStepsSchema.parse(agentRespose);

        return parsedResponse;
    }

    private concatTitleWithEmail(title: string, email: string){
        return title.concat(email);
    }
}