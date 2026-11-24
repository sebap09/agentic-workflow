import { z } from 'zod';
import { logger } from "../logger.js";
import { ComplaintAgent } from "../agents/complaint-agent.js";
import { type ComplaintEmail } from "../agents/complaint-agent.js";
import { ComplaintEmailSchema } from '../agents/complaint-agent.js';
import { MessageStream } from '@anthropic-ai/sdk/lib/MessageStream.js';

export const ComplaintResponseSchema = ComplaintEmailSchema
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

     getComplaint = async () => {
        const complaint: ComplaintEmail = await this.complaintAgent.generateComplaint();
        logger.info(complaint);
        
        return ComplaintResponseSchema.parse(complaint);
    }

    getStreamedComplaint = async (): Promise<MessageStream> => {
        return this.complaintAgent.generateStreamedComplaint();
    }
}