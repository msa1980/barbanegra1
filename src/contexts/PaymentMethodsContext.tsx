import React, { createContext, useContext, useState, ReactNode } from 'react';
import { CreditCard, Banknote, Receipt } from 'lucide-react';

export interface PaymentMethod {
  value: string;
  label: string;
  icon: any;
  active: boolean;
}

interface PaymentMethodsContextType {
  paymentMethods: PaymentMethod[];
  setPaymentMethods: React.Dispatch<React.SetStateAction<PaymentMethod[]>>;
  getActivePaymentMethods: () => PaymentMethod[];
  getPaymentMethodLabel: (value: string) => string;
}

const PaymentMethodsContext = createContext<PaymentMethodsContextType | undefined>(undefined);

export const usePaymentMethods = () => {
  const context = useContext(PaymentMethodsContext);
  if (!context) {
    throw new Error('usePaymentMethods must be used within a PaymentMethodsProvider');
  }
  return context;
};

interface PaymentMethodsProviderProps {
  children: ReactNode;
}

export const PaymentMethodsProvider: React.FC<PaymentMethodsProviderProps> = ({ children }) => {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([
    { value: 'dinheiro', label: 'Dinheiro', icon: Banknote, active: true },
    { value: 'cartao_credito', label: 'Cartão de Crédito', icon: CreditCard, active: true },
    { value: 'cartao_debito', label: 'Cartão de Débito', icon: CreditCard, active: true },
    { value: 'pix', label: 'PIX', icon: CreditCard, active: true },
    { value: 'boleto', label: 'Boleto', icon: Receipt, active: true }
  ]);

  const getActivePaymentMethods = () => {
    return paymentMethods.filter(method => method.active);
  };

  const getPaymentMethodLabel = (value: string): string => {
    const method = paymentMethods.find(m => m.value === value);
    return method?.label || value;
  };

  return (
    <PaymentMethodsContext.Provider value={{
      paymentMethods,
      setPaymentMethods,
      getActivePaymentMethods,
      getPaymentMethodLabel
    }}>
      {children}
    </PaymentMethodsContext.Provider>
  );
};