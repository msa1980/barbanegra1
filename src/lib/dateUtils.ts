/**
 * Utilitários para formatação de datas no padrão brasileiro
 */

/**
 * Formata uma data para o padrão brasileiro dd/mm/yyyy HH:mm
 * @param dateString - String da data em formato ISO ou Date
 * @returns Data formatada no padrão brasileiro
 */
export const formatDateBR = (dateString: string | Date): string => {
  const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
  
  return date.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * Formata apenas a data para o padrão brasileiro dd/mm/yyyy
 * @param dateString - String da data em formato ISO ou Date
 * @returns Data formatada no padrão brasileiro
 */
export const formatDateOnlyBR = (dateString: string | Date): string => {
  const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
  
  return date.toLocaleDateString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
};

/**
 * Formata apenas o horário para o padrão brasileiro HH:mm
 * @param dateString - String da data em formato ISO ou Date
 * @returns Horário formatado no padrão brasileiro
 */
export const formatTimeOnlyBR = (dateString: string | Date): string => {
  const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
  
  return date.toLocaleTimeString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * Converte uma data para o formato ISO considerando o fuso horário de Brasília
 * @param date - Data a ser convertida
 * @returns String no formato ISO
 */
export const toISOStringBR = (date: Date): string => {
  // Ajusta para o fuso horário de Brasília (UTC-3)
  const brasiliaOffset = -3 * 60; // -3 horas em minutos
  const utc = date.getTime() + (date.getTimezoneOffset() * 60000);
  const brasiliaTime = new Date(utc + (brasiliaOffset * 60000));
  
  return brasiliaTime.toISOString();
};

/**
 * Converte uma string datetime-local para ISO considerando Brasília
 * @param datetimeLocal - String no formato datetime-local (YYYY-MM-DDTHH:mm)
 * @returns String no formato ISO
 */
export const datetimeLocalToISOBR = (datetimeLocal: string): string => {
  if (!datetimeLocal) return '';
  
  // Cria a data assumindo que é horário de Brasília
  const date = new Date(datetimeLocal);
  
  // Ajusta para UTC considerando o fuso de Brasília (GMT-3)
  // Brasília está 3 horas atrás do UTC, então somamos 3 horas
  const brasiliaOffset = 3 * 60; // +3 horas em minutos
  const adjustedDate = new Date(date.getTime() + (brasiliaOffset * 60000));
  
  return adjustedDate.toISOString();
};

/**
 * Converte uma string ISO para o formato datetime-local considerando Brasília
 * @param isoString - String no formato ISO
 * @returns String no formato datetime-local (YYYY-MM-DDTHH:mm)
 */
export const isoToDatetimeLocalBR = (isoString: string): string => {
  if (!isoString) return '';
  
  const date = new Date(isoString);
  
  // Ajusta para o horário de Brasília (GMT-3)
  // Brasília está 3 horas atrás do UTC, então subtraímos 3 horas
  const brasiliaOffset = -3 * 60; // -3 horas em minutos
  const brasiliaTime = new Date(date.getTime() + (brasiliaOffset * 60000));
  
  // Retorna no formato datetime-local
  return brasiliaTime.toISOString().slice(0, 16);
};

/**
 * Obtém a data atual no horário de Brasília
 * @returns Date object ajustado para Brasília
 */
export const getNowBR = (): Date => {
  const now = new Date();
  
  // Retorna a data atual já ajustada para Brasília usando toLocaleString
  const brasiliaTimeString = now.toLocaleString('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).replace(', ', 'T');
  
  return new Date(brasiliaTimeString);
};

/**
 * Obtém a data atual no formato datetime-local para Brasília
 * @returns String no formato datetime-local
 */
export const getNowDatetimeLocalBR = (): string => {
  return getNowBR().toISOString().slice(0, 16);
};

/**
 * Formata uma data no formato YYYY-MM-DD para o padrão brasileiro DD/MM/YYYY
 * @param dateString - String da data no formato YYYY-MM-DD
 * @returns Data formatada no padrão brasileiro DD/MM/YYYY
 */
export const formatDateInputBR = (dateString: string): string => {
  if (!dateString) return '';
  
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
};

/**
 * Converte uma data do formato brasileiro DD/MM/YYYY para o formato ISO YYYY-MM-DD
 * @param dateString - String da data no formato DD/MM/YYYY
 * @returns Data formatada no formato ISO YYYY-MM-DD
 */
export const convertBRDateToISO = (dateString: string): string => {
  if (!dateString) return '';
  
  const [day, month, year] = dateString.split('/');
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
};

/**
 * Converte uma data do formato ISO YYYY-MM-DD para o formato brasileiro DD/MM/YYYY
 * @param dateString - String da data no formato YYYY-MM-DD
 * @returns Data formatada no formato brasileiro DD/MM/YYYY
 */
export const convertISODateToBR = (dateString: string): string => {
  if (!dateString) return '';
  
  const [year, month, day] = dateString.split('-');
  return `${day}/${month}/${year}`;
};