import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { formatDateOnlyBR } from '@/lib/dateUtils';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  CreditCard, 
  Banknote, 
  Receipt, 
  Calendar,
  Filter,
  Download,
  Plus,
  Eye,
  Edit
} from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';

const FinancialPage = () => {
  const { toast } = useToast();
  const [selectedPeriod, setSelectedPeriod] = useState('30');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('all');

  // Dados mockados para demonstração
  const transactions = [
    {
      id: 1,
      date: '2024-01-22',
      time: '14:30',
      customer: 'Maria Silva',
      service: 'Corte + Escova',
      amount: 85.00,
      paymentMethod: 'card',
      status: 'completed',
      employee: 'Ana Costa'
    },
    {
      id: 2,
      date: '2024-01-22',
      time: '15:45',
      customer: 'Carla Santos',
      service: 'Coloração',
      amount: 150.00,
      paymentMethod: 'pix',
      status: 'completed',
      employee: 'Maria Silva'
    },
    {
      id: 3,
      date: '2024-01-22',
      time: '16:20',
      customer: 'Julia Oliveira',
      service: 'Manicure',
      amount: 45.00,
      paymentMethod: 'cash',
      status: 'pending',
      employee: 'Carla Santos'
    },
    {
      id: 4,
      date: '2024-01-21',
      time: '10:15',
      customer: 'Ana Costa',
      service: 'Tratamento Capilar',
      amount: 120.00,
      paymentMethod: 'card',
      status: 'completed',
      employee: 'Maria Silva'
    },
    {
      id: 5,
      date: '2024-01-21',
      time: '11:30',
      customer: 'Fernanda Lima',
      service: 'Pedicure',
      amount: 55.00,
      paymentMethod: 'pix',
      status: 'completed',
      employee: 'Ana Costa'
    }
  ];

  const expenses = [
    {
      id: 1,
      date: '2024-01-20',
      description: 'Produtos para cabelo',
      category: 'products',
      amount: 450.00,
      supplier: 'Distribuidora Beauty',
      status: 'paid'
    },
    {
      id: 2,
      date: '2024-01-18',
      description: 'Aluguel do salão',
      category: 'rent',
      amount: 2500.00,
      supplier: 'Imobiliária Central',
      status: 'paid'
    },
    {
      id: 3,
      date: '2024-01-15',
      description: 'Energia elétrica',
      category: 'utilities',
      amount: 280.00,
      supplier: 'Companhia Elétrica',
      status: 'paid'
    },
    {
      id: 4,
      date: '2024-01-25',
      description: 'Equipamentos de manicure',
      category: 'equipment',
      amount: 320.00,
      supplier: 'Equipamentos Pro',
      status: 'pending'
    }
  ];

  const financialStats = {
    totalRevenue: 28450.00,
    totalExpenses: 12380.00,
    netProfit: 16070.00,
    profitMargin: 56.5,
    averageTicket: 87.50,
    totalTransactions: 325,
    pendingPayments: 1250.00,
    cashFlow: 15820.00
  };

  const revenueByMethod = {
    card: { amount: 15200.00, percentage: 53.4, transactions: 178 },
    pix: { amount: 8950.00, percentage: 31.5, transactions: 102 },
    cash: { amount: 4300.00, percentage: 15.1, transactions: 45 }
  };

  const monthlyData = [
    { month: 'Jul', revenue: 22000, expenses: 10500 },
    { month: 'Ago', revenue: 24500, expenses: 11200 },
    { month: 'Set', revenue: 26800, expenses: 11800 },
    { month: 'Out', revenue: 25200, expenses: 12100 },
    { month: 'Nov', revenue: 27500, expenses: 12000 },
    { month: 'Dez', revenue: 28450, expenses: 12380 }
  ];

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'card': return <CreditCard className="h-4 w-4" />;
      case 'pix': return <DollarSign className="h-4 w-4" />;
      case 'cash': return <Banknote className="h-4 w-4" />;
      default: return <Receipt className="h-4 w-4" />;
    }
  };

  const getPaymentMethodName = (method: string) => {
    switch (method) {
      case 'card': return 'Cartão';
      case 'pix': return 'PIX';
      case 'cash': return 'Dinheiro';
      default: return 'Outro';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-100 text-green-800">Pago</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800">Pendente</Badge>;
      case 'cancelled':
        return <Badge className="bg-red-100 text-red-800">Cancelado</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getCategoryName = (category: string) => {
    switch (category) {
      case 'products': return 'Produtos';
      case 'rent': return 'Aluguel';
      case 'utilities': return 'Utilidades';
      case 'equipment': return 'Equipamentos';
      case 'marketing': return 'Marketing';
      case 'other': return 'Outros';
      default: return category;
    }
  };

  const filteredTransactions = transactions.filter(transaction => {
    const matchesPaymentMethod = selectedPaymentMethod === 'all' || transaction.paymentMethod === selectedPaymentMethod;
    return matchesPaymentMethod;
  });

  const handleExportReport = () => {
    toast({
      title: "Relatório exportado",
      description: "O relatório financeiro foi exportado com sucesso.",
    });
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2 sm:gap-3">
                <DollarSign className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600" />
                Financeiro
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground mt-1 sm:mt-2">Controle completo das finanças do seu salão</p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">Últimos 7 dias</SelectItem>
                  <SelectItem value="30">Últimos 30 dias</SelectItem>
                  <SelectItem value="90">Últimos 3 meses</SelectItem>
                  <SelectItem value="365">Último ano</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleExportReport} variant="outline" className="flex items-center justify-center gap-2">
                <Download className="h-4 w-4" />
                <span className="sm:inline">Exportar</span>
              </Button>
            </div>
          </div>
        </div>

        <Tabs defaultValue="overview" className="space-y-4 sm:space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
            <TabsTrigger value="overview" className="text-xs sm:text-sm">Visão Geral</TabsTrigger>
            <TabsTrigger value="transactions" className="text-xs sm:text-sm">Transações</TabsTrigger>
            <TabsTrigger value="expenses" className="text-xs sm:text-sm">Despesas</TabsTrigger>
            <TabsTrigger value="reports" className="text-xs sm:text-sm">Relatórios</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4 sm:space-y-6">
            {/* Cards de Estatísticas Principais */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Receita Total</CardTitle>
                  <TrendingUp className="h-4 w-4 text-green-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-green-600">R$ {financialStats.totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                  <p className="text-xs text-muted-foreground">
                    <span className="text-green-600">+12.5%</span> em relação ao mês anterior
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Despesas Totais</CardTitle>
                  <TrendingDown className="h-4 w-4 text-red-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-red-600">R$ {financialStats.totalExpenses.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                  <p className="text-xs text-muted-foreground">
                    <span className="text-red-600">+3.2%</span> em relação ao mês anterior
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Lucro Líquido</CardTitle>
                  <DollarSign className="h-4 w-4 text-purple-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-purple-600">R$ {financialStats.netProfit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                  <p className="text-xs text-muted-foreground">
                    Margem: {financialStats.profitMargin}%
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-xs sm:text-sm font-medium">Ticket Médio</CardTitle>
                  <Receipt className="h-4 w-4 text-blue-600" />
                </CardHeader>
                <CardContent>
                  <div className="text-lg sm:text-2xl font-bold text-blue-600">R$ {financialStats.averageTicket.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</div>
                  <p className="text-xs text-muted-foreground">
                    {financialStats.totalTransactions} transações
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Gráfico de Receita vs Despesas */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Receita vs Despesas</CardTitle>
                <CardDescription className="text-sm">Comparativo mensal dos últimos 6 meses</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-60 sm:h-80 flex items-end justify-between gap-2 sm:gap-4 p-2 sm:p-4">
                  {monthlyData.map((data, index) => (
                    <div key={index} className="flex flex-col items-center gap-1 sm:gap-2 flex-1">
                      <div className="text-xs font-medium">R$ {(data.revenue / 1000).toFixed(0)}k</div>
                      <div className="flex flex-col gap-1 w-full">
                        <div 
                          className="bg-green-500 rounded-t-md w-full transition-all hover:bg-green-600"
                          style={{ height: `${(data.revenue / 30000) * (window.innerWidth < 640 ? 100 : 150)}px` }}
                          title={`Receita: R$ ${data.revenue.toLocaleString()}`}
                        />
                        <div 
                          className="bg-red-500 rounded-b-md w-full transition-all hover:bg-red-600"
                          style={{ height: `${(data.expenses / 30000) * (window.innerWidth < 640 ? 100 : 150)}px` }}
                          title={`Despesas: R$ ${data.expenses.toLocaleString()}`}
                        />
                      </div>
                      <div className="text-xs text-muted-foreground">{data.month}</div>
                    </div>
                  ))}
                </div>
                <div className="flex justify-center gap-4 sm:gap-6 mt-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded" />
                    <span className="text-xs sm:text-sm">Receita</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded" />
                    <span className="text-xs sm:text-sm">Despesas</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Gráfico de Receita por Método de Pagamento */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Métodos de Pagamento</CardTitle>
                <CardDescription className="text-sm">Distribuição da receita por método de pagamento</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 sm:space-y-4">
                  {Object.entries(revenueByMethod).map(([method, data]) => (
                    <div key={method} className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                      <div className="flex items-center gap-2 sm:gap-3">
                        {getPaymentMethodIcon(method)}
                        <div>
                          <p className="text-sm sm:text-base font-medium">{getPaymentMethodName(method)}</p>
                          <p className="text-xs sm:text-sm text-muted-foreground">{data.transactions} transações</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm sm:text-base font-semibold">R$ {data.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        <p className="text-xs sm:text-sm text-muted-foreground">{data.percentage}%</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="transactions" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle className="text-base sm:text-lg">Transações Recentes</CardTitle>
                    <CardDescription className="text-sm">Histórico de pagamentos e vendas</CardDescription>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                    <Select value={selectedPaymentMethod} onValueChange={setSelectedPaymentMethod}>
                      <SelectTrigger className="w-full sm:w-40">
                        <SelectValue placeholder="Método" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        <SelectItem value="card">Cartão</SelectItem>
                        <SelectItem value="pix">PIX</SelectItem>
                        <SelectItem value="cash">Dinheiro</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button className="flex items-center justify-center gap-2">
                      <Plus className="h-4 w-4" />
                      <span className="sm:inline">Nova Transação</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 sm:space-y-4">
                  {filteredTransactions.map((transaction) => (
                    <div key={transaction.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 border rounded-lg gap-3 sm:gap-4">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                          {getPaymentMethodIcon(transaction.paymentMethod)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm sm:text-base font-medium truncate">{transaction.customer}</p>
                          <p className="text-xs sm:text-sm text-muted-foreground truncate">{transaction.service}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDateOnlyBR(transaction.date)} às {transaction.time} • {transaction.employee}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:flex-col sm:items-end sm:text-right">
                        <p className="font-semibold text-base sm:text-lg">R$ {transaction.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(transaction.status)}
                          <Button size="sm" variant="ghost">
                            <Eye className="h-3 w-3 sm:h-4 sm:w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="expenses" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <CardTitle className="text-base sm:text-lg">Despesas</CardTitle>
                    <CardDescription className="text-sm">Controle de gastos e despesas operacionais</CardDescription>
                  </div>
                  <Button className="flex items-center justify-center gap-2">
                    <Plus className="h-4 w-4" />
                    <span className="sm:inline">Nova Despesa</span>
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 sm:space-y-4">
                  {expenses.map((expense) => (
                    <div key={expense.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 border rounded-lg gap-3 sm:gap-4">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                          <Receipt className="h-4 w-4 sm:h-5 sm:w-5 text-red-600" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm sm:text-base font-medium truncate">{expense.description}</p>
                          <p className="text-xs sm:text-sm text-muted-foreground truncate">{getCategoryName(expense.category)}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDateOnlyBR(expense.date)} • {expense.supplier}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between sm:flex-col sm:items-end sm:text-right">
                        <p className="font-semibold text-base sm:text-lg text-red-600">- R$ {expense.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
                        <div className="flex items-center gap-2">
                          {getStatusBadge(expense.status)}
                          <Button size="sm" variant="ghost">
                            <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reports" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Relatórios Financeiros</CardTitle>
                <CardDescription className="text-sm">Gere relatórios detalhados para análise</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                  <Card className="border-2 border-dashed border-gray-300 hover:border-purple-400 transition-colors cursor-pointer">
                    <CardContent className="flex flex-col items-center justify-center p-4 sm:p-6 text-center">
                      <Receipt className="h-8 w-8 sm:h-12 sm:w-12 text-gray-400 mb-3 sm:mb-4" />
                      <h3 className="text-sm sm:text-base font-semibold mb-2">Relatório de Vendas</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">Análise detalhada das vendas por período</p>
                      <Button variant="outline" size="sm" className="text-xs sm:text-sm">Gerar Relatório</Button>
                    </CardContent>
                  </Card>

                  <Card className="border-2 border-dashed border-gray-300 hover:border-purple-400 transition-colors cursor-pointer">
                    <CardContent className="flex flex-col items-center justify-center p-4 sm:p-6 text-center">
                      <TrendingDown className="h-8 w-8 sm:h-12 sm:w-12 text-gray-400 mb-3 sm:mb-4" />
                      <h3 className="text-sm sm:text-base font-semibold mb-2">Relatório de Despesas</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">Controle de gastos por categoria</p>
                      <Button variant="outline" size="sm" className="text-xs sm:text-sm">Gerar Relatório</Button>
                    </CardContent>
                  </Card>

                  <Card className="border-2 border-dashed border-gray-300 hover:border-purple-400 transition-colors cursor-pointer">
                    <CardContent className="flex flex-col items-center justify-center p-4 sm:p-6 text-center">
                      <DollarSign className="h-8 w-8 sm:h-12 sm:w-12 text-gray-400 mb-3 sm:mb-4" />
                      <h3 className="text-sm sm:text-base font-semibold mb-2">Fluxo de Caixa</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">Entradas e saídas detalhadas</p>
                      <Button variant="outline" size="sm" className="text-xs sm:text-sm">Gerar Relatório</Button>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default FinancialPage;