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
import { Plus, Search, Edit, Trash, Calendar, Clock, User, Scissors, List } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import CalendarView from '@/components/CalendarView';
import { PaymentMethodSelector } from '@/components/PaymentMethodSelector';
import { formatDateBR, isoToDatetimeLocalBR, datetimeLocalToISOBR, getNowDatetimeLocalBR } from '@/lib/dateUtils';

interface Appointment {
  id: string;
  customer_id: string;
  employee_id: string;
  service_id: string;
  appointment_date: string;
  status: 'agendado' | 'confirmado' | 'em_andamento' | 'concluido' | 'cancelado';
  notes?: string;
  created_at: string;
  updated_at: string;
  customers?: { name: string; phone: string };
  employees?: { name: string };
  services?: { name: string; price: number; duration_minutes: number };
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
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [formData, setFormData] = useState({
    customer_id: '',
    employee_id: '',
    service_ids: [] as string[],
    appointment_date: '',
    appointment_time: '',
    status: 'agendado' as 'agendado' | 'confirmado' | 'concluido' | 'cancelado' | 'em_andamento',
    payment_method: 'dinheiro' as string,
    notes: ''
  });
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('list');
  const [showTimePicker, setShowTimePicker] = useState(false);

  // Fechar seletor de horário ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (showTimePicker && !target.closest('.time-picker-container')) {
        setShowTimePicker(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showTimePicker]);
  const { toast } = useToast();

  useEffect(() => {
    fetchAppointments();
    fetchCustomers();
    fetchEmployees();
    fetchServices();
  }, []);

  const fetchAppointments = async () => {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select(`
          *,
          customers(name, phone),
          employees(name),
          services(name, price, duration_minutes)
        `)
        .order('appointment_date', { ascending: true });

      if (error) throw error;
      setAppointments(data || []);
    } catch (error) {
      console.error('Erro detalhado:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar agendamentos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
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

  const checkTimeConflict = async (employeeId: string, appointmentDate: string, startTime: string, endTime: string, excludeId?: string) => {
    const { data: existingAppointments, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('employee_id', employeeId)
      .eq('appointment_date', appointmentDate)
      .neq('status', 'cancelado');

    if (error) {
      console.error('Erro ao verificar conflitos:', error);
      return false;
    }

    if (!existingAppointments) return false;

    // Converter horários para minutos para facilitar comparação
    const [newStartHour, newStartMin] = startTime.split(':').map(Number);
    const [newEndHour, newEndMin] = endTime.split(':').map(Number);
    const newStartMinutes = newStartHour * 60 + newStartMin;
    const newEndMinutes = newEndHour * 60 + newEndMin;
    
    for (const appointment of existingAppointments) {
      if (excludeId && appointment.id === excludeId) continue;
      
      const [existingStartHour, existingStartMin] = appointment.start_time.split(':').map(Number);
      const [existingEndHour, existingEndMin] = appointment.end_time.split(':').map(Number);
      const existingStartMinutes = existingStartHour * 60 + existingStartMin;
      const existingEndMinutes = existingEndHour * 60 + existingEndMin;
      
      // Verificar se há sobreposição de horários
      if ((newStartMinutes < existingEndMinutes && newEndMinutes > existingStartMinutes)) {
        return true;
      }
    }
    
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.customer_id || !formData.employee_id || formData.service_ids.length === 0 || !formData.appointment_date || !formData.appointment_time) {
      toast({
        title: "Erro",
        description: "Preencha todos os campos obrigatórios e selecione pelo menos um serviço",
        variant: "destructive",
      });
      return;
    }

    // Combinar data e hora
    const appointmentDateTime = `${formData.appointment_date}T${formData.appointment_time}:00`;
    const appointmentDateISO = new Date(appointmentDateTime).toISOString();

    // Calcular duração do serviço para end_time
    const selectedService = services.find(s => s.id === formData.service_ids[0]);
    const serviceDuration = selectedService?.duration_minutes || 60; // Default 60 minutos
    
    // Calcular end_time baseado no start_time + duração do serviço
    const startTime = formData.appointment_time;
    const [hours, minutes] = startTime.split(':').map(Number);
    const endTimeMinutes = hours * 60 + minutes + serviceDuration;
    const endHours = Math.floor(endTimeMinutes / 60);
    const endMins = endTimeMinutes % 60;
    const endTime = `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;

    // Verificar conflito de horário
    const hasConflict = await checkTimeConflict(
      formData.employee_id,
      formData.appointment_date,
      startTime,
      endTime,
      editingAppointment?.id
    );

    if (hasConflict) {
      toast({
        title: "Conflito de horário",
        description: "Já existe um agendamento próximo a este horário para o funcionário selecionado",
        variant: "destructive",
      });
      return;
    }

    try {
      // Calcular preço total
      const totalPrice = selectedService?.price || 0;
      
      const dataToSave = {
        customer_id: formData.customer_id,
        employee_id: formData.employee_id,
        appointment_date: formData.appointment_date, // Apenas a data (YYYY-MM-DD)
        start_time: startTime, // Apenas o horário (HH:MM)
        end_time: endTime, // Horário de fim calculado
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
          console.error('Erro ao atualizar agendamento:', error);
          throw error;
        }

        // Atualizar serviços do agendamento
        // Primeiro, remover serviços existentes
        await supabase
          .from('appointment_services')
          .delete()
          .eq('appointment_id', editingAppointment.id);

        // Inserir novos serviços
        for (const serviceId of formData.service_ids) {
          const service = services.find(s => s.id === serviceId);
          if (service) {
            await supabase
              .from('appointment_services')
              .insert({
                appointment_id: editingAppointment.id,
                service_id: serviceId,
                price: service.price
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
          console.error('Erro ao criar agendamento:', error);
          throw error;
        }

        // Inserir serviços do agendamento
        for (const serviceId of formData.service_ids) {
          const service = services.find(s => s.id === serviceId);
          if (service) {
            const { error: serviceError } = await supabase
              .from('appointment_services')
              .insert({
                appointment_id: newAppointment.id,
                service_id: serviceId,
                price: service.price
              });
            
            if (serviceError) {
              console.error('Erro ao inserir serviço do agendamento:', serviceError);
            }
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

  const handleEdit = (appointment: Appointment) => {
    setEditingAppointment(appointment);
    const dateTime = new Date(appointment.appointment_date);
    const date = dateTime.toISOString().split('T')[0];
    const time = dateTime.toTimeString().slice(0, 5);
    
    setFormData({
      customer_id: appointment.customer_id,
      employee_id: appointment.employee_id,
      service_ids: [appointment.service_id], // Por enquanto, mantém compatibilidade
      appointment_date: date,
      appointment_time: time,
      status: appointment.status,
      payment_method: 'dinheiro', // Valor padrão para agendamentos existentes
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

  const resetForm = () => {
    setFormData({
      customer_id: '',
      employee_id: '',
      service_ids: [],
      appointment_date: '',
      appointment_time: '',
      status: 'agendado',
      payment_method: 'dinheiro',
      notes: ''
    });
  };

  const filteredAppointments = appointments.filter(appointment => {
    const searchLower = searchTerm.toLowerCase();
    return (
      appointment.customers?.name.toLowerCase().includes(searchLower) ||
      appointment.employees?.name.toLowerCase().includes(searchLower) ||
      appointment.services?.name.toLowerCase().includes(searchLower)
    );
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

  const formatDate = (dateString: string) => {
    return formatDateBR(dateString);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const handleDateSelect = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    const timeStr = date.toTimeString().slice(0, 5);
    setFormData(prev => ({ 
      ...prev, 
      appointment_date: dateStr,
      appointment_time: timeStr
    }));
    setIsDialogOpen(true);
  };

  const handleAppointmentClick = (appointment: Appointment) => {
    handleEdit(appointment);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p>Carregando agendamentos...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 sm:space-y-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Agendamentos</h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">Gerencie os agendamentos do seu salão</p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2">
            <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as 'calendar' | 'list')} className="w-full sm:w-auto">
              <TabsList className="grid w-full grid-cols-2 sm:w-auto">
                <TabsTrigger value="calendar" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
                  <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
                  Calendário
                </TabsTrigger>
                <TabsTrigger value="list" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm">
                  <List className="w-3 h-3 sm:w-4 sm:h-4" />
                  Lista
                </TabsTrigger>
              </TabsList>
            </Tabs>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={() => { resetForm(); setEditingAppointment(null); }} className="w-full sm:w-auto h-11 sm:h-10 text-sm">
                  <Plus className="w-4 h-4 mr-2" />
                  <span className="hidden sm:inline">Novo Agendamento</span>
                  <span className="sm:hidden">Novo</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="w-[95vw] max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader className="pb-4 sm:pb-6">
                  <DialogTitle className="text-lg sm:text-xl">
                    {editingAppointment ? 'Editar Agendamento' : 'Novo Agendamento'}
                  </DialogTitle>
                  <DialogDescription className="text-sm sm:text-base">
                    {editingAppointment ? 'Atualize as informações do agendamento.' : 'Preencha as informações para criar um novo agendamento.'}
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6 p-1">
                  <div className="space-y-2">
                    <Label htmlFor="customer" className="text-sm sm:text-base font-medium">Cliente *</Label>
                    <Select value={formData.customer_id} onValueChange={(value) => setFormData(prev => ({ ...prev, customer_id: value }))}>
                      <SelectTrigger className="h-11 sm:h-10 text-base sm:text-sm">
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
                    <Label htmlFor="employee" className="text-sm sm:text-base font-medium">Funcionário *</Label>
                    <Select value={formData.employee_id} onValueChange={(value) => setFormData(prev => ({ ...prev, employee_id: value }))}>
                      <SelectTrigger className="h-11 sm:h-10 text-base sm:text-sm">
                        <SelectValue placeholder="Selecione um funcionário" />
                      </SelectTrigger>
                      <SelectContent>
                        {employees.map((employee) => (
                          <SelectItem key={employee.id} value={employee.id}>
                            {employee.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="services" className="text-sm sm:text-base font-medium">Serviços *</Label>
                    <div className="grid grid-cols-1 gap-2 max-h-32 sm:max-h-40 overflow-y-auto border rounded-md p-2 sm:p-3 bg-gray-50">
                      {services.map((service) => (
                        <div key={service.id} className="flex items-center space-x-3 p-2 hover:bg-white rounded transition-colors">
                          <input
                            type="checkbox"
                            id={`service-${service.id}`}
                            checked={formData.service_ids.includes(service.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setFormData(prev => ({
                                  ...prev,
                                  service_ids: [...prev.service_ids, service.id]
                                }));
                              } else {
                                setFormData(prev => ({
                                  ...prev,
                                  service_ids: prev.service_ids.filter(id => id !== service.id)
                                }));
                              }
                            }}
                            className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary"
                          />
                          <label htmlFor={`service-${service.id}`} className="text-sm cursor-pointer flex-1 font-medium">
                            <span className="block">{service.name}</span>
                            <span className="text-xs text-gray-500">{formatPrice(service.price)} • {service.duration_minutes}min</span>
                          </label>
                        </div>
                      ))}
                    </div>
                    {formData.service_ids.length === 0 && (
                      <p className="text-sm text-red-500 mt-1">Selecione pelo menos um serviço</p>
                    )}
                    {formData.service_ids.length > 0 && (
                      <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-md">
                        <div className="flex justify-between items-center">
                          <span className="text-sm font-medium text-blue-800">Total dos Serviços:</span>
                          <span className="text-lg font-bold text-blue-900">
                            {formatPrice(
                              formData.service_ids.reduce((total, serviceId) => {
                                const service = services.find(s => s.id === serviceId);
                                return total + (service?.price || 0);
                              }, 0)
                            )}
                          </span>
                        </div>
                        <div className="text-xs text-blue-600 mt-1">
                          Duração total: {formData.service_ids.reduce((total, serviceId) => {
                            const service = services.find(s => s.id === serviceId);
                            return total + (service?.duration_minutes || 0);
                          }, 0)} minutos
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="date" className="text-sm sm:text-base font-medium">Data *</Label>
                      <DatePicker
                        value={formData.appointment_date ? new Date(formData.appointment_date + 'T00:00:00') : undefined}
                        onChange={(date) => {
                          if (date) {
                            const isoDate = date.toISOString().split('T')[0];
                            setFormData(prev => ({ ...prev, appointment_date: isoDate }));
                          } else {
                            setFormData(prev => ({ ...prev, appointment_date: '' }));
                          }
                        }}
                        placeholder="Selecionar data"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="time" className="text-sm sm:text-base font-medium">Hora *</Label>
                      <div className="relative time-picker-container">
                        <Button
                          type="button"
                          variant="outline"
                          className="w-full justify-start text-left font-normal h-11 sm:h-10 text-base sm:text-sm"
                          onClick={() => setShowTimePicker(!showTimePicker)}
                        >
                          <Clock className="mr-2 h-4 w-4" />
                          {formData.appointment_time || "Selecionar horário"}
                        </Button>
                        {showTimePicker && (
                          <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg max-h-48 overflow-y-auto">
                            {Array.from({ length: 40 }, (_, i) => {
                              const hour = Math.floor(i / 4) + 8;
                              const minute = (i % 4) * 15;
                              const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
                              
                              if (hour >= 18) return null;
                              
                              return (
                                <button
                                  key={timeString}
                                  type="button"
                                  className="w-full px-3 py-2 text-left hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
                                  onClick={() => {
                                    setFormData(prev => ({ ...prev, appointment_time: timeString }));
                                    setShowTimePicker(false);
                                  }}
                                >
                                  {timeString}
                                </button>
                              );
                            }).filter(Boolean)}
                          </div>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-gray-500 mt-1">Horário: 08:00 às 18:00</p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="status" className="text-sm sm:text-base font-medium">Status</Label>
                    <Select value={formData.status} onValueChange={(value: any) => setFormData(prev => ({ ...prev, status: value }))}>
                      <SelectTrigger className="h-11 sm:h-10 text-base sm:text-sm">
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
                    <Label htmlFor="payment_method" className="text-sm sm:text-base font-medium">Forma de Pagamento</Label>
                    <PaymentMethodSelector 
                      value={formData.payment_method} 
                      onValueChange={(value: string) => setFormData(prev => ({ ...prev, payment_method: value }))}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes" className="text-sm sm:text-base font-medium">Observações</Label>
                    <Textarea
                      id="notes"
                      placeholder="Observações sobre o agendamento..."
                      value={formData.notes}
                      onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                      rows={3}
                      className="resize-none text-base sm:text-sm min-h-[88px] sm:min-h-[72px]"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 sm:gap-2 pt-4 sm:pt-6">
                    <Button type="submit" className="w-full sm:flex-1 h-12 sm:h-10 text-base sm:text-sm">
                      {editingAppointment ? 'Atualizar' : 'Criar'} Agendamento
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full sm:w-auto h-12 sm:h-10 text-base sm:text-sm"
                      onClick={() => {
                        setIsDialogOpen(false);
                        setEditingAppointment(null);
                        resetForm();
                      }}
                    >
                      Cancelar
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
        {viewMode === 'calendar' ? (
          <CalendarView 
            appointments={appointments}
            onDateSelect={handleDateSelect}
            onAppointmentClick={handleAppointmentClick}
          />
        ) : (
          <>
            <div className="mb-4 sm:mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Buscar por cliente, funcionário ou serviço..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 h-12 sm:h-10 text-base sm:text-sm"
                />
              </div>
            </div>
            
            <div className="grid gap-3 sm:gap-4">
              {filteredAppointments.length === 0 ? (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-8 sm:py-12 px-4">
                    <Calendar className="w-10 h-10 sm:w-12 sm:h-12 text-muted-foreground mb-3 sm:mb-4" />
                    <h3 className="text-base sm:text-lg font-semibold mb-2">Nenhum agendamento encontrado</h3>
                    <p className="text-sm sm:text-base text-muted-foreground text-center">
                      {searchTerm ? 'Tente ajustar sua busca.' : 'Comece criando seu primeiro agendamento.'}
                    </p>
                  </CardContent>
                </Card>
              ) : (
                filteredAppointments.map((appointment) => (
                  <Card key={appointment.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="p-4 sm:p-6">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 sm:gap-0">
                        <div className="flex-1">
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 mb-3">
                            <div className="flex items-center gap-2">
                              <User className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              <span className="font-semibold text-base sm:text-sm">{appointment.customers?.name}</span>
                              <span className="text-sm text-muted-foreground hidden sm:inline">({appointment.customers?.phone})</span>
                            </div>
                            <span className={`px-2 py-1 rounded-full text-xs font-medium self-start ${getStatusColor(appointment.status)}`}>
                              {appointment.status.charAt(0).toUpperCase() + appointment.status.slice(1).replace('_', ' ')}
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-1 gap-3 sm:gap-2 text-sm">
                            <div className="flex items-center gap-2">
                              <Scissors className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              <span className="break-words">{appointment.services?.name}</span>
                              <span className="text-muted-foreground flex-shrink-0">({appointment.services?.duration_minutes}min)</span>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <User className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              <span>{appointment.employees?.name}</span>
                            </div>
                            
                            <div className="flex items-center gap-2">
                              <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                              <span>{formatDate(appointment.appointment_date)}</span>
                            </div>
                            
                            <div className="sm:hidden flex items-center gap-2">
                              <span className="text-sm text-muted-foreground">Tel:</span>
                              <span className="text-sm">{appointment.customers?.phone}</span>
                            </div>
                          </div>
                          
                          <div className="mt-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
                            <span className="font-semibold text-lg sm:text-base">
                              {formatPrice(appointment.services?.price || 0)}
                            </span>
                            
                            {appointment.notes && (
                              <p className="text-sm text-muted-foreground italic max-w-full sm:max-w-md truncate">
                                {appointment.notes}
                              </p>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex gap-2 justify-end sm:ml-4">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-9 w-9 sm:h-8 sm:w-8 p-0"
                            onClick={() => handleEdit(appointment)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-9 w-9 sm:h-8 sm:w-8 p-0 text-red-600 hover:text-red-700"
                            onClick={() => handleDelete(appointment.id)}
                          >
                            <Trash className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Appointments;