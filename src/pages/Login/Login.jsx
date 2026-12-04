import React, { useState } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { isRemote } from '../../services/supabase';
import { getHomePath, isStaff } from '../../utils/roles';
import './Login.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { user, login, logout, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const result = await login(email, password);
    if (result.success) {
      if (isStaff(result.user)) {
        navigate(getHomePath(result.user));
      } else {
        const destination = location.state?.from || '/';
        navigate(destination);
      }
    } else {
      setError(result.message);
    }
  };

  if (user && !isLoading) {
    return (
      <div className="container login-container">
        <div className="login-card">
          <h2>Minha Conta</h2>
          <p>
            Você está conectado como <strong>{user.name}</strong> ({user.email}).
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1.5rem' }}>
            <Link to={isStaff(user) ? getHomePath(user) : '/catalogo'} className="btn btn-primary btn-full">
              {isStaff(user) ? 'Ir para o Painel' : 'Ver Cardápio'}
            </Link>
            <Link to="/meus-pedidos" className="btn btn-secondary btn-full">
              Meus Pedidos
            </Link>
            <button type="button" className="btn btn-secondary btn-full" onClick={logout}>
              Sair
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container login-container">
      <div className="login-card">
        <h2>Entrar na Conta</h2>
        {error && <div className="alert-error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="exemplo@email.com"
              required
            />
          </div>
          <div className="form-group">
            <label>Senha</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Sua senha"
              required
            />
          </div>
          <button type="submit" className="btn btn-primary btn-full" disabled={isLoading}>
            {isLoading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
        <div className="login-footer">
            {isRemote && <p><Link to="/recuperar-senha">Esqueci minha senha</Link></p>}
            <p>Não tem conta? <Link to="/cadastro" state={location.state}>Cadastre-se</Link></p>
            {/* Credenciais de teste: visíveis apenas no ambiente de desenvolvimento */}
            {import.meta.env.DEV && !isRemote && (
              <>
                <p className="hint">Admin: admin@rooster.com / Rooster@2026</p>
                <p className="hint">Cliente: cliente@rooster.com / Rooster@2026</p>
              </>
            )}
        </div>
      </div>
    </div>
  );
};

export default Login;
