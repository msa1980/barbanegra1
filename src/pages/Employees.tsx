import { useState, useEffect } from "react";
import { Plus, Edit, Trash2, User, Mail, Phone, Briefcase, Shield, Key, Settings } from "lucide-react";
import { hashPassword } from '@/utils/setupPassword';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { formatDateOnlyBR } from "@/lib/dateUtils";
import ProtectedButton from "@/components/ProtectedButton";
import { Switch } from "@/components/ui/switch";
import { useEmployeePermissions } from "@/hooks/useEmployeePermissions";
import TestEmployeePassword from "@/components/TestEmployeePassword";
import DebugLogin from "@/components/DebugLogin";
import SimpleLoginTest from "@/components/SimpleLoginTest";

interface Employee {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  position?: string;
  specialties: string[];
  hire_date?: string;
  created_at: string;
  password?: string;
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

const Employees = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [isPermissionsDialogOpen, setIsPermissionsDialogOpen] = useState(false);
  const [selectedEmployeeForPermissions, setSelectedEmployeeForPermissions] = useState<Employee | null>(null);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [selectedEmployeeForPassword, setSelectedEmployeeForPassword] = useState<Employee | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [employeePermissions, setEmployeePermissions] = useState<EmployeePermissions>({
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
  });
  const { updateEmployeePermissions } = useEmployeePermissions();

  // Função de hash importada do utils

  // Função para alterar senha do funcionário
  const handleChangePassword = async () => {
    if (!selectedEmployeeForPassword) return;
    
    if (newPassword !== confirmPassword) {
      toast({
        title: "Erro",
        description: "As senhas não coincidem.",
        variant: "destructive",
      });
      return;
    }
    
    if (newPassword.length < 4) {
      toast({
        title: "Erro",
        description: "A senha deve ter pelo menos 4 caracteres.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const hashedPassword = hashPassword(newPassword);
      
      const { error } = await supabase
        .from('employees')
        .update({ password: hashedPassword })
        .eq('id', selectedEmployeeForPassword.id);
      
      if (error) throw error;
      
      toast({
        title: "Sucesso",
        description: "Senha alterada com sucesso!",
      });
      
      setIsPasswordDialogOpen(false);
      setNewPassword('');
      setConfirmPassword('');
      setSelectedEmployeeForPassword(null);
      
      // Recarregar lista de funcionários
      fetchEmployees();
    } catch (error) {
      console.error('Erro ao alterar senha:', error);
      toast({
        title: "Erro",
        description: "Erro ao alterar senha. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  // Função para abrir diálogo de alteração de senha
  const openPasswordDialog = (employee: Employee) => {
    setSelectedEmployeeForPassword(employee);
    setNewPassword('');
    setConfirmPassword('');
    setIsPasswordDialogOpen(true);
  };

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    position: "",
    specialties: "",
    hire_date: ""
  });
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchEmployees();
  }, []);

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os funcionários.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validação básica
    if (!formData.name.trim()) {
      toast({
        description: "O nome do funcionário é obrigatório.",
        variant: "destructive",
      });
      return;
    }
    
    try {
      const employeeData = {
        name: formData.name.trim(),
        email: formData.email.trim() || null,
        phone: formData.phone.trim() || null,
        position: formData.position.trim() || null,
        specialties: formData.specialties ? formData.specialties.split(',').map(s => s.trim()).filter(s => s.length > 0) : [],
        hire_date: formData.hire_date || null
      };

      console.log('Dados do funcionário a serem salvos:', employeeData);

      if (editingEmployee) {
        console.log('Atualizando funcionário:', editingEmployee.id);
        const { data, error } = await supabase
          .from('employees')
          .update(employeeData)
          .eq('id', editingEmployee.id)
          .select();
        
        if (error) {
          console.error('Erro ao atualizar funcionário:', error);
          throw error;
        }
        
        console.log('Funcionário atualizado com sucesso:', data);
        toast({
          title: "Sucesso",
          description: "Funcionário atualizado com sucesso!",
        });
      } else {
        console.log('Criando novo funcionário');
        const { data, error } = await supabase
          .from('employees')
          .insert([employeeData])
          .select();
        
        if (error) {
          console.error('Erro ao criar funcionário:', error);
          throw error;
        }
        
        console.log('Funcionário criado com sucesso:', data);
        toast({
          title: "Sucesso",
          description: "Funcionário cadastrado com sucesso!",
        });
      }
      
      setIsDialogOpen(false);
      setEditingEmployee(null);
      setFormData({ name: "", email: "", phone: "", position: "", specialties: "", hire_date: "" });
      fetchEmployees();
    } catch (error: any) {
      console.error('Error saving employee:', error);
      
      let errorMessage = "Não foi possível salvar o funcionário.";
      
      if (error?.message) {
        errorMessage += ` Detalhes: ${error.message}`;
      }
      
      if (error?.details) {
        errorMessage += ` (${error.details})`;
      }
      
      toast({
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const handleEdit = (employee: Employee) => {
    setEditingEmployee(employee);
    setFormData({
      name: employee.name,
      email: employee.email || "",
      phone: employee.phone || "",
      position: employee.position || "",
      specialties: employee.specialties.join(', '),
      hire_date: employee.hire_date || ""
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este funcionário?')) return;
    
    try {
      const { error } = await supabase
        .from('employees')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      toast({
        title: "Sucesso",
        description: "Funcionário excluído com sucesso!",
      });
      
      fetchEmployees();
    } catch (error) {
      console.error('Error deleting employee:', error);
      toast({
        title: "Erro",
        description: "Não foi possível excluir o funcionário.",
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({ name: "", email: "", phone: "", position: "", specialties: "", hire_date: "" });
    setEditingEmployee(null);
  };

  const handlePermissionsClick = async (employee: Employee) => {
    setSelectedEmployeeForPermissions(employee);
    
    // Buscar permissões atuais do funcionário
    try {
      const { data, error } = await supabase
        .from('employee_permissions')
        .select('permission_name, granted')
        .eq('employee_id', employee.id);

      if (error) {
        console.error('Error fetching permissions:', error);
        // Se não conseguir buscar, usar permissões padrão
        setEmployeePermissions({
          canViewAppointments: true,
          canManageAppointments: true,
          canManageCustomers: false,
          canManageServices: false,
          canManageEmployees: false,
          canManageFinances: false,
          canManageLoyalty: false,
          canViewReports: false,
          canManageSettings: false,
          canDeleteData: false,
        });
      } else {
        // Converter array de permissões para objeto
        const permissions: EmployeePermissions = {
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
        
        data?.forEach((perm: any) => {
          if (perm.permission_name in permissions) {
            (permissions as any)[perm.permission_name] = perm.granted;
          }
        });
        
        setEmployeePermissions(permissions);
      }
    } catch (error) {
      console.error('Error in handlePermissionsClick:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar as permissões do funcionário.",
        variant: "destructive",
      });
    }
    
    setIsPermissionsDialogOpen(true);
  };

  const handleSavePermissions = async () => {
    if (!selectedEmployeeForPermissions) return;
    
    try {
      const result = await updateEmployeePermissions(
        selectedEmployeeForPermissions.id,
        employeePermissions
      );
      
      if (result.success) {
        toast({
          title: "Sucesso",
          description: result.message || "Permissões atualizadas com sucesso!",
        });
      } else {
        toast({
          title: "Aviso",
          description: result.message || "Permissões atualizadas apenas localmente. Tabela de permissões não encontrada.",
          variant: "default",
        });
      }
      
      setIsPermissionsDialogOpen(false);
      setSelectedEmployeeForPermissions(null);
    } catch (error) {
      console.error('Error saving permissions:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar as permissões.",
        variant: "destructive",
      });
    }
  };

  const permissionLabels = {
    canViewAppointments: "Visualizar Agendamentos",
    canManageAppointments: "Gerenciar Agendamentos",
    canManageCustomers: "Gerenciar Clientes",
    canManageServices: "Gerenciar Serviços",
    canManageEmployees: "Gerenciar Funcionários",
    canManageFinances: "Gerenciar Financeiro",
    canManageLoyalty: "Gerenciar Fidelidade",
    canViewReports: "Visualizar Relatórios",
    canManageSettings: "Gerenciar Configurações",
    canDeleteData: "Excluir Dados",
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        {/* Componente de teste para verificar coluna password */}
        <TestEmployeePassword />
        <DebugLogin />
        <SimpleLoginTest />
        
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4 sm:mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Funcionários</h1>
            <p className="text-sm sm:text-base text-gray-600 mt-1">Gerencie a equipe do seu salão</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={resetForm} className="w-full sm:w-auto">
                <Plus className="h-4 w-4 mr-2" />
                Novo Funcionário
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[95vw] max-w-[425px] mx-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingEmployee ? 'Editar Funcionário' : 'Novo Funcionário'}
                </DialogTitle>
                <DialogDescription>
                  {editingEmployee ? 'Edite as informações do funcionário.' : 'Adicione um novo funcionário à equipe.'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit}>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
                    <Label htmlFor="name" className="text-left sm:text-right font-medium">
                      Nome
                    </Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="col-span-1 sm:col-span-3 h-12 sm:h-10 text-base sm:text-sm"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
                    <Label htmlFor="email" className="text-left sm:text-right font-medium">
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="col-span-1 sm:col-span-3 h-12 sm:h-10 text-base sm:text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
                    <Label htmlFor="phone" className="text-left sm:text-right font-medium">
                      Telefone
                    </Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '');
                        let formattedValue = '';
                        if (value.length > 0) {
                          if (value.length <= 2) {
                            formattedValue = `(${value}`;
                          } else if (value.length <= 7) {
                            formattedValue = `(${value.slice(0, 2)}) ${value.slice(2)}`;
                          } else {
                            formattedValue = `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7, 11)}`;
                          }
                        }
                        setFormData({ ...formData, phone: formattedValue });
                      }}
                      className="col-span-1 sm:col-span-3 h-12 sm:h-10 text-base sm:text-sm"
                      placeholder="(00) 00000-0000"
                      maxLength={15}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
                    <Label htmlFor="position" className="text-left sm:text-right font-medium">
                      Cargo
                    </Label>
                    <Input
                      id="position"
                      value={formData.position}
                      onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                      className="col-span-1 sm:col-span-3 h-12 sm:h-10 text-base sm:text-sm"
                      placeholder="Ex: Cabeleireira, Manicure"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
                    <Label htmlFor="specialties" className="text-left sm:text-right font-medium">
                      Especialidades
                    </Label>
                    <Input
                      id="specialties"
                      value={formData.specialties}
                      onChange={(e) => setFormData({ ...formData, specialties: e.target.value })}
                      className="col-span-1 sm:col-span-3 h-12 sm:h-10 text-base sm:text-sm"
                      placeholder="Separadas por vírgula"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 items-start sm:items-center gap-2 sm:gap-4">
                    <Label htmlFor="hire_date" className="text-left sm:text-right font-medium">
                      Data de Contratação
                    </Label>
                    <Input
                      id="hire_date"
                      type="date"
                      value={formData.hire_date || ''}
                      onChange={(e) => setFormData({ ...formData, hire_date: e.target.value })}
                      className="col-span-1 sm:col-span-3 h-12 sm:h-10 text-base sm:text-sm"
                    />
                  </div>
                </div>
                <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
                  <Button type="submit" className="w-full sm:w-auto">
                    {editingEmployee ? 'Atualizar' : 'Cadastrar'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-sm sm:text-base text-gray-500">Carregando funcionários...</div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {employees.map((employee) => (
              <Card key={employee.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 sm:gap-0">
                    <div className="flex-1">
                      <CardTitle className="text-lg font-semibold text-gray-900 mb-1 break-words">
                        {employee.name}
                      </CardTitle>
                      {employee.position && (
                        <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 mb-2">
                          <Briefcase className="h-3 w-3 mr-1" />
                          {employee.position}
                        </div>
                      )}
                    </div>
                    <div className="flex space-x-1 justify-end sm:justify-start">
                      <ProtectedButton
                        requiredPermission="canManageEmployees"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(employee)}
                        className="h-9 w-9 sm:h-8 sm:w-8 p-0"
                        tooltipMessage="Apenas o administrador principal pode editar funcionários"
                      >
                        <Edit className="h-4 w-4" />
                      </ProtectedButton>
                      <ProtectedButton
                        requiredPermission="canManageEmployees"
                        variant="ghost"
                        size="sm"
                        onClick={() => handlePermissionsClick(employee)}
                        className="h-9 w-9 sm:h-8 sm:w-8 p-0"
                        tooltipMessage="Gerenciar permissões do funcionário"
                      >
                        <Settings className="h-4 w-4" />
                      </ProtectedButton>
                      <ProtectedButton
                        requiredPermission="canManageEmployees"
                        variant="ghost"
                        size="sm"
                        onClick={() => openPasswordDialog(employee)}
                        className="h-9 w-9 sm:h-8 sm:w-8 p-0"
                        tooltipMessage="Alterar senha do funcionário"
                      >
                        <Key className="h-4 w-4" />
                      </ProtectedButton>
                      <ProtectedButton
                        requiredPermission="canDeleteData"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(employee.id)}
                        className="h-9 w-9 sm:h-8 sm:w-8 p-0"
                        tooltipMessage="Apenas o administrador principal pode deletar funcionários"
                      >
                        <Trash2 className="h-4 w-4" />
                      </ProtectedButton>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {employee.email && (
                      <div className="flex items-center text-gray-600">
                        <Mail className="h-4 w-4 mr-2 flex-shrink-0" />
                        <span className="text-sm break-words">{employee.email}</span>
                      </div>
                    )}
                    {employee.phone && (
                      <div className="flex items-center text-gray-600">
                        <Phone className="h-4 w-4 mr-2 flex-shrink-0" />
                        <span className="text-sm">{employee.phone}</span>
                      </div>
                    )}
                    {employee.specialties && employee.specialties.length > 0 && (
                      <div className="mt-3">
                        <div className="flex flex-wrap gap-1">
                          {employee.specialties.map((specialty, index) => (
                            <Badge key={index} variant="secondary" className="text-xs">
                              {specialty}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {employee.hire_date && (
                      <div className="text-xs text-gray-500 mt-2">
                        Contratado em: {formatDateOnlyBR(employee.hire_date)}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {!loading && employees.length === 0 && (
          <div className="text-center py-8 sm:py-12 px-4">
            <User className="h-10 w-10 sm:h-12 sm:w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-base sm:text-lg font-medium text-gray-900 mb-2">Nenhum funcionário cadastrado</h3>
            <p className="text-sm sm:text-base text-gray-500 mb-4">Comece adicionando os funcionários da sua equipe.</p>
            <Button onClick={() => setIsDialogOpen(true)} className="w-full sm:w-auto">
              <Plus className="h-4 w-4 mr-2" />
              Adicionar Primeiro Funcionário
            </Button>
          </div>
        )}
      </div>

      {/* Modal de Permissões */}
      <Dialog open={isPermissionsDialogOpen} onOpenChange={setIsPermissionsDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Permissões - {selectedEmployeeForPermissions?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Configure quais módulos e funcionalidades este funcionário pode acessar.
            </p>
            
            <div className="grid gap-4">
              {Object.entries(permissionLabels).map(([key, label]) => (
                <div key={key} className="flex items-center justify-between space-x-2">
                  <Label htmlFor={key} className="text-sm font-medium">
                    {label}
                  </Label>
                  <Switch
                    id={key}
                    checked={employeePermissions[key as keyof EmployeePermissions]}
                    onCheckedChange={(checked) => {
                      setEmployeePermissions(prev => ({
                        ...prev,
                        [key]: checked
                      }));
                    }}
                  />
                </div>
              ))}
            </div>
            
            <div className="flex justify-end space-x-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsPermissionsDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button onClick={handleSavePermissions}>
                Salvar Permissões
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Alteração de Senha */}
      <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              Alterar Senha - {selectedEmployeeForPassword?.name}
            </DialogTitle>
            <DialogDescription>
              Digite a nova senha para o funcionário.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="newPassword">Nova Senha</Label>
              <Input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Digite a nova senha"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Confirmar Senha</Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirme a nova senha"
              />
            </div>
            
            <div className="flex justify-end space-x-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsPasswordDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button onClick={handleChangePassword}>
                Alterar Senha
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default Employees;