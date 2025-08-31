import { useState, useEffect } from "react";
import { DollarSign, Lock, Unlock, CreditCard, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { createMonthlyFeeCheckoutSession, getMercadoPagoConfig } from "@/api/mercadopago";
import { saveMonthlyFeeConfig, getMonthlyFeeConfig, MonthlyFeeConfig as APIMonthlyFeeConfig, getLastApprovedPaymentDate, checkUserMonthlyFeeStatus } from "@/api/monthlyFeePayments";

// Senha específica para edição das configurações de mensalidade
const ADMIN_PASSWORD = "msa198320";

interface MonthlyFeeConfig {
  enabled: boolean;
  amount: number;
  description: string;
  dueDay: number; // Dia do mês para vencimento (1-31)
  gracePeriod: number; // Período de carência em dias
  autoRenewal: boolean;
  lastPaymentDate?: string;
  nextDueDate?: string;
  status: 'active' | 'inactive' | 'overdue' | 'pending';
}

interface MonthlyFeeSettingsProps {
  config?: MonthlyFeeConfig;
  onConfigUpdate?: (config: MonthlyFeeConfig) => void;
}

const MonthlyFeeSettings: React.FC<MonthlyFeeSettingsProps> = ({
  config = {
    enabled: false,
    amount: 1.00,
    description: "Mensalidade do sistema de gerenciamento",
    dueDay: 1,
    gracePeriod: 5,
    autoRenewal: true,
    status: 'inactive'
  },
  onConfigUpdate
}) => {
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [password, setPassword] = useState("");
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [monthlyFeeConfig, setMonthlyFeeConfig] = useState<MonthlyFeeConfig>(config);

  // Carregar configuração do banco de dados
  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      setIsLoading(true);
      const dbConfig = await getMonthlyFeeConfig();
      
      if (dbConfig) {
        const loadedConfig: MonthlyFeeConfig = {
          enabled: dbConfig.enabled,
          amount: dbConfig.amount,
          description: dbConfig.description,
          dueDay: dbConfig.due_day,
          gracePeriod: dbConfig.grace_period,
          autoRenewal: dbConfig.auto_renewal,
          status: dbConfig.status as 'active' | 'inactive' | 'overdue' | 'pending'
        };
        setMonthlyFeeConfig(loadedConfig);
        
        if (onConfigUpdate) {
          onConfigUpdate(loadedConfig);
        }
      }
    } catch (error) {
      console.error('Erro ao carregar configuração:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar configurações da mensalidade.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: ""
  });
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [mercadoPagoStatus, setMercadoPagoStatus] = useState<{
    hasValidToken: boolean;
    isTestMode: boolean;
    apiBaseUrl: string;
  } | null>(null);
  const [lastPaymentDate, setLastPaymentDate] = useState<string | null>(null);
  const [nextDueDate, setNextDueDate] = useState<string | null>(null);
  
  const { toast } = useToast();
  const { user } = useAuth();
  const mercadoPagoConfig = getMercadoPagoConfig();

  // Verificar status do Mercado Pago e carregar configurações ao carregar o componente
  useEffect(() => {
    setMercadoPagoStatus(mercadoPagoConfig);
    loadMonthlyFeeConfig();
    loadPaymentStatus();
  }, [user]);

  // Carregar status de pagamento completo (data de pagamento e próximo vencimento)
  const loadPaymentStatus = async () => {
    if (user?.email) {
      try {
        const status = await checkUserMonthlyFeeStatus(user.email);
        if (status.latestPayment?.payment_date) {
          setLastPaymentDate(status.latestPayment.payment_date);
        } else {
          setLastPaymentDate(null);
        }
        if (status.nextDueDate) {
          setNextDueDate(status.nextDueDate);
        }
      } catch (error) {
        console.error('Erro ao carregar status de pagamento:', error);
      }
    }
  };

  // Carregar configurações de mensalidade do banco de dados
  const loadMonthlyFeeConfig = async () => {
    try {
      const savedConfig = await getMonthlyFeeConfig();
      if (savedConfig) {
        const loadedConfig: MonthlyFeeConfig = {
          enabled: savedConfig.enabled,
          amount: savedConfig.amount,
          description: savedConfig.description,
          dueDay: savedConfig.due_day,
          gracePeriod: savedConfig.grace_period,
          autoRenewal: savedConfig.auto_renewal,
          status: savedConfig.enabled ? 'active' : 'inactive'
        };
        setMonthlyFeeConfig(loadedConfig);
        
        // Notificar o componente pai se houver callback
        if (onConfigUpdate) {
          onConfigUpdate(loadedConfig);
        }
      }
    } catch (error: any) {
      console.error('Erro ao carregar configurações:', error);
      toast({
        title: "Erro ao carregar configurações",
        description: "Não foi possível carregar as configurações salvas. Usando configurações padrão.",
        variant: "destructive",
      });
    }
  };

  // Verificar senha de administrador
  const handlePasswordSubmit = () => {
    if (password === ADMIN_PASSWORD) {
      setIsUnlocked(true);
      setIsPasswordDialogOpen(false);
      setPassword("");
      toast({
        title: "Acesso liberado",
        description: "Você pode agora editar as configurações de mensalidade.",
      });
    } else {
      toast({
        title: "Senha incorreta",
        description: "A senha informada não está correta.",
        variant: "destructive",
      });
      setPassword("");
    }
  };

  // Bloquear acesso
  const handleLock = () => {
    setIsUnlocked(false);
    toast({
      title: "Configurações bloqueadas",
      description: "As configurações de mensalidade foram bloqueadas.",
    });
  };

  // Atualizar configuração
  const handleConfigChange = (field: keyof MonthlyFeeConfig, value: any) => {
    const updatedConfig = { ...monthlyFeeConfig, [field]: value };
    setMonthlyFeeConfig(updatedConfig);
    
    if (onConfigUpdate) {
      onConfigUpdate(updatedConfig);
    }
  };

  // Salvar configurações
  const handleSaveConfig = async () => {
    try {
      const configToSave = {
        enabled: monthlyFeeConfig.enabled,
        amount: monthlyFeeConfig.amount,
        description: monthlyFeeConfig.description,
        due_day: monthlyFeeConfig.dueDay,
        grace_period: monthlyFeeConfig.gracePeriod,
        auto_renewal: monthlyFeeConfig.autoRenewal,
        mercadopago_test_mode: true // Sempre usar modo teste por padrão
      };

      await saveMonthlyFeeConfig(configToSave);
      
      toast({
        title: "Configurações salvas",
        description: "As configurações de mensalidade foram salvas com sucesso no banco de dados.",
      });
    } catch (error: any) {
      console.error('Erro ao salvar configurações:', error);
      toast({
        title: "Erro ao salvar",
        description: error.message || "Ocorreu um erro ao salvar as configurações.",
        variant: "destructive",
      });
    }
  };

  // Processar pagamento da mensalidade
  const handlePaymentSubmit = async () => {
    if (!paymentForm.customerName || !paymentForm.customerEmail) {
      toast({
        title: "Dados incompletos",
        description: "Por favor, preencha nome e email do cliente.",
        variant: "destructive",
      });
      return;
    }

    setIsProcessingPayment(true);
    
    try {
      const [firstName, ...lastNameParts] = paymentForm.customerName.split(' ');
      const lastName = lastNameParts.join(' ') || 'Cliente';
      
      await createMonthlyFeeCheckoutSession(
        {
          email: paymentForm.customerEmail,
          firstName: firstName,
          lastName: lastName,
          phone: paymentForm.customerPhone
        },
        monthlyFeeConfig.amount
      );
      
      // O redirecionamento acontece automaticamente na função acima
    } catch (error: any) {
      console.error('Erro ao processar pagamento:', error);
      toast({
        title: "Erro no pagamento",
        description: error.message || "Ocorreu um erro ao processar o pagamento.",
        variant: "destructive",
      });
    } finally {
      setIsProcessingPayment(false);
    }
  };

  // Formatar próxima data de vencimento
  const formatNextDueDate = () => {
    if (nextDueDate) {
      return new Date(nextDueDate + 'T00:00:00').toLocaleDateString('pt-BR');
    }
    return 'Não definido';
  };

  // Obter status da mensalidade com cor
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { label: 'Ativa', color: 'bg-green-100 text-green-800' },
      inactive: { label: 'Inativa', color: 'bg-gray-100 text-gray-800' },
      overdue: { label: 'Vencida', color: 'bg-red-100 text-red-800' },
      pending: { label: 'Pendente', color: 'bg-yellow-100 text-yellow-800' }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.inactive;
    
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${config.color}`}>
        {config.label}
      </span>
    );
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            Configurações de Mensalidade
          </CardTitle>
          <CardDescription>
            Carregando configurações...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg sm:text-xl flex items-center gap-2">
              <DollarSign className="w-5 h-5" />
              Configurações de Mensalidade
            </CardTitle>
            <CardDescription>
              Configure a mensalidade do sistema e processe pagamentos
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {getStatusBadge(monthlyFeeConfig.status)}
            {isUnlocked ? (
              <Button
                variant="outline"
                size="sm"
                onClick={handleLock}
                className="flex items-center gap-1"
              >
                <Unlock className="w-4 h-4" />
                Bloquear
              </Button>
            ) : (
              <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex items-center gap-1"
                  >
                    <Lock className="w-4 h-4" />
                    Desbloquear
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Senha de Administrador</DialogTitle>
                    <DialogDescription>
                      Digite a senha para editar as configurações de mensalidade.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="admin-password">Senha</Label>
                      <Input
                        id="admin-password"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handlePasswordSubmit()}
                        placeholder="Digite a senha de administrador"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setIsPasswordDialogOpen(false);
                        setPassword("");
                      }}
                    >
                      Cancelar
                    </Button>
                    <Button onClick={handlePasswordSubmit}>
                      Confirmar
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Status da Configuração do Mercado Pago */}
        <div className="p-4 border rounded-lg bg-gray-50">
          <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            Status da Integração Mercado Pago
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              {mercadoPagoStatus?.hasValidToken ? (
                <CheckCircle className="w-5 h-5 text-green-600" />
              ) : (
                <XCircle className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm">
                <strong>Token de Acesso:</strong>{' '}
                {mercadoPagoStatus?.hasValidToken ? (
                  <span className="text-green-600">Configurado</span>
                ) : (
                  <span className="text-red-600">Não configurado</span>
                )}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {mercadoPagoStatus?.isTestMode ? (
                <AlertCircle className="w-5 h-5 text-yellow-600" />
              ) : (
                <CheckCircle className="w-5 h-5 text-green-600" />
              )}
              <span className="text-sm">
                <strong>Modo:</strong>{' '}
                {mercadoPagoStatus?.isTestMode ? (
                  <span className="text-yellow-600">Teste</span>
                ) : (
                  <span className="text-green-600">Produção</span>
                )}
              </span>
            </div>
          </div>
          {!mercadoPagoStatus?.hasValidToken && (
            <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md">
              <p className="text-sm text-red-800">
                <strong>⚠️ Atenção:</strong> O token do Mercado Pago não está configurado corretamente. 
                Verifique o arquivo .env e configure a variável VITE_MERCADOPAGO_ACCESS_TOKEN.
              </p>
            </div>
          )}
        </div>
        {/* Status e Informações Gerais */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-600">Valor da Mensalidade</Label>
            <div className="text-2xl font-bold text-green-600">
              R$ {monthlyFeeConfig.amount.toFixed(2)}
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-600">Data de Pagamento</Label>
            <div className="text-lg font-semibold">
              {lastPaymentDate ? new Date(lastPaymentDate).toLocaleDateString('pt-BR') : 'Nenhum pagamento'}
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-600">Próximo Vencimento</Label>
            <div className="text-lg font-semibold">
              {formatNextDueDate()}
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-600">Período de Carência</Label>
            <div className="text-lg font-semibold">
              {monthlyFeeConfig.gracePeriod} dias
            </div>
          </div>
        </div>

        {/* Configurações (só aparecem quando desbloqueado) */}
        {isUnlocked && (
          <div className="space-y-4 p-4 border rounded-lg bg-blue-50">
            <h3 className="font-semibold text-blue-900 mb-4">Configurações Administrativas</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="monthly-fee-enabled">Mensalidade Ativa</Label>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="monthly-fee-enabled"
                    checked={monthlyFeeConfig.enabled}
                    onCheckedChange={(checked) => handleConfigChange('enabled', checked)}
                  />
                  <span className="text-sm text-gray-600">
                    {monthlyFeeConfig.enabled ? 'Ativada' : 'Desativada'}
                  </span>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="monthly-fee-amount">Valor (R$)</Label>
                <Input
                  id="monthly-fee-amount"
                  type="number"
                  step="0.01"
                  min="0"
                  value={monthlyFeeConfig.amount}
                  onChange={(e) => handleConfigChange('amount', parseFloat(e.target.value) || 0)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="due-day">Dia de Vencimento</Label>
                <Input
                  id="due-day"
                  type="number"
                  min="1"
                  max="31"
                  value={monthlyFeeConfig.dueDay}
                  onChange={(e) => handleConfigChange('dueDay', parseInt(e.target.value) || 1)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="grace-period">Período de Carência (dias)</Label>
                <Input
                  id="grace-period"
                  type="number"
                  min="0"
                  max="30"
                  value={monthlyFeeConfig.gracePeriod}
                  onChange={(e) => handleConfigChange('gracePeriod', parseInt(e.target.value) || 0)}
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Descrição</Label>
              <Input
                id="description"
                value={monthlyFeeConfig.description}
                onChange={(e) => handleConfigChange('description', e.target.value)}
                placeholder="Descrição da mensalidade"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="auto-renewal">Renovação Automática</Label>
              <div className="flex items-center space-x-2">
                <Switch
                  id="auto-renewal"
                  checked={monthlyFeeConfig.autoRenewal}
                  onCheckedChange={(checked) => handleConfigChange('autoRenewal', checked)}
                />
                <span className="text-sm text-gray-600">
                  {monthlyFeeConfig.autoRenewal ? 'Ativada' : 'Desativada'}
                </span>
              </div>
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button onClick={handleSaveConfig} className="flex-1">
                Salvar Configurações
              </Button>
            </div>
          </div>
        )}

        {/* Seção de Pagamento */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-gray-900">Processar Pagamento</h3>
            <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  className="flex items-center gap-2"
                  disabled={!monthlyFeeConfig.enabled || !mercadoPagoStatus?.hasValidToken}
                >
                  <CreditCard className="w-4 h-4" />
                  Pagar Mensalidade
                </Button>
              </DialogTrigger>
              {(!monthlyFeeConfig.enabled || !mercadoPagoStatus?.hasValidToken) && (
                <div className="text-xs text-gray-500 mt-1">
                  {!monthlyFeeConfig.enabled && "Mensalidade desativada"}
                  {!monthlyFeeConfig.enabled && !mercadoPagoStatus?.hasValidToken && " • "}
                  {!mercadoPagoStatus?.hasValidToken && "Token do Mercado Pago inválido"}
                </div>
              )}
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Pagamento da Mensalidade</DialogTitle>
                  <DialogDescription>
                    Preencha os dados para processar o pagamento de R$ {monthlyFeeConfig.amount.toFixed(2)}
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="customer-name">Nome Completo *</Label>
                    <Input
                      id="customer-name"
                      value={paymentForm.customerName}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, customerName: e.target.value }))}
                      placeholder="Nome completo do cliente"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customer-email">Email *</Label>
                    <Input
                      id="customer-email"
                      type="email"
                      value={paymentForm.customerEmail}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, customerEmail: e.target.value }))}
                      placeholder="email@exemplo.com"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customer-phone">Telefone</Label>
                    <Input
                      id="customer-phone"
                      value={paymentForm.customerPhone}
                      onChange={(e) => setPaymentForm(prev => ({ ...prev, customerPhone: e.target.value }))}
                      placeholder="(11) 99999-9999"
                    />
                  </div>
                  
                  {/* Status da configuração do Mercado Pago */}
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <div className="text-sm">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium">Status do Mercado Pago:</span>
                        <span className={`px-2 py-1 rounded text-xs ${
                          mercadoPagoConfig.hasValidToken 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {mercadoPagoConfig.hasValidToken ? 'Configurado' : 'Modo Simulação'}
                        </span>
                      </div>
                      {mercadoPagoConfig.isTestMode && (
                        <div className="text-xs text-gray-600">
                          Modo de teste ativo
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    variant="outline"
                    onClick={() => setIsPaymentDialogOpen(false)}
                    disabled={isProcessingPayment}
                  >
                    Cancelar
                  </Button>
                  <Button 
                    onClick={handlePaymentSubmit}
                    disabled={isProcessingPayment}
                  >
                    {isProcessingPayment ? 'Processando...' : 'Pagar Agora'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          
          {!monthlyFeeConfig.enabled && (
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                ⚠️ A mensalidade está desativada. Ative nas configurações para processar pagamentos.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default MonthlyFeeSettings;