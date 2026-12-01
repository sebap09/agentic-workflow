import type { Complaint } from "@agentic-workflow/shared";
import axios from "axios";
import { useEffect, useState } from "react";

export const BackofficeConsole = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const response = await axios.get<Complaint[]>('http://localhost:3000/backoffice/api/complaints');
        setComplaints(response.data); // Axios puts the payload in .data
        console.log(response.data)
      } catch (error) {
        console.error('Error fetching complaints:', error);
      }
    };

    fetchComplaints();
  }, []);

 return (
  <div>
    <div className="grid grid-cols-3 gap-4 text-center">
      <div className="bg-blue-100 p-4">Order Details</div>
      <div className="bg-blue-100 p-4">Customer Details</div>
      <div className="bg-blue-100 p-4 grid grid-cols-2 gap-4">
        <div className="bg-blue-100 p-4">Agent Reasoning</div>
        <div className="bg-blue-100 p-4">Suggested actions</div>
      </div>
    </div>
   {complaints.map(
    complaint => 
    <div key={complaint?.id} className="grid grid-cols-3 gap-4 text-center">
      <div className="bg-blue-100 p-4">
        <p>{complaint?.orderDetails?.orderNumber}</p>
        <p>{complaint?.orderDetails?.status}</p>
        <p>{complaint?.orderDetails?.total}</p>
        <p>{complaint?.orderDetails?.currency}</p>
        {complaint?.orderDetails?.items.map(item => 
        <div>
            <p>{item.sku}</p>
            <p>{item.name}</p>
            <p>{item.quantity}</p>
            <p>{item.unitPrice}</p>
        </div>
        )}
      </div>
      <div className="bg-blue-100 p-4">
        <p>{complaint?.customerDetails?.prefix}</p>
        <p>{complaint?.customerDetails?.firstName}</p>
        <p>{complaint?.customerDetails?.surname}</p>
        <p>{complaint?.customerDetails?.email}</p>
        <p>{complaint?.customerDetails?.phone}</p>
        <p>{complaint?.customerDetails?.loyaltyLevel}</p>
      </div>
      <div className="bg-blue-100 p-4 grid grid-cols-2 gap-4">
        <div className="bg-blue-100 p-4">
          <p>{complaint?.agentProvided?.reasoning?.created}</p>
          <p>{complaint?.agentProvided?.reasoning?.loyalty}</p>
          <p>{complaint?.agentProvided?.reasoning?.orderTotal}</p>
          <p>{complaint?.agentProvided?.reasoning?.currency}</p>
        </div>
        <div className="bg-blue-100 p-4">
          <p>{complaint?.agentProvided?.steps?.firstStep}</p>
          <p>{complaint?.agentProvided?.steps?.secondStep}</p>
          <p>{complaint?.agentProvided?.steps?.thirdStep}</p>
        </div>
      </div>
    </div>
  )}
  </div>
 );
}