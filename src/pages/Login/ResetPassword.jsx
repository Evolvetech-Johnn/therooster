import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../contexts/AuthContext";
import { getHomePath } from "../../utils/roles";
import "./Login.css";

// Aberta pelo link do e-mail, que já chega com uma sessão temporária
const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const { user, updatePassword, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (password.length < 6) return setError("A senha deve ter no mínimo 6 caracteres.");
    if (password !== confirm) return setError("As senhas não coincidem.");

    const result = await updatePassword(password);
    if (!result.success) return setError(result.message);
    toast.success("Senha alterada.");
    navigate(getHomePath(user), { replace: true });
  };

  return (
    <div className="container login-container">
      <div className="login-card">
        <h2>Nova Senha</h2>
        {error && <div className="alert-error">{error}</div>}
        {user ? (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="password">Nova senha</label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="confirm">Confirmar nova senha</label>
              <input
                id="confirm"
                type="password"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-full" disabled={isLoading}>
              {isLoading ? "Salvando..." : "Salvar senha"}
            </button>
          </form>
        ) : (
          <p>{isLoading ? "Validando o link..." : "Link inválido ou expirado."}</p>
        )}
        <div className="login-footer">
          <p><Link to="/recuperar-senha">Pedir um novo link</Link></p>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
