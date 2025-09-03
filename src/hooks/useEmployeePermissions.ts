import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface EmployeePermission {
  id: string;
  employee_id: string;
  permission_name: string;
  granted: boolean;
  created_at: string;
  updated_at: string;
}

interface EmployeePermissions {
  canViewAppointments: boolean;
  canManageAppointments: boolean;
  canManageCustomers: boolean;
  canManageServices: boolean;
  canManageEmployees: boolean;
  canManageFinances: boolean;
  canManageLoyalty: boolean;
  canViewReports: boolean;
  canManageSettings: boolean;
  canDeleteData: boolean;
}

const defaultPermissions: EmployeePermissions = {
  canViewAppointments: false,
  canManageAppointments: false,
  canManageCustomers: false,
  canManageServices: false,
  canManageEmployees: false,
  canManageFinances: false,
  canManageLoyalty: false,
  canViewReports: false,
  canManageSettings: false,
  canDeleteData: false,
};

export const useEmployeePermissions = (employeeId?: string) => {
  const [permissions, setPermissions] = useState<EmployeePermissions>(defaultPermissions);
  const [loading, setLoading] = useState(true);
  const { user, userType } = useAuth();

  useEffect(() => {
    if (!employeeId && !user?.email) {
      setLoading(false);
      return;
    }

    fetchEmployeePermissions();
  }, [employeeId, user?.email]);

  const fetchEmployeePermissions = async () => {
    try {
      setLoading(true);
      
      // Se for superadmin, tem todas as permissões
      if (userType === 'superadmin') {
        const allPermissions: EmployeePermissions = {
          canViewAppointments: true,
          canManageAppointments: true,
          canManageCustomers: true,
          canManageServices: true,
          canManageEmployees: true,
          canManageFinances: true,
          canManageLoyalty: true,
          canViewReports: true,
          canManageSettings: true,
          canDeleteData: true,
        };
        setPermissions(allPermissions);
        return;
      }

      let targetEmployeeId = employeeId;
      
      // Se não foi fornecido employeeId, buscar pelo email do usuário logado
      if (!targetEmployeeId && user?.email) {
        const { data: employee, error: employeeError } = await supabase
          .from('employees')
          .select('id')
          .eq('email', user.email)
          .single();

        if (employeeError || !employee) {
          console.error('Employee not found:', employeeError);
          setPermissions(defaultPermissions);
          return;
        }
        
        targetEmployeeId = employee.id;
      }

      if (!targetEmployeeId) {
        setPermissions(defaultPermissions);
        return;
      }

      // Verificar se a tabela existe primeiro
      const tableExists = await initializePermissions();
      
      if (!tableExists) {
        // Se a tabela não existe, retornar permissões padrão baseadas no tipo de usuário
        const { data: employee } = await supabase
          .from('employees')
          .select('position')
          .eq('id', targetEmployeeId)
          .single();
        
        if (employee?.position === 'superadmin') {
          const allPermissions: EmployeePermissions = {
            canViewAppointments: true,
            canManageAppointments: true,
            canManageCustomers: true,
            canManageServices: true,
            canManageEmployees: true,
            canManageFinances: true,
            canManageLoyalty: true,
            canViewReports: true,
            canManageSettings: true,
            canDeleteData: true,
          };
          setPermissions(allPermissions);
          return;
        }
        
        setPermissions(defaultPermissions);
        return;
      }

      // Buscar permissões específicas do funcionário
      const { data: employeePermissions, error } = await supabase
        .from('employee_permissions')
        .select('permission_name, granted')
        .eq('employee_id', targetEmployeeId);

      if (error) {
        console.error('Error fetching employee permissions:', error);
        // Se não conseguir buscar permissões, usar permissões básicas para funcionários
        const basicPermissions: EmployeePermissions = {
          ...defaultPermissions,
          canViewAppointments: true,
          canManageAppointments: true,
        };
        setPermissions(basicPermissions);
        return;
      }

      // Converter array de permissões para objeto
      const permissionsObj: EmployeePermissions = { ...defaultPermissions };
      
      employeePermissions?.forEach((perm: any) => {
        if (perm.permission_name in permissionsObj) {
          (permissionsObj as any)[perm.permission_name] = perm.granted;
        }
      });

      setPermissions(permissionsObj);
    } catch (error) {
      console.error('Error in fetchEmployeePermissions:', error);
      setPermissions(defaultPermissions);
    } finally {
      setLoading(false);
    }
  };

  const initializePermissions = async () => {
    try {
      // Tentar acessar a tabela para verificar se existe
      const { error: testError } = await supabase
        .from('employee_permissions')
        .select('id')
        .limit(1);
      
      if (testError && testError.code === '42P01') {
        // Tabela não existe, vamos trabalhar sem ela por enquanto
        console.log('Tabela employee_permissions não existe. Sistema funcionará com permissões padrão.');
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Erro ao verificar tabela de permissões:', error);
      return false;
    }
  };

  const updateEmployeePermissions = async (employeeId: string, newPermissions: Partial<EmployeePermissions>) => {
    try {
      // Verificar se a tabela existe primeiro
      const tableExists = await initializePermissions();
      
      if (!tableExists) {
        console.log('Tabela employee_permissions não existe. Permissões não podem ser salvas permanentemente.');
        // Atualizar apenas o estado local
        setPermissions(prev => ({ ...prev, ...newPermissions }));
        return { success: false, message: 'Tabela de permissões não existe' };
      }
      
      const updates = Object.entries(newPermissions).map(([permission, granted]) => ({
        employee_id: employeeId,
        permission_name: permission,
        granted: granted,
      }));

      // Usar upsert para inserir ou atualizar permissões
      const { error } = await supabase
        .from('employee_permissions')
        .upsert(updates, { 
          onConflict: 'employee_id,permission_name',
          ignoreDuplicates: false 
        });

      if (error) {
        console.error('Erro ao atualizar permissões:', error);
        return { success: false, error: error.message };
      }

      // Atualizar estado local se for o funcionário atual
      if (!employeeId || employeeId === targetEmployeeId) {
        setPermissions(prev => ({ ...prev, ...newPermissions }));
      }

      return { success: true, message: 'Permissões atualizadas com sucesso' };
    } catch (error) {
      console.error('Error updating employee permissions:', error);
      return { success: false, error };
    }
  };

  return {
    permissions,
    loading,
    updateEmployeePermissions,
    refreshPermissions: fetchEmployeePermissions,
  };
};

export default useEmployeePermissions;