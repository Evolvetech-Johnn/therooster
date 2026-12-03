import React from "react";
import { Link } from "react-router-dom";

const PendingPage = ({ title }) => (
  <div className="container" style={{ padding: "4rem 1rem", textAlign: "center" }}>
    <h1>{title}</h1>
    <p style={{ margin: "1rem 0 2rem", color: "var(--text-secondary)" }}>
      Este documento está em elaboração.
    </p>
    <Link to="/" className="btn btn-primary">
      Voltar ao Início
    </Link>
  </div>
);

export default PendingPage;
