import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Calendar, Clock, User, Phone, Mail, Scissors, MapPin, Star } from 'lucide-react';
import { formatDateBR, formatDateOnlyBR, datetimeLocalToISOBR, getNowDatetimeLocalBR } from '@/lib/dateUtils';

interface Employee {
  id: string;
  name: string;
  specialties?: string[];
  schedule?: {
    [key: string]: { open: string; close: string; closed: boolean };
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

interface SalonConfig {
  name: string;
  address: string;
  phone: string;
  email: string;
  opening_hours: {
    [key: string]: { open: string; close: string; closed: boolean };
  };
}

const PublicBooking = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [salonConfig, setSalonConfig] = useState<SalonConfig>({
    name: 'Barba Negra',
    address: 'Rua das Flores, 123 - Centro',
    phone: '(11) 99999-9999',
    email: 'contato@barbanegra.com',
    opening_hours: {
      segunda: { open: '08:00', close: '18:00', closed: false },
      terca: { open: '08:00', close: '18:00', closed: false },
      quarta: { open: '08:00', close: '18:00', closed: false },
      quinta: { open: '08:00', close: '18:00', closed: false },
      sexta: { open: '08:00', close: '18:00', closed: false },
      sabado: { open: '08:00', close: '16:00', closed: false },
      domingo: { open: '08:00', close: '16:00', closed: true }
    }
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [availableTimeSlots, setAvailableTimeSlots] = useState<string[]>([]);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    employee_id: '',
    service_ids: [] as string[],
    appointment_date: '',
    appointment_time: '',
    notes: ''
  });
  const { toast } = useToast();

  // Atualizar horários disponíveis quando funcionário ou data mudarem
  useEffect(() => {
    const updateAvailableSlots = async () => {
      if (formData.employee_id && formData.appointment_date) {
        const slots = await getAvailableTimeSlots(formData.employee_id, formData.appointment_date);
        setAvailableTimeSlots(slots);
      } else {
        setAvailableTimeSlots([]);
      }
    };
    
    updateAvailableSlots();
  }, [formData.employee_id, formData.appointment_date, employees]);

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

  useEffect(() => {
    fetchSalonConfig();
    fetchEmployees();
    fetchServices();
  }, []);

  const fetchEmployees = async () => {
    try {
      const { data, error } = await supabase
        .from('employees')
        .select('id, name, specialties, schedule')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
      console.error('Erro ao buscar funcionários:', error);
    }
  };

  const fetchSalonConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('salon_config')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Erro ao carregar configurações do salão:', error);
        return;
      }

      if (data) {
        setSalonConfig({
          name: data.name || 'Barba Negra',
          address: data.address || 'Rua das Flores, 123 - Centro',
          phone: data.phone || '(11) 99999-9999',
          email: data.email || 'contato@barbanegra.com',
          opening_hours: data.opening_hours ? {
            segunda: data.opening_hours.monday || { open: '08:00', close: '18:00', closed: false },
            terca: data.opening_hours.tuesday || { open: '08:00', close: '18:00', closed: false },
            quarta: data.opening_hours.wednesday || { open: '08:00', close: '18:00', closed: false },
            quinta: data.opening_hours.thursday || { open: '08:00', close: '18:00', closed: false },
            sexta: data.opening_hours.friday || { open: '08:00', close: '18:00', closed: false },
            sabado: data.opening_hours.saturday || { open: '08:00', close: '16:00', closed: false },
            domingo: data.opening_hours.sunday || { open: '08:00', close: '16:00', closed: true }
          } : {
            segunda: { open: '08:00', close: '18:00', closed: false },
            terca: { open: '08:00', close: '18:00', closed: false },
            quarta: { open: '08:00', close: '18:00', closed: false },
            quinta: { open: '08:00', close: '18:00', closed: false },
            sexta: { open: '08:00', close: '18:00', closed: false },
            sabado: { open: '08:00', close: '16:00', closed: false },
            domingo: { open: '08:00', close: '16:00', closed: true }
          }
        });
      }
    } catch (error) {
      console.error('Erro ao carregar configurações do salão:', error);
    }
  };

  const fetchServices = async () => {
    try {
      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      setServices(data || []);
      setLoading(false);
    } catch (error) {
      console.error('Erro ao buscar serviços:', error);
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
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

  const getDayOfWeek = (date: string) => {
    const days = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
    const dayIndex = new Date(date).getDay();
    return days[dayIndex];
  };

  const getAvailableTimeSlots = async (employeeId: string, date: string) => {
    if (!employeeId || !date) return [];

    const employee = employees.find(emp => emp.id === employeeId);
    if (!employee || !employee.schedule) return [];

    const dayOfWeek = getDayOfWeek(date);
    const workingHours = employee.schedule[dayOfWeek];
    
    if (!workingHours || workingHours.closed) return [];

    // Buscar agendamentos existentes para o funcionário na data selecionada
    const { data: existingAppointments } = await supabase
      .from('appointments')
      .select('appointment_date')
      .eq('employee_id', employeeId)
      .gte('appointment_date', `${date}T00:00:00`)
      .lt('appointment_date', `${date}T23:59:59`)
      .neq('status', 'cancelado');

    const bookedTimes = existingAppointments?.map(apt => {
      const time = new Date(apt.appointment_date).toLocaleTimeString('pt-BR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
      return time;
    }) || [];

    // Usar horários selecionados se disponíveis, senão usar sistema antigo
    const slots = [];
    
    if (workingHours.selectedTimes && workingHours.selectedTimes.length > 0) {
      // Usar horários selecionados pelo funcionário
      workingHours.selectedTimes.forEach(timeString => {
        // Verificar se o horário não está ocupado
        if (!bookedTimes.includes(timeString)) {
          slots.push(timeString);
        }
      });
    } else {
      // Fallback para sistema antigo (intervalos de 15 minutos)
      const [openHour, openMinute] = workingHours.open.split(':').map(Number);
      const [closeHour, closeMinute] = workingHours.close.split(':').map(Number);
      
      const openTime = openHour * 60 + openMinute;
      const closeTime = closeHour * 60 + closeMinute;
      
      for (let time = openTime; time < closeTime; time += 15) {
        const hour = Math.floor(time / 60);
        const minute = time % 60;
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        
        // Verificar se o horário não está ocupado
        if (!bookedTimes.includes(timeString)) {
          slots.push(timeString);
        }
      }
    }
    
    return slots;
  };

  const generateTimeSlots = () => {
    // Se não há funcionário selecionado, retorna horários padrão
    if (!formData.employee_id || !formData.appointment_date) {
      const slots = [];
      for (let hour = 8; hour < 18; hour++) {
        for (let minute = 0; minute < 60; minute += 15) {
          const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
          slots.push(timeString);
        }
      }
      return slots;
    }
    
    // Esta função será chamada de forma assíncrona
    return [];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validações apenas no momento do submit
    if (!formData.name || !formData.phone || !formData.employee_id || 
        formData.service_ids.length === 0 || !formData.appointment_date || !formData.appointment_time) {
      
      // Mensagens específicas para cada campo
      if (formData.service_ids.length === 0) {
        toast({
          description: "Selecione pelo menos um serviço",
          variant: "destructive",
        });
        return;
      }
      
      if (!formData.appointment_date || !formData.appointment_time) {
        toast({
          description: "Escolha uma data e horário para o agendamento",
          variant: "destructive",
        });
        return;
      }
      
      toast({
        description: "Por favor, preencha todos os campos obrigatórios",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);

    try {
      // Criar ou encontrar cliente
      let customerId;
      
      // Verificar se cliente já existe pelo telefone
      const { data: existingCustomers } = await supabase
        .from('customers')
        .select('id')
        .eq('phone', formData.phone);
      
      const existingCustomer = existingCustomers && existingCustomers.length > 0 ? existingCustomers[0] : null;

      if (existingCustomer) {
        customerId = existingCustomer.id;
        
        // Atualizar dados do cliente
        await supabase
          .from('customers')
          .update({
            name: formData.name,
            email: formData.email || null
          })
          .eq('id', customerId);
      } else {
        // Criar novo cliente
        const { data: newCustomer, error: customerError } = await supabase
          .from('customers')
          .insert({
            name: formData.name,
            phone: formData.phone,
            email: formData.email || null
          })
          .select('id')
          .single();

        if (customerError) throw customerError;
        customerId = newCustomer.id;
      }

      // Criar agendamentos para cada serviço
      const appointmentDateTime = datetimeLocalToISOBR(`${formData.appointment_date}T${formData.appointment_time}`);
      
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
        description: "Seu agendamento foi realizado com sucesso. Entraremos em contato para confirmação.",
      });

      // Limpar formulário
      setFormData({
        name: '',
        phone: '',
        email: '',
        employee_id: '',
        service_ids: [],
        appointment_date: '',
        appointment_time: '',
        notes: ''
      });

    } catch (error) {
      console.error('Erro ao criar agendamento:', error);
      toast({
        description: "Erro ao realizar agendamento. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500 mx-auto mb-4"></div>
          <p className="text-gray-300">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black">
      {/* Header */}
      <div className="bg-black/90 shadow-2xl border-b border-amber-500/30">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-full flex items-center justify-center border-2 border-amber-400">
              <Scissors className="w-6 h-6 text-black" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent">{salonConfig.name}</h1>
              <p className="text-gray-300">Agende seu horário online</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Formulário */}
          <div className="lg:col-span-2">
            <Card className="bg-gray-900/80 backdrop-blur-sm border border-amber-500/30 shadow-2xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-amber-400">
                  <Calendar className="w-5 h-5" />
                  Agendar Horário
                </CardTitle>
                <CardDescription className="text-gray-300">
                  Preencha os dados abaixo para agendar seu horário
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Dados Pessoais */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-amber-400 flex items-center gap-2">
                      <User className="w-5 h-5" />
                      Seus Dados
                    </h3>
                    
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name" className="text-gray-300">Nome Completo *</Label>
                        <Input
                          id="name"
                          type="text"
                          placeholder="Seu nome completo"
                          value={formData.name}
                          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                          required
                          className="bg-gray-800 border-amber-500/30 text-gray-300 placeholder-gray-500"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="phone" className="text-gray-300">Telefone *</Label>
                        <Input
                          id="phone"
                          type="tel"
                          placeholder="(00) 00000-0000"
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
                            setFormData(prev => ({ ...prev, phone: formattedValue }));
                          }}
                          maxLength={15}
                          required
                          className="bg-gray-800 border-amber-500/30 text-gray-300 placeholder-gray-500"
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-gray-300">E-mail</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="seu@email.com"
                        value={formData.email}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        className="bg-gray-800 border-amber-500/30 text-gray-300 placeholder-gray-500"
                      />
                    </div>
                  </div>

                  {/* Seleção de Funcionário */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-amber-400">Profissional</h3>
                    <div className="space-y-2">
                      <Label htmlFor="employee" className="text-gray-300">Escolha o profissional *</Label>
                      <Select value={formData.employee_id} onValueChange={(value) => setFormData(prev => ({ ...prev, employee_id: value }))}>
                        <SelectTrigger className="bg-gray-800 border-amber-500/30 text-gray-300">
                          <SelectValue placeholder="Selecione um profissional" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-800 border-amber-500/30">
                          {employees.map((employee) => (
                            <SelectItem key={employee.id} value={employee.id} className="text-gray-300 hover:bg-amber-500/20">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 bg-gradient-to-br from-amber-500 to-yellow-600 rounded-full flex items-center justify-center text-black text-xs font-semibold">
                                  {employee.name.split(' ').map(n => n[0]).join('')}
                                </div>
                                {employee.name}
                                {employee.specialties && employee.specialties.length > 0 && (
                                  <span className="text-xs text-gray-400">• {employee.specialties.join(', ')}</span>
                                )}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Seleção de Serviços */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-amber-400 flex items-center gap-2">
                      <Scissors className="w-5 h-5" />
                      Serviços
                    </h3>
                    <div className="grid gap-3 max-h-60 overflow-y-auto border border-amber-500/30 rounded-lg p-4 bg-gray-800/50">
                      {services.map((service) => (
                        <div key={service.id} className="flex items-center space-x-3 p-3 hover:bg-gray-700/50 rounded-lg transition-colors border border-transparent hover:border-amber-500/50">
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
                            className="w-4 h-4 text-amber-500 border-gray-600 rounded focus:ring-amber-500 bg-gray-700"
                          />
                          <label htmlFor={`service-${service.id}`} className="cursor-pointer flex-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <span className="font-medium text-gray-200">{service.name}</span>
                                {service.description && (
                                  <p className="text-sm text-gray-400 mt-1">{service.description}</p>
                                )}
                              </div>
                              <div className="text-right ml-4">
                                <span className="font-semibold text-amber-400">{formatPrice(service.price)}</span>
                                <p className="text-xs text-gray-400">{service.duration_minutes}min</p>
                              </div>
                            </div>
                          </label>
                        </div>
                      ))}
                    </div>

                  </div>

                  {/* Data e Hora */}
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-amber-400 flex items-center gap-2">
                      <Clock className="w-5 h-5" />
                      Data e Horário
                    </h3>
                    
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="date" className="text-gray-300">Data *</Label>
                        <Input
                          id="date"
                          type="date"
                          value={formData.appointment_date}
                          onChange={(e) => setFormData(prev => ({ ...prev, appointment_date: e.target.value }))}
                          min={new Date().toISOString().split('T')[0]}
                          required
                          className="bg-gray-800 border-amber-500/30 text-gray-300 placeholder-gray-500"
                        />
                      </div>
                      
                      <div className="space-y-2 time-picker-container">
                        <Label htmlFor="time" className="text-gray-300">Horário *</Label>
                        <div className="relative">
                          <Button
                            type="button"
                            variant="outline"
                            className="w-full justify-start text-left font-normal bg-gray-800 border-amber-500/30 text-gray-300 hover:bg-amber-500/20"
                            onClick={() => setShowTimePicker(!showTimePicker)}
                          >
                            <Clock className="mr-2 h-4 w-4" />
                            {formData.appointment_time || "Selecione o horário"}
                          </Button>
                          {showTimePicker && (
                            <div className="absolute z-10 mt-1 w-full bg-gray-800 border border-amber-500/30 rounded-md shadow-2xl max-h-60 overflow-y-auto">
                              {formData.employee_id && formData.appointment_date ? (
                                availableTimeSlots.length > 0 ? (
                                  availableTimeSlots.map((timeString) => (
                                    <button
                                      key={timeString}
                                      type="button"
                                      className="w-full px-3 py-2 text-left hover:bg-amber-500/20 focus:bg-amber-500/20 focus:outline-none text-gray-300"
                                      onClick={() => {
                                        setFormData(prev => ({ ...prev, appointment_time: timeString }));
                                        setShowTimePicker(false);
                                      }}
                                    >
                                      {timeString}
                                    </button>
                                  ))
                                ) : (
                                  <div className="px-3 py-4 text-center text-gray-400">
                                    <Clock className="w-6 h-6 mx-auto mb-2 opacity-50" />
                                    <p className="text-sm">Nenhum horário disponível</p>
                                    <p className="text-xs">para este profissional nesta data</p>
                                  </div>
                                )
                              ) : (
                                <div className="px-3 py-4 text-center text-gray-400">
                                  <User className="w-6 h-6 mx-auto mb-2 opacity-50" />
                                  <p className="text-sm">Selecione um profissional</p>
                                  <p className="text-xs">e uma data primeiro</p>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        <p className="text-xs text-gray-400">
                          {formData.employee_id && formData.appointment_date ? (
                            (() => {
                              const employee = employees.find(emp => emp.id === formData.employee_id);
                              const dayOfWeek = getDayOfWeek(formData.appointment_date);
                              const workingHours = employee?.schedule?.[dayOfWeek];
                              
                              if (workingHours?.closed) {
                                return `Profissional não trabalha neste dia`;
                              }
                              
                              return `Horário do profissional: ${workingHours?.open || '09:00'} às ${workingHours?.close || '18:00'}`;
                            })()
                          ) : (
                            `Horário de funcionamento: ${salonConfig.opening_hours.segunda?.open || '08:00'} às ${salonConfig.opening_hours.segunda?.close || '18:00'}`
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Observações */}
                  <div className="space-y-2">
                    <Label htmlFor="notes" className="text-gray-300">Observações</Label>
                    <Textarea
                      id="notes"
                      placeholder="Alguma observação especial sobre o agendamento..."
                      value={formData.notes}
                      onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                      rows={3}
                      className="resize-none bg-gray-800 border-amber-500/30 text-gray-300 placeholder-gray-500"
                    />
                  </div>

                  <Button 
                    type="submit" 
                    className="w-full bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-600 hover:to-yellow-700 text-black font-bold"
                    disabled={submitting}
                  >
                    {submitting ? 'Agendando...' : 'Agendar Horário'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Resumo */}
          <div className="space-y-6">
            {/* Resumo do Agendamento */}
            {(formData.service_ids.length > 0 || formData.appointment_date || formData.appointment_time) && (
                          <Card className="bg-gray-900/80 backdrop-blur-sm border border-amber-500/30 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-lg text-amber-400">Resumo do Agendamento</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                  {formData.service_ids.length > 0 && (
                    <div>
                      <h4 className="font-medium text-gray-200 mb-2">Serviços Selecionados:</h4>
                      <div className="space-y-2">
                        {formData.service_ids.map(serviceId => {
                          const service = services.find(s => s.id === serviceId);
                          return service ? (
                            <div key={serviceId} className="flex justify-between text-sm">
                              <span>{service.name}</span>
                              <span className="font-medium text-gray-300">{formatPrice(service.price)}</span>
                            </div>
                          ) : null;
                        })}
                        <div className="border-t border-amber-500/30 pt-2 flex justify-between font-semibold">
                          <span>Total:</span>
                          <span className="text-amber-400">{formatPrice(calculateTotalPrice())}</span>
                        </div>
                        <div className="text-xs text-gray-400">
                          Duração estimada: {calculateTotalDuration()} minutos
                        </div>
                      </div>
                    </div>
                  )}
                  
                  {(formData.appointment_date || formData.appointment_time) && (
                    <div>
                                        <h4 className="font-medium text-gray-200">Data e Horário:</h4>
                  <p className="text-sm text-gray-300">
                        {formData.appointment_date && formData.appointment_time 
                          ? `${formatDateOnlyBR(formData.appointment_date)}, ${formData.appointment_time}`
                          : formData.appointment_date 
                            ? formatDateOnlyBR(formData.appointment_date)
                            : formData.appointment_time || 'Não selecionado'
                        }
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Informações do Salão */}
            <Card className="bg-gray-900/80 backdrop-blur-sm border border-amber-500/30 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-amber-400">
                  <MapPin className="w-5 h-5" />
                  Nosso Salão
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-amber-400 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-200">Endereço:</p>
                    <p className="text-sm text-gray-300">{salonConfig.address}</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-amber-400 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-200">Telefone:</p>
                    <p className="text-sm text-gray-300">{salonConfig.phone}</p>
                  </div>
                </div>
                
                <div className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-amber-400 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-gray-200">Horário de Funcionamento:</p>
                    <p className="text-sm text-gray-300">Segunda a Sexta: {salonConfig.opening_hours.segunda?.open || '08:00'} - {salonConfig.opening_hours.segunda?.close || '18:00'}</p>
                    <p className="text-sm text-gray-300">Sábado: {salonConfig.opening_hours.sabado?.open || '08:00'} - {salonConfig.sabado?.close || '16:00'}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Avaliações */}
            <Card className="bg-gray-900/80 backdrop-blur-sm border border-amber-500/30 shadow-2xl">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-amber-400">
                  <Star className="w-5 h-5" />
                  Avaliações
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 mb-3">
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <span className="text-sm font-medium">4.9/5</span>
                                          <span className="text-sm text-gray-400">(127 avaliações)</span>
                </div>
                <p className="text-sm text-gray-300">
                  "Excelente atendimento e profissionais qualificados. Sempre saio satisfeito!"
                </p>
                <p className="text-xs text-gray-400 mt-2">- João M.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicBooking;