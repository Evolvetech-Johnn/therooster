import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import StatusScreen from '../common/StatusScreen';
import { getHomePath } from '../../utils/roles';

// Esconde telas; quem protege os dados são as regras de acesso do banco
const ProtectedRoute = ({ children, roles }) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <StatusScreen message="Carregando..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={getHomePath(user)} replace />;
  }

  return children;
};

export default ProtectedRoute;
