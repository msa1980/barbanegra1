import { useAuth } from '@/contexts/AuthContext';

export const usePermissions = () => {
  const { userType } = useAuth();

  const permissions = {
    // Apenas superadmin pode acessar todas as funcionalidades administrativas
    canManageEmployees: userType === 'superadmin',
    canManageServices: userType === 'superadmin',
    canManageProducts: userType === 'superadmin',
    canManageCustomers: userType === 'superadmin',
    canManageFinances: userType === 'superadmin',
    canManageSettings: userType === 'superadmin',
    canDeleteData: userType === 'superadmin',
    canViewReports: userType === 'superadmin',
    canManageLoyalty: userType === 'superadmin',
    
    // Tanto admin quanto superadmin podem gerenciar agendamentos
    canManageAppointments: userType === 'admin' || userType === 'superadmin',
    canViewAppointments: userType === 'admin' || userType === 'superadmin',
    canEditAppointments: userType === 'admin' || userType === 'superadmin',
    
    // Verificações de tipo de usuário
    isSuperAdmin: userType === 'superadmin',
    isAdmin: userType === 'admin',
    isEmployee: userType === 'admin' || userType === 'superadmin',
    isCustomer: userType === 'customer',
  };

  return permissions;
};

export default usePermissions;