import { useState } from "react";
import "./mailbox.css";

export const Mailbox = () => {
    const [mail, setMail] = useState<string>('');

    const handleOnClick = async () => {
        try {
            setMail('');
            const response = await fetch(`http://localhost:3000/workflow-streamed-complaint`);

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
        } catch (error) {
            console.error('Error streaming complaint mail:', error);
        }
    }

    return (
        <div className="mailbox">
            <h1 className="mailbox__title">Mailbox</h1>
            <div className="mailbox__card">
                <div className="mailbox__toolbar">
                    <span className="mailbox__label">Incoming complaint</span>
                    <button id="start" className="mailbox__button" onClick={handleOnClick}>Stream Text</button>
                </div>
                <pre id="output" className="mailbox__output">{mail}</pre>
            </div>
        </div>
    );
}