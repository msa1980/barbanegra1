import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ChevronLeft, ChevronRight, Calendar, Clock, User, Scissors } from 'lucide-react';
import { format, startOfWeek, endOfWeek, eachDayOfInterval, addDays, subDays, addWeeks, subWeeks, addMonths, subMonths, startOfMonth, endOfMonth, isSameDay, isSameMonth, isToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { formatTimeOnlyBR } from '@/lib/dateUtils';

interface Appointment {
  id: string;
  customer_id: string;
  employee_id: string;
  service_id: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: 'agendado' | 'confirmado' | 'em_andamento' | 'concluido' | 'cancelado';
  notes?: string;
  customers?: { name: string; phone: string };
  employees?: { name: string };
  services?: { name: string; price: number; duration_minutes: number };
}

interface CalendarViewProps {
  appointments: Appointment[];
  onDateSelect?: (date: Date) => void;
  onAppointmentClick?: (appointment: Appointment) => void;
}

type ViewType = 'daily' | 'weekly' | 'monthly';

const CalendarView = ({ appointments, onDateSelect, onAppointmentClick }: CalendarViewProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewType, setViewType] = useState<ViewType>('weekly');

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'agendado': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'confirmado': return 'bg-green-100 text-green-800 border-green-200';
      case 'em_andamento': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'concluido': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'cancelado': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const getAppointmentsForDate = (date: Date) => {
    return appointments.filter(appointment => 
      isSameDay(new Date(appointment.appointment_date), date)
    );
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    if (viewType === 'daily') {
      setCurrentDate(direction === 'next' ? addDays(currentDate, 1) : subDays(currentDate, 1));
    } else if (viewType === 'weekly') {
      setCurrentDate(direction === 'next' ? addWeeks(currentDate, 1) : subWeeks(currentDate, 1));
    } else {
      setCurrentDate(direction === 'next' ? addMonths(currentDate, 1) : subMonths(currentDate, 1));
    }
  };

  const getDateRangeText = () => {
    if (viewType === 'daily') {
      return format(currentDate, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR });
    } else if (viewType === 'weekly') {
      const start = startOfWeek(currentDate, { weekStartsOn: 0 });
      const end = endOfWeek(currentDate, { weekStartsOn: 0 });
      return `${format(start, 'd MMM', { locale: ptBR })} - ${format(end, 'd MMM yyyy', { locale: ptBR })}`;
    } else {
      return format(currentDate, "MMMM 'de' yyyy", { locale: ptBR });
    }
  };

  const renderDailyView = () => {
    const dayAppointments = getAppointmentsForDate(currentDate);
    const hours = Array.from({ length: 11 }, (_, i) => i + 8); // 8h às 18h

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-2">
          {hours.map(hour => {
            const hourAppointments = dayAppointments.filter(apt => {
              const aptHour = new Date(apt.appointment_date).getHours();
              return aptHour === hour;
            });

            return (
              <div key={hour} className="flex border-b border-gray-100 pb-2">
                <div className="w-16 text-sm text-muted-foreground font-medium">
                  {hour}:00
                </div>
                <div className="flex-1 min-h-[60px]">
                  {hourAppointments.length > 0 ? (
                    <div className="space-y-1">
                      {hourAppointments.map(appointment => (
                        <div
                          key={appointment.id}
                          className={`p-2 rounded-md border cursor-pointer hover:shadow-sm transition-shadow ${getStatusColor(appointment.status)}`}
                          onClick={() => onAppointmentClick?.(appointment)}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <User className="w-3 h-3" />
                              <span className="text-xs font-medium">{appointment.customers?.name}</span>
                            </div>
                            <span className="text-xs">
                              {formatTimeOnlyBR(appointment.appointment_date)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <Scissors className="w-3 h-3" />
                            <span className="text-xs">{appointment.services?.name}</span>
                            <span className="text-xs text-muted-foreground">({appointment.services?.duration_minutes}min)</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                      Horário livre
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderWeeklyView = () => {
    const weekStart = startOfWeek(currentDate, { weekStartsOn: 0 });
    const weekDays = eachDayOfInterval({
      start: weekStart,
      end: endOfWeek(currentDate, { weekStartsOn: 0 })
    });

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-7 gap-2">
          {weekDays.map(day => {
            const dayAppointments = getAppointmentsForDate(day);
            const isCurrentDay = isToday(day);

            return (
              <div key={day.toISOString()} className="space-y-2">
                <div className={`text-center p-2 rounded-md ${isCurrentDay ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                  <div className="text-xs font-medium">
                    {format(day, 'EEE', { locale: ptBR })}
                  </div>
                  <div className="text-sm font-bold">
                    {format(day, 'd')}
                  </div>
                </div>
                <div className="min-h-[200px] space-y-1">
                  {dayAppointments.map(appointment => (
                    <div
                      key={appointment.id}
                      className={`p-1 rounded text-xs border cursor-pointer hover:shadow-sm transition-shadow ${getStatusColor(appointment.status)}`}
                      onClick={() => onAppointmentClick?.(appointment)}
                    >
                      <div className="font-medium truncate">{appointment.customers?.name}</div>
                      <div className="text-xs truncate">{appointment.services?.name}</div>
                      <div className="text-xs">
                        {appointment.start_time.slice(0, 5)}
                      </div>
                    </div>
                  ))}
                  {dayAppointments.length === 0 && (
                    <div 
                      className="h-8 border-2 border-dashed border-gray-200 rounded cursor-pointer hover:border-gray-300 transition-colors flex items-center justify-center"
                      onClick={() => onDateSelect?.(day)}
                    >
                      <span className="text-xs text-muted-foreground">+</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderMonthlyView = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
    const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
    
    const calendarDays = eachDayOfInterval({
      start: calendarStart,
      end: calendarEnd
    });

    const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map(day => (
            <div key={day} className="p-2 text-center text-sm font-medium text-muted-foreground">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map(day => {
            const dayAppointments = getAppointmentsForDate(day);
            const isCurrentMonth = isSameMonth(day, currentDate);
            const isCurrentDay = isToday(day);

            return (
              <div
                key={day.toISOString()}
                className={`min-h-[100px] p-1 border rounded cursor-pointer hover:bg-muted/50 transition-colors ${
                  isCurrentMonth ? 'bg-background' : 'bg-muted/20'
                } ${isCurrentDay ? 'ring-2 ring-primary' : ''}`}
                onClick={() => onDateSelect?.(day)}
              >
                <div className={`text-sm font-medium mb-1 ${
                  isCurrentMonth ? 'text-foreground' : 'text-muted-foreground'
                } ${isCurrentDay ? 'text-primary font-bold' : ''}`}>
                  {format(day, 'd')}
                </div>
                <div className="space-y-1">
                  {dayAppointments.slice(0, 3).map(appointment => (
                    <div
                      key={appointment.id}
                      className={`text-xs p-1 rounded border truncate ${getStatusColor(appointment.status)}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAppointmentClick?.(appointment);
                      }}
                    >
                      {appointment.customers?.name}
                    </div>
                  ))}
                  {dayAppointments.length > 3 && (
                    <div className="text-xs text-muted-foreground text-center">
                      +{dayAppointments.length - 3} mais
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Calendário de Agendamentos
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigateDate('prev')}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="min-w-[200px] text-center font-medium">
              {getDateRangeText()}
            </div>
            <Button variant="outline" size="sm" onClick={() => navigateDate('next')}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs value={viewType} onValueChange={(value) => setViewType(value as ViewType)} className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="daily">Diária</TabsTrigger>
            <TabsTrigger value="weekly">Semanal</TabsTrigger>
            <TabsTrigger value="monthly">Mensal</TabsTrigger>
          </TabsList>
          
          <TabsContent value="daily" className="space-y-4">
            {renderDailyView()}
          </TabsContent>
          
          <TabsContent value="weekly" className="space-y-4">
            {renderWeeklyView()}
          </TabsContent>
          
          <TabsContent value="monthly" className="space-y-4">
            {renderMonthlyView()}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default CalendarView;