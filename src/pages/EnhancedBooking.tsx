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
import { Sparkles, Calendar, Eye, User, Phone, Mail, MapPin, Star, Clock, LogOut, Search, Crown, Scissors } from 'lucide-react';
import ServiceSelector from '@/components/ServiceSelector';
import InteractiveCalendar from '@/components/InteractiveCalendar';
import AppointmentViewer from '@/components/AppointmentViewer';

import { formatDateBR, formatDateOnlyBR, datetimeLocalToISOBR, getNowDatetimeLocalBR } from '@/lib/dateUtils';
import { formatDate } from '@/utils/formatDate';
import { filterEmployeesByServices } from '@/utils/serviceSpecialtyMapping';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface Employee {
  id: string;
  name: string;
  specialties?: string[];
  schedule?: {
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
  duration_minutes?: number;
  duration?: number;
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
  status: 'agendado' | 'confirmado' | 'em_andamento' | 'concluido' | 'cancelado' | 'nao_compareceu';
  notes?: string;
  total_price: number;
  total_duration: number;
}

interface Customer {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  created_at?: string;
}

interface SalonConfig {
  name: string;
  address: string;
  phone: string;
  email: string;
  logoUrl?: string;
  welcomeImageUrl?: string;
  requireConfirmation?: boolean;
  opening_hours: {
    [key: string]: { open: string; close: string; closed: boolean };
  };
}

interface Rating {
  id: string;
  rating: number;
  comment?: string;
  customerName: string;
  customerEmail: string;
  createdAt: string;
}

const EnhancedBooking = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const [activeTab, setActiveTab] = useState('book');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showClientInfo, setShowClientInfo] = useState(false);

  
  // Estados para dados
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [filteredEmployees, setFilteredEmployees] = useState<Employee[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  
  // Estados para busca de clientes
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<Customer[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [salonConfig, setSalonConfig] = useState<SalonConfig>({
    name: 'Beauty Salon',
    address: 'Rua das Flores, 123 - Centro',
    phone: '(11) 99999-9999',
    email: 'contato@salao.com',
    logoUrl: '',
    welcomeImageUrl: '',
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

  // Estados para sistema de avaliações
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [userRating, setUserRating] = useState(0);
  const [userComment, setUserComment] = useState('');
  const [showRatingForm, setShowRatingForm] = useState(false);
  const [hasUserRated, setHasUserRated] = useState(false);
  const [averageRating, setAverageRating] = useState(4.9);
  const [totalRatings, setTotalRatings] = useState(127);

  // Carregar dados iniciais
  useEffect(() => {
    loadInitialData();
    fetchSalonConfig();
    loadRatings();
  }, [user]); // Recarregar quando o usuário mudar

  // Verificar se usuário já avaliou
  useEffect(() => {
    checkUserRating();
  }, [user]);

  // Filtrar funcionários baseado nos serviços selecionados
  useEffect(() => {
    const selectedServices = services.filter(service => formData.service_ids.includes(service.id));
    const filtered = filterEmployeesByServices(employees, selectedServices);
    setFilteredEmployees(filtered);
    
    // Se o funcionário selecionado não está mais na lista filtrada, limpar a seleção
    if (formData.employee_id && !filtered.some(emp => emp.id === formData.employee_id)) {
      setFormData(prev => ({ ...prev, employee_id: '' }));
    }
    
    // Seleção automática: se apenas um profissional está disponível e nenhum está selecionado
    if (filtered.length === 1 && !formData.employee_id && formData.service_ids.length > 0) {
      setFormData(prev => ({ ...prev, employee_id: filtered[0].id }));
    }
  }, [employees, services, formData.service_ids, formData.employee_id]);

  // Carregar avaliações do localStorage
  const loadRatings = () => {
    try {
      const savedRatings = localStorage.getItem('salon_ratings');
      if (savedRatings) {
        const ratingsData = JSON.parse(savedRatings);
        setRatings(ratingsData);
        calculateAverageRating(ratingsData);
      }
    } catch (error) {
      console.error('Erro ao carregar avaliações:', error);
    }
  };

  // Verificar se usuário já avaliou
  const checkUserRating = () => {
    if (!user?.email) return;
    
    const savedRatings = localStorage.getItem('salon_ratings');
    if (savedRatings) {
      const ratingsData = JSON.parse(savedRatings);
      const userHasRated = ratingsData.some((rating: Rating) => rating.customerEmail === user.email);
      setHasUserRated(userHasRated);
    }
  };

  // Calcular média das avaliações
  const calculateAverageRating = (ratingsData: Rating[]) => {
    if (ratingsData.length === 0) return;
    
    const sum = ratingsData.reduce((acc, rating) => acc + rating.rating, 0);
    const average = sum / ratingsData.length;
    setAverageRating(Number(average.toFixed(1)));
    setTotalRatings(ratingsData.length);
  };

  // Submeter nova avaliação
  const submitRating = () => {
    if (!user?.email || !userRating || hasUserRated) {
      toast({
        title: "Erro",
        description: "Você precisa estar logado e não pode avaliar mais de uma vez.",
        variant: "destructive"
      });
      return;
    }

    const newRating: Rating = {
      id: Date.now().toString(),
      rating: userRating,
      comment: userComment.trim() || undefined,
      customerName: user.user_metadata?.full_name || user.email?.split('@')[0] || 'Usuário',
      customerEmail: user.email,
      createdAt: new Date().toISOString()
    };

    const updatedRatings = [...ratings, newRating];
    setRatings(updatedRatings);
    localStorage.setItem('salon_ratings', JSON.stringify(updatedRatings));
    
    calculateAverageRating(updatedRatings);
    setHasUserRated(true);
    setShowRatingForm(false);
    setUserRating(0);
    setUserComment('');

    toast({
      title: "Avaliação enviada!",
      description: "Obrigado pelo seu feedback."
    });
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
        // Priorizar horários de agendamento se configurados, senão usar horários gerais
        const openingHours = (data.opening_hours as any) || {};
        const hoursToUse = (openingHours.booking_hours_configured && openingHours.booking_hours) 
          ? openingHours.booking_hours 
          : openingHours;
        
        setSalonConfig({
          name: data.name || 'Beauty Salon',
          address: data.address || 'Rua das Flores, 123 - Centro',
          phone: data.phone || '(11) 99999-9999',
          email: data.email || 'contato@salao.com',
          logoUrl: data.logo_url || '',
          welcomeImageUrl: data.welcome_image_url || '',
          requireConfirmation: data.require_confirmation ?? false,
          opening_hours: hoursToUse ? {
            segunda: hoursToUse.segunda || { open: '08:00', close: '18:00', closed: false },
            terca: hoursToUse.terca || { open: '08:00', close: '18:00', closed: false },
            quarta: hoursToUse.quarta || { open: '08:00', close: '18:00', closed: false },
            quinta: hoursToUse.quinta || { open: '08:00', close: '18:00', closed: false },
            sexta: hoursToUse.sexta || { open: '08:00', close: '18:00', closed: false },
            sabado: hoursToUse.sabado || { open: '08:00', close: '16:00', closed: false },
            domingo: hoursToUse.domingo || { open: '08:00', close: '16:00', closed: true }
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
      console.error('Erro ao buscar configurações do salão:', error);
    }
  };

  const loadInitialData = async () => {
    setLoading(true);
    
    try {
      // Carregar funcionários e serviços em paralelo
       const [employeesResult, servicesResult] = await Promise.allSettled([
         supabase.from('employees').select('*'),
         supabase.from('services').select('*')
       ]);
      
      // Processar funcionários
      if (employeesResult.status === 'fulfilled' && !employeesResult.value.error) {
        setEmployees((employeesResult.value.data || []) as unknown as Employee[]);
      } else {
        setEmployees([{
          id: '1',
          name: 'Funcionário Padrão',
          specialties: ['Corte', 'Escova'],
          schedule: {
            segunda: { open: '08:00', close: '18:00', closed: false },
            terca: { open: '08:00', close: '18:00', closed: false },
            quarta: { open: '08:00', close: '18:00', closed: false },
            quinta: { open: '08:00', close: '18:00', closed: false },
            sexta: { open: '08:00', close: '18:00', closed: false },
            sabado: { open: '08:00', close: '16:00', closed: false },
            domingo: { open: '08:00', close: '16:00', closed: true }
          }
        }]);
      }
      
      // Processar serviços
      if (servicesResult.status === 'fulfilled' && !servicesResult.value.error) {
        setServices(servicesResult.value.data || []);
      } else {
        setServices([{
          id: '1',
          name: 'Corte de Cabelo',
          price: 50,
          duration_minutes: 60,
          description: 'Corte de cabelo profissional',
          category: 'Cabelo'
        }, {
          id: '2',
          name: 'Escova',
          price: 30,
          duration_minutes: 45,
          description: 'Escova modeladora',
          category: 'Cabelo'
        }]);
      }

      // Carregar agendamentos do cliente logado
      console.log("=== CARREGANDO AGENDAMENTOS ===");
      console.log("user?.email:", user?.email);
      console.log("user object:", user);
      
      if (user?.email) {
        try {
          // Primeiro, buscar o ID do cliente pelo email
          console.log("Buscando cliente pelo email:", user.email);
          const { data: customerData, error: customerError } = await supabase
            .from('customers')
            .select('id, name, email')
            .eq('email', user.email)
            .single();
          
          console.log("customerData completo:", customerData);
          console.log("customerError:", customerError);
          
          if (customerError) {
            console.error("ERRO ao buscar cliente:", customerError.message, customerError.code);
          }
          
          if (!customerError && customerData) {
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            
            // Extrair apenas a data (YYYY-MM-DD) para compatibilidade com campo date do Supabase
            const onlyDate = thirtyDaysAgo.toISOString().split('T')[0];
            
            console.log("Buscando agendamentos para customer_id:", customerData.id);
            console.log("Data limite (30 dias atrás):", onlyDate);
            
            console.log("=== EXECUTANDO QUERY DE AGENDAMENTOS ===");
            const { data: appointmentsData, error: appointmentsError } = await supabase
              .from('appointments')
              .select(`
                id, appointment_date, start_time, status, notes, created_at,
                customers(name, phone, email),
                employees(name),
                appointment_services(
                  services(id, name, price, duration_minutes)
                )
              `)
              .eq('customer_id', customerData.id)
              .gte('appointment_date', onlyDate)
              .order('created_at', { ascending: false });
              
            console.log("=== RESULTADO DA QUERY ===");
              
            console.log("appointmentsData:", appointmentsData);
            console.log("appointmentsError:", appointmentsError);
            
            if (!appointmentsError && appointmentsData) {
              console.log("Dados brutos dos agendamentos:", JSON.stringify(appointmentsData, null, 2));
              console.log("Quantidade de agendamentos encontrados:", appointmentsData.length);
              
              const formattedAppointments: Appointment[] = appointmentsData.map(apt => {
                const services = apt.appointment_services?.map((as: any) => as.services).filter(Boolean) || [];
                const totalPrice = services.reduce((sum: number, service: any) => sum + (service.price || 0), 0);
                const totalDuration = services.reduce((sum: number, service: any) => sum + (service.duration_minutes || service.duration || 0), 0);
                
                return {
                  id: apt.id,
                  client_name: apt.customers?.name || 'Cliente não encontrado',
                  client_phone: apt.customers?.phone,
                  client_email: apt.customers?.email,
                  appointment_date: apt.appointment_date.split('T')[0],
                  appointment_time: apt.start_time,
                  services: services,
                  employee_name: apt.employees?.name,
                  status: apt.status,
                  notes: apt.notes,
                  total_price: totalPrice,
                  total_duration: totalDuration
                };
              });
              console.log('Appointments ordenados por created_at:', formattedAppointments.map(apt => ({ id: apt.id, client_name: apt.client_name, appointment_date: apt.appointment_date })));
              console.log("Total de agendamentos formatados:", formattedAppointments.length);
              setAppointments(formattedAppointments);
              console.log("Estado appointments atualizado com", formattedAppointments.length, "agendamentos");
            } else {
              console.log("Nenhum agendamento encontrado para este cliente");
              setAppointments([]);
            }
          } else {
            console.log("Cliente não encontrado ou erro na busca");
            setAppointments([]);
          }
        } catch (err) {
          console.error("Erro ao carregar agendamentos:", err);
          setAppointments([]);
        }
      } else {
        console.log("Usuário não logado, não carregando agendamentos");
        setAppointments([]);
      }
      
      console.log("=== FIM CARREGAMENTO AGENDAMENTOS ===");


    } catch (error) {
      console.error('Erro ao carregar dados:', error);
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
      if (!service) return total;
      
      // Se duration_minutes não estiver definido ou for 0, usar duration ou valor padrão baseado na categoria
        let duration = service.duration_minutes || service.duration;
      if (!duration || duration === 0) {
        switch (service.category) {
          case 'Cabelo':
            duration = 45;
            break;
          case 'Sobrancelha':
            duration = 15;
            break;
          case 'Unhas':
            duration = 30;
            break;
          case 'Estética':
            duration = 60;
            break;
          case 'Depilação':
            duration = 30;
            break;
          default:
            duration = 30; // Duração padrão
        }
      }
      
      return total + duration;
    }, 0);
  };

  // Função para buscar dados do cliente autenticado
  const searchCustomers = async (term: string) => {
    if (!term || term.length < 2 || !user?.email) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('customers')
        .select('id, name, phone, email, created_at')
        .eq('email', user.email)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // Nenhum cliente encontrado com este email
          setSearchResults([]);
          setShowSearchResults(false);
        } else {
          throw error;
        }
      } else if (data) {
        // Verificar se os dados do cliente contêm o termo de busca
        const matchesTerm = 
          data.name?.toLowerCase().includes(term.toLowerCase()) ||
          data.phone?.includes(term) ||
          data.email?.toLowerCase().includes(term.toLowerCase());
        
        if (matchesTerm) {
          setSearchResults([data]);
          setShowSearchResults(true);
        } else {
          setSearchResults([]);
          setShowSearchResults(false);
        }
      }
    } catch (error) {
      console.error('Erro ao buscar clientes:', error);
      setSearchResults([]);
      setShowSearchResults(false);
    }
  };

  // Função para selecionar um cliente da busca
  const selectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setFormData(prev => ({
      ...prev,
      client_name: customer.name,
      client_phone: customer.phone || '',
      client_email: customer.email || ''
    }));
    setSearchTerm(customer.name);
    setShowSearchResults(false);
  };

  // Função para limpar seleção de cliente
  const clearCustomerSelection = () => {
    setSelectedCustomer(null);
    setSearchTerm('');
    setFormData(prev => ({
      ...prev,
      client_name: '',
      client_phone: '',
      client_email: ''
    }));
    setShowSearchResults(false);
  };

  // Efeito para buscar clientes quando o termo de busca muda
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm && !selectedCustomer) {
        searchCustomers(searchTerm);
      }
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchTerm, selectedCustomer]);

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
        // Atualizar dados do cliente apenas se necessário
        try {
          await supabase
            .from('customers')
            .update({
              name: formData.client_name,
              email: formData.client_email || null
            })
            .eq('id', customerId);
        } catch (updateError) {
          console.warn('Erro ao atualizar cliente, continuando com dados existentes:', updateError);
          // Continua com o cliente existente mesmo se a atualização falhar
        }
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

      // Calcular preço total e duração
      console.log("=== DEBUG SERVIÇOS SELECIONADOS ===");
      console.log("formData.service_ids:", formData.service_ids);
      console.log("services disponíveis:", services.map(s => ({ id: s.id, name: s.name, duration_minutes: s.duration_minutes, duration: s.duration, type: typeof s.duration_minutes })));
      
      const selectedServices = services.filter(service => formData.service_ids.includes(service.id));
      console.log("selectedServices:", selectedServices.map(s => ({ id: s.id, name: s.name, duration_minutes: s.duration_minutes, duration: s.duration, type: typeof s.duration_minutes })));
      
      // Debug detalhado de cada serviço selecionado
      selectedServices.forEach((service, index) => {
        console.log(`Serviço ${index + 1}:`, {
          id: service.id,
          name: service.name,
          duration_minutes: service.duration_minutes,
          duration: service.duration,
          duration_type: typeof service.duration_minutes,
          duration_isNaN: isNaN(service.duration_minutes || service.duration),
          duration_parsed: Number(service.duration_minutes || service.duration)
        });
      });
      
      const totalPrice = selectedServices.reduce((sum, service) => sum + service.price, 0);
      const totalDuration = selectedServices.reduce((sum, service) => {
        let duration = Number(service.duration_minutes || service.duration) || 0;
        
        // Se duration for 0 ou inválido, usar valor padrão baseado na categoria
        if (!duration || duration === 0) {
          switch (service.category) {
            case 'Cabelo':
              duration = 45;
              break;
            case 'Sobrancelha':
              duration = 15;
              break;
            case 'Unhas':
              duration = 30;
              break;
            case 'Estética':
              duration = 60;
              break;
            case 'Depilação':
              duration = 30;
              break;
            default:
              duration = 30; // Duração padrão
          }
        }
        
        console.log(`Adicionando duração: ${service.name} = ${duration}min (original: ${service.duration_minutes || service.duration}, categoria: ${service.category})`);
        return sum + duration;
      }, 0);
      
      console.log("totalPrice:", totalPrice);
      console.log("totalDuration:", totalDuration);
      console.log("totalDuration type:", typeof totalDuration);
      console.log("totalDuration isNaN:", isNaN(totalDuration));
      
      // Validar se há serviços selecionados
      if (selectedServices.length === 0) {
        throw new Error('Nenhum serviço foi selecionado');
      }
      
      if (isNaN(totalDuration) || totalDuration <= 0) {
        console.error('Duração total inválida:', { totalDuration, selectedServices });
        throw new Error('Duração total dos serviços é inválida');
      }
      
      // Calcular horário de término
      if (!formData.appointment_time || formData.appointment_time.trim() === '') {
        throw new Error('Horário do agendamento é obrigatório');
      }

      // Verificar se o formato está correto (HH:MM)
      const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timeRegex.test(formData.appointment_time)) {
        throw new Error('Formato de horário inválido. Use HH:MM');
      }
      
      const [selectedHour, selectedMinute] = formData.appointment_time.split(':');
      
      // Debug: Verificar todos os valores de entrada
      console.log("=== DEBUG CONSTRUÇÃO DE DATA ===");
      console.log("formData.appointment_time:", formData.appointment_time);
      console.log("formData.appointment_date:", formData.appointment_date);
      console.log("selectedHour (string):", selectedHour);
      console.log("selectedMinute (string):", selectedMinute);
      console.log("totalDuration:", totalDuration);
      
      // Validação antes do insert
      if (!selectedHour || !selectedMinute) {
        alert("Selecione um horário válido antes de agendar");
        return;
      }
      
      const hours = Number(selectedHour);
      const minutes = Number(selectedMinute);
      
      console.log("hours (number):", hours);
      console.log("minutes (number):", minutes);
      
      // Validar se os valores são números válidos
      if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
        console.error('Valores inválidos detectados:', { hours, minutes });
        throw new Error('Horário inválido. Verifique os dados dos funcionários.');
      }
      
      // Validação adicional dos dados de entrada
      let appointmentDate = formData.appointment_date;
      console.log("=== VALIDAÇÃO DETALHADA ===");
      console.log("appointmentDate (raw):", appointmentDate);
      console.log("appointmentDate type:", typeof appointmentDate);
      console.log("appointmentDate length:", appointmentDate?.length);
      
      // Verificar e converter formato de data
      let year, month, day;
      
      // Suporte para formato dd/mm/yyyy
      const ddmmyyyyRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
      const yyyymmddRegex = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;
      
      if (ddmmyyyyRegex.test(appointmentDate)) {
        // Formato dd/mm/yyyy
        const [, dayStr, monthStr, yearStr] = appointmentDate.match(ddmmyyyyRegex);
        day = parseInt(dayStr, 10);
        month = parseInt(monthStr, 10);
        year = parseInt(yearStr, 10);
        console.log("Data no formato dd/mm/yyyy detectada:", { day, month, year });
      } else if (yyyymmddRegex.test(appointmentDate)) {
        // Formato yyyy-mm-dd
        const [, yearStr, monthStr, dayStr] = appointmentDate.match(yyyymmddRegex);
        year = parseInt(yearStr, 10);
        month = parseInt(monthStr, 10);
        day = parseInt(dayStr, 10);
        console.log("Data no formato yyyy-mm-dd detectada:", { year, month, day });
      } else {
        console.error('Formato de data inválido:', appointmentDate);
        throw new Error('Formato de data inválido. Use dd/mm/yyyy ou yyyy-mm-dd');
      }
      
      // Criar objeto Date base usando construtor mais explícito
      console.log("Data parseada:", { year, month, day });
      
      // Validar componentes da data
      if (isNaN(year) || isNaN(month) || isNaN(day) || 
          year < 2020 || year > 2030 || 
          month < 1 || month > 12 || 
          day < 1 || day > 31) {
        console.error('Componentes de data inválidos:', { year, month, day });
        throw new Error('Data inválida');
      }
      
      // Criar Date usando construtor explícito (mês é 0-indexado)
      const start = new Date(year, month - 1, day, hours, minutes, 0, 0);
      console.log("start criado com construtor explícito:", start);
      console.log("start.getTime():", start.getTime());
      
      // Verificar se o start é válido
      if (isNaN(start.getTime())) {
        console.error('Horário de início inválido:', { year, month, day, hours, minutes });
        throw new Error('Horário de início inválido');
      }
      
      // Calcular horário de término
      const endTime = new Date(start.getTime() + totalDuration * 60000);
      console.log("endTime calculado:", endTime);
      console.log("endTime.getTime():", endTime.getTime());
      
      // Verificar se endTime é válido
      if (isNaN(endTime.getTime())) {
        console.error('Horário de término inválido:', { endTime, totalDuration });
        throw new Error('Horário de término inválido');
      }
      
      // Debug logs finais antes do insert
      console.log("=== CONVERSÃO PARA ISO ===");
      try {
        const startISO = start.toISOString();
        const endISO = endTime.toISOString();
        console.log("start.toISOString():", startISO);
        console.log("endTime.toISOString():", endISO);
      } catch (isoError) {
        console.error('Erro ao converter para ISO:', isoError);
        throw new Error('Erro ao converter datas para formato ISO');
      }
      console.log("=== FIM DEBUG ===");
      
      // Criar agendamento principal
      // Extrair apenas a parte do tempo (HH:MM:SS) para os campos TIME do PostgreSQL
      const startTimeOnly = start.toTimeString().split(' ')[0]; // HH:MM:SS
      const endTimeOnly = endTime.toTimeString().split(' ')[0]; // HH:MM:SS
      
      console.log("=== TEMPOS FORMATADOS ====");
      console.log("startTimeOnly:", startTimeOnly);
      console.log("endTimeOnly:", endTimeOnly);
      
      console.log("=== DADOS DO AGENDAMENTO PARA INSERT ===");
      // Determinar status baseado na configuração de confirmação
      // Por padrão, todos os agendamentos começam como 'agendado'
      const initialStatus = 'agendado';
      
      const appointmentData = {
        customer_id: customerId,
        employee_id: formData.employee_id,
        appointment_date: formData.appointment_date,
        start_time: startTimeOnly,
        end_time: endTimeOnly,
        status: initialStatus,
        total_price: totalPrice,
        final_price: totalPrice,
        payment_status: 'pendente',
        notes: formData.notes || null
      };
      console.log("appointmentData:", appointmentData);
      
      const { data: newAppointment, error: appointmentError } = await supabase
        .from('appointments')
        .insert(appointmentData)
        .select('id')
        .single();

      console.log("=== RESULTADO DO INSERT APPOINTMENT ===");
      console.log("newAppointment:", newAppointment);
      console.log("appointmentError:", appointmentError);

      if (appointmentError) {
        console.error("Erro ao inserir agendamento:", appointmentError);
        throw appointmentError;
      }

      // Inserir serviços do agendamento
      const appointmentServices = selectedServices.map(service => ({
        appointment_id: newAppointment.id,
        service_id: service.id,
        price: service.price,
        duration_minutes: service.duration_minutes || service.duration
      }));

      console.log("=== DADOS DOS SERVIÇOS PARA INSERT ===");
      console.log("appointmentServices:", appointmentServices);

      const { data: insertedServices, error: servicesError } = await supabase
        .from('appointment_services')
        .insert(appointmentServices)
        .select();

      console.log("=== RESULTADO DO INSERT SERVICES ===");
      console.log("insertedServices:", insertedServices);
      console.log("servicesError:", servicesError);

      if (servicesError) {
        console.error("Erro ao inserir serviços do agendamento:", servicesError);
        throw servicesError;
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

      console.log("=== AGENDAMENTO CRIADO COM SUCESSO ===");
      console.log("ID do agendamento:", newAppointment.id);
      console.log("Serviços inseridos:", insertedServices?.length || 0);
      
      // Recarregar agendamentos
      console.log("Recarregando dados...");
      await loadInitialData();
      
      // Mudar para aba de visualização
      console.log("Mudando para aba de visualização...");
      setActiveTab('view');
      
      console.log("=== PROCESSO COMPLETO ===");
      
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



  const handleLogout = async () => {
    try {
      // Fazer logout através do Supabase
      await signOut();
      
      // Limpar dados de sessão locais
      localStorage.removeItem('salon_session');
      sessionStorage.clear();
      
      // Redirecionar para a página principal
      navigate('/');
      
      toast({
        title: "Logout realizado",
        description: "Você foi desconectado com sucesso.",
      });
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
      toast({
        title: "Erro no logout",
        description: "Ocorreu um erro ao tentar desconectar. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-700 via-gray-600 to-gray-800 relative">
      {/* Background pattern */}
      <div 
        className="absolute inset-0 opacity-15 pointer-events-none"
        style={{
          backgroundImage: `url('/src/assets/barba-negra-pattern.svg')`,
          backgroundSize: '400px 400px',
          backgroundRepeat: 'repeat'
        }}
      ></div>
      
      {/* Floating elements for visual appeal */}
      <div className="absolute top-10 sm:top-20 left-5 sm:left-10 w-12 sm:w-20 h-12 sm:h-20 bg-amber-400/30 rounded-full blur-xl animate-pulse"></div>
      <div className="absolute top-20 sm:top-40 right-10 sm:right-20 w-20 sm:w-32 h-20 sm:h-32 bg-yellow-500/20 rounded-full blur-2xl animate-bounce" style={{animationDuration: '3s'}}></div>
      <div className="absolute bottom-10 sm:bottom-20 left-10 sm:left-20 w-10 sm:w-16 h-10 sm:h-16 bg-amber-300/40 rounded-full blur-lg animate-pulse" style={{animationDelay: '1s'}}></div>
      
      {/* Header com animação de entrada */}
      <motion.div
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="bg-gray-800/90 backdrop-blur-lg shadow-2xl border-b border-amber-500/30 relative z-10"
      >
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="flex items-center justify-center"
              >
                {salonConfig.logoUrl ? (
                  <img
                    src={salonConfig.logoUrl}
                    alt={`Logo ${salonConfig.name}`}
                    className="w-16 h-16 object-contain rounded-full"
                  />
                ) : (
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-r from-amber-400 to-yellow-500 rounded-full blur-lg opacity-75 animate-pulse"></div>
                    <div className="relative inline-flex items-center justify-center w-16 h-16 bg-gradient-to-r from-amber-500 to-yellow-600 rounded-full shadow-lg">
                      <Scissors className="w-8 h-8 text-black" />
                      <Crown className="absolute -top-2 -right-2 h-4 w-4 text-amber-300 animate-pulse" />
                      <Sparkles className="absolute -top-1 -left-1 h-3 w-3 text-yellow-300 animate-spin" style={{animationDuration: '3s'}} />
                    </div>
                  </div>
                )}
              </motion.div>
              <div className="text-left">
                <motion.h1
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.4 }}
                  className="text-4xl font-bold bg-gradient-to-r from-amber-400 to-yellow-500 bg-clip-text text-transparent mb-2"
                >
                  {salonConfig.name}
                </motion.h1>
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.6 }}
                  className="text-gray-100 text-lg"
                >
                  Agende seus serviços de barbearia com facilidade
                </motion.p>
              </div>
            </div>
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.8 }}
            >
              {user ? (
                <Button
                  onClick={handleLogout}
                  variant="outline"
                  className="flex items-center gap-2 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-600 text-amber-400 border-amber-500/30"
                >
                  <LogOut className="w-4 h-4" />
                  Sair
                </Button>
              ) : (
                <Button
                  onClick={() => navigate('/public-login')}
                  variant="outline"
                  className="flex items-center gap-2 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-600 text-white border-amber-500/30"
                >
                  <User className="w-4 h-4" />
                  Fazer Login
                </Button>
              )}
            </motion.div>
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
                <ServiceSelector
                  services={services}
                  selectedServices={formData.service_ids}
                  onServiceToggle={handleServiceToggle}
                  employees={employees}
                />
                
                <InteractiveCalendar
                  selectedDate={formData.appointment_date}
                  selectedTime={formData.appointment_time}
                  selectedEmployee={formData.employee_id}
                  onDateSelect={handleDateSelect}
                  onTimeSelect={handleTimeSelect}
                  onEmployeeSelect={handleEmployeeSelect}
                  employees={filteredEmployees}
                  serviceDuration={calculateTotalDuration()}
                />
                
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <User className="h-5 w-5" />
                      Dados do Cliente
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Campo de busca de cliente */}
                    <div className="relative">
                      <Label htmlFor="search_client">Buscar Meus Dados</Label>
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          id="search_client"
                          type="text"
                          value={searchTerm}
                          onChange={(e) => {
                            setSearchTerm(e.target.value);
                            if (selectedCustomer) {
                              setSelectedCustomer(null);
                            }
                          }}
                          placeholder="Digite seu nome, telefone ou email para preencher automaticamente..."
                          className="pl-10"
                        />
                        {selectedCustomer && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
                            onClick={clearCustomerSelection}
                          >
                            ×
                          </Button>
                        )}
                      </div>
                      
                      {/* Resultados da busca */}
                      {showSearchResults && searchResults.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                          {searchResults.map((customer) => (
                            <div
                              key={customer.id}
                              className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                              onClick={() => selectCustomer(customer)}
                            >
                              <div className="font-medium text-gray-900">{customer.name}</div>
                              <div className="text-sm text-gray-600">
                                {customer.phone && <span>{customer.phone}</span>}
                                {customer.phone && customer.email && <span> • </span>}
                                {customer.email && <span>{customer.email}</span>}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      
                      {showSearchResults && searchResults.length === 0 && searchTerm.length >= 2 && (
                        <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg p-3">
                          <div className="text-sm text-gray-500">Nenhum dado encontrado para sua conta</div>
                        </div>
                      )}
                    </div>

                    {/* Indicador de dados preenchidos */}
                    {selectedCustomer && (
                      <div className="bg-amber-50 border border-amber-200 rounded-md p-3">
                        <div className="flex items-center gap-2 text-amber-800">
                          <User className="h-4 w-4" />
                          <span className="font-medium">Dados preenchidos automaticamente:</span>
                          <span>{selectedCustomer.name}</span>
                        </div>
                      </div>
                    )}

                    <div>
                      <Label htmlFor="client_name">Nome *</Label>
                      <Input
                        id="client_name"
                        type="text"
                        value={formData.client_name}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, client_name: e.target.value }));
                          if (selectedCustomer) {
                            setSelectedCustomer(null);
                            setSearchTerm('');
                          }
                        }}
                        placeholder="Nome do cliente"
                        required
                        className={selectedCustomer ? 'bg-amber-50 border-amber-200' : ''}
                      />
                    </div>
                    <div>
                      <Label htmlFor="client_phone">Telefone *</Label>
                      <Input
                        id="client_phone"
                        type="tel"
                        value={formData.client_phone}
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
                          setFormData(prev => ({ ...prev, client_phone: formattedValue }));
                          if (selectedCustomer) {
                            setSelectedCustomer(null);
                            setSearchTerm('');
                          }
                        }}
                        placeholder="(00) 00000-0000"
                        maxLength={15}
                        required
                        className={selectedCustomer ? 'bg-rose-50 border-rose-200' : ''}
                      />
                    </div>
                    <div>
                      <Label htmlFor="client_email">E-mail</Label>
                      <Input
                        id="client_email"
                        type="email"
                        value={formData.client_email}
                        onChange={(e) => {
                          setFormData(prev => ({ ...prev, client_email: e.target.value }));
                          if (selectedCustomer) {
                            setSelectedCustomer(null);
                            setSearchTerm('');
                          }
                        }}
                        placeholder="email@exemplo.com"
                        className={selectedCustomer ? 'bg-rose-50 border-rose-200' : ''}
                      />
                    </div>
                    <div>
                      <Label htmlFor="notes">Observações</Label>
                      <Textarea
                        id="notes"
                        value={formData.notes}
                        onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                        placeholder="Observações adicionais"
                        rows={3}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Resumo e Confirmação */}
                {formData.service_ids.length > 0 && formData.appointment_date && formData.appointment_time && formData.client_name && formData.client_phone && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="bg-gradient-to-r from-rose-50 to-pink-50 p-6 rounded-lg border border-rose-200"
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
                          <p className="text-gray-900">{formatDate(formData.appointment_date)}, {formData.appointment_time}</p>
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
                            <span className="text-amber-600">{formatPrice(calculateTotalPrice())}</span>
                          </div>
                          <p className="text-xs text-gray-500">Duração: {calculateTotalDuration()} minutos</p>
                        </div>
                      </div>
                    </div>
                    
                    <Button 
                      type="submit" 
                      className="w-full mt-6 bg-gradient-to-r from-amber-600 to-yellow-600 hover:from-amber-700 hover:to-yellow-700 text-lg py-3"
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
                isUserLoggedIn={!!user}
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
        className="bg-gray-800/90 border-t border-amber-500/30 mt-16"
      >
        <div className="container mx-auto px-4 py-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center md:text-left">
              <h3 className="font-semibold text-amber-400 mb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Localização
              </h3>
              <p className="text-amber-300 text-sm">{salonConfig.address || 'Rua das Flores, 123 - Centro'}</p>
            </div>
            <div className="text-center">
              <h3 className="font-semibold text-amber-400 mb-2 flex items-center justify-center gap-2">
                <Phone className="w-4 h-4" />
                Contato
              </h3>
              <p className="text-amber-300 text-sm">{salonConfig.phone || '(11) 99999-9999'}</p>
            </div>

          </div>
          <div className="text-center mt-8 pt-8 border-t">
            <div className="mb-4">
              <h3 className="font-semibold text-amber-400 mb-3">Avalie nosso atendimento</h3>
              <div className="flex items-center justify-center gap-2 mb-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star key={star} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                ))}
                <span className="text-sm text-gray-100 ml-2">{averageRating}/5 ({totalRatings} avaliações)</span>
              </div>
              
              {user && !hasUserRated && (
                <div className="mt-4">
                  {!showRatingForm ? (
                    <Button 
                      onClick={() => setShowRatingForm(true)}
                      className="bg-amber-600 hover:bg-amber-700 text-white"
                    >
                      Avaliar Salão
                    </Button>
                  ) : (
                    <div className="bg-gray-700 p-4 rounded-lg max-w-md mx-auto">
                      <div className="mb-3">
                        <Label className="text-sm font-medium text-white">Sua avaliação:</Label>
                        <div className="flex items-center justify-center gap-1 mt-2">
                          {[1, 2, 3, 4, 5].map((star) => {
                            const isSelected = star <= userRating;
                            return (
                              <button
                                key={star}
                                onClick={() => setUserRating(star)}
                                className="transition-colors"
                              >
                                <Star 
                                  className={`w-6 h-6 ${
                                    isSelected
                                      ? 'fill-yellow-400 text-yellow-400' 
                                      : 'text-gray-100 hover:text-yellow-400'
                                  }`} 
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      
                      <div className="mb-3">
                        <Label className="text-sm font-medium text-white">Comentário (opcional):</Label>
                        <Textarea
                          value={userComment}
                          onChange={(e) => setUserComment(e.target.value)}
                          placeholder="Conte-nos sobre sua experiência..."
                          className="mt-1 text-sm"
                          rows={3}
                        />
                      </div>
                      
                      <div className="flex gap-2 justify-center">
                        <Button
                          onClick={submitRating}
                          disabled={!userRating}
                          className="bg-amber-600 hover:bg-amber-700 text-white text-sm"
                        >
                          Enviar Avaliação
                        </Button>
                        <Button
                          onClick={() => {
                            setShowRatingForm(false);
                            setUserRating(0);
                            setUserComment('');
                          }}
                          variant="outline"
                          className="text-sm"
                        >
                          Cancelar
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              {user && hasUserRated && (
                <p className="text-sm text-gray-300 mt-2">Obrigado por sua avaliação!</p>
              )}
              
              {!user && (
                <p className="text-sm text-gray-100 mt-2">Faça login para avaliar nosso atendimento</p>
              )}
            </div>
            <p className="text-gray-400 text-sm">© 2024 {salonConfig.name || 'Beauty Salon'}. Todos os direitos reservados.</p>
          </div>
        </div>
      </motion.footer>
    </div>
  );
};

export default EnhancedBooking;