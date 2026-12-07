import { z } from 'zod';
import { logger } from '@agentic-workflow/shared';
import { ComplaintAgent } from "./complaint-agent.js";
import { type ComplaintEmail } from "./complaint-agent.js";
import { ComplaintEmailSchema } from './complaint-agent.js';
import { MessageStream } from '@anthropic-ai/sdk/lib/MessageStream.js';

const ComplaintResponseSchema = ComplaintEmailSchema
    .transform((data) => {
        return {
            success: true,
            data: {
                title: data.title,
                content: data.emailContent,
            },
            meta: {
                timestamp: new Date().toISOString(),
            }
        };
});

export type ComplaintResponseDto = z.infer<typeof ComplaintResponseSchema>;

export class ComplaintService {
    readonly complaintAgent: ComplaintAgent;

    constructor(){
        this.complaintAgent = new ComplaintAgent();
    }

    getComplaint = async (orderData?: string) => {
        const complaint: ComplaintEmail = await this.complaintAgent.generateComplaint(orderData);
        logger.info(`Generated complaint: "${complaint.title}"`);
        
        return ComplaintResponseSchema.parse(complaint);
    }

    getStreamedComplaint = async (orderData?: string): Promise<MessageStream> => {
        return this.complaintAgent.generateStreamedComplaint(orderData);
    }
}