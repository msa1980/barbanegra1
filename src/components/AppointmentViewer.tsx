import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar, Clock, User, Phone, Mail, Search, Filter, Eye, EyeOff, Award } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDateBR, formatDateOnlyBR, formatTimeOnlyBR } from '@/lib/dateUtils';
import { formatDate } from '@/utils/formatDate';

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

interface AppointmentViewerProps {
  appointments: Appointment[];
  loading?: boolean;
  showClientInfo?: boolean;
  onToggleClientInfo?: () => void;
  isUserLoggedIn?: boolean;
}

const AppointmentViewer: React.FC<AppointmentViewerProps> = ({
  appointments,
  loading = false,
  showClientInfo = false,
  onToggleClientInfo,
  isUserLoggedIn = true
}) => {
  const [filteredAppointments, setFilteredAppointments] = useState<Appointment[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<string>('all');

  useEffect(() => {
    let filtered = appointments;

    // Filtro por termo de busca
    if (searchTerm) {
      filtered = filtered.filter(apt => 
        apt.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        apt.services.some(service => service.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (apt.employee_name && apt.employee_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    // Filtro por status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(apt => apt.status === statusFilter);
    }

    // Filtro por data
    if (dateFilter !== 'all') {
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      
      switch (dateFilter) {
        case 'today':
          filtered = filtered.filter(apt => apt.appointment_date === todayStr);
          break;
        case 'week':
          const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
          filtered = filtered.filter(apt => {
            const aptDate = new Date(apt.appointment_date);
            return aptDate >= today && aptDate <= weekFromNow;
          });
          break;
        case 'month':
          const monthFromNow = new Date(today.getFullYear(), today.getMonth() + 1, today.getDate());
          filtered = filtered.filter(apt => {
            const aptDate = new Date(apt.appointment_date);
            return aptDate >= today && aptDate <= monthFromNow;
          });
          break;
      }
    }

    // Ordenar por data e horário
    filtered.sort((a, b) => {
      const dateA = new Date(`${a.appointment_date}T${a.appointment_time}`);
      const dateB = new Date(`${b.appointment_date}T${b.appointment_time}`);
      return dateA.getTime() - dateB.getTime();
    });

    setFilteredAppointments(filtered);
  }, [appointments, searchTerm, statusFilter, dateFilter]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  // Função para calcular o nível do cliente com base na quantidade de agendamentos
  const calculateUserLevel = (appointmentsCount: number) => {
    // Nível 1: 1-99 agendamentos
    // Nível 2: 100-199 agendamentos
    // E assim por diante até o nível 100
    if (appointmentsCount <= 0) return 0;
    return Math.min(Math.floor((appointmentsCount - 1) / 100) + 1, 100);
  };

  // Função para obter a cor do nível
  const getLevelColor = (level: number) => {
    if (level === 0) return 'bg-gray-100 text-gray-800 border-gray-200';
    if (level === 1) return 'bg-blue-100 text-blue-800 border-blue-200';
    if (level <= 3) return 'bg-green-100 text-green-800 border-green-200';
    if (level <= 5) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (level <= 10) return 'bg-orange-100 text-orange-800 border-orange-200';
    return 'bg-purple-100 text-purple-800 border-purple-200';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmado':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'agendado':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'cancelado':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'concluido':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'em_andamento':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'nao_compareceu':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'confirmado':
        return 'Confirmado';
      case 'agendado':
        return 'Agendado';
      case 'cancelado':
        return 'Cancelado';
      case 'concluido':
        return 'Concluído';
      case 'em_andamento':
        return 'Em Andamento';
      case 'nao_compareceu':
        return 'Não Compareceu';
      default:
        return status;
    }
  };

  // Calcular o nível do usuário com base no total de agendamentos
  const userLevel = calculateUserLevel(appointments.length);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex gap-4 mb-4">
          <div className="h-10 bg-gray-200 rounded flex-1 animate-pulse" />
          <div className="h-10 bg-gray-200 rounded w-32 animate-pulse" />
          <div className="h-10 bg-gray-200 rounded w-32 animate-pulse" />
        </div>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-32 bg-gray-200 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center"
      >
        <h2 className="text-2xl font-bold text-amber-600 mb-2">Horários Agendados</h2>
        <p className="text-amber-600">Visualize todos os agendamentos</p>
        
        {/* Exibir nível do usuário */}
        <div className="mt-4 flex justify-center items-center">
          <div className={`inline-flex items-center px-3 py-1 rounded-full ${getLevelColor(userLevel)} gap-2`}>
            <Award className="w-4 h-4" />
            <span className="font-medium">
              {userLevel === 0 ? 'Novo Cliente' : `Nível ${userLevel}`}
            </span>
          </div>
          <div className="ml-2 text-sm text-amber-600 font-medium">
            {appointments.length} {appointments.length === 1 ? 'agendamento' : 'agendamentos'}
          </div>
        </div>
      </motion.div>

      {/* Filtros */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="flex flex-col sm:flex-row gap-4 items-center"
      >
        {/* Busca */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Buscar por cliente, serviço ou profissional..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Filtro por status */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
        >
          <option value="all">Todos os status</option>
          <option value="confirmed">Confirmado</option>
          <option value="pending">Pendente</option>
          <option value="cancelled">Cancelado</option>
          <option value="completed">Concluído</option>
        </select>

        {/* Filtro por data */}
        <select
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500"
        >
          <option value="all">Todas as datas</option>
          <option value="today">Hoje</option>
          <option value="week">Próximos 7 dias</option>
          <option value="month">Próximo mês</option>
        </select>

        {/* Toggle informações do cliente */}
        {onToggleClientInfo && (
          <Button
            variant="outline"
            size="sm"
            onClick={onToggleClientInfo}
            className="flex items-center gap-2"
          >
            {showClientInfo ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showClientInfo ? 'Ocultar' : 'Mostrar'} Contatos
          </Button>
        )}
      </motion.div>

      {/* Estatísticas rápidas */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        {[
          { label: 'Total', count: filteredAppointments.length, color: 'bg-blue-50 text-blue-600' },
          { label: 'Confirmados', count: filteredAppointments.filter(a => a.status === 'confirmado').length, color: 'bg-green-50 text-green-600' },
          { label: 'Concluídos', count: filteredAppointments.filter(a => a.status === 'concluido').length, color: 'bg-blue-50 text-blue-600' },
          { label: 'Hoje', count: filteredAppointments.filter(a => a.appointment_date === new Date().toISOString().split('T')[0]).length, color: 'bg-purple-50 text-purple-600' }
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.3, delay: 0.3 + index * 0.1 }}
            className={`p-3 rounded-lg ${stat.color}`}
          >
            <div className="text-2xl font-bold">{stat.count}</div>
            <div className="text-sm">{stat.label}</div>
          </motion.div>
        ))}
      </motion.div>

      {/* Lista de agendamentos */}
      <div className="space-y-4">
        <AnimatePresence>
          {filteredAppointments.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12 text-gray-500"
            >
              <Calendar className="w-16 h-16 mx-auto mb-4 opacity-50" />
              {!isUserLoggedIn ? (
                <>
                  <h3 className="text-lg font-medium mb-2">Faça login para ver seus agendamentos</h3>
                  <p>Você precisa estar logado para visualizar seus agendamentos</p>
                </>
              ) : (
                <>
                  <h3 className="text-lg font-medium mb-2">Nenhum agendamento encontrado</h3>
                  <p>Tente ajustar os filtros ou fazer uma nova busca</p>
                </>
              )}
            </motion.div>
          ) : (
            filteredAppointments.map((appointment, index) => (
              <motion.div
                key={appointment.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3, delay: index * 0.05 }}
                whileHover={{ scale: 1.01 }}
              >
                <Card className="hover:shadow-lg transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      {/* Informações principais */}
                      <div className="flex-1 space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                              <User className="w-5 h-5" />
                              {appointment.client_name}
                            </h3>
                            {showClientInfo && (
                              <div className="mt-1 space-y-1 text-sm text-gray-600">
                                {appointment.client_phone && (
                                  <div className="flex items-center gap-1">
                                    <Phone className="w-3 h-3" />
                                    {appointment.client_phone}
                                  </div>
                                )}
                                {appointment.client_email && (
                                  <div className="flex items-center gap-1">
                                    <Mail className="w-3 h-3" />
                                    {appointment.client_email}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                          <Badge className={`${getStatusColor(appointment.status)} border`}>
                            {getStatusText(appointment.status)}
                          </Badge>
                        </div>

                        {/* Data e horário */}
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            <span className="font-medium">{formatDate(appointment.appointment_date)}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            <span className="font-medium">{formatTimeOnlyBR(`2000-01-01T${appointment.appointment_time}`)}</span>
                          </div>
                          {appointment.employee_name && (
                            <div className="flex items-center gap-1">
                              <User className="w-4 h-4" />
                              <span>{appointment.employee_name}</span>
                            </div>
                          )}
                        </div>

                        {/* Serviços */}
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium text-gray-700">Serviços:</h4>
                          <div className="flex flex-wrap gap-2">
                            {appointment.services.map((service) => (
                              <Badge key={service.id} variant="secondary" className="text-xs">
                                {service.name} - {formatPrice(service.price)}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        {/* Observações */}
                        {appointment.notes && (
                          <div className="text-sm text-gray-600">
                            <strong>Obs:</strong> {appointment.notes}
                          </div>
                        )}
                      </div>

                      {/* Resumo financeiro */}
                      <div className="lg:text-right space-y-2">
                        <div className="text-lg font-bold text-purple-600">
                          {formatPrice(appointment.total_price)}
                        </div>
                        <div className="text-sm text-gray-500">
                          {appointment.total_duration} minutos
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      </div>

      {/* Resumo total */}
      {filteredAppointments.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg border border-purple-200"
        >
          <h3 className="font-semibold text-gray-900 mb-2">Resumo dos Agendamentos</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-600">Total de agendamentos:</span>
              <div className="font-semibold">{filteredAppointments.length}</div>
            </div>
            <div>
              <span className="text-gray-600">Valor total:</span>
              <div className="font-semibold text-purple-600">
                {formatPrice(filteredAppointments.reduce((sum, apt) => sum + apt.total_price, 0))}
              </div>
            </div>
            <div>
              <span className="text-gray-600">Tempo total:</span>
              <div className="font-semibold">
                {Math.round(filteredAppointments.reduce((sum, apt) => sum + apt.total_duration, 0) / 60)}h
              </div>
            </div>
            <div>
              <span className="text-gray-600">Ticket médio:</span>
              <div className="font-semibold text-green-600">
                {formatPrice(filteredAppointments.reduce((sum, apt) => sum + apt.total_price, 0) / filteredAppointments.length)}
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default AppointmentViewer;