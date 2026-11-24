import axios from "axios";
import { logger } from '@agentic-workflow/shared';

const ECOMMERCE_API_URL = "http://localhost:4000";

export const callECommerceSearchCustomerByOrderNumberEndpoint = async (orderNumber: string) => {
    const ecommerceClient = axios.create({
        baseURL: ECOMMERCE_API_URL,
    });

    try {
        const result = await ecommerceClient.get(`/orders/${encodeURIComponent(orderNumber)}/customer`);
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