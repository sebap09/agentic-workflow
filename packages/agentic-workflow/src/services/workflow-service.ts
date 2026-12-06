import { z } from 'zod';
import { logger, type Complaint, type Order, type Customer, type LoyaltyLevel } from '@agentic-workflow/shared';
import axios from "axios";
import { type Readable } from 'node:stream';
import { DataExtractionAgent } from "../agents/data-extraction-agent.js";
import { type AgentExtractedComplaint } from '../agents/data-extraction-agent.js';
import { saveIncomingEmailComplaint, saveExtractedComplaint, listExtractedComplaints, getOrderNumberByComplaintId, getComplaintAssistantOutputByComplaintId } from '../db/db-service.js';
import { CustomerComplaintAssistant } from '../agents/customer-complaint-assistant.js';
import { type AgentSuggestedNextStepsDto } from '../agents/customer-complaint-assistant.js';
import { AgentSuggestedNextStepsSchema } from '../agents/customer-complaint-assistant.js';
import { saveComplaintAssistantOutput } from '../db/db-service.js';
import type { ExtractedComplaint, ComplaintAssistantOutput, EmailComplaint } from '../db/types.js';
import { mapExtractedComplaintDbToDto } from './dto-mapper.js';
import { type ExtractedComplaintDto } from './dto-mapper.js';
import { getOrderDetailsByOrderNumber } from '../tools/search-order.js';
import { getCustomerDetailsByOrderNumber } from '../tools/search-customer-by-order.js';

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

    public getExtractedComplaint = async (orderNumber?: number): Promise<ExtractedComplaintDto> => {
        const complaint: ComplaintResponseApiDto = await this.getComplaint(orderNumber);
        return this.extractComplaint(complaint);
    }

    public extractComplaint = async (complaint: ComplaintResponseApiDto): Promise<ExtractedComplaintDto> => {
        const title: string = complaint.data.title;
        const email: string = complaint.data.content;

        const savedEmailComplaint: EmailComplaint = saveIncomingEmailComplaint(title, email);

        const agentExtractedComplaint: AgentExtractedComplaint = await this.dataExtractionAgent.extractData(this.concatTitleWithEmail(title, email));


        const savedExtractedComplaint: ExtractedComplaint = saveExtractedComplaint(savedEmailComplaint.id, agentExtractedComplaint);

        return mapExtractedComplaintDbToDto(savedExtractedComplaint);
    }

    public getStreamedComplaint = async (orderNumber?: number): Promise<Readable> => {
        const params = orderNumber ? `?order=${orderNumber}` : ``;
        const response = await axios.get<Readable>(
            `${this.complaintApiUrl}/streamed-complaint${params}`,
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

    public getComposedComplaints = async (): Promise<Complaint[]> => {
        let complaints: Complaint[] = [];

        const extractedComplaints: ExtractedComplaint[] = listExtractedComplaints();

        for (const extractedComplaint of extractedComplaints){
            const complaintId: number = extractedComplaint.id;
            const complaint: Complaint = await this.composeComplaint(complaintId);

            complaints.push(complaint);
        }

        return complaints;
    }

    private composeComplaint = async (complaintId: number): Promise<Complaint> => {
        const orderNumber: string = getOrderNumberByComplaintId(complaintId);

        const orderDetails: Order | undefined = await getOrderDetailsByOrderNumber(orderNumber);
        const customerDetails: Customer | undefined = await getCustomerDetailsByOrderNumber(orderNumber);
        const assistantData: ComplaintAssistantOutput | undefined = getComplaintAssistantOutputByComplaintId(complaintId);

        return {
                id: complaintId,
                orderDetails: orderDetails,
                customerDetails: customerDetails,
                agentOutput: assistantData ? {
                    created: assistantData.created_at,
                    reasoning: {
                        loyalty: assistantData.loyalty_level as LoyaltyLevel,
                        orderTotal: assistantData.order_total,
                        currency: assistantData.currency
                    },
                    steps: {
                        firstStep: assistantData.first_step,
                        secondStep: assistantData.second_step,
                        thirdStep: assistantData.third_step
                    }
                } : undefined
            }
    }

    public getComplaintAssistantOutput = async (complaint: ComplaintResponseApiDto, extractedComplaint: ExtractedComplaintDto): Promise<AgentSuggestedNextStepsDto> => {
        const title: string = complaint.data.title;
        const email: string = complaint.data.content;

        const agentRespose = (await this.customerComplaintAssistant.suggestNextSteps(this.concatTitleWithEmail(title, email)));
        
        const parsedResponse: AgentSuggestedNextStepsDto = AgentSuggestedNextStepsSchema.parse(agentRespose);

        saveComplaintAssistantOutput(parsedResponse, extractedComplaint.id);
        return parsedResponse;
    }

    private concatTitleWithEmail(title: string, email: string){
        return title.concat(email);
    }
}