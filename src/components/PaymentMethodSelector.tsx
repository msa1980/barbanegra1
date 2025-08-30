import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CreditCard, Banknote, Smartphone, Receipt } from 'lucide-react';
import { usePaymentMethods } from '@/contexts/PaymentMethodsContext';

interface PaymentMethodSelectorProps {
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  placeholder?: string;
}

// Removido: agora usando contexto compartilhado

export const PaymentMethodSelector: React.FC<PaymentMethodSelectorProps> = ({ 
  value, 
  onValueChange, 
  className = "h-11 sm:h-10 text-base sm:text-sm",
  placeholder = "Selecione a forma de pagamento"
}: PaymentMethodSelectorProps) => {
  const { getActivePaymentMethods } = usePaymentMethods();
  const activePaymentMethods = getActivePaymentMethods();
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {activePaymentMethods.map((method) => {
          const Icon = method.icon;
          return (
            <SelectItem key={method.value} value={method.value}>
              <div className="flex items-center gap-2">
                <Icon className="h-4 w-4" />
                {method.label}
              </div>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
};

// Funções movidas para o contexto - não mais necessárias aqui