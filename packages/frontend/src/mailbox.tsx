import { useState } from "react";
import "./mailbox.css";
import axios from "axios";

const callWebhook = async (complaint: string) => {
    try {
        const payload = {
            "event": "complaint.created",
            "data": {
                "complaint": complaint
            }
        }
        console.log(payload);
        const response = await axios.post('http://localhost:3000/webhooks/v1/complaint', payload);
    } catch (error) {
        console.error('Error calling webhook:', error);
    }
}

export const Mailbox = () => {
    const [mail, setMail] = useState<string>('');
    const [orderNumber, setOrderNumber] = useState<number>(158983);

    const handleOnClick = async () => {
        try {
            setMail('');
            const response = await fetch(`http://localhost:4000/streamed-complaint?order=${orderNumber}`);

            if (!response.ok || !response.body) {
                throw new Error(`Błąd HTTP: ${response.status}`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();

            while (true) {
                const { value, done } = await reader.read();
                if (done) break;
                // stream: true ensures multi-byte characters aren't split mid-chunk
                setMail((mail) => mail + decoder.decode(value, { stream: true }));
            }

            await callWebhook(mail);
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