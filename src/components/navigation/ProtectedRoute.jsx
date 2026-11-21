import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Loading from '../common/Loading';

const ProtectedRoute = ({ children, roles, permissions }) => {
  const { isAuthenticated, loading, ready, hasRole, hasPermission } = useAuth();

  if (!ready || loading) {
    return <Loading text="Loading..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && roles.length > 0) {
    const hasAnyRole = roles.some((role) => hasRole(role));
    if (!hasAnyRole) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  if (permissions && permissions.length > 0) {
    const hasAnyPermission = permissions.some((permission) => hasPermission(permission));
    if (!hasAnyPermission) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
