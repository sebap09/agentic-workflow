import { z } from 'zod';
import { logger, type Complaint, type Order, type Customer, type LoyaltyLevel } from '@agentic-workflow/shared';
import axios from "axios";
import { type Readable } from 'node:stream';
import { DataExtractionAgent } from "../agents/data-extraction-agent.js";
import { type AgentExtractedComplaint } from '../agents/data-extraction-agent.js';
import { saveExtractedComplaint, listComplaints, getOrderNumberByComplaintId, getSuggestedNextSteps } from '../db/db-service.js';
import { CustomerComplaintAssistant } from '../agents/customer-complaint-assistant.js';
import { type AgentSuggestedNextStepsDto } from '../agents/customer-complaint-assistant.js';
import { AgentSuggestedNextStepsSchema } from '../agents/customer-complaint-assistant.js';
import { saveSuggestedNextSteps } from '../db/db-service.js';
import type { ExtractedComplaint, SuggestedNextSteps } from '../db/types.js';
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

        const agentExtractedComplaint: AgentExtractedComplaint = await this.dataExtractionAgent.extractData(this.concatTitleWithEmail(title, email));
        const savedExtractedComplaint: ExtractedComplaint = saveExtractedComplaint(agentExtractedComplaint);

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

    public getComplaints = async (): Promise<Complaint[]> => {
        let complaints: Complaint[] = [];

        const complaint: Complaint = {
        id: 1,
        orderDetails:   {
            orderNumber: 158902,
            customerId: 2,
            status: 'shipped',
            placedAt: '2024-12-05T16:40:00+01:00',
            items: [{ sku: 'LED-GARLAND-10M', name: 'LED garland 10 m', quantity: 2, unitPrice: 149.0 }],
            total: 298.0,
            currency: 'PLN',
        },
        customerDetails: { 
            id: 2, 
            prefix: 'Pan', 
            firstName: 'Piotr', 
            surname: 'Nowak', 
            email: 'piotr.nowak@example.com', 
            phone: '501 222 333', 
            loyaltyLevel: 'bronze' 
        },
        agentProvided: {
            reasoning: {
            created: "30.11.2026, 16:19:47",
            loyalty: "bronze",
            orderTotal: 298.0,
            currency: "PLN"
            },
            steps: {
            firstStep: "Queue in standard Tier 1 support (48h SLA). Send an automated acknowledgment to Mr. Grabowski and assign the ticket to a frontline support agent, noting his request for a fast resolution before the holidays.",
            secondStep: "Verify damage and require return. Review the attached photos and video to confirm the cracked candle base and the broken antler on reindeer SKU WD-REINDEER-S, then send a prepaid return label for both items (XM-CANDLE-3 and WD-REINDEER-S) before releasing a full 80.50 PLN refund or replacement.",
            thirdStep: "Log QA tag. Record the packaging complaint under the order's SKU defect metrics for XM-CANDLE-3 and WD-REINDEER-S without triggering an urgent warehouse escalation."
            }
        }
        }

        const extractedComplaints = listComplaints();

        for (const extractedComplaint of extractedComplaints){
            const complaintId: number = extractedComplaint.id;
            const orderNumber: string = getOrderNumberByComplaintId(complaintId);
            console.log(orderNumber);

            const orderDetails: Order = await getOrderDetailsByOrderNumber(orderNumber);
            const customerDetails: Customer = await getCustomerDetailsByOrderNumber(orderNumber);

            const agentData: SuggestedNextSteps = getSuggestedNextSteps(complaintId);

            let complaint: Complaint = {
                id: complaintId,
                orderDetails: orderDetails,
                customerDetails: customerDetails,
                agentProvided: {
                    reasoning: {
                        created: agentData?.created_at,
                        loyalty: agentData?.loyalty_level as LoyaltyLevel,
                        orderTotal: agentData?.order_total,
                        currency: agentData?.currency
                    },
                    steps: {
                        firstStep: agentData?.first_step,
                        secondStep: agentData?.second_step,
                        thirdStep: agentData?.third_step
                    }
                }
            }


            complaints.push(complaint);
        }

        return complaints;
    }

    public getSuggestedNextSteps = async (complaint: ComplaintResponseApiDto, extractedComplaint: ExtractedComplaintDto): Promise<AgentSuggestedNextStepsDto> => {
        const title: string = complaint.data.title;
        const email: string = complaint.data.content;

        const agentRespose = (await this.customerComplaintAssistant.suggestNextSteps(this.concatTitleWithEmail(title, email)));
        
        const parsedResponse: AgentSuggestedNextStepsDto = AgentSuggestedNextStepsSchema.parse(agentRespose);

        saveSuggestedNextSteps(parsedResponse, extractedComplaint.id);
        return parsedResponse;
    }

    private concatTitleWithEmail(title: string, email: string){
        return title.concat(email);
    }
}