import { getOrderDetailsByOrderNumber } from "../src/tools/search-order.js";
import { getCustomerDetailsByOrderNumber } from "../src/tools/search-customer-by-order.js";

const orderNumber = process.argv[2];

if (!orderNumber) {
    console.error("Usage: npm run search-order -- <orderNumber>");
    process.exit(1);
}

await getOrderDetailsByOrderNumber(orderNumber);
await getCustomerDetailsByOrderNumber(orderNumber);
