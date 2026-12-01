import axios from "axios";
import { logger, type Order } from '@agentic-workflow/shared';
import z from "zod";
import Anthropic from "@anthropic-ai/sdk";

export const OrderDetailsInputSchema = z.object({
  orderNumber: z.string().describe("Order reference number shared with customer"),
});

export const fetchOrderDetailsTool: Anthropic.Tool = {
  name: "fetchOrderDetailsTool",
  description: "Retrieves all detailed information about order",
  input_schema: z.toJSONSchema(OrderDetailsInputSchema) as Anthropic.Tool["input_schema"],
};

export const getOrderDetailsByOrderNumber = async (orderNumber: string): Promise<Order | undefined> => {
    try {
        const result = await axios.get(`http://localhost:4000/orders/${encodeURIComponent(orderNumber)}`);

        return result.data;
    }
    catch (error) {
        if (axios.isAxiosError(error)) {
            logger.error(`E-commerce search by order number failed: ${error.message}`);
        }
        else {
            logger.error({ err: error }, "Unexpected error during e-commerce search by order number");
        }

        return;
    }
}