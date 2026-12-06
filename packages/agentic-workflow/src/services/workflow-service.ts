import { z } from 'zod';
import { logger, type ComposedComplaint, type Order, type Customer, type LoyaltyLevel } from '@agentic-workflow/shared';
import axios from "axios";
import { type Readable } from 'node:stream';
import { DataExtractionAgent } from "../agents/data-extraction-agent.js";
import { type AgentExtractedComplaint } from '../agents/data-extraction-agent.js';
import { saveEmail, saveComplaint, listComplaints, getOrderNumberByComplaintId, getComplaintAssistantOutputByComplaintId, addComplaintToQueue, selectFirstItemFromQueue, updateItemStatus, getComplaintDetails } from '../db/db-service.js';
import { CustomerComplaintAssistant } from '../agents/customer-complaint-assistant.js';
import { type AgentSuggestedNextStepsDto } from '../agents/customer-complaint-assistant.js';
import { AgentSuggestedNextStepsSchema } from '../agents/customer-complaint-assistant.js';
import { saveComplaintAssistantOutput } from '../db/db-service.js';
import type { Complaint, ComplaintAssistantOutput, Email, QueueItem } from '../db/types.js';
import { ComplaintStatus } from '../db/types.js';
import { mapExtractedComplaintDbToDto } from './dto-mapper.js';
import { type ExtractedComplaintDto } from './dto-mapper.js';
import { getOrderDetailsByOrderNumber } from '../tools/search-order.js';
import { getCustomerDetailsByOrderNumber } from '../tools/search-customer-by-order.js';
import { extractTitleAndBody } from './complaint-parser.js';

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

    public startComplaintListeningLoop = async (intervalMs: number = 5000) => {
        while (true) {
            const item: QueueItem = selectFirstItemFromQueue();

            if (!item){
                await new Promise((resolve) => setTimeout(resolve, intervalMs));
                continue;
            }
            logger.info(`First item in queue: ${JSON.stringify(item)}`);

            const details: Email = getComplaintDetails(item.complaint_id);
            const agentOutput: AgentSuggestedNextStepsDto = await this.getComplaintAssistantOutput(details, item.complaint_id);

            if (agentOutput){
                //update status to AWAITING_HUMAN_INPUT
                const updatedItem = updateItemStatus(item.complaint_id, ComplaintStatus.AWAITING_HUMAN_INPUT);
                logger.info(`Agent output provided for item: ${JSON.stringify(updatedItem)}`);
            }
        }
    }

    public enqueueComplaint = async (complaint: string) => {
        const { title, body } = extractTitleAndBody(complaint);
        const savedEmailComplaint: Email = saveEmail(title, body);
        logger.info(savedEmailComplaint);
        const agentExtractedComplaint: AgentExtractedComplaint = await this.dataExtractionAgent.extractData(this.concatTitleWithBody(title, body));

        const savedComplaint: Complaint = saveComplaint(savedEmailComplaint.id, agentExtractedComplaint);
        addComplaintToQueue(savedComplaint.id, ComplaintStatus.CREATED);
        logger.info("New complaint was created!");
    }

    // public getExtractedComplaint = async (orderNumber?: number): Promise<ExtractedComplaintDto> => {
    //     const complaint: ComplaintResponseApiDto = await this.getComplaint(orderNumber);
    //     return this.extractComplaint(complaint);
    // }

    // public extractComplaint = async (complaint: ComplaintResponseApiDto): Promise<ExtractedComplaintDto> => {
    //     const title: string = complaint.data.title;
    //     const email: string = complaint.data.content;

    //     const savedEmailComplaint: Email = saveEmail(title, email);

    //     const agentExtractedComplaint: AgentExtractedComplaint = await this.dataExtractionAgent.extractData(this.concatTitleWithBody(title, email));

    //     const savedExtractedComplaint: Complaint = saveComplaint(savedEmailComplaint.id, agentExtractedComplaint);

    //     return mapExtractedComplaintDbToDto(savedExtractedComplaint);
    // }

    public getStreamedComplaint = async (orderNumber?: number): Promise<Readable> => {
        const params = orderNumber ? `?order=${orderNumber}` : ``;
        const response = await axios.get<Readable>(
            `${this.complaintApiUrl}/streamed-complaint${params}`,
            { responseType: 'stream' }
        );
        return response.data;
    }

    // public getComplaint = async (orderNumber?: number): Promise<ComplaintResponseApiDto> => {
    //     const response = await axios.get(`${this.complaintApiUrl}/complaint?order=${orderNumber}`);

    //     const validationResult = ComplaintApiResponseSchema.safeParse(response.data);
    //     if (!validationResult.success) {
    //         throw new Error(`External API schema mismatch: ${validationResult.error.message}`);
    //     }

    //     return validationResult.data;
    // }

    public getComposedComplaints = async (): Promise<ComposedComplaint[]> => {
        let complaints: ComposedComplaint[] = [];

        const extractedComplaints: Complaint[] = listComplaints();

        for (const extractedComplaint of extractedComplaints){
            const complaintId: number = extractedComplaint.id;
            const complaint: ComposedComplaint = await this.composeComplaint(complaintId);

            complaints.push(complaint);
        }

        return complaints;
    }

    private composeComplaint = async (complaintId: number): Promise<ComposedComplaint> => {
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

    public getComplaintAssistantOutput = async (complaintDetails: Email, complaintId: number): Promise<AgentSuggestedNextStepsDto> => {

        const agentRespose = (await this.customerComplaintAssistant.suggestNextSteps(this.concatTitleWithBody(complaintDetails.title, complaintDetails.body)));
        
        const parsedResponse: AgentSuggestedNextStepsDto = AgentSuggestedNextStepsSchema.parse(agentRespose);

        saveComplaintAssistantOutput(parsedResponse, complaintId);
        return parsedResponse;
    }

    // public getComplaintAssistantOutput = async (complaint: ComplaintResponseApiDto, extractedComplaint: ExtractedComplaintDto): Promise<AgentSuggestedNextStepsDto> => {
    //     const title: string = complaint.data.title;
    //     const email: string = complaint.data.content;

    //     const agentRespose = (await this.customerComplaintAssistant.suggestNextSteps(this.concatTitleWithBody(title, email)));
        
    //     const parsedResponse: AgentSuggestedNextStepsDto = AgentSuggestedNextStepsSchema.parse(agentRespose);

    //     saveComplaintAssistantOutput(parsedResponse, extractedComplaint.id);
    //     return parsedResponse;
    // }

    private concatTitleWithBody(title: string, body: string){
        return title.concat(body);
    }
}