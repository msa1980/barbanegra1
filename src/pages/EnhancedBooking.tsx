import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Calendar, Eye, User, Phone, Mail, MapPin, Star, Clock } from 'lucide-react';
import ServiceSelector from '@/components/ServiceSelector';
import InteractiveCalendar from '@/components/InteractiveCalendar';
import AppointmentViewer from '@/components/AppointmentViewer';
import { formatDateBR, formatDateOnlyBR } from '@/lib/dateUtils';

interface Employee {
  id: string;
  name: string;
  specialties?: string[];
  working_hours?: {
    [key: string]: {
      open: string;
      close: string;
      closed: boolean;
    };
  };
}

interface Service {
  id: string;
  name: string;
  price: number;
  duration_minutes: number;
  description?: string;
  category?: string;
}

interface Appointment {
  id: string;
  client_name: string;
  client_phone?: string;
  client_email?: string;
  appointment_date: string;
  appointment_time: string;
  services: Array<{
    id: string;
    name: string;
    price: number;
    duration_minutes: number;
  }>;
  employee_name?: string;
  status: 'confirmed' | 'pending' | 'cancelled' | 'completed';
  notes?: string;
  total_price: number;
  total_duration: number;
}

const EnhancedBooking = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('book');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showClientInfo, setShowClientInfo] = useState(false);
  
  // Estados para dados
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  
  // Estados do formulário
  const [formData, setFormData] = useState({
    client_name: '',
    client_phone: '',
    client_email: '',
    appointment_date: '',
    appointment_time: '',
    service_ids: [] as string[],
    employee_id: '',
    notes: ''
  });

  // Carregar dados iniciais
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      // Carregar funcionários
      const { data: employeesData } = await supabase
        .from('employees')
        .select('id, name, specialties, working_hours')
        .eq('active', true);
      
      if (employeesData) {
        setEmployees(employeesData);
      }

      // Carregar serviços
      const { data: servicesData } = await supabase
        .from('services')
        .select('*')
        .eq('active', true);
      
      if (servicesData) {
        setServices(servicesData);
      }

      // Carregar agendamentos recentes (últimos 30 dias)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      const { data: appointmentsData } = await supabase
        .from('appointments')
        .select(`
          *,
          customers(name, phone, email),
          employees(name),
          services(id, name, price, duration_minutes)
        `)
        .gte('appointment_date', thirtyDaysAgo.toISOString())
        .order('appointment_date', { ascending: false });

      if (appointmentsData) {
        const formattedAppointments: Appointment[] = appointmentsData.map(apt => {
          const appointmentDate = new Date(apt.appointment_date);
          const timeString = appointmentDate.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
          
          return {
            id: apt.id,
            client_name: apt.customers?.name || 'Cliente não encontrado',
            client_phone: apt.customers?.phone,
            client_email: apt.customers?.email,
            appointment_date: apt.appointment_date.split('T')[0],
            appointment_time: timeString,
            services: apt.services ? [apt.services] : [],
            employee_name: apt.employees?.name,
            status: apt.status === 'agendado' ? 'pending' : apt.status === 'confirmado' ? 'confirmed' : apt.status === 'concluido' ? 'completed' : 'cancelled',
            notes: apt.notes,
            total_price: apt.services?.price || 0,
            total_duration: apt.services?.duration_minutes || 0
          };
        });
        setAppointments(formattedAppointments);
      }
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os dados. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleServiceToggle = (serviceId: string) => {
    setFormData(prev => ({
      ...prev,
      service_ids: prev.service_ids.includes(serviceId)
        ? prev.service_ids.filter(id => id !== serviceId)
        : [...prev.service_ids, serviceId]
    }));
  };

  const handleDateSelect = (date: string) => {
    setFormData(prev => ({ ...prev, appointment_date: date }));
  };

  const handleTimeSelect = (time: string) => {
    setFormData(prev => ({ ...prev, appointment_time: time }));
  };

  const handleEmployeeSelect = (employeeId: string) => {
    setFormData(prev => ({ ...prev, employee_id: employeeId }));
  };

  const calculateTotalPrice = () => {
    return formData.service_ids.reduce((total, serviceId) => {
      const service = services.find(s => s.id === serviceId);
      return total + (service?.price || 0);
    }, 0);
  };

  const calculateTotalDuration = () => {
    return formData.service_ids.reduce((total, serviceId) => {
      const service = services.find(s => s.id === serviceId);
      return total + (service?.duration_minutes || 0);
    }, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.service_ids.length === 0) {
      toast({
        title: "Erro",
        description: "Selecione pelo menos um serviço.",
        variant: "destructive"
      });
      return;
    }

    if (!formData.appointment_date || !formData.appointment_time) {
      toast({
        title: "Erro",
        description: "Selecione data e horário para o agendamento.",
        variant: "destructive"
      });
      return;
    }

    if (!formData.employee_id) {
      toast({
        title: "Erro",
        description: "Selecione um profissional para o agendamento.",
        variant: "destructive"
      });
      return;
    }

    setSubmitting(true);
    
    try {
      // Criar ou buscar cliente
      let customerId;
      const { data: existingCustomers } = await supabase
        .from('customers')
        .select('id')
        .eq('phone', formData.client_phone);
      
      const existingCustomer = existingCustomers && existingCustomers.length > 0 ? existingCustomers[0] : null;

      if (existingCustomer) {
        customerId = existingCustomer.id;
        // Atualizar dados do cliente
        await supabase
          .from('customers')
          .update({
            name: formData.client_name,
            email: formData.client_email || null
          })
          .eq('id', customerId);
      } else {
        // Criar novo cliente
        const { data: newCustomer, error: customerError } = await supabase
          .from('customers')
          .insert({
            name: formData.client_name,
            phone: formData.client_phone,
            email: formData.client_email || null
          })
          .select('id')
          .single();

        if (customerError) throw customerError;
        customerId = newCustomer.id;
      }

      // Criar agendamentos (um para cada serviço)
      const appointmentDateTime = `${formData.appointment_date}T${formData.appointment_time}:00`;
      
      for (const serviceId of formData.service_ids) {
        const { error: appointmentError } = await supabase
          .from('appointments')
          .insert({
            customer_id: customerId,
            employee_id: formData.employee_id,
            service_id: serviceId,
            appointment_date: appointmentDateTime,
            status: 'agendado',
            notes: formData.notes || null
          });

        if (appointmentError) throw appointmentError;
      }

      toast({
        title: "Sucesso!",
        description: "Agendamento realizado com sucesso. Entraremos em contato para confirmação.",
      });

      // Limpar formulário
      setFormData({
        client_name: '',
        client_phone: '',
        client_email: '',
        appointment_date: '',
        appointment_time: '',
        service_ids: [],
        employee_id: '',
        notes: ''
      });

      // Recarregar agendamentos
      loadInitialData();
      
      // Mudar para aba de visualização
      setActiveTab('view');
      
    } catch (error) {
      console.error('Erro ao criar agendamento:', error);
      toast({
        title: "Erro",
        description: "Não foi possível realizar o agendamento. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50">
      {/* Header com animação de entrada */}
      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="bg-white shadow-lg border-b"
      >
        <div className="container mx-auto px-4 py-6">
          <div className="text-center">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full mb-4"
            >
              <Sparkles className="w-8 h-8 text-white" />
            </motion.div>
            <motion.h1
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="text-4xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-2"
            >
              Beauty Salon
            </motion.h1>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.6 }}
              className="text-gray-600 text-lg"
            >
              Agende seus serviços de beleza com facilidade
            </motion.p>
          </div>
        </div>
      </motion.div>

      <div className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.8 }}
        >
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-8">
              <TabsTrigger value="book" className="flex items-center gap-2">
                <Calendar className="w-4 h-4" />
                Agendar Horário
              </TabsTrigger>
              <TabsTrigger value="view" className="flex items-center gap-2">
                <Eye className="w-4 h-4" />
                Ver Agendamentos
              </TabsTrigger>
            </TabsList>

            <TabsContent value="book" className="space-y-8">
              <form onSubmit={handleSubmit} className="space-y-8">
                {/* Seleção de Serviços */}
                <ServiceSelector
                  services={services}
                  selectedServices={formData.service_ids}
                  onServiceToggle={handleServiceToggle}
                  loading={loading}
                />

                {/* Calendário e Horários */}
                {formData.service_ids.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                  >
                    <InteractiveCalendar
                      selectedDate={formData.appointment_date}
                      selectedTime={formData.appointment_time}
                      onDateSelect={handleDateSelect}
                      onTimeSelect={handleTimeSelect}
                      employees={employees}
                      selectedEmployee={formData.employee_id}
                      onEmployeeSelect={handleEmployeeSelect}
                      serviceDuration={calculateTotalDuration()}
                      loading={loading}
                    />
                  </motion.div>
                )}

                {/* Dados do Cliente */}
                {formData.appointment_date && formData.appointment_time && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                  >
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-xl flex items-center gap-2">
                          <User className="w-5 h-5" />
                          Seus Dados
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="client_name">Nome Completo *</Label>
                            <Input
                              id="client_name"
                              value={formData.client_name}
                              onChange={(e) => setFormData(prev => ({ ...prev, client_name: e.target.value }))}
                              required
                              placeholder="Seu nome completo"
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="client_phone">Telefone *</Label>
                            <Input
                              id="client_phone"
                              value={formData.client_phone}
                              onChange={(e) => setFormData(prev => ({ ...prev, client_phone: e.target.value }))}
                              required
                              placeholder="(11) 99999-9999"
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="client_email">E-mail</Label>
                          <Input
                            id="client_email"
                            type="email"
                            value={formData.client_email}
                            onChange={(e) => setFormData(prev => ({ ...prev, client_email: e.target.value }))}
                            placeholder="seu@email.com"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="notes">Observações</Label>
                          <Textarea
                            id="notes"
                            value={formData.notes}
                            onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                            placeholder="Alguma observação especial..."
                            rows={3}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                )}

                {/* Resumo e Confirmação */}
                {formData.service_ids.length > 0 && formData.appointment_date && formData.appointment_time && formData.client_name && formData.client_phone && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-gradient-to-r from-green-50 to-blue-50 p-6 rounded-lg border border-green-200"
                  >
                    <h3 className="text-xl font-bold text-gray-900 mb-4">Resumo do Agendamento</h3>
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <div>
                          <h4 className="font-medium text-gray-700">Cliente:</h4>
                          <p className="text-gray-900">{formData.client_name}</p>
                          <p className="text-gray-600 text-sm">{formData.client_phone}</p>
                        </div>
                        <div>
                          <h4 className="font-medium text-gray-700">Data e Horário:</h4>
                          <p className="text-gray-900">{formatDateOnlyBR(formData.appointment_date)}, {formData.appointment_time}</p>
                        </div>
                      </div>
                      <div className="space-y-3">
                        <div>
                          <h4 className="font-medium text-gray-700">Serviços:</h4>
                          {formData.service_ids.map(serviceId => {
                            const service = services.find(s => s.id === serviceId);
                            return service ? (
                              <div key={serviceId} className="flex justify-between text-sm">
                                <span>{service.name}</span>
                                <span className="font-medium">{formatPrice(service.price)}</span>
                              </div>
                            ) : null;
                          })}
                          <div className="border-t pt-2 flex justify-between font-bold">
                            <span>Total:</span>
                            <span className="text-green-600">{formatPrice(calculateTotalPrice())}</span>
                          </div>
                          <p className="text-xs text-gray-500">Duração: {calculateTotalDuration()} minutos</p>
                        </div>
                      </div>
                    </div>
                    
                    <Button 
                      type="submit" 
                      className="w-full mt-6 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-lg py-3"
                      disabled={submitting}
                    >
                      {submitting ? 'Agendando...' : 'Confirmar Agendamento'}
                    </Button>
                  </motion.div>
                )}
              </form>
            </TabsContent>

            <TabsContent value="view">
              <AppointmentViewer
                appointments={appointments}
                loading={loading}
                showClientInfo={showClientInfo}
                onToggleClientInfo={() => setShowClientInfo(!showClientInfo)}
              />
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>

      {/* Footer */}
      <motion.footer
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 1 }}
        className="bg-white border-t mt-16"
      >
        <div className="container mx-auto px-4 py-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center md:text-left">
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Localização
              </h3>
              <p className="text-gray-600 text-sm">Rua das Flores, 123 - Centro</p>
            </div>
            <div className="text-center">
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center justify-center gap-2">
                <Phone className="w-4 h-4" />
                Contato
              </h3>
              <p className="text-gray-600 text-sm">(11) 99999-9999</p>
            </div>
            <div className="text-center md:text-right">
              <h3 className="font-semibold text-gray-900 mb-2 flex items-center justify-center md:justify-end gap-2">
                <Clock className="w-4 h-4" />
                Funcionamento
              </h3>
              <p className="text-gray-600 text-sm">Seg-Sex: 08:00-18:00</p>
              <p className="text-gray-600 text-sm">Sáb: 08:00-16:00</p>
            </div>
          </div>
          <div className="text-center mt-8 pt-8 border-t">
            <div className="flex items-center justify-center gap-2 mb-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star key={star} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
              ))}
              <span className="text-sm text-gray-600 ml-2">4.9/5 (127 avaliações)</span>
            </div>
            <p className="text-gray-500 text-sm">© 2024 Beauty Salon. Todos os direitos reservados.</p>
          </div>
        </div>
      </motion.footer>
    </div>
  );
};

export default EnhancedBooking;