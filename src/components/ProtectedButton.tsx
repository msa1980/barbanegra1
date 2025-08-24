import React from 'react';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/hooks/usePermissions';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Shield } from 'lucide-react';

interface ProtectedButtonProps {
  children: React.ReactNode;
  requiredPermission: keyof ReturnType<typeof usePermissions>;
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  onClick?: () => void;
  disabled?: boolean;
  showTooltip?: boolean;
  tooltipMessage?: string;
}

export const ProtectedButton: React.FC<ProtectedButtonProps> = ({
  children,
  requiredPermission,
  variant = 'default',
  size = 'default',
  className = '',
  onClick,
  disabled = false,
  showTooltip = true,
  tooltipMessage,
  ...props
}) => {
  const permissions = usePermissions();
  const hasPermission = permissions[requiredPermission];

  // Se não tem permissão, não renderizar o botão ou renderizar desabilitado com tooltip
  if (!hasPermission) {
    if (!showTooltip) {
      return null; // Não renderizar nada
    }

    const defaultTooltipMessage = tooltipMessage || 
      'Apenas o administrador principal pode realizar esta ação';

    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="inline-block">
              <Button
                variant={variant}
                size={size}
                className={`${className} opacity-50 cursor-not-allowed`}
                disabled={true}
                {...props}
              >
                {children}
              </Button>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <div className="flex items-center gap-2">
              <Shield className="h-3 w-3" />
              <span>{defaultTooltipMessage}</span>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  // Se tem permissão, renderizar o botão normalmente
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      onClick={onClick}
      disabled={disabled}
      {...props}
    >
      {children}
    </Button>
  );
};

export default ProtectedButton;