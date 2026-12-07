import { useState } from "react";
import "./mailbox.css";
import { webhooksApi } from "./api/webhooks-api";
import { MOCK_ECOMMERCE_URL, endpoints } from "./api/urls";

const callWebhook = async (complaint: string) => {
    try {
        await webhooksApi.postComplaintCreated(complaint);
    } catch (error) {
        console.error('Error calling webhook:', error);
    }
}

// Wraps fetch: builds the URL, checks the response and returns the raw body stream.
const fetchStream = async (path: string): Promise<ReadableStream<Uint8Array>> => {
    const response = await fetch(`${MOCK_ECOMMERCE_URL}${path}`);

    if (!response.ok || !response.body) {
        throw new Error(`Error HTTP: ${response.status}`);
    }

    return response.body;
}

// Reads a byte stream as UTF-8 text, calling onChunk for each decoded piece.
// Resolves with the full accumulated text.
const readTextStream = async (
    body: ReadableStream<Uint8Array>,
    onChunk: (chunk: string) => void,
): Promise<string> => {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let text = '';

    while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        // stream: true ensures multi-byte characters aren't split mid-chunk
        const chunk = decoder.decode(value, { stream: true });
        text += chunk;
        onChunk(chunk);
    }

    // Flush any bytes still buffered in the decoder
    const tail = decoder.decode();
    if (tail) {
        text += tail;
        onChunk(tail);
    }

    return text;
}

// Streams the complaint for an order, forwarding each chunk to onChunk.
// Resolves with the complete complaint text.
const streamComplaint = async (
    orderNumber: number,
    onChunk: (chunk: string) => void,
): Promise<string> => {
    const body = await fetchStream(`${endpoints.stream.streamedComplaint}?order=${orderNumber}`);
    return readTextStream(body, onChunk);
}

export const Mailbox = () => {
    const [mail, setMail] = useState<string>('');
    const [orderNumber, setOrderNumber] = useState<number>(158983);

    const handleOnClick = async () => {
        try {
            setMail('');
            const complaint = await streamComplaint(orderNumber, (chunk) => {
                setMail((mail) => mail + chunk);
            });

            await callWebhook(complaint);
        } catch (error) {
            console.error('Error streaming complaint mail:', error);
        }
    }

    const handleOrderNumberInput = (event: React.ChangeEvent<HTMLInputElement>) => {
        setOrderNumber(Number(event.target.value));
    }

    return (
        <div className="mailbox">
            <h1 className="mailbox__title">Mailbox</h1>
            <div className="mailbox__card">
                <div className="mailbox__toolbar">
                    <span className="mailbox__label">Incoming complaint</span>
                    <div className="mailbox__field">
                        <label htmlFor="order-number" className="mailbox__field-label">Order number:</label>
                        <input
                            id="order-number"
                            className="mailbox__input"
                            type="number"
                            onChange={handleOrderNumberInput}
                            value={orderNumber}
                            placeholder="158983"
                        />
                    </div>
                    <button id="start" className="mailbox__button" onClick={handleOnClick}>Stream Text</button>
                </div>
                <pre id="output" className="mailbox__output">{mail}</pre>
            </div>
        </div>
    );
}