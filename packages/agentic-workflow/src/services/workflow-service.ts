import { logger, type ComposedComplaint, type Order, type Customer, type LoyaltyLevel } from '@agentic-workflow/shared';
import { DataExtractionAgent } from "../agents/data-extraction-agent.js";
import { type AgentExtractedComplaint } from '../agents/data-extraction-agent.js';
import { saveEmail, saveComplaint, listComplaints, getComplaintAssistantOutputByComplaintId, addComplaintToQueue, selectFirstItemFromQueue, updateItemStatus, getComplaintDetails } from '../db/db-service.js';
import { CustomerComplaintAssistant } from '../agents/customer-complaint-assistant.js';
import { type AgentSuggestedNextStepsDto } from '../agents/customer-complaint-assistant.js';
import { AgentSuggestedNextStepsSchema } from '../agents/customer-complaint-assistant.js';
import { saveComplaintAssistantOutput } from '../db/db-service.js';
import type { Complaint, ComplaintAssistantOutput, Email, QueueItem } from '../db/types.js';
import { ComplaintStatus } from '../db/types.js';
import { getOrderDetailsByOrderNumber } from '../tools/search-order.js';
import { getCustomerDetailsByOrderNumber } from '../tools/search-customer-by-order.js';
import { extractTitleAndBody } from './complaint-parser.js';

export class WorkflowService {
    readonly dataExtractionAgent: DataExtractionAgent;
    readonly customerComplaintAssistant: CustomerComplaintAssistant;

    constructor(){
        this.dataExtractionAgent = new DataExtractionAgent();
        this.customerComplaintAssistant = new CustomerComplaintAssistant();
    }

    public startComplaintListeningLoop = async (intervalMs: number = 5000) => {
        const sleep = () => new Promise((resolve) => setTimeout(resolve, intervalMs));

        while (true) {
            let item: QueueItem | undefined;

            try {
                item = selectFirstItemFromQueue();

                if (!item){
                    await sleep();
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
            } catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                logger.error(`Failed to process queue item ${item?.complaint_id ?? 'unknown'}: ${message}`);

                // Mark the item as FAILED so it is not selected again and does not block the queue.
                if (item) {
                    try {
                        updateItemStatus(item.complaint_id, ComplaintStatus.FAILED);
                    } catch (statusError) {
                        logger.error(`Could not mark queue item ${item.complaint_id} as FAILED: ${statusError instanceof Error ? statusError.message : String(statusError)}`);
                    }
                }

                // Back off before the next iteration so a persistent error (e.g. DB or API outage) does not spin.
                await sleep();
            }
        }
    }

    public enqueueComplaint = async (complaint: string) => {
        const { title, body } = extractTitleAndBody(complaint);
        const savedEmailComplaint: Email = saveEmail(title, body);
        logger.info(`Saved email ${savedEmailComplaint.id}`);
        const agentExtractedComplaint: AgentExtractedComplaint = await this.dataExtractionAgent.extractData(this.concatTitleWithBody(title, body));

        const savedComplaint: Complaint = saveComplaint(savedEmailComplaint.id, agentExtractedComplaint);
        addComplaintToQueue(savedComplaint.id, ComplaintStatus.CREATED);
        logger.info("New complaint was created!");
    }

    public getComposedComplaints = async (): Promise<ComposedComplaint[]> => {
        let complaints: ComposedComplaint[] = [];

        const extractedComplaints: Complaint[] = listComplaints();

        for (const extractedComplaint of extractedComplaints){
            const complaint: ComposedComplaint = await this.composeComplaint(extractedComplaint);

            complaints.push(complaint);
        }

        return complaints;
    }

    private composeComplaint = async (complaint: Complaint): Promise<ComposedComplaint> => {
        const orderNumber: string = String(complaint.order_number);
        const complaintId: number = complaint.id;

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

    private getComplaintAssistantOutput = async (complaintDetails: Email, complaintId: number): Promise<AgentSuggestedNextStepsDto> => {

        const agentRespose = (await this.customerComplaintAssistant.suggestNextSteps(this.concatTitleWithBody(complaintDetails.title, complaintDetails.body)));
        
        const parsedResponse: AgentSuggestedNextStepsDto = AgentSuggestedNextStepsSchema.parse(agentRespose);

        saveComplaintAssistantOutput(parsedResponse, complaintId);
        return parsedResponse;
    }

    private concatTitleWithBody(title: string, body: string){
        return title.concat(body);
    }
}