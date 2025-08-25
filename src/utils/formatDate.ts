export function formatDate(date: Date | string): string {
  if (!date) return "";

  let dateObj: Date;
  
  if (typeof date === 'string') {
    // Se for uma string no formato YYYY-MM-DD, criar a data evitando problemas de fuso horário
    const [year, month, day] = date.split('-').map(Number);
    dateObj = new Date(year, month - 1, day);
  } else {
    dateObj = date;
  }

  const day = String(dateObj.getDate()).padStart(2, "0");
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const year = dateObj.getFullYear();

  return `${day}/${month}/${year}`;
}