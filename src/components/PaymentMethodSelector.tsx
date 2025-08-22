import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CreditCard, Banknote, Smartphone, Receipt } from 'lucide-react';

interface PaymentMethodSelectorProps {
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
  placeholder?: string;
}

const paymentMethods = [
  { value: 'dinheiro', label: 'Dinheiro', icon: Banknote },
  { value: 'cartao_credito', label: 'Cartão de Crédito', icon: CreditCard },
  { value: 'cartao_debito', label: 'Cartão de Débito', icon: CreditCard },
  { value: 'pix', label: 'PIX', icon: Smartphone },
  { value: 'boleto', label: 'Boleto', icon: Receipt }
];

export const PaymentMethodSelector = ({ 
  value, 
  onValueChange, 
  className = "h-11 sm:h-10 text-base sm:text-sm",
  placeholder = "Selecione a forma de pagamento"
}: PaymentMethodSelectorProps) => {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {paymentMethods.map((method) => {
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

export const getPaymentMethodLabel = (value: string): string => {
  const method = paymentMethods.find(m => m.value === value);
  return method?.label || value;
};

export const getPaymentMethodIcon = (value: string) => {
  const method = paymentMethods.find(m => m.value === value);
  return method?.icon || Banknote;
};

export { paymentMethods };