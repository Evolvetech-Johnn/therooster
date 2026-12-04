import React from "react";

const StatusScreen = ({ message, onRetry }) => (
  <div
    role="status"
    style={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: "1rem",
      padding: "2rem",
      textAlign: "center",
      background: "var(--bg-body)",
      color: "var(--text-main)",
    }}
  >
    <p>{message}</p>
    {onRetry && (
      <button type="button" className="btn btn-primary" onClick={onRetry}>
        Tentar novamente
      </button>
    )}
  </div>
);

export default StatusScreen;
