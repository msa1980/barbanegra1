import { useAuth } from '@/contexts/AuthContext';
import { useEmployeePermissions } from './useEmployeePermissions';

export const usePermissions = () => {
  const { userType } = useAuth();
  const { permissions: employeePermissions, loading } = useEmployeePermissions();

  // Se for superadmin, tem todas as permissões
  if (userType === 'superadmin') {
    const permissions = {
      canManageEmployees: true,
      canManageServices: true,
      canManageProducts: true,
      canManageCustomers: true,
      canManageFinances: true,
      canManageSettings: true,
      canDeleteData: true,
      canViewReports: true,
      canManageLoyalty: true,
      canManageAppointments: true,
      canViewAppointments: true,
      canEditAppointments: true,
      
      // Verificações de tipo de usuário
      isSuperAdmin: true,
      isAdmin: false,
      isEmployee: true,
      isCustomer: false,
    };
    return permissions;
  }

  // Para funcionários (admin), usar permissões específicas da tabela employee_permissions
  if (userType === 'admin') {
    const permissions = {
      canManageEmployees: employeePermissions.canManageEmployees,
      canManageServices: employeePermissions.canManageServices,
      canManageProducts: employeePermissions.canManageServices, // Produtos são parte dos serviços
      canManageCustomers: employeePermissions.canManageCustomers,
      canManageFinances: employeePermissions.canManageFinances,
      canManageSettings: employeePermissions.canManageSettings,
      canDeleteData: employeePermissions.canDeleteData,
      canViewReports: employeePermissions.canViewReports,
      canManageLoyalty: employeePermissions.canManageLoyalty,
      canManageAppointments: employeePermissions.canManageAppointments,
      canViewAppointments: employeePermissions.canViewAppointments,
      canEditAppointments: employeePermissions.canManageAppointments, // Mesmo que gerenciar
      
      // Verificações de tipo de usuário
      isSuperAdmin: false,
      isAdmin: true,
      isEmployee: true,
      isCustomer: false,
    };
    return permissions;
  }

  // Para clientes, sem permissões administrativas
  const permissions = {
    canManageEmployees: false,
    canManageServices: false,
    canManageProducts: false,
    canManageCustomers: false,
    canManageFinances: false,
    canManageSettings: false,
    canDeleteData: false,
    canViewReports: false,
    canManageLoyalty: false,
    canManageAppointments: false,
    canViewAppointments: false,
    canEditAppointments: false,
    
    // Verificações de tipo de usuário
    isSuperAdmin: false,
    isAdmin: false,
    isEmployee: false,
    isCustomer: userType === 'customer',
  };

  return permissions;
};

export default usePermissions;