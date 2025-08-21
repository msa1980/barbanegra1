import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Gift, Star, Users, Trophy, Plus, Search, Crown, Award } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { formatDateOnlyBR } from '@/lib/dateUtils';
import { supabase } from '@/integrations/supabase/client';

const LoyaltyPage = () => {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTier, setSelectedTier] = useState('all');
  const [loyaltyCustomers, setLoyaltyCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddPointsOpen, setIsAddPointsOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [pointsToAdd, setPointsToAdd] = useState('');

  useEffect(() => {
    fetchLoyaltyCustomers();
  }, []);

  const fetchLoyaltyCustomers = async () => {
    try {
      const { data, error } = await supabase
        .from('loyalty_customers')
        .select(`
          *,
          customers(id, name, email, phone, created_at)
        `)
        .order('total_points', { ascending: false });

      if (error) throw error;

      const formattedCustomers = data?.map(customer => ({
        id: customer.customer_id,
        name: customer.customers?.name || 'Nome não encontrado',
        email: customer.customers?.email || 'Email não encontrado',
        phone: customer.customers?.phone || 'Telefone não encontrado',
        points: customer.total_points || 0,
        visits: customer.total_visits || 0,
        tier: getTierByPoints(customer.total_points || 0),
        joinDate: customer.customers?.created_at || new Date().toISOString(),
        lastVisit: customer.updated_at || new Date().toISOString(),
        totalSpent: 0 // Pode ser calculado posteriormente se necessário
      })) || [];

      setLoyaltyCustomers(formattedCustomers);
    } catch (error) {
      console.error('Erro ao buscar clientes de fidelidade:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar clientes de fidelidade",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getTierByPoints = (points: number) => {
    if (points >= 3000) return 'platinum';
    if (points >= 2000) return 'gold';
    if (points >= 1000) return 'silver';
    return 'bronze';
  };

  const rewards = [
    {
      id: 1,
      name: 'Desconto 10%',
      description: 'Desconto de 10% em qualquer serviço',
      pointsCost: 500,
      category: 'discount',
      active: true,
      usageCount: 45
    },
    {
      id: 2,
      name: 'Escova Grátis',
      description: 'Uma sessão de escova gratuita',
      pointsCost: 800,
      category: 'service',
      active: true,
      usageCount: 23
    },
    {
      id: 3,
      name: 'Manicure Grátis',
      description: 'Uma sessão de manicure gratuita',
      pointsCost: 1000,
      category: 'service',
      active: true,
      usageCount: 18
    },
    {
      id: 4,
      name: 'Desconto 20%',
      description: 'Desconto de 20% em qualquer serviço',
      pointsCost: 1500,
      category: 'discount',
      active: true,
      usageCount: 12
    },
    {
      id: 5,
      name: 'Tratamento Premium',
      description: 'Tratamento capilar premium gratuito',
      pointsCost: 2000,
      category: 'service',
      active: false,
      usageCount: 5
    }
  ];

  const loyaltyStats = {
    totalMembers: 856,
    activeMembers: 642,
    totalPointsIssued: 125000,
    totalPointsRedeemed: 89000,
    averagePointsPerCustomer: 1456,
    redemptionRate: 71.2
  };

  const tierConfig = {
    bronze: { name: 'Bronze', minPoints: 0, color: 'bg-amber-600', benefits: ['5% desconto', 'Pontos em dobro no aniversário'] },
    silver: { name: 'Prata', minPoints: 1000, color: 'bg-gray-400', benefits: ['10% desconto', 'Pontos em dobro no aniversário', 'Atendimento prioritário'] },
    gold: { name: 'Ouro', minPoints: 2000, color: 'bg-yellow-500', benefits: ['15% desconto', 'Pontos em dobro no aniversário', 'Atendimento prioritário', 'Brinde mensal'] },
    platinum: { name: 'Platina', minPoints: 3000, color: 'bg-purple-600', benefits: ['20% desconto', 'Pontos em dobro no aniversário', 'Atendimento prioritário', 'Brinde mensal', 'Serviços exclusivos'] }
  };

  const getTierIcon = (tier: string) => {
    switch (tier) {
      case 'bronze': return <Award className="h-4 w-4" />;
      case 'silver': return <Star className="h-4 w-4" />;
      case 'gold': return <Trophy className="h-4 w-4" />;
      case 'platinum': return <Crown className="h-4 w-4" />;
      default: return <Award className="h-4 w-4" />;
    }
  };

  const filteredCustomers = loyaltyCustomers.filter(customer => {
    const matchesSearch = customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         customer.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesTier = selectedTier === 'all' || customer.tier === selectedTier;
    return matchesSearch && matchesTier;
  });

  const handleAddPoints = async () => {
    if (!selectedCustomer || !pointsToAdd || parseInt(pointsToAdd) <= 0) {
      toast({
        title: "Erro",
        description: "Por favor, selecione um cliente e insira uma quantidade válida de pontos.",
        variant: "destructive",
      });
      return;
    }

    try {
      const pointsValue = parseInt(pointsToAdd);
      
      // Atualizar pontos na tabela loyalty_customers
      const { error: updateError } = await supabase
        .from('loyalty_customers')
        .update({
          total_points: selectedCustomer.points + pointsValue,
          updated_at: new Date().toISOString()
        })
        .eq('customer_id', selectedCustomer.id);

      if (updateError) throw updateError;

      // Adicionar registro no histórico de pontos
      const { error: historyError } = await supabase
        .from('points_history')
        .insert([
          {
            customer_id: selectedCustomer.id,
            points: pointsValue,
            description: 'Pontos adicionados manualmente'
          }
        ]);

      if (historyError) throw historyError;

      toast({
        title: "Pontos adicionados",
        description: `${pointsValue} pontos foram adicionados ao cliente ${selectedCustomer.name}.`,
      });

      // Recarregar dados e fechar modal
      fetchLoyaltyCustomers();
      setIsAddPointsOpen(false);
      setSelectedCustomer(null);
      setPointsToAdd('');
    } catch (error) {
      console.error('Erro ao adicionar pontos:', error);
      toast({
        title: "Erro",
        description: "Erro ao adicionar pontos. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const openAddPointsModal = (customer: any) => {
    setSelectedCustomer(customer);
    setIsAddPointsOpen(true);
  };

  const handleRedeemReward = (customerId: number, rewardId: number) => {
    toast({
      title: "Recompensa resgatada",
      description: "A recompensa foi resgatada com sucesso.",
    });
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Gift className="h-8 w-8 text-purple-600" />
            Programa de Fidelidade
          </h1>
          <p className="text-muted-foreground mt-2">Gerencie pontos, recompensas e níveis de fidelidade</p>
        </div>

        <Tabs defaultValue="customers" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="customers" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Clientes
            </TabsTrigger>
            <TabsTrigger value="rewards" className="flex items-center gap-2">
              <Gift className="h-4 w-4" />
              Recompensas
            </TabsTrigger>
            <TabsTrigger value="tiers" className="flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              Níveis
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <Star className="h-4 w-4" />
              Análises
            </TabsTrigger>
          </TabsList>

          <TabsContent value="customers" className="space-y-6">
            {/* Filtros */}
            <Card>
              <CardHeader>
                <CardTitle>Clientes do Programa de Fidelidade</CardTitle>
                <CardDescription>Gerencie pontos e recompensas dos seus clientes</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Buscar por nome ou email..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <Select value={selectedTier} onValueChange={setSelectedTier}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os níveis</SelectItem>
                      <SelectItem value="bronze">Bronze</SelectItem>
                      <SelectItem value="silver">Prata</SelectItem>
                      <SelectItem value="gold">Ouro</SelectItem>
                      <SelectItem value="platinum">Platina</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-4">
                  {loading ? (
                    <div className="text-center py-8">
                      <div className="text-muted-foreground">Carregando clientes...</div>
                    </div>
                  ) : filteredCustomers.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="text-muted-foreground">Nenhum cliente encontrado no programa de fidelidade.</div>
                    </div>
                  ) : (
                    filteredCustomers.map((customer) => (
                    <div key={customer.id} className="border rounded-lg p-6">
                      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-semibold">
                            {customer.name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div>
                            <h3 className="font-semibold">{customer.name}</h3>
                            <p className="text-sm text-muted-foreground">{customer.email}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <Badge 
                                variant="secondary" 
                                className={`${tierConfig[customer.tier as keyof typeof tierConfig].color} text-white`}
                              >
                                {getTierIcon(customer.tier)}
                                <span className="ml-1">{tierConfig[customer.tier as keyof typeof tierConfig].name}</span>
                              </Badge>
                              <span className="text-sm text-muted-foreground">{customer.visits} visitas</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                          <div className="text-center">
                            <div className="text-2xl font-bold text-purple-600">{customer.points}</div>
                            <div className="text-xs text-muted-foreground">pontos</div>
                          </div>
                          <div className="text-center">
                            <div className="text-lg font-semibold">R$ {customer.totalSpent}</div>
                            <div className="text-xs text-muted-foreground">gasto total</div>
                          </div>
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => openAddPointsModal(customer)}
                            >
                              <Plus className="h-4 w-4 mr-1" />
                              Pontos
                            </Button>
                            <Button 
                              size="sm"
                              onClick={() => handleRedeemReward(customer.id, 1)}
                            >
                              Resgatar
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rewards" className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold">Recompensas Disponíveis</h2>
                <p className="text-muted-foreground">Configure as recompensas do programa de fidelidade</p>
              </div>
              <Button className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Nova Recompensa
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {rewards.map((reward) => (
                <Card key={reward.id} className={`${!reward.active ? 'opacity-60' : ''}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">{reward.name}</CardTitle>
                      <Badge variant={reward.active ? 'default' : 'secondary'}>
                        {reward.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </div>
                    <CardDescription>{reward.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Custo em pontos</span>
                        <span className="font-semibold text-purple-600">{reward.pointsCost} pts</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Resgates</span>
                        <span className="font-semibold">{reward.usageCount}</span>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" className="flex-1">
                          Editar
                        </Button>
                        <Button 
                          variant={reward.active ? 'destructive' : 'default'} 
                          size="sm" 
                          className="flex-1"
                        >
                          {reward.active ? 'Desativar' : 'Ativar'}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="tiers" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Níveis de Fidelidade</CardTitle>
                <CardDescription>Configure os níveis e benefícios do programa</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {Object.entries(tierConfig).map(([key, tier]) => (
                    <Card key={key} className="border-2">
                      <CardHeader className="text-center">
                        <div className={`w-16 h-16 ${tier.color} rounded-full flex items-center justify-center text-white mx-auto mb-2`}>
                          {getTierIcon(key)}
                        </div>
                        <CardTitle className="text-xl">{tier.name}</CardTitle>
                        <CardDescription>
                          A partir de {tier.minPoints} pontos
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <h4 className="font-semibold text-sm">Benefícios:</h4>
                          <ul className="space-y-1">
                            {tier.benefits.map((benefit, index) => (
                              <li key={index} className="text-sm text-muted-foreground flex items-center gap-2">
                                <div className="w-1.5 h-1.5 bg-purple-600 rounded-full" />
                                {benefit}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            {/* Estatísticas do Programa */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total de Membros</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{loyaltyStats.totalMembers}</div>
                  <p className="text-xs text-muted-foreground">
                    {loyaltyStats.activeMembers} ativos
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Pontos Emitidos</CardTitle>
                  <Star className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{loyaltyStats.totalPointsIssued.toLocaleString()}</div>
                  <p className="text-xs text-muted-foreground">
                    {loyaltyStats.totalPointsRedeemed.toLocaleString()} resgatados
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Taxa de Resgate</CardTitle>
                  <Trophy className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{loyaltyStats.redemptionRate}%</div>
                  <p className="text-xs text-muted-foreground">
                    Média: {loyaltyStats.averagePointsPerCustomer} pts/cliente
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Distribuição por Níveis */}
            <Card>
              <CardHeader>
                <CardTitle>Distribuição por Níveis</CardTitle>
                <CardDescription>Quantidade de clientes em cada nível</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(tierConfig).map(([key, tier]) => {
                    const count = loyaltyCustomers.filter(c => c.tier === key).length;
                    const percentage = (count / loyaltyCustomers.length) * 100;
                    
                    return (
                      <div key={key} className="flex items-center gap-4">
                        <div className={`w-8 h-8 ${tier.color} rounded-full flex items-center justify-center text-white`}>
                          {getTierIcon(key)}
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-center mb-1">
                            <span className="font-medium">{tier.name}</span>
                            <span className="text-sm text-muted-foreground">{count} clientes</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full ${tier.color}`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                        <span className="text-sm font-medium">{percentage.toFixed(1)}%</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Modal para adicionar pontos */}
        <Dialog open={isAddPointsOpen} onOpenChange={setIsAddPointsOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Adicionar Pontos</DialogTitle>
              <DialogDescription>
                Adicione pontos para o cliente {selectedCustomer?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="points">Quantidade de pontos</Label>
                <Input
                  id="points"
                  type="number"
                  placeholder="Digite a quantidade de pontos"
                  value={pointsToAdd}
                  onChange={(e) => setPointsToAdd(e.target.value)}
                  min="1"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button 
                  variant="outline" 
                  onClick={() => {
                    setIsAddPointsOpen(false);
                    setSelectedCustomer(null);
                    setPointsToAdd('');
                  }}
                >
                  Cancelar
                </Button>
                <Button onClick={handleAddPoints}>
                  Adicionar Pontos
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
};

export default LoyaltyPage;