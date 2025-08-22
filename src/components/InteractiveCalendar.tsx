import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, ChevronLeft, ChevronRight, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDateBR, formatDateOnlyBR } from '@/lib/dateUtils';

interface TimeSlot {
  time: string;
  available: boolean;
  employee?: string;
}

interface DaySchedule {
  date: string;
  timeSlots: TimeSlot[];
}

interface InteractiveCalendarProps {
  selectedDate: string;
  selectedTime: string;
  onDateSelect: (date: string) => void;
  onTimeSelect: (time: string) => void;
  employees: Array<{ id: string; name: string }>;
  selectedEmployee?: string;
  onEmployeeSelect?: (employeeId: string) => void;
  serviceDuration?: number;
  loading?: boolean;
}

const InteractiveCalendar: React.FC<InteractiveCalendarProps> = ({
  selectedDate,
  selectedTime,
  onDateSelect,
  onTimeSelect,
  employees,
  selectedEmployee,
  onEmployeeSelect,
  serviceDuration = 60,
  loading = false
}) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [availableSlots, setAvailableSlots] = useState<TimeSlot[]>([]);
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);

  // Gerar horários disponíveis (8h às 18h)
  const generateTimeSlots = (date: string): TimeSlot[] => {
    const slots: TimeSlot[] = [];
    const startHour = 8;
    const endHour = 18;
    const interval = 30; // 30 minutos

    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += interval) {
        const timeString = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
        
        // Simular disponibilidade (em produção, isso viria do backend)
        const isAvailable = Math.random() > 0.3; // 70% de chance de estar disponível
        const randomEmployee = employees[Math.floor(Math.random() * employees.length)];
        
        slots.push({
          time: timeString,
          available: isAvailable,
          employee: isAvailable ? randomEmployee?.name : undefined
        });
      }
    }
    
    return slots;
  };

  useEffect(() => {
    if (selectedDate) {
      setAvailableSlots(generateTimeSlots(selectedDate));
    }
  }, [selectedDate, employees]);

  // Gerar dias do calendário
  const generateCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());

    const days = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 42; i++) {
      const date = new Date(startDate);
      date.setDate(startDate.getDate() + i);
      
      const dateString = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const isCurrentMonth = date.getMonth() === month;
      const isPast = date < today;
      const isToday = date.getTime() === today.getTime();
      const isSelected = dateString === selectedDate;
      
      days.push({
        date: dateString,
        day: date.getDate(),
        isCurrentMonth,
        isPast,
        isToday,
        isSelected,
        hasAvailableSlots: !isPast && Math.random() > 0.2 // 80% dos dias têm horários
      });
    }

    return days;
  };

  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newMonth = new Date(prev);
      newMonth.setMonth(prev.getMonth() + (direction === 'next' ? 1 : -1));
      return newMonth;
    });
  };

  const calendarDays = generateCalendarDays();

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-8 bg-gray-200 rounded animate-pulse" />
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 42 }).map((_, i) => (
            <div key={i} className="h-10 bg-gray-200 rounded animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-10 bg-gray-200 rounded animate-pulse" />
          ))}
        </div>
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
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Escolha Data e Horário</h2>
        <p className="text-gray-600">Selecione o melhor dia e horário para você</p>
      </motion.div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Calendário */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigateMonth('prev')}
                  className="hover:bg-purple-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <CardTitle className="text-lg">
                  {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                </CardTitle>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigateMonth('next')}
                  className="hover:bg-purple-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Dias da semana */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {weekDays.map(day => (
                  <div key={day} className="text-center text-sm font-medium text-gray-500 py-2">
                    {day}
                  </div>
                ))}
              </div>
              
              {/* Dias do mês */}
              <div className="grid grid-cols-7 gap-1">
                <AnimatePresence>
                  {calendarDays.map((day, index) => (
                    <motion.button
                      key={`${day.date}-${index}`}
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.2, delay: index * 0.01 }}
                      whileHover={{ scale: day.isPast ? 1 : 1.05 }}
                      whileTap={{ scale: day.isPast ? 1 : 0.95 }}
                      className={`
                        relative h-10 text-sm rounded-md transition-all duration-200
                        ${!day.isCurrentMonth ? 'text-gray-300' : ''}
                        ${day.isPast ? 'text-gray-400 cursor-not-allowed' : 'hover:bg-purple-50'}
                        ${day.isToday ? 'bg-blue-100 text-blue-600 font-semibold' : ''}
                        ${day.isSelected ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold' : ''}
                        ${!day.isPast && !day.isSelected ? 'hover:border-purple-300' : ''}
                      `}
                      disabled={day.isPast}
                      onClick={() => !day.isPast && onDateSelect(day.date)}
                      onMouseEnter={() => setHoveredDate(day.date)}
                      onMouseLeave={() => setHoveredDate(null)}
                    >
                      {day.day}
                      {day.hasAvailableSlots && !day.isPast && !day.isSelected && (
                        <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-1 h-1 bg-green-500 rounded-full" />
                      )}
                    </motion.button>
                  ))}
                </AnimatePresence>
              </div>
              
              <div className="mt-4 flex items-center gap-4 text-xs text-gray-500">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full" />
                  <span>Disponível</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-blue-500 rounded-full" />
                  <span>Hoje</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Horários disponíveis */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Horários Disponíveis
                {selectedDate && (
                  <Badge variant="secondary">
                    {formatDateOnlyBR(selectedDate)}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!selectedDate ? (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Selecione uma data para ver os horários disponíveis</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Seleção de funcionário */}
                  {employees.length > 1 && onEmployeeSelect && (
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Profissional:</label>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant={!selectedEmployee ? "default" : "outline"}
                          size="sm"
                          onClick={() => onEmployeeSelect('')}
                          className="text-xs"
                        >
                          Qualquer um
                        </Button>
                        {employees.map(employee => (
                          <Button
                            key={employee.id}
                            variant={selectedEmployee === employee.id ? "default" : "outline"}
                            size="sm"
                            onClick={() => onEmployeeSelect(employee.id)}
                            className="text-xs"
                          >
                            <User className="w-3 h-3 mr-1" />
                            {employee.name}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* Grid de horários */}
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-64 overflow-y-auto">
                    <AnimatePresence>
                      {availableSlots.map((slot, index) => (
                        <motion.button
                          key={slot.time}
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ duration: 0.2, delay: index * 0.02 }}
                          whileHover={{ scale: slot.available ? 1.05 : 1 }}
                          whileTap={{ scale: slot.available ? 0.95 : 1 }}
                          className={`
                            p-2 text-xs rounded-md border transition-all duration-200
                            ${slot.available
                              ? selectedTime === slot.time
                                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white border-purple-600'
                                : 'bg-white hover:bg-purple-50 border-gray-200 hover:border-purple-300 text-gray-700'
                              : 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200'
                            }
                          `}
                          disabled={!slot.available}
                          onClick={() => slot.available && onTimeSelect(slot.time)}
                        >
                          <div className="font-medium">{slot.time}</div>
                          {slot.employee && (
                            <div className="text-xs opacity-75 truncate">
                              {slot.employee}
                            </div>
                          )}
                        </motion.button>
                      ))}
                    </AnimatePresence>
                  </div>
                  
                  {availableSlots.filter(s => s.available).length === 0 && (
                    <div className="text-center py-4 text-gray-500">
                      <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">Nenhum horário disponível para esta data</p>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Resumo da seleção */}
      <AnimatePresence>
        {selectedDate && selectedTime && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className="bg-gradient-to-r from-green-50 to-blue-50 p-4 rounded-lg border border-green-200"
          >
            <h3 className="font-semibold text-gray-900 mb-2 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Agendamento Selecionado
            </h3>
            <div className="flex items-center gap-4 text-sm">
              <span className="flex items-center gap-1">
                <Calendar className="w-4 h-4 text-green-600" />
                <strong>{formatDateOnlyBR(selectedDate)}</strong>
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4 text-blue-600" />
                <strong>{selectedTime}</strong>
              </span>
              {serviceDuration && (
                <span className="text-gray-600">
                  (Duração: {serviceDuration} min)
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default InteractiveCalendar;