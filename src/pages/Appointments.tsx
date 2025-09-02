import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DatePicker } from '@/components/DatePicker';
import { useToast } from '@/hooks/use-toast';
import { Plus, Search, Edit, Trash, Calendar, Clock, User, Scissors, List, X } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import CalendarView from '@/components/CalendarView';
import { PaymentMethodSelector } from '@/components/PaymentMethodSelector';
import { formatDateBR, formatDateOnlyBR, isoToDatetimeLocalBR, datetimeLocalToISOBR, getNowDatetimeLocalBR } from '@/lib/dateUtils';
import { formatDate } from '@/utils/formatDate';
import { useAuth } from '@/contexts/AuthContext';

interface Appointment {
  id: string;
  customer_id: string;
  employee_id: string;
  service_id?: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: 'agendado' | 'confirmado' | 'em_andamento' | 'concluido' | 'cancelado';
  payment_method?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
  customers?: { name: string; phone: string };
  employees?: { name: string };
  appointment_services?: AppointmentService[];
}

interface AppointmentService {
  id: string;
  appointment_id: string;
  service_id: string;
  services?: { name: string; price: number; duration_minutes: number };
}

interface Customer {
  id: string;
  name: string;
  phone: string;
}

interface Employee {
  id: string;
  name: string;
}

interface Service {
  id: string;
  name: string;
  price: number;
  duration_minutes: number;
}

const Appointments = () => {
  // Função para formatar horário removendo segundos
  const formatTime = (time: string) => {
    if (!time) return '';
    return time.substring(0, 5); // Remove os segundos (:00)
  };
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [currentView, setCurrentView] = useState<'list' | 'calendar'>('list');
  const { toast } = useToast();
  const { userType, employeeId } = useAuth();

  const [formData, setFormData] = useState({
    customer_id: '',
    employee_id: '',
    service_ids: [] as string[],
    appointment_date: '',
    start_time: '',
    status: 'agendado' as const,
    payment_method: '',
    notes: ''
  });

  const resetForm = () => {
    setFormData({
      customer_id: '',
      employee_id: '',
      service_ids: [],
      appointment_date: '',
      start_time: '',
      status: 'agendado',
      payment_method: '',
      notes: ''
    });
  };

  const fetchAppointments = async () => {
    try {
      let query = supabase
        .from('appointments')
        .select(`
          *,
          customers(name, phone),
          employees(name),
          appointment_services(
            id,
            service_id,
            services(name, price, duration_minutes)
          )
        `);

      // Se não for superadmin, filtrar apenas agendamentos do funcionário logado
      if (userType !== 'superadmin' && employeeId) {
        query = query.eq('employee_id', employeeId);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;
      setAppointments(data || []);
    } catch (error) {
      console.error('Erro ao carregar agendamentos:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os agendamentos",
        variant: "destructive",
      });
    }
  };

  const fetchCustomers = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('name');

      if (error) throw error;
      setCustomers(data || []);
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
    }
  };

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Erro ao carregar funcionários:', error);
    }
  };

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .order('name');

      if (error) throw error;
      setServices(data || []);
    } catch (error) {
      console.error('Erro ao carregar serviços:', error);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([
        fetchAppointments(),
        fetchCustomers(),
        fetchEmployees(),
        fetchServices()
      ]);
      setLoading(false);
    };

    loadData();
  }, []);

  // Definir automaticamente o funcionário para usuários não-superadmin
  useEffect(() => {
    if (userType !== 'superadmin' && employeeId && !formData.employee_id) {
      setFormData(prev => ({ ...prev, employee_id: employeeId }));
    }
  }, [userType, employeeId, formData.employee_id]);

  const checkTimeConflict = async (employeeId: string, date: string, startTime: string, endTime: string, excludeAppointmentId?: string) => {
    try {
      let query = supabase
        .from('appointments')
        .select('id, start_time, end_time')
        .eq('employee_id', employeeId)
        .eq('appointment_date', date)
        .neq('status', 'cancelado');

      if (excludeAppointmentId) {
        query = query.neq('id', excludeAppointmentId);
      }

      const { data: existingAppointments, error } = await query;

      if (error) throw error;

      const newStart = new Date(`${date}T${startTime}`);
      const newEnd = new Date(`${date}T${endTime}`);

      return existingAppointments?.some(apt => {
        const existingStart = new Date(`${date}T${apt.start_time}`);
        const existingEnd = new Date(`${date}T${apt.end_time}`);

        return (
          (newStart >= existingStart && newStart < existingEnd) ||
          (newEnd > existingStart && newEnd <= existingEnd) ||
          (newStart <= existingStart && newEnd >= existingEnd)
        );
      }) || false;
    } catch (error) {
      console.error('Erro ao verificar conflito:', error);
      return false;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.customer_id || !formData.employee_id || formData.service_ids.length === 0 || !formData.appointment_date || !formData.start_time) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }

    try {
      const selectedServices = services.filter(service => formData.service_ids.includes(service.id));
      const totalDuration = selectedServices.reduce((sum, service) => sum + service.duration_minutes, 0);
      
      const startDateTime = new Date(`${formData.appointment_date}T${formData.start_time}`);
      const endDateTime = new Date(startDateTime.getTime() + totalDuration * 60000);
      const endTime = endDateTime.toTimeString().slice(0, 5);

      const hasConflict = await checkTimeConflict(
        formData.employee_id,
        formData.appointment_date,
        formData.start_time,
        endTime,
        editingAppointment?.id
      );

      if (hasConflict) {
        toast({
          title: "Conflito de horário",
          description: "Já existe um agendamento para este funcionário neste horário",
          variant: "destructive",
        });
        return;
      }

      const totalPrice = selectedServices.reduce((sum, service) => sum + service.price, 0);

      const dataToSave = {
        customer_id: formData.customer_id,
        employee_id: formData.employee_id,
        appointment_date: formData.appointment_date,
        start_time: formData.start_time,
        end_time: endTime,
        status: formData.status,
        total_price: totalPrice,
        final_price: totalPrice,
        payment_method: formData.payment_method,
        notes: formData.notes
      };

      if (editingAppointment) {
        const { error } = await supabase
          .from('appointments')
          .update(dataToSave)
          .eq('id', editingAppointment.id);

        if (error) {
          throw error;
        }

        await supabase
          .from('appointment_services')
          .delete()
          .eq('appointment_id', editingAppointment.id);

        for (const serviceId of formData.service_ids) {
          const service = services.find(s => s.id === serviceId);
          if (service) {
            await supabase
              .from('appointment_services')
              .insert({
                appointment_id: editingAppointment.id,
                service_id: serviceId,
                price: service.price,
                duration_minutes: service.duration_minutes
              });
          }
        }

        toast({
          title: "Sucesso",
          description: "Agendamento atualizado com sucesso",
        });
      } else {
        const { data: newAppointment, error } = await supabase
          .from('appointments')
          .insert(dataToSave)
          .select('id')
          .single();

        if (error) {
          throw error;
        }

        for (const serviceId of formData.service_ids) {
          const service = services.find(s => s.id === serviceId);
          if (service) {
            await supabase
              .from('appointment_services')
              .insert({
                appointment_id: newAppointment.id,
                service_id: serviceId,
                price: service.price,
                duration_minutes: service.duration_minutes
              });
          }
        }

        toast({
          title: "Sucesso",
          description: "Agendamento criado com sucesso",
        });
      }

      setIsDialogOpen(false);
      setEditingAppointment(null);
      resetForm();
      fetchAppointments();
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao salvar agendamento",
        variant: "destructive",
      });
    }
  };

  const handleEdit = async (appointment: Appointment) => {
    setEditingAppointment(appointment);
    let date = appointment.appointment_date;
    const time = appointment.start_time;
    
    // Converter data para formato YYYY-MM-DD se necessário
    if (date && !date.match(/^\d{4}-\d{2}-\d{2}$/)) {
      // Se a data está em formato DD/MM/YYYY, converter para YYYY-MM-DD
      const ddmmyyyyRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
      if (ddmmyyyyRegex.test(date)) {
        const [, day, month, year] = date.match(ddmmyyyyRegex);
        date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      }
    }
    
    const serviceIds = appointment.appointment_services?.map(as => as.service_id) || [];
    
    setFormData({
      customer_id: appointment.customer_id,
      employee_id: appointment.employee_id,
      service_ids: serviceIds,
      appointment_date: date,
      start_time: time,
      status: appointment.status,
      payment_method: appointment.payment_method || '',
      notes: appointment.notes || ''
    });
    
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este agendamento?')) return;
    
    try {
      const { error } = await supabase
        .from('appointments')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: "Sucesso",
        description: "Agendamento excluído com sucesso",
      });
      fetchAppointments();
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao excluir agendamento",
        variant: "destructive",
      });
    }
  };

  const filteredAppointments = appointments.filter(appointment => {
    const matchesSearch = appointment.customers?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         appointment.employees?.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || appointment.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'agendado': return 'bg-blue-100 text-blue-800';
      case 'confirmado': return 'bg-green-100 text-green-800';
      case 'em_andamento': return 'bg-yellow-100 text-yellow-800';
      case 'concluido': return 'bg-gray-100 text-gray-800';
      case 'cancelado': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'agendado': return 'Agendado';
      case 'confirmado': return 'Confirmado';
      case 'em_andamento': return 'Em Andamento';
      case 'concluido': return 'Concluído';
      case 'cancelado': return 'Cancelado';
      default: return status;
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">Carregando...</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <h1 className="text-2xl sm:text-3xl font-bold">Agendamentos</h1>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Tabs value={currentView} onValueChange={(value) => setCurrentView(value as 'list' | 'calendar')} className="w-full sm:w-auto">
              <TabsList className="grid w-full grid-cols-2 sm:w-auto">
                <TabsTrigger value="list" className="flex items-center gap-2">
                  <List className="h-4 w-4" />
                  Lista
                </TabsTrigger>
                <TabsTrigger value="calendar" className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Calendário
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => { resetForm(); setEditingAppointment(null); }} className="w-full sm:w-auto">
                  <Plus className="h-4 w-4 mr-2" />
                  Novo Agendamento
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[95vw] max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <DialogTitle>{editingAppointment ? 'Editar Agendamento' : 'Novo Agendamento'}</DialogTitle>
                      <DialogDescription>
                        {editingAppointment ? 'Edite as informações do agendamento.' : 'Crie um novo agendamento para um cliente.'}
                      </DialogDescription>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsDialogOpen(false)}
                      className="h-8 w-8 p-0"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="customer">Cliente *</Label>
                      <Select value={formData.customer_id} onValueChange={(value) => setFormData(prev => ({ ...prev, customer_id: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione um cliente" />
                        </SelectTrigger>
                        <SelectContent>
                          {customers.map((customer) => (
                            <SelectItem key={customer.id} value={customer.id}>
                              {customer.name} - {customer.phone}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="employee">Funcionário *</Label>
                      <Select 
                        value={formData.employee_id} 
                        onValueChange={(value) => setFormData(prev => ({ ...prev, employee_id: value }))}
                        disabled={userType !== 'superadmin'}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione um funcionário" />
                        </SelectTrigger>
                        <SelectContent>
                          {(userType === 'superadmin' ? employees : employees.filter(emp => emp.id === employeeId)).map((employee) => (
                            <SelectItem key={employee.id} value={employee.id}>
                              {employee.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Serviços *</Label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-32 overflow-y-auto border rounded p-2">
                      {services.map((service) => (
                        <label key={service.id} className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={formData.service_ids.includes(service.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData(prev => ({ ...prev, service_ids: [...prev.service_ids, service.id] }));
                              } else {
                                setFormData(prev => ({ ...prev, service_ids: prev.service_ids.filter(id => id !== service.id) }));
                              }
                            }}
                            className="rounded"
                          />
                          <span className="text-sm">{service.name} - R$ {service.price.toFixed(2)}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="date">Data *</Label>
                      <Input
                        id="date"
                        type="date"
                        value={formData.appointment_date}
                        onChange={(e) => setFormData(prev => ({ ...prev, appointment_date: e.target.value }))}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="time">Horário *</Label>
                      <Input
                        id="time"
                        type="time"
                        value={formData.start_time}
                        onChange={(e) => setFormData(prev => ({ ...prev, start_time: e.target.value }))}
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="status">Status</Label>
                      <Select value={formData.status} onValueChange={(value: any) => setFormData(prev => ({ ...prev, status: value }))}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="agendado">Agendado</SelectItem>
                          <SelectItem value="confirmado">Confirmado</SelectItem>
                          <SelectItem value="em_andamento">Em Andamento</SelectItem>
                          <SelectItem value="concluido">Concluído</SelectItem>
                          <SelectItem value="cancelado">Cancelado</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="payment">Método de Pagamento</Label>
                      <PaymentMethodSelector
                        value={formData.payment_method}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, payment_method: value }))}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="notes">Observações</Label>
                    <Textarea
                      id="notes"
                      value={formData.notes}
                      onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Observações adicionais..."
                    />
                  </div>
                  <div className="flex flex-col sm:flex-row justify-end gap-2">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="w-full sm:w-auto">
                      Cancelar
                    </Button>
                    <Button type="submit" className="w-full sm:w-auto">
                      {editingAppointment ? 'Atualizar' : 'Criar'} Agendamento
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {currentView === 'calendar' ? (
          <CalendarView appointments={filteredAppointments} onEditAppointment={handleEdit} />
        ) : (
          <>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                  <Input
                    placeholder="Buscar por cliente ou funcionário..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Filtrar por status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  <SelectItem value="agendado">Agendado</SelectItem>
                  <SelectItem value="confirmado">Confirmado</SelectItem>
                  <SelectItem value="em_andamento">Em Andamento</SelectItem>
                  <SelectItem value="concluido">Concluído</SelectItem>
                  <SelectItem value="cancelado">Cancelado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4">
              {filteredAppointments.length === 0 ? (
                <Card>
                  <CardContent className="flex items-center justify-center h-32">
                    <p className="text-gray-500">Nenhum agendamento encontrado.</p>
                  </CardContent>
                </Card>
              ) : (
                filteredAppointments.map((appointment) => {
                  const appointmentServices = appointment.appointment_services || [];
                  const totalPrice = appointmentServices.reduce((sum, as) => sum + (as.services?.price || 0), 0);
                  
                  return (
                    <Card key={appointment.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                          <div className="flex items-center gap-3">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                              <h3 className="font-semibold text-lg">{appointment.customers?.name}</h3>
                              <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(appointment.status)}`}>
                                {getStatusLabel(appointment.status)}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleEdit(appointment)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => handleDelete(appointment.id)}>
                              <Trash className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-gray-500" />
                            <span>{formatDate(appointment.appointment_date)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-gray-500" />
                            <span>{formatTime(appointment.start_time)} - {formatTime(appointment.end_time)}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-gray-500" />
                            <span>{appointment.employees?.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span>R$ {totalPrice.toFixed(2)}</span>
                          </div>
                        </div>
                        {appointmentServices.length > 0 && (
                          <div className="mt-3">
                            <div className="flex items-center gap-2 mb-2">
                              <Scissors className="h-4 w-4 text-gray-500" />
                              <span className="text-sm font-medium">Serviços:</span>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {appointmentServices.map((as) => (
                                <span key={as.id} className="px-2 py-1 bg-gray-100 rounded text-xs">
                                  {as.services?.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {appointment.notes && (
                          <div className="mt-3 p-2 bg-gray-50 rounded text-sm">
                            <strong>Observações:</strong> {appointment.notes}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Appointments;