import axios from "axios";
import { logger } from '@agentic-workflow/shared';
import z from "zod";
import Anthropic from "@anthropic-ai/sdk";

const ECOMMERCE_API_URL = "http://localhost:4000";

export const CustomerDetailsInputSchema = z.object({
  orderNumber: z.string().describe("Order reference number shared with customer"),
});

export const fetchCustomerDetailsTool: Anthropic.Tool = {
  name: "fetchCustomerDetailsTool",
  description: "Retrieves all detailed information about customer",
  input_schema: z.toJSONSchema(CustomerDetailsInputSchema) as Anthropic.Tool["input_schema"],
};

export const getCustomerDetailsByOrderNumber = async (orderNumber: string) => {
    const ecommerceClient = axios.create({
        baseURL: ECOMMERCE_API_URL,
    });

    try {
        const result = await ecommerceClient.get(`/orders/${encodeURIComponent(orderNumber)}/customer`);
        logger.info("Calling getCustomerDetailsByOrderNumber() function");
        logger.info(result.data);
    }
    catch (error) {
        if (axios.isAxiosError(error)) {
            logger.error(`E-commerce search customer by order number failed: ${error.message}`);
        }
        else {
            logger.error({ err: error }, "Unexpected error during e-commerce search customer by order number");
        }
    }
}