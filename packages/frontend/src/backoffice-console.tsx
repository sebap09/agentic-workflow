import type { ComposedComplaint, LoyaltyLevel } from "@agentic-workflow/shared";
import { useEffect, useState } from "react";
import { backofficeApi } from "./api/backoffice-api";
import "./backoffice-console.css";

const LOYALTY_LABELS: Record<LoyaltyLevel, string> = {
  bronze: "Bronze",
  silver: "Silver",
  gold: "Gold",
};

const LoyaltyBadge = ({ level }: { level?: LoyaltyLevel }) => {
  if (!level || !(level in LOYALTY_LABELS)) {
    return null;
  }
  return (
    <span className={`backoffice-console__badge backoffice-console__badge--${level}`}>
      {LOYALTY_LABELS[level]} loyalty
    </span>
  );
};

// A step may start with a **title**; the title goes on its own line and the
// rest of the step is shown below it.
const renderStep = (text?: string) => {
  if (!text) {
    return null;
  }
  const match = text.match(/^\*\*(.+?)\*\*\s*([\s\S]*)$/);
  if (!match) {
    return text;
  }
  return (
    <>
      <strong className="backoffice-console__step-title">{match[1]}</strong>
      {match[2] && <span className="backoffice-console__step-body">{match[2]}</span>}
    </>
  );
};

const AwaitingAgentOutput = () => (
  <div className="backoffice-console__card backoffice-console__subgrid">
    <div className="backoffice-console__card backoffice-console__placeholder">
      <p className="backoffice-console__muted">Agent output is not yet available.</p>
    </div>
  </div>
);

const renderAgentOutput = (complaint: ComposedComplaint) => {
  return complaint.agentOutput ? (
    <div className="backoffice-console__card backoffice-console__subgrid">
        <div className="backoffice-console__card">
          <span className="backoffice-console__field-title">Created at</span>
          <p>{complaint?.agentOutput?.created}</p>
          <span className="backoffice-console__field-title">Loyalty</span>
          <LoyaltyBadge level={complaint?.agentOutput?.reasoning?.loyalty} />
          <span className="backoffice-console__field-title">Order total</span>
          <p>{complaint?.agentOutput?.reasoning?.orderTotal} {complaint?.agentOutput?.reasoning?.currency}</p>
        </div>
        <div className="backoffice-console__card">
          <p>{renderStep(complaint?.agentOutput?.steps?.firstStep)}</p>
          <p>{renderStep(complaint?.agentOutput?.steps?.secondStep)}</p>
          <p>{renderStep(complaint?.agentOutput?.steps?.thirdStep)}</p>
        </div>
      </div>
  ) : (<AwaitingAgentOutput />);
}

export const BackofficeConsole = () => {
  const [complaints, setComplaints] = useState<ComposedComplaint[]>([]);

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const data = await backofficeApi.getComposedComplaints();
        setComplaints(data);
        console.log(data);
      } catch (error) {
        console.error('Error fetching complaints:', error);
      }
    };

    fetchComplaints();
  }, []);

 return (
  <div className="backoffice-console">
    <div className="backoffice-console__header">
      <div className="backoffice-console__card">Order Details</div>
      <div className="backoffice-console__card">Customer Details</div>
      <div className="backoffice-console__card backoffice-console__subgrid">
        <div className="backoffice-console__card">Agent Reasoning</div>
        <div className="backoffice-console__card">Suggested steps</div>
      </div>
    </div>
   {complaints.map(
    complaint =>
    <div key={complaint?.id} className="backoffice-console__row">
      <div className="backoffice-console__card">
        <div className="backoffice-console__order-header">
          <div>
            <span className="backoffice-console__field-title">Order number</span>
            <p className="backoffice-console__order-number">{complaint?.orderDetails?.orderNumber}</p>
          </div>
          <span className="backoffice-console__status">{complaint?.orderDetails?.status}</span>
        </div>
        <span className="backoffice-console__field-title">Created at</span>
        <p className="backoffice-console__muted">{complaint?.orderDetails?.placedAt}</p>
        <h2 className="backoffice-console__section-title">Items</h2>
        {complaint?.orderDetails?.items.map(item =>
        <div key={item.sku + item.quantity} className="backoffice-console__item">
            <p className="backoffice-console__item-name">{item.name}</p>
            <p className="backoffice-console__muted">SKU {item.sku}</p>
            <p className="backoffice-console__item-meta">
              {item.quantity} × {item.unitPrice} {complaint?.orderDetails?.currency}
            </p>
        </div>
        )}
        <div className="backoffice-console__order-total">
          <span>Order total</span>
          <strong>{complaint?.orderDetails?.total} {complaint?.orderDetails?.currency}</strong>
        </div>
      </div>
      <div className="backoffice-console__card">
        <p className="backoffice-console__name">
          {[complaint?.customerDetails?.prefix, complaint?.customerDetails?.firstName, complaint?.customerDetails?.surname]
            .filter(Boolean)
            .join(" ")}
        </p>
        <div className="backoffice-console__contact">
          <b className="backoffice-console__label">Contact details</b>
          <p>{complaint?.customerDetails?.email}</p>
          <p>{complaint?.customerDetails?.phone}</p>
        </div>
        <LoyaltyBadge level={complaint?.customerDetails?.loyaltyLevel} />
      </div>
      {renderAgentOutput(complaint)}
    </div>
  )}
  </div>
 );
}
