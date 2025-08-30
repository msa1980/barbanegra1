import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { formatDateOnlyBR } from '@/lib/dateUtils';
import { PaymentMethodSelector } from '@/components/PaymentMethodSelector';
import { usePaymentMethods } from '@/contexts/PaymentMethodsContext';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { 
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
  Edit,
  Trash2,
  BarChart3,
  X
} from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';

const FinancialPage = () => {
  const { toast } = useToast();
  const [selectedPeriod, setSelectedPeriod] = useState('30');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('all');
  const [isPaymentMethodDialogOpen, setIsPaymentMethodDialogOpen] = useState(false);
  const [editingPaymentMethod, setEditingPaymentMethod] = useState<any>(null);
  const [paymentMethodForm, setPaymentMethodForm] = useState({
    name: '',
    description: '',
    active: true
  });
  
  // Estados para dados reais do banco
  const [transactions, setTransactions] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isTransactionDialogOpen, setIsTransactionDialogOpen] = useState(false);
  const [isExpenseDialogOpen, setIsExpenseDialogOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<any>(null);
  const [editingExpense, setEditingExpense] = useState<any>(null);
  const [transactionForm, setTransactionForm] = useState({
    customer_id: '',
    customer_name: '',
    service_name: '',
    amount: '',
    payment_method: 'dinheiro',
    status: 'pago'
  });
  const [customers, setCustomers] = useState<any[]>([]);
  const [showNewCustomerForm, setShowNewCustomerForm] = useState(false);
  const [newCustomerForm, setNewCustomerForm] = useState({
    name: '',
    phone: '',
    email: ''
  });
  const [expenseForm, setExpenseForm] = useState({
    description: '',
    category: 'products',
    amount: '',
    supplier: '',
    status: 'paid'
  });

  // Usando contexto compartilhado dos métodos de pagamento
  const { paymentMethods, setPaymentMethods } = usePaymentMethods();

  // Função para buscar clientes
  const fetchCustomers = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('name');

      if (error) throw error;
      setCustomers(data || []);
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
    }
  };

  // Função para buscar dados do banco
  const fetchFinancialData = async () => {
    try {
      setLoading(true);
      
      // Buscar transações (receitas) da tabela financial_transactions
      const { data: revenueData, error: revenueError } = await supabase
        .from('financial_transactions')
        .select('*')
        .eq('type', 'receita')
        .order('created_at', { ascending: false });

      if (revenueError) {
        console.error('Erro ao buscar receitas:', revenueError);
        throw revenueError;
      }

      // Buscar despesas da tabela financial_transactions
      const { data: expenseData, error: expenseError } = await supabase
        .from('financial_transactions')
        .select('*')
        .eq('type', 'despesa')
        .order('created_at', { ascending: false });

      if (expenseError) {
        console.error('Erro ao buscar despesas:', expenseError);
        throw expenseError;
      }

      console.log('Dados de receitas encontrados:', revenueData?.length || 0);
      console.log('Dados de despesas encontrados:', expenseData?.length || 0);

      // Transformar dados de receitas para o formato esperado
      const formattedTransactions = (revenueData || []).map(transaction => {
        // Extrair nome do cliente e serviço das notas ou descrição
        const notes = transaction.notes || '';
        const description = transaction.description || '';
        
        // Tentar extrair cliente das notas (formato: "Cliente: Nome, Serviço: Serviço")
        const clienteMatch = notes.match(/Cliente: ([^,]+)/);
        const servicoMatch = notes.match(/Serviço: (.+)/);
        
        const customerName = clienteMatch ? clienteMatch[1].trim() : 'Cliente não informado';
        const serviceName = servicoMatch ? servicoMatch[1].trim() : description.split(' - ')[0] || 'Serviço';
        
        return {
          id: transaction.id,
          date: transaction.transaction_date,
          time: new Date(transaction.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
          customer: customerName,
          customer_id: null,
          service: serviceName,
          amount: parseFloat(transaction.amount),
          paymentMethod: transaction.payment_method || 'dinheiro',
          status: 'completed',
          employee: 'Funcionário'
        };
      });

      // Transformar dados de despesas para o formato esperado
      const formattedExpenses = (expenseData || []).map(expense => ({
        id: expense.id,
        date: expense.transaction_date,
        description: expense.description,
        category: expense.category || 'outros',
        amount: parseFloat(expense.amount),
        supplier: 'Fornecedor',
        status: 'paid'
      }));

      console.log('Transações formatadas:', formattedTransactions.length);
      console.log('Despesas formatadas:', formattedExpenses.length);

      setTransactions(formattedTransactions);
      setExpenses(formattedExpenses);
      
    } catch (error) {
      console.error('Erro ao buscar dados financeiros:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar dados financeiros",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  
  useEffect(() => {
    fetchFinancialData();
    fetchCustomers();
  }, []);



  // Calcular receita por método de pagamento baseado nos dados reais
  const calculateRevenueByMethod = () => {
    const totalRevenue = transactions.reduce((sum, t) => sum + t.amount, 0);
    
    const methodTotals = {
      card: transactions.filter(t => t.paymentMethod === 'cartao_credito' || t.paymentMethod === 'cartao_debito').reduce((sum, t) => sum + t.amount, 0),
      pix: transactions.filter(t => t.paymentMethod === 'pix').reduce((sum, t) => sum + t.amount, 0),
      cash: transactions.filter(t => t.paymentMethod === 'dinheiro').reduce((sum, t) => sum + t.amount, 0)
    };
    
    const methodCounts = {
      card: transactions.filter(t => t.paymentMethod === 'cartao_credito' || t.paymentMethod === 'cartao_debito').length,
      pix: transactions.filter(t => t.paymentMethod === 'pix').length,
      cash: transactions.filter(t => t.paymentMethod === 'dinheiro').length
    };
    
    return {
      card: { 
        amount: methodTotals.card, 
        percentage: totalRevenue > 0 ? Math.round((methodTotals.card / totalRevenue) * 100) : 0, 
        transactions: methodCounts.card 
      },
      pix: { 
        amount: methodTotals.pix, 
        percentage: totalRevenue > 0 ? Math.round((methodTotals.pix / totalRevenue) * 100) : 0, 
        transactions: methodCounts.pix 
      },
      cash: { 
        amount: methodTotals.cash, 
        percentage: totalRevenue > 0 ? Math.round((methodTotals.cash / totalRevenue) * 100) : 0, 
        transactions: methodCounts.cash 
      }
    };
  };

  // Calcular dados mensais baseado nos dados reais
  const calculateMonthlyData = () => {
    const months = ['Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const currentDate = new Date();
    
    return months.map((month, index) => {
      const monthNumber = currentDate.getMonth() - (5 - index);
      const year = monthNumber < 0 ? currentDate.getFullYear() - 1 : currentDate.getFullYear();
      const adjustedMonth = monthNumber < 0 ? 12 + monthNumber : monthNumber;
      
      const monthRevenue = transactions
        .filter(t => {
          const transactionDate = new Date(t.date);
          return transactionDate.getMonth() === adjustedMonth && transactionDate.getFullYear() === year;
        })
        .reduce((sum, t) => sum + t.amount, 0);
      
      const monthExpenses = expenses
        .filter(e => {
          const expenseDate = new Date(e.date);
          return expenseDate.getMonth() === adjustedMonth && expenseDate.getFullYear() === year;
        })
        .reduce((sum, e) => sum + e.amount, 0);
      
      return {
        month,
        revenue: monthRevenue,
        expenses: monthExpenses
      };
    });
  };

  const revenueByMethod = calculateRevenueByMethod();
  const monthlyData = calculateMonthlyData();

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'card': return <CreditCard className="h-4 w-4" />;
      case 'pix': return <CreditCard className="h-4 w-4" />;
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
      case 'paid':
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

  // Calcular estatísticas baseadas nos dados reais
  const calculateStats = () => {
    const totalRevenue = transactions
      .filter(t => t.status === 'completed')
      .reduce((sum, t) => sum + t.amount, 0);
    
    const totalExpenses = expenses
      .filter(e => e.status === 'paid')
      .reduce((sum, e) => sum + e.amount, 0);
    
    const netProfit = totalRevenue - totalExpenses;
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0;
    const averageTicket = transactions.length > 0 ? totalRevenue / transactions.length : 0;
    const pendingPayments = transactions
      .filter(t => t.status === 'pending')
      .reduce((sum, t) => sum + t.amount, 0);
    
    return {
      totalRevenue,
      totalExpenses,
      netProfit,
      profitMargin,
      averageTicket,
      totalTransactions: transactions.length,
      pendingPayments,
      cashFlow: netProfit
    };
  };

  const financialStats = calculateStats();
  
  // Função para salvar forma de pagamento
  const handleSavePaymentMethod = async () => {
    try {
      if (editingPaymentMethod) {
        // Atualizar o método de pagamento existente
        setPaymentMethods(prev => 
          prev.map(method => 
            method.value === editingPaymentMethod.value 
              ? { ...method, label: paymentMethodForm.name, active: paymentMethodForm.active }
              : method
          )
        );
        toast({
          title: "Forma de pagamento atualizada!",
          description: `${paymentMethodForm.name} foi atualizada com sucesso.`
        });
      } else {
        // Adicionar novo método de pagamento
        const newMethod = {
          value: paymentMethodForm.name.toLowerCase().replace(/\s+/g, '_'),
          label: paymentMethodForm.name,
          icon: CreditCard,
          active: paymentMethodForm.active
        };
        setPaymentMethods(prev => [...prev, newMethod]);
        toast({
          title: "Forma de pagamento criada!",
          description: `${paymentMethodForm.name} foi adicionada com sucesso.`
        });
      }
      
      setIsPaymentMethodDialogOpen(false);
      setEditingPaymentMethod(null);
      setPaymentMethodForm({
        name: '',
        description: '',
        active: true
      });
    } catch (error) {
      console.error('Erro ao salvar forma de pagamento:', error);
      toast({
        title: "Erro",
        description: "Erro ao salvar forma de pagamento",
        variant: "destructive"
      });
    }
  };

  // Função para gerar relatório de vendas
  const generateSalesReport = () => {
    try {
      const doc = new jsPDF();
      
      // Título do relatório
      doc.setFontSize(20);
      doc.text('Relatório de Vendas', 20, 20);
      
      // Data do relatório
      doc.setFontSize(12);
      doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, 20, 35);
      
      // Estatísticas de vendas
      const stats = calculateStats();
      doc.setFontSize(14);
      doc.text('Resumo de Vendas:', 20, 55);
      doc.setFontSize(12);
      doc.text(`Receita Total: R$ ${stats.totalRevenue.toFixed(2)}`, 20, 70);
      doc.text(`Total de Transações: ${stats.totalTransactions}`, 20, 80);
      doc.text(`Ticket Médio: R$ ${stats.averageTicket.toFixed(2)}`, 20, 90);
      
      // Tabela de transações
      const tableData = transactions.map(t => [
        new Date(t.date).toLocaleDateString('pt-BR'),
        t.customer,
        t.service,
        `R$ ${t.amount.toFixed(2)}`,
        getPaymentMethodName(t.paymentMethod)
      ]);
      
      autoTable(doc, {
        head: [['Data', 'Cliente', 'Serviço', 'Valor', 'Pagamento']],
        body: tableData,
        startY: 110,
        styles: { fontSize: 10 },
        headStyles: { fillColor: [147, 51, 234] }
      });
      
      doc.save('relatorio-vendas.pdf');
      
      toast({
        title: "Relatório gerado!",
        description: "Relatório de vendas foi baixado com sucesso."
      });
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      toast({
        title: "Erro",
        description: "Erro ao gerar relatório de vendas",
        variant: "destructive"
      });
    }
  };

  // Função para gerar relatório de despesas
  const generateExpensesReport = () => {
    try {
      const doc = new jsPDF();
      
      // Título do relatório
      doc.setFontSize(20);
      doc.text('Relatório de Despesas', 20, 20);
      
      // Data do relatório
      doc.setFontSize(12);
      doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, 20, 35);
      
      // Estatísticas de despesas
      const stats = calculateStats();
      doc.setFontSize(14);
      doc.text('Resumo de Despesas:', 20, 55);
      doc.setFontSize(12);
      doc.text(`Total de Despesas: R$ ${stats.totalExpenses.toFixed(2)}`, 20, 70);
      doc.text(`Número de Despesas: ${expenses.length}`, 20, 80);
      
      // Despesas por categoria
      const expensesByCategory = expenses.reduce((acc, expense) => {
        const category = getCategoryName(expense.category);
        acc[category] = (acc[category] || 0) + expense.amount;
        return acc;
      }, {} as Record<string, number>);
      
      let yPos = 100;
      doc.text('Despesas por Categoria:', 20, yPos);
      yPos += 15;
      
      Object.entries(expensesByCategory).forEach(([category, amount]) => {
        doc.text(`${category}: R$ ${amount.toFixed(2)}`, 30, yPos);
        yPos += 10;
      });
      
      // Tabela de despesas
      const tableData = expenses.map(e => [
        new Date(e.date).toLocaleDateString('pt-BR'),
        e.description,
        getCategoryName(e.category),
        `R$ ${e.amount.toFixed(2)}`,
        e.status === 'paid' ? 'Pago' : 'Pendente'
      ]);
      
      autoTable(doc, {
          head: [['Data', 'Descrição', 'Categoria', 'Valor', 'Status']],
          body: tableData,
          startY: yPos + 10,
          styles: { fontSize: 10 },
          headStyles: { fillColor: [147, 51, 234] }
        });
      
      doc.save('relatorio-despesas.pdf');
      
      toast({
        title: "Relatório gerado!",
        description: "Relatório de despesas foi baixado com sucesso."
      });
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      toast({
        title: "Erro",
        description: "Erro ao gerar relatório de despesas",
        variant: "destructive"
      });
    }
  };

  // Função para gerar relatório de fluxo de caixa
  const generateCashFlowReport = () => {
    try {
      const doc = new jsPDF();
      
      // Título do relatório
      doc.setFontSize(20);
      doc.text('Relatório de Fluxo de Caixa', 20, 20);
      
      // Data do relatório
      doc.setFontSize(12);
      doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, 20, 35);
      
      // Estatísticas de fluxo de caixa
      const stats = calculateStats();
      doc.setFontSize(14);
      doc.text('Resumo do Fluxo de Caixa:', 20, 55);
      doc.setFontSize(12);
      doc.text(`Entradas (Receitas): R$ ${stats.totalRevenue.toFixed(2)}`, 20, 70);
      doc.text(`Saídas (Despesas): R$ ${stats.totalExpenses.toFixed(2)}`, 20, 80);
      doc.text(`Saldo Líquido: R$ ${stats.netProfit.toFixed(2)}`, 20, 90);
      doc.text(`Margem de Lucro: ${stats.profitMargin.toFixed(1)}%`, 20, 100);
      
      // Análise por método de pagamento
      doc.setFontSize(14);
      doc.text('Receitas por Método de Pagamento:', 20, 120);
      doc.setFontSize(12);
      
      const revenueByMethod = calculateRevenueByMethod();
      let yPos = 135;
      
      Object.entries(revenueByMethod).forEach(([method, data]) => {
        const methodName = getPaymentMethodName(method);
        doc.text(`${methodName}: R$ ${data.amount.toFixed(2)} (${data.percentage}%)`, 30, yPos);
        yPos += 10;
      });
      
      // Dados mensais
      const monthlyData = calculateMonthlyData();
      const tableData = monthlyData.map(m => [
        m.month,
        `R$ ${m.revenue.toFixed(2)}`,
        `R$ ${m.expenses.toFixed(2)}`,
        `R$ ${(m.revenue - m.expenses).toFixed(2)}`
      ]);
      
      autoTable(doc, {
          head: [['Mês', 'Receitas', 'Despesas', 'Saldo']],
          body: tableData,
          startY: yPos + 10,
          styles: { fontSize: 10 },
          headStyles: { fillColor: [147, 51, 234] }
        });
      
      doc.save('relatorio-fluxo-caixa.pdf');
      
      toast({
        title: "Relatório gerado!",
        description: "Relatório de fluxo de caixa foi baixado com sucesso."
      });
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      toast({
        title: "Erro",
        description: "Erro ao gerar relatório de fluxo de caixa",
        variant: "destructive"
      });
    }
  };

  const handleExportReport = () => {
    try {
      const doc = new jsPDF();
      
      // Título do relatório
      doc.setFontSize(20);
      doc.text('Relatório Financeiro', 20, 20);
      
      // Data do relatório
      doc.setFontSize(12);
      doc.text(`Data: ${new Date().toLocaleDateString('pt-BR')}`, 20, 35);
      
      // Estatísticas gerais
      const stats = calculateStats();
      doc.setFontSize(14);
      doc.text('Resumo Financeiro:', 20, 55);
      doc.setFontSize(12);
      doc.text(`Receita Total: R$ ${stats.totalRevenue.toFixed(2)}`, 20, 70);
      doc.text(`Despesas Totais: R$ ${stats.totalExpenses.toFixed(2)}`, 20, 80);
      doc.text(`Lucro Líquido: R$ ${stats.netProfit.toFixed(2)}`, 20, 90);
      doc.text(`Ticket Médio: R$ ${stats.averageTicket.toFixed(2)}`, 20, 100);
      
      // Tabela de transações
      if (transactions.length > 0) {
        doc.setFontSize(14);
        doc.text('Transações:', 20, 120);
        
        const transactionData = transactions.map(transaction => [
          transaction.date,
          transaction.customer,
          transaction.service,
          `R$ ${transaction.amount.toFixed(2)}`,
          transaction.paymentMethod,
          transaction.status === 'completed' ? 'Pago' : 'Pendente'
        ]);
        
        autoTable(doc, {
          startY: 130,
          head: [['Data', 'Cliente', 'Serviço', 'Valor', 'Pagamento', 'Status']],
          body: transactionData,
          theme: 'grid',
          styles: { fontSize: 8 }
        });
      }
      
      // Tabela de despesas
      if (expenses.length > 0) {
        const finalY = doc.lastAutoTable ? doc.lastAutoTable.finalY + 20 : 160;
        doc.setFontSize(14);
        doc.text('Despesas:', 20, finalY);
        
        const expenseData = expenses.map(expense => [
          expense.date,
          expense.description,
          expense.category,
          `R$ ${expense.amount.toFixed(2)}`,
          expense.status === 'paid' ? 'Pago' : 'Pendente'
        ]);
        
        autoTable(doc, {
          startY: finalY + 10,
          head: [['Data', 'Descrição', 'Categoria', 'Valor', 'Status']],
          body: expenseData,
          theme: 'grid',
          styles: { fontSize: 8 }
        });
      }
      
      // Salvar o PDF
      doc.save(`relatorio-financeiro-${new Date().toISOString().split('T')[0]}.pdf`);
      
      toast({
        title: "Relatório exportado",
        description: "O relatório foi exportado com sucesso!"
      });
    } catch (error) {
      console.error('Erro ao exportar relatório:', error);
      toast({
        title: "Erro",
        description: "Erro ao exportar relatório",
        variant: "destructive"
      });
    }
  };
  
  // Função para criar nova transação
  const handleCreateTransaction = async () => {
    try {
      // Validar campos obrigatórios
      if (!transactionForm.customer_name.trim()) {
        toast({
          title: "Erro",
          description: "Por favor, selecione um cliente",
          variant: "destructive"
        });
        return;
      }

      if (!transactionForm.service_name.trim()) {
        toast({
          title: "Erro",
          description: "Por favor, informe o nome do serviço",
          variant: "destructive"
        });
        return;
      }

      if (!transactionForm.amount || parseFloat(transactionForm.amount) <= 0) {
        toast({
          title: "Erro",
          description: "Por favor, informe um valor válido",
          variant: "destructive"
        });
        return;
      }

      // Inserir transação na tabela financial_transactions
      const { data, error } = await supabase
        .from('financial_transactions')
        .insert({
          type: 'receita',
          description: `${transactionForm.service_name} - ${transactionForm.customer_name}`,
          amount: parseFloat(transactionForm.amount),
          payment_method: transactionForm.payment_method,
          transaction_date: new Date().toISOString().split('T')[0],
          notes: `Cliente: ${transactionForm.customer_name}, Serviço: ${transactionForm.service_name}`
        })
        .select()
        .single();

      if (error) {
        console.error('Erro do Supabase:', error);
        throw error;
      }

      console.log('Transação criada com sucesso:', data);

      // Recarregar dados financeiros para atualizar a interface
      await fetchFinancialData();
      
      resetForm();
      
      toast({
        title: "Sucesso",
        description: "Transação criada com sucesso!"
      });
    } catch (error) {
      console.error('Erro ao criar transação:', error);
      toast({
        title: "Erro",
        description: `Erro ao criar transação: ${error.message || 'Erro desconhecido'}`,
        variant: "destructive"
      });
    }
  };
  
  // Função para criar nova despesa
  const handleCreateExpense = async () => {
    try {
      // Inserir despesa na tabela financial_transactions
      const { data, error } = await supabase
        .from('financial_transactions')
        .insert({
          type: 'despesa',
          description: expenseForm.description,
          category: expenseForm.category,
          amount: parseFloat(expenseForm.amount),
          transaction_date: new Date().toISOString().split('T')[0],
          notes: `Fornecedor: ${expenseForm.supplier}, Status: ${expenseForm.status}`
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      // Recarregar dados financeiros para atualizar a interface
      await fetchFinancialData();
      
      setIsExpenseDialogOpen(false);
      setExpenseForm({
        description: '',
        category: 'products',
        amount: '',
        supplier: '',
        status: 'paid'
      });
      
      toast({
        title: "Sucesso",
        description: "Despesa criada com sucesso!"
      });
    } catch (error) {
      console.error('Erro ao criar despesa:', error);
      toast({
        title: "Erro",
        description: "Erro ao criar despesa",
        variant: "destructive"
      });
    }
  };
  
  // Função para editar despesa
  const handleEditExpense = (expense: any) => {
    setEditingExpense(expense);
    setExpenseForm({
      description: expense.description,
      category: expense.category,
      amount: expense.amount.toString(),
      supplier: expense.supplier,
      status: expense.status
    });
    setIsExpenseDialogOpen(true);
  };
  
  // Função para salvar edição de despesa
  const handleSaveExpense = async () => {
    try {
      if (editingExpense) {
        const updatedExpense = {
          ...editingExpense,
          description: expenseForm.description,
          category: expenseForm.category,
          amount: parseFloat(expenseForm.amount),
          supplier: expenseForm.supplier,
          status: expenseForm.status
        };
        
        setExpenses(prev => prev.map(exp => 
          exp.id === editingExpense.id ? updatedExpense : exp
        ));
        
        toast({
          title: "Sucesso",
          description: "Despesa atualizada com sucesso!"
        });
      } else {
        await handleCreateExpense();
        return;
      }
      
      setIsExpenseDialogOpen(false);
      setEditingExpense(null);
      setExpenseForm({
        description: '',
        category: 'products',
        amount: '',
        supplier: '',
        status: 'paid'
      });
    } catch (error) {
      console.error('Erro ao salvar despesa:', error);
      toast({
        title: "Erro",
        description: "Erro ao salvar despesa",
        variant: "destructive"
      });
    }
  };

  // Função para editar transação
  const handleEditTransaction = (transaction: any) => {
    setEditingTransaction(transaction);
    setTransactionForm({
      customer_id: transaction.customer_id || '',
      customer_name: transaction.customer,
      service_name: transaction.service,
      amount: transaction.amount.toString(),
      payment_method: transaction.paymentMethod,
      status: transaction.status === 'completed' ? 'pago' : 'pendente'
    });
    setIsTransactionDialogOpen(true);
  };

  const resetForm = () => {
    setTransactionForm({
      customer_id: '',
      customer_name: '',
      service_name: '',
      amount: '',
      payment_method: 'dinheiro',
      status: 'pago'
    });
    setNewCustomerForm({
      name: '',
      phone: '',
      email: ''
    });
    setShowNewCustomerForm(false);
    setEditingTransaction(null);
    setIsTransactionDialogOpen(false);
  };

  const handleCreateNewCustomer = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .insert([newCustomerForm])
        .select()
        .single();

      if (error) throw error;

      // Atualizar lista de clientes
      await fetchCustomers();
      
      // Selecionar o novo cliente
      setTransactionForm(prev => ({
        ...prev,
        customer_id: data.id,
        customer_name: data.name
      }));
      
      setShowNewCustomerForm(false);
      setNewCustomerForm({ name: '', phone: '', email: '' });
      
      toast({
        title: "Sucesso",
        description: "Cliente cadastrado com sucesso",
      });
    } catch (error) {
      console.error('Erro ao cadastrar cliente:', error);
      toast({
        title: "Erro",
        description: "Erro ao cadastrar cliente",
        variant: "destructive",
      });
    }
  };

  // Função para salvar edição de transação
  const handleSaveTransaction = async () => {
    try {
      if (editingTransaction) {
        const updatedTransaction = {
          ...editingTransaction,
          customer: transactionForm.customer_name,
          customer_id: transactionForm.customer_id,
          service: transactionForm.service_name,
          amount: parseFloat(transactionForm.amount),
          paymentMethod: transactionForm.payment_method,
          status: transactionForm.status === 'pago' ? 'completed' : 'pending'
        };
        
        setTransactions(prev => prev.map(trans => 
          trans.id === editingTransaction.id ? updatedTransaction : trans
        ));
        
        toast({
          title: "Sucesso",
          description: "Transação atualizada com sucesso!"
        });
      } else {
        await handleCreateTransaction();
        return;
      }
      
      resetForm();
    } catch (error) {
      console.error('Erro ao salvar transação:', error);
      toast({
        title: "Erro",
        description: "Erro ao salvar transação",
        variant: "destructive"
      });
    }
  };

  // Função para apagar transação
  const handleDeleteTransaction = (transactionId: string) => {
    setTransactions(prev => prev.filter(trans => trans.id !== transactionId));
    toast({
      title: "Sucesso",
      description: "Transação removida com sucesso!"
    });
  };

  // Função para apagar despesa
  const handleDeleteExpense = (expenseId: number) => {
    setExpenses(prev => prev.filter(exp => exp.id !== expenseId));
    toast({
      title: "Sucesso",
      description: "Despesa removida com sucesso!"
    });
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground flex items-center gap-2 sm:gap-3">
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
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-5">
            <TabsTrigger value="overview" className="text-xs sm:text-sm">Visão Geral</TabsTrigger>
            <TabsTrigger value="transactions" className="text-xs sm:text-sm">Transações</TabsTrigger>
            <TabsTrigger value="expenses" className="text-xs sm:text-sm">Despesas</TabsTrigger>
            <TabsTrigger value="payment-methods" className="text-xs sm:text-sm">Pagamentos</TabsTrigger>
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
                <ChartContainer
                  config={{
                    revenue: {
                      label: "Receita",
                      color: "hsl(var(--chart-1))",
                    },
                    expenses: {
                      label: "Despesas",
                      color: "hsl(var(--chart-2))",
                    },
                  }}
                  className="h-[300px]"
                >
                  <BarChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <ChartTooltip
                      content={<ChartTooltipContent />}
                      formatter={(value: number) => [`R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, '']}
                    />
                    <Bar dataKey="revenue" fill="#22c55e" name="Receita" />
                    <Bar dataKey="expenses" fill="#ef4444" name="Despesas" />
                  </BarChart>
                </ChartContainer>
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
                  ))
                }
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
                    <Button className="flex items-center justify-center gap-2" onClick={() => setIsTransactionDialogOpen(true)}>
                      <Plus className="h-4 w-4" />
                      <span className="sm:inline">Nova Transação</span>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 sm:space-y-4">
                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <p className="text-muted-foreground">Carregando transações...</p>
                    </div>
                  ) : filteredTransactions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                      <Receipt className="h-12 w-12 text-muted-foreground mb-4" />
                      <p className="text-muted-foreground mb-2">Nenhuma transação encontrada</p>
                      <p className="text-sm text-muted-foreground">Crie uma nova transação para começar</p>
                    </div>
                  ) : (
                    filteredTransactions.map((transaction) => (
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
                            <Button size="sm" variant="ghost" onClick={() => handleEditTransaction(transaction)}>
                              <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => handleDeleteTransaction(transaction.id)}>
                              <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 text-red-500" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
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
                  <Button className="flex items-center justify-center gap-2" onClick={() => setIsExpenseDialogOpen(true)}>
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
                          <Button size="sm" variant="ghost" onClick={() => handleEditExpense(expense)}>
                            <Edit className="h-3 w-3 sm:h-4 sm:w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => handleDeleteExpense(expense.id)}>
                            <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 text-red-500" />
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
                      <Button variant="outline" size="sm" className="text-xs sm:text-sm" onClick={generateSalesReport}>Gerar Relatório</Button>
                    </CardContent>
                  </Card>

                  <Card className="border-2 border-dashed border-gray-300 hover:border-purple-400 transition-colors cursor-pointer">
                    <CardContent className="flex flex-col items-center justify-center p-4 sm:p-6 text-center">
                      <TrendingDown className="h-8 w-8 sm:h-12 sm:w-12 text-gray-400 mb-3 sm:mb-4" />
                      <h3 className="text-sm sm:text-base font-semibold mb-2">Relatório de Despesas</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">Controle de gastos por categoria</p>
                      <Button variant="outline" size="sm" className="text-xs sm:text-sm" onClick={generateExpensesReport}>Gerar Relatório</Button>
                    </CardContent>
                  </Card>

                  <Card className="border-2 border-dashed border-gray-300 hover:border-purple-400 transition-colors cursor-pointer">
                    <CardContent className="flex flex-col items-center justify-center p-4 sm:p-6 text-center">
                      <BarChart3 className="h-8 w-8 sm:h-12 sm:w-12 text-gray-400 mb-3 sm:mb-4" />
                      <h3 className="text-sm sm:text-base font-semibold mb-2">Fluxo de Caixa</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground mb-3 sm:mb-4">Entradas e saídas detalhadas</p>
                      <Button variant="outline" size="sm" className="text-xs sm:text-sm" onClick={generateCashFlowReport}>Gerar Relatório</Button>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Aba de Formas de Pagamento */}
          <TabsContent value="payment-methods" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div>
                  <CardTitle className="text-lg sm:text-xl">Formas de Pagamento</CardTitle>
                  <CardDescription className="text-sm sm:text-base">
                    Gerencie as formas de pagamento disponíveis no sistema
                  </CardDescription>
                </div>
                <Dialog open={isPaymentMethodDialogOpen} onOpenChange={() => {}}>
                  <DialogTrigger asChild>
                    <Button onClick={() => {
                      setEditingPaymentMethod(null);
                      setPaymentMethodForm({ name: '', description: '', active: true });
                    }}>
                      <Plus className="h-4 w-4 mr-2" />
                      Adicionar
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <DialogTitle>
                            {editingPaymentMethod ? 'Editar Forma de Pagamento' : 'Nova Forma de Pagamento'}
                          </DialogTitle>
                          <DialogDescription>
                            {editingPaymentMethod ? 'Edite as informações da forma de pagamento.' : 'Adicione uma nova forma de pagamento ao sistema.'}
                          </DialogDescription>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setIsPaymentMethodDialogOpen(false)}
                          className="h-8 w-8 p-0"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label htmlFor="name">Nome</Label>
                        <Input
                          id="name"
                          value={paymentMethodForm.name}
                          onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, name: e.target.value }))}
                          placeholder="Ex: Cartão de Crédito"
                        />
                      </div>
                      <div>
                        <Label htmlFor="description">Descrição</Label>
                        <Input
                          id="description"
                          value={paymentMethodForm.description}
                          onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, description: e.target.value }))}
                          placeholder="Descrição da forma de pagamento"
                        />
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="active"
                          checked={paymentMethodForm.active}
                          onChange={(e) => setPaymentMethodForm(prev => ({ ...prev, active: e.target.checked }))}
                        />
                        <Label htmlFor="active">Ativo</Label>
                      </div>
                      <div className="flex justify-end space-x-2">
                        <Button variant="outline" onClick={() => setIsPaymentMethodDialogOpen(false)}>
                          Cancelar
                        </Button>
                        <Button onClick={handleSavePaymentMethod}>
                          {editingPaymentMethod ? 'Atualizar' : 'Criar'}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4">
                  {paymentMethods.map((method) => {
                    const Icon = method.icon;
                    return (
                      <Card key={method.value} className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            <Icon className="h-6 w-6 text-purple-600" />
                            <div>
                              <h3 className="font-semibold">{method.label}</h3>
                              <p className="text-sm text-muted-foreground">
                                Forma de pagamento padrão do sistema
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant={method.active ? "secondary" : "outline"}>
                              {method.active ? "Ativo" : "Inativo"}
                            </Badge>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditingPaymentMethod(method);
                                setPaymentMethodForm({
                                  name: method.label,
                                  description: 'Forma de pagamento padrão do sistema',
                                  active: method.active
                                });
                                setIsPaymentMethodDialogOpen(true);
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* Dialog Nova Transação */}
      <Dialog open={isTransactionDialogOpen} onOpenChange={() => {}}>
        <DialogContent>
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle>Nova Transação</DialogTitle>
                <DialogDescription>
                  Adicione uma nova transação ao sistema
                </DialogDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsTransactionDialogOpen(false)}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="customer_name">Cliente</Label>
              {!showNewCustomerForm ? (
                <div className="space-y-2">
                  <Select 
                    value={transactionForm.customer_id} 
                    onValueChange={(value) => {
                      if (value === 'new') {
                        setShowNewCustomerForm(true);
                        setTransactionForm(prev => ({ ...prev, customer_id: '', customer_name: '' }));
                      } else {
                        const selectedCustomer = customers.find(c => c.id === value);
                        setTransactionForm(prev => ({
                          ...prev,
                          customer_id: value,
                          customer_name: selectedCustomer?.name || ''
                        }));
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id}>
                          {customer.name} {customer.phone && `- ${customer.phone}`}
                        </SelectItem>
                      ))}
                      <SelectItem value="new" className="text-blue-600 font-medium">
                        + Cadastrar novo cliente
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-3 p-4 border rounded-lg bg-gray-50">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">Cadastrar Novo Cliente</h4>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm" 
                      onClick={() => setShowNewCustomerForm(false)}
                    >
                      Cancelar
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    <div>
                      <Label htmlFor="new_customer_name">Nome *</Label>
                      <Input
                        id="new_customer_name"
                        value={newCustomerForm.name}
                        onChange={(e) => setNewCustomerForm(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Nome do cliente"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="new_customer_phone">Telefone</Label>
                      <Input
                        id="new_customer_phone"
                        value={newCustomerForm.phone}
                        onChange={(e) => setNewCustomerForm(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="(00) 00000-0000"
                      />
                    </div>
                    <div>
                      <Label htmlFor="new_customer_email">Email</Label>
                      <Input
                        id="new_customer_email"
                        type="email"
                        value={newCustomerForm.email}
                        onChange={(e) => setNewCustomerForm(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="cliente@email.com"
                      />
                    </div>
                    <Button 
                      type="button" 
                      onClick={handleCreateNewCustomer}
                      disabled={!newCustomerForm.name.trim()}
                      className="w-full"
                    >
                      Cadastrar Cliente
                    </Button>
                  </div>
                </div>
              )}
            </div>
            <div>
              <Label htmlFor="service_name">Serviço</Label>
              <Input
                id="service_name"
                value={transactionForm.service_name}
                onChange={(e) => setTransactionForm(prev => ({ ...prev, service_name: e.target.value }))}
                placeholder="Nome do serviço"
              />
            </div>
            <div>
              <Label htmlFor="amount">Valor</Label>
              <Input
                id="amount"
                type="number"
                step="0.01"
                value={transactionForm.amount}
                onChange={(e) => setTransactionForm(prev => ({ ...prev, amount: e.target.value }))}
                placeholder="0.00"
              />
            </div>
            <div>
              <Label htmlFor="payment_method">Forma de Pagamento</Label>
              <Select value={transactionForm.payment_method} onValueChange={(value) => setTransactionForm(prev => ({ ...prev, payment_method: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="cartao_credito">Cartão de Crédito</SelectItem>
                  <SelectItem value="cartao_debito">Cartão de Débito</SelectItem>
                  <SelectItem value="pix">PIX</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select value={transactionForm.status} onValueChange={(value) => setTransactionForm(prev => ({ ...prev, status: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pago">Pago</SelectItem>
                  <SelectItem value="pendente">Pendente</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => setIsTransactionDialogOpen(false)}>
                Cancelar
              </Button>
              <Button onClick={handleCreateTransaction}>
                Criar Transação
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      
      {/* Dialog Nova Despesa */}
      <Dialog open={isExpenseDialogOpen} onOpenChange={() => {}}>
        <DialogContent>
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div>
                <DialogTitle>{editingExpense ? 'Editar Despesa' : 'Nova Despesa'}</DialogTitle>
                <DialogDescription>
                  {editingExpense ? 'Edite os dados da despesa' : 'Adicione uma nova despesa ao sistema'}
                </DialogDescription>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsExpenseDialogOpen(false)}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="description">Descrição</Label>
              <Input
                id="description"
                value={expenseForm.description}
                onChange={(e) => setExpenseForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Descrição da despesa"
              />
            </div>
            <div>
              <Label htmlFor="category">Categoria</Label>
              <Select value={expenseForm.category} onValueChange={(value) => setExpenseForm(prev => ({ ...prev, category: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="products">Produtos</SelectItem>
                  <SelectItem value="rent">Aluguel</SelectItem>
                  <SelectItem value="utilities">Utilidades</SelectItem>
                  <SelectItem value="equipment">Equipamentos</SelectItem>
                  <SelectItem value="marketing">Marketing</SelectItem>
                  <SelectItem value="other">Outros</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="expense_amount">Valor</Label>
              <Input
                id="expense_amount"
                type="number"
                step="0.01"
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm(prev => ({ ...prev, amount: e.target.value }))}
                placeholder="0.00"
              />
            </div>
            <div>
              <Label htmlFor="supplier">Fornecedor</Label>
              <Input
                id="supplier"
                value={expenseForm.supplier}
                onChange={(e) => setExpenseForm(prev => ({ ...prev, supplier: e.target.value }))}
                placeholder="Nome do fornecedor"
              />
            </div>
            <div>
              <Label htmlFor="expense_status">Status</Label>
              <Select value={expenseForm.status} onValueChange={(value) => setExpenseForm(prev => ({ ...prev, status: value }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="paid">Pago</SelectItem>
                  <SelectItem value="pending">Pendente</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex justify-end space-x-2">
              <Button variant="outline" onClick={() => {
                setIsExpenseDialogOpen(false);
                setEditingExpense(null);
                setExpenseForm({
                  description: '',
                  category: 'products',
                  amount: '',
                  supplier: '',
                  status: 'paid'
                });
              }}>
                Cancelar
              </Button>
              <Button onClick={handleSaveExpense}>
                {editingExpense ? 'Atualizar' : 'Criar'} Despesa
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default FinancialPage;