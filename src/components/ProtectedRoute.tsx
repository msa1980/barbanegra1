import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { usePermissions } from '@/hooks/usePermissions';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, AlertTriangle } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission?: keyof ReturnType<typeof usePermissions>;
  fallbackPath?: string;
  showAccessDenied?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredPermission,
  fallbackPath = '/dashboard',
  showAccessDenied = true,
}) => {
  const { user, userType, loading } = useAuth();
  const permissions = usePermissions();

  // Aguardar carregamento da autenticação
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span>Verificando permissões...</span>
        </div>
      </div>
    );
  }

  // Se não há usuário logado, redirecionar para login
  if (!user) {
    return <Navigate to="/admin-login" replace />;
  }

  // Se é um cliente tentando acessar área administrativa
  if (userType === 'customer') {
    return <Navigate to="/public-login" replace />;
  }

  // Se uma permissão específica é requerida
  if (requiredPermission && !permissions[requiredPermission]) {
    if (showAccessDenied) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full">
            <Alert className="border-red-200 bg-red-50">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800">
                <div className="font-semibold mb-2">Acesso Negado</div>
                <p className="text-sm mb-4">
                  Você não tem permissão para acessar esta funcionalidade. 
                  Apenas o administrador principal pode realizar esta ação.
                </p>
                <div className="flex items-center gap-2 text-xs text-red-600">
                  <Shield className="h-3 w-3" />
                  <span>Seu nível de acesso: {userType === 'admin' ? 'Funcionário' : 'Desconhecido'}</span>
                </div>
              </AlertDescription>
            </Alert>
            <div className="mt-4 text-center">
              <button
                onClick={() => window.history.back()}
                className="text-sm text-blue-600 hover:text-blue-800 underline"
              >
                Voltar à página anterior
              </button>
            </div>
          </div>
        </div>
      );
    }
    return <Navigate to={fallbackPath} replace />;
  }

  // Se chegou até aqui, o usuário tem permissão
  return <>{children}</>;
};

export default ProtectedRoute;