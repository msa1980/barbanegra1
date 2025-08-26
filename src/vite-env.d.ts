/// <reference types="vite/client" />

// Declarações de tipos para jsPDF e jspdf-autotable
declare module 'jspdf' {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
    lastAutoTable?: {
      finalY: number;
    };
  }
}

declare module 'jspdf-autotable';