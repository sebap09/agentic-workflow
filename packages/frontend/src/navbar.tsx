import axios from "axios";
import { useState } from "react";
import { useNavigate, useLocation } from "react-router";
import "./navbar.css";

export const NavBar = () => {
    const navigate = useNavigate();
    const location = useLocation();

    const [orderNumber, setOrderNumber] = useState<number>(158983);

    const handleCallAsistantClick = async () => {
    try {
        alert("Called assistant");
        const response = await axios.get(`http://localhost:3000/callAssistant?order=${orderNumber}`);
        console.log(response.data);
      } catch (error) {
        console.error('Error fetching complaints:', error);
      }
    };

    const handleOrderNumberInput = (event: React.ChangeEvent<HTMLInputElement>) => {
        setOrderNumber(Number(event.target.value));
    }

    return (
        <nav className="navbar">
            <h1 className="navbar__title">Backoffice Console</h1>
            <div className="navbar__field">
                <label className="navbar__label">Order Number:</label>
                <input className="navbar__input" onChange={handleOrderNumberInput} value={orderNumber} placeholder="158983"></input>
            </div>
            <button className="navbar__button" onClick={handleCallAsistantClick}>Call Assistant</button>
            {location.pathname === '/' ? <button className="navbar__button navbar__button--secondary" onClick={() => navigate('/mailbox')}>Go to mailbox</button> : <></>}
        </nav>
    );
}