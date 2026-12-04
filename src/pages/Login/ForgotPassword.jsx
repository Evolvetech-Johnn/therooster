import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import "./Login.css";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const { requestPasswordReset, isLoading } = useAuth();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const result = await requestPasswordReset(email);
    if (result.success) setSent(true);
    else setError(result.message);
  };

  return (
    <div className="container login-container">
      <div className="login-card">
        <h2>Recuperar Senha</h2>
        {error && <div className="alert-error">{error}</div>}
        {sent ? (
          // Mesma resposta exista ou não a conta
          <p>Se houver uma conta com este e-mail, você receberá um link para criar uma nova senha.</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="exemplo@email.com"
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full" disabled={isLoading}>
              {isLoading ? "Enviando..." : "Enviar link"}
            </button>
          </form>
        )}
        <div className="login-footer">
          <p><Link to="/login">Voltar para o login</Link></p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
