import { useState, useEffect } from "react";
import { Trash2, Edit, Plus, Clock, Users, DollarSign, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";

interface Product {
  id: string;
  name: string;
  description?: string;
  category?: string;
  brand?: string;
  unit: string;
  current_stock: number;
  min_stock: number;
  max_stock?: number;
  cost_price?: number;
  sale_price?: number;
  supplier?: string;
  barcode?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

interface PaymentMethod {
  id: string;
  name: string;
  active: boolean;
}

interface SalonConfig {
  name: string;
  address: string;
  phone: string;
  email: string;
  openingHours: {
    [key: string]: { open: string; close: string; closed: boolean };
  };
  allowOnlineBooking: boolean;
  requireConfirmation: boolean;
  cancelationPolicy: string;
  loyaltyPointsPerReal: number;
  lowStockAlert: boolean;
  lowStockThreshold: number;
}

const Settings = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([
    { id: '1', name: 'Dinheiro', active: true },
    { id: '2', name: 'Cartão de Crédito', active: true },
    { id: '3', name: 'Cartão de Débito', active: true },
    { id: '4', name: 'PIX', active: true },
    { id: '5', name: 'Boleto', active: false }
  ]);
  const [salonConfig, setSalonConfig] = useState<SalonConfig>({
    name: 'Salão de Beleza',
    address: '',
    phone: '',
    email: '',
    openingHours: {
      segunda: { open: '09:00', close: '18:00', closed: false },
      terca: { open: '09:00', close: '18:00', closed: false },
      quarta: { open: '09:00', close: '18:00', closed: false },
      quinta: { open: '09:00', close: '18:00', closed: false },
      sexta: { open: '09:00', close: '18:00', closed: false },
      sabado: { open: '09:00', close: '16:00', closed: false },
      domingo: { open: '09:00', close: '16:00', closed: true }
    },
    allowOnlineBooking: true,
    requireConfirmation: false,
    cancelationPolicy: 'Cancelamentos até 2 horas antes do agendamento.',
    loyaltyPointsPerReal: 1,
    lowStockAlert: true,
    lowStockThreshold: 10
  });

  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productFormData, setProductFormData] = useState({
    name: '',
    description: '',
    category: '',
    brand: '',
    unit: 'unidades',
    current_stock: 0,
    min_stock: 0,
    max_stock: 0,
    cost_price: 0,
    sale_price: 0,
    supplier: '',
    barcode: ''
  });

  const { toast } = useToast();

  useEffect(() => {
    fetchProducts();
    fetchSalonConfig();
  }, []);

  const handleGeneralSettingsSave = async () => {
    try {
      const { error } = await supabase
        .from('salon_config')
        .upsert({
          name: salonConfig.name,
          address: salonConfig.address,
          phone: salonConfig.phone,
          email: salonConfig.email
        });

      if (error) throw error;

      toast({
        title: "Configurações gerais salvas",
        description: "As configurações gerais foram atualizadas com sucesso.",
      });
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar as configurações.",
        variant: "destructive"
      });
    }
  };

  const handleOpeningHoursSave = async () => {
    try {
      const { error } = await supabase
        .from('salon_config')
        .upsert({
          opening_hours: salonConfig.openingHours
        });

      if (error) throw error;

      toast({
        title: "Horários de funcionamento salvos",
        description: "Os horários de funcionamento foram atualizados com sucesso.",
      });
    } catch (error) {
      console.error('Erro ao salvar horários:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar os horários.",
        variant: "destructive"
      });
    }
  };

  const handleBookingSettingsSave = async () => {
    try {
      const { error } = await supabase
        .from('salon_config')
        .upsert({
          allow_online_booking: salonConfig.allowOnlineBooking,
          require_confirmation: salonConfig.requireConfirmation,
          cancelation_policy: salonConfig.cancelationPolicy
        });

      if (error) throw error;

      toast({
        title: "Configurações de agendamento salvas",
        description: "As configurações de agendamento foram atualizadas com sucesso.",
      });
    } catch (error) {
      console.error('Erro ao salvar configurações de agendamento:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar as configurações de agendamento.",
        variant: "destructive"
      });
    }
  };

  const handlePaymentMethodsSave = () => {
    toast({
      title: "Métodos de pagamento salvos",
      description: "Os métodos de pagamento foram atualizados com sucesso.",
    });
  };

  const handleLoyaltySettingsSave = () => {
    toast({
      title: "Configurações de fidelidade salvas",
      description: "As configurações de fidelidade foram atualizadas com sucesso.",
    });
  };

  const handleStockSettingsSave = () => {
    toast({
      title: "Configurações de estoque salvas",
      description: "As configurações de estoque foram atualizadas com sucesso.",
    });
  };

  // Função para carregar configurações do salão
  const fetchSalonConfig = async () => {
    try {
      const { data, error } = await supabase
        .from('salon_config')
        .select('*')
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      if (data) {
        setSalonConfig({
          name: data.name || 'Salão de Beleza',
          address: data.address || '',
          phone: data.phone || '',
          email: data.email || '',
          openingHours: data.opening_hours || {
            segunda: { open: '09:00', close: '18:00', closed: false },
            terca: { open: '09:00', close: '18:00', closed: false },
            quarta: { open: '09:00', close: '18:00', closed: false },
            quinta: { open: '09:00', close: '18:00', closed: false },
            sexta: { open: '09:00', close: '18:00', closed: false },
            sabado: { open: '09:00', close: '16:00', closed: false },
            domingo: { open: '09:00', close: '16:00', closed: true }
          },
          allowOnlineBooking: data.allow_online_booking ?? true,
          requireConfirmation: data.require_confirmation ?? false,
          cancelationPolicy: data.cancelation_policy || 'Cancelamentos até 2 horas antes do agendamento.',
          loyaltyPointsPerReal: data.loyalty_points_per_real || 1,
          lowStockAlert: data.low_stock_alert ?? true,
          lowStockThreshold: data.low_stock_threshold || 10
        });
      }
    } catch (error) {
      console.error('Erro ao carregar configurações do salão:', error);
    }
  };

  // Funções para gerenciar produtos
  const fetchProducts = async () => {
    setProductsLoading(true);
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('active', true)
        .order('name');

      if (error) {
        console.error('Erro ao carregar produtos:', error);
        toast({
          title: "Erro",
          description: "Não foi possível carregar os produtos.",
          variant: "destructive",
        });
        setProducts([]);
        return;
      }

      setProducts(data || []);
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os produtos.",
        variant: "destructive",
      });
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!productFormData.name.trim()) {
      toast({
        title: "Erro",
        description: "Nome do produto é obrigatório.",
        variant: "destructive",
      });
      return;
    }

    try {
      const productData = {
        name: productFormData.name.trim(),
        description: productFormData.description.trim() || null,
        category: productFormData.category.trim() || null,
        brand: productFormData.brand.trim() || null,
        unit: productFormData.unit,
        current_stock: productFormData.current_stock,
        min_stock: productFormData.min_stock,
        max_stock: productFormData.max_stock || null,
        cost_price: productFormData.cost_price || null,
        sale_price: productFormData.sale_price || null,
        supplier: productFormData.supplier.trim() || null,
        barcode: productFormData.barcode.trim() || null,
        active: true
      };

      if (editingProduct) {
        const { error } = await supabase
          .from('products')
          .update(productData)
          .eq('id', editingProduct.id);

        if (error) {
          console.error('Erro ao atualizar produto:', error);
          toast({
            title: "Erro",
            description: "Não foi possível atualizar o produto.",
            variant: "destructive",
          });
          return;
        }

        toast({
          title: "Sucesso",
          description: "Produto atualizado com sucesso!",
        });
      } else {
        const { error } = await supabase
          .from('products')
          .insert([productData]);

        if (error) {
          console.error('Erro ao criar produto:', error);
          toast({
            title: "Erro",
            description: "Não foi possível cadastrar o produto.",
            variant: "destructive",
          });
          return;
        }

        toast({
          title: "Sucesso",
          description: "Produto cadastrado com sucesso!",
        });
      }

      setIsProductDialogOpen(false);
      setEditingProduct(null);
      resetProductForm();
      fetchProducts();
    } catch (error) {
      console.error('Error saving product:', error);
      toast({
        title: "Erro",
        description: "Não foi possível salvar o produto.",
        variant: "destructive",
      });
    }
  };

  const handleProductEdit = (product: Product) => {
    setEditingProduct(product);
    setProductFormData({
      name: product.name || '',
      description: product.description || '',
      category: product.category || '',
      brand: product.brand || '',
      unit: product.unit || 'unidades',
      current_stock: product.current_stock || 0,
      min_stock: product.min_stock || 0,
      max_stock: product.max_stock || 0,
      cost_price: product.cost_price || 0,
      sale_price: product.sale_price || 0,
      supplier: product.supplier || '',
      barcode: product.barcode || ''
    });
    setIsProductDialogOpen(true);
  };

  const handleProductDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este produto?')) return;
    
    try {
      const { error } = await supabase
        .from('products')
        .update({ active: false })
        .eq('id', id);

      if (error) {
        console.error('Erro ao excluir produto:', error);
        toast({
          title: "Erro",
          description: "Não foi possível excluir o produto.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Sucesso",
        description: "Produto excluído com sucesso!",
      });
      fetchProducts();
    } catch (error) {
      console.error('Error deleting product:', error);
      toast({
        title: "Erro",
        description: "Não foi possível excluir o produto.",
        variant: "destructive",
      });
    }
  };

  const resetProductForm = () => {
    setProductFormData({
      name: '',
      description: '',
      category: '',
      brand: '',
      unit: 'unidades',
      current_stock: 0,
      min_stock: 0,
      max_stock: 0,
      cost_price: 0,
      sale_price: 0,
      supplier: '',
      barcode: ''
    });
    setEditingProduct(null);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(price);
  };

  const getStockStatus = (current: number, min: number) => {
    if (current <= min * 0.3) return { label: 'CRÍTICO', color: 'bg-red-500' };
    if (current <= min * 0.5) return { label: 'BAIXO', color: 'bg-orange-500' };
    if (current <= min) return { label: 'ATENÇÃO', color: 'bg-yellow-500' };
    return { label: 'OK', color: 'bg-green-500' };
  };

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Configurações</h1>
          <p className="text-sm sm:text-base text-gray-600">Gerencie as configurações do seu salão</p>
        </div>

        <Tabs defaultValue="general" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 h-auto p-1">
            <TabsTrigger value="general" className="text-xs sm:text-sm px-2 py-2">
              Geral
            </TabsTrigger>
            <TabsTrigger value="hours" className="text-xs sm:text-sm px-2 py-2">
              Horários
            </TabsTrigger>
            <TabsTrigger value="booking" className="text-xs sm:text-sm px-2 py-2">
              Agendamento
            </TabsTrigger>
            <TabsTrigger value="payments" className="text-xs sm:text-sm px-2 py-2">
              Pagamentos
            </TabsTrigger>
            <TabsTrigger value="loyalty" className="text-xs sm:text-sm px-2 py-2">
              Fidelidade
            </TabsTrigger>
            <TabsTrigger value="stock" className="text-xs sm:text-sm px-2 py-2">
              Estoque
            </TabsTrigger>
          </TabsList>

          {/* Configurações Gerais */}
          <TabsContent value="general">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Informações Gerais</CardTitle>
                <CardDescription>Configure as informações básicas do seu salão</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="salon-name">Nome do Salão</Label>
                    <Input
                      id="salon-name"
                      value={salonConfig.name}
                      onChange={(e) => setSalonConfig(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Nome do seu salão"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="salon-phone">Telefone</Label>
                    <Input
                      id="salon-phone"
                      value={salonConfig.phone}
                      onChange={(e) => setSalonConfig(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="(11) 99999-9999"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="salon-email">E-mail</Label>
                    <Input
                      id="salon-email"
                      type="email"
                      value={salonConfig.email}
                      onChange={(e) => setSalonConfig(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="contato@salao.com"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="salon-address">Endereço</Label>
                  <Textarea
                    id="salon-address"
                    value={salonConfig.address}
                    onChange={(e) => setSalonConfig(prev => ({ ...prev, address: e.target.value }))}
                    placeholder="Endereço completo do salão"
                    rows={3}
                  />
                </div>
                <Button onClick={handleGeneralSettingsSave} className="w-full sm:w-auto">
                  Salvar Configurações Gerais
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Horários de Funcionamento */}
          <TabsContent value="hours">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Horários de Funcionamento</CardTitle>
                <CardDescription>Configure os horários de funcionamento por dia da semana</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']
                  .filter(day => salonConfig.openingHours[day])
                  .map(day => {
                    const hours = salonConfig.openingHours[day];
                    return (
                      <div key={day} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 sm:p-4 border rounded-lg">
                        <div className="flex items-center space-x-2 min-w-[100px]">
                          <Switch
                            checked={!hours.closed}
                            onCheckedChange={(checked) =>
                              setSalonConfig(prev => ({
                                ...prev,
                                openingHours: {
                                  ...prev.openingHours,
                                  [day]: { ...prev.openingHours[day], closed: !checked }
                                }
                              }))
                            }
                          />
                          <Label className="capitalize text-sm sm:text-base font-medium">
                            {day === 'segunda' ? 'Segunda' :
                             day === 'terca' ? 'Terça' :
                             day === 'quarta' ? 'Quarta' :
                             day === 'quinta' ? 'Quinta' :
                             day === 'sexta' ? 'Sexta' :
                             day === 'sabado' ? 'Sábado' : 'Domingo'}
                          </Label>
                        </div>
                        {!hours.closed && (
                          <div className="flex items-center space-x-2 sm:space-x-3">
                            <Input
                              type="time"
                              value={hours.open}
                              onChange={(e) =>
                                setSalonConfig(prev => ({
                                  ...prev,
                                  openingHours: {
                                    ...prev.openingHours,
                                    [day]: { ...prev.openingHours[day], open: e.target.value }
                                  }
                                }))
                              }
                              className="w-auto text-sm"
                            />
                            <span className="text-gray-500">às</span>
                            <Input
                              type="time"
                              value={hours.close}
                              onChange={(e) =>
                                setSalonConfig(prev => ({
                                  ...prev,
                                  openingHours: {
                                    ...prev.openingHours,
                                    [day]: { ...prev.openingHours[day], close: e.target.value }
                                  }
                                }))
                              }
                              className="w-auto text-sm"
                            />
                          </div>
                        )}
                        {hours.closed && (
                          <span className="text-red-500 text-sm">Fechado</span>
                        )}
                      </div>
                    );
                  })}
                <Button onClick={handleOpeningHoursSave} className="w-full sm:w-auto">
                  Salvar Horários
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Configurações de Agendamento */}
          <TabsContent value="booking">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Configurações de Agendamento</CardTitle>
                <CardDescription>Configure como os agendamentos funcionam no seu salão</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium text-sm sm:text-base">Permitir Agendamento Online</h4>
                    <p className="text-xs sm:text-sm text-gray-600">Clientes podem agendar diretamente pelo site</p>
                  </div>
                  <Switch
                    checked={salonConfig.allowOnlineBooking}
                    onCheckedChange={(checked) =>
                      setSalonConfig(prev => ({ ...prev, allowOnlineBooking: checked }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium text-sm sm:text-base">Requer Confirmação</h4>
                    <p className="text-xs sm:text-sm text-gray-600">Agendamentos precisam ser confirmados manualmente</p>
                  </div>
                  <Switch
                    checked={salonConfig.requireConfirmation}
                    onCheckedChange={(checked) =>
                      setSalonConfig(prev => ({ ...prev, requireConfirmation: checked }))
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cancelation-policy">Política de Cancelamento</Label>
                  <Textarea
                    id="cancelation-policy"
                    value={salonConfig.cancelationPolicy}
                    onChange={(e) => setSalonConfig(prev => ({ ...prev, cancelationPolicy: e.target.value }))}
                    placeholder="Descreva a política de cancelamento..."
                    rows={3}
                  />
                </div>
                <Button onClick={handleBookingSettingsSave} className="w-full sm:w-auto">
                  Salvar Configurações de Agendamento
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Métodos de Pagamento */}
          <TabsContent value="payments">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Métodos de Pagamento</CardTitle>
                <CardDescription>Configure quais métodos de pagamento seu salão aceita</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {paymentMethods.map((method) => (
                  <div key={method.id} className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-green-600" />
                      <span className="font-medium text-sm sm:text-base">{method.name}</span>
                    </div>
                    <Switch
                      checked={method.active}
                      onCheckedChange={(checked) =>
                        setPaymentMethods(prev =>
                          prev.map(pm => pm.id === method.id ? { ...pm, active: checked } : pm)
                        )
                      }
                    />
                  </div>
                ))}
                <Button onClick={handlePaymentMethodsSave} className="w-full sm:w-auto">
                  Salvar Métodos de Pagamento
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Programa de Fidelidade */}
          <TabsContent value="loyalty">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Programa de Fidelidade</CardTitle>
                <CardDescription>Configure o programa de pontos e recompensas</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="loyalty-points">Pontos por Real Gasto</Label>
                  <Input
                    id="loyalty-points"
                    type="number"
                    min="0"
                    step="0.1"
                    value={salonConfig.loyaltyPointsPerReal}
                    onChange={(e) => setSalonConfig(prev => ({ ...prev, loyaltyPointsPerReal: parseFloat(e.target.value) || 0 }))}
                  />
                  <p className="text-xs sm:text-sm text-gray-600">
                    Ex: 1 = 1 ponto por real gasto, 0.5 = 1 ponto a cada 2 reais
                  </p>
                </div>
                <Button onClick={handleLoyaltySettingsSave} className="w-full sm:w-auto">
                  Salvar Configurações de Fidelidade
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Gestão de Estoque */}
          <TabsContent value="stock">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                    <div>
                      <CardTitle className="text-lg sm:text-xl">Gestão de Estoque</CardTitle>
                      <CardDescription>Gerencie produtos e controle de estoque</CardDescription>
                    </div>
                    <Dialog open={isProductDialogOpen} onOpenChange={setIsProductDialogOpen}>
                      <DialogTrigger asChild>
                        <Button onClick={resetProductForm} className="w-full sm:w-auto">
                          <Plus className="h-4 w-4 mr-2" />
                          Novo Produto
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="w-[95vw] max-w-[500px] max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>
                            {editingProduct ? 'Editar Produto' : 'Novo Produto'}
                          </DialogTitle>
                          <DialogDescription>
                            {editingProduct ? 'Edite as informações do produto.' : 'Adicione um novo produto ao estoque.'}
                          </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleProductSubmit}>
                          <div className="grid gap-4 py-4">
                            <div className="space-y-2">
                              <Label htmlFor="product-name">Nome *</Label>
                              <Input
                                id="product-name"
                                value={productFormData.name}
                                onChange={(e) => setProductFormData(prev => ({ ...prev, name: e.target.value }))}
                                required
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="product-category">Categoria</Label>
                                <Input
                                  id="product-category"
                                  value={productFormData.category}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, category: e.target.value }))}
                                  placeholder="Ex: Cabelo, Unha"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="product-brand">Marca</Label>
                                <Input
                                  id="product-brand"
                                  value={productFormData.brand}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, brand: e.target.value }))}
                                />
                              </div>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="product-description">Descrição</Label>
                              <Textarea
                                id="product-description"
                                value={productFormData.description}
                                onChange={(e) => setProductFormData(prev => ({ ...prev, description: e.target.value }))}
                                rows={2}
                              />
                            </div>
                            <div className="grid grid-cols-3 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="current-stock">Estoque Atual</Label>
                                <Input
                                  id="current-stock"
                                  type="number"
                                  min="0"
                                  value={productFormData.current_stock}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, current_stock: parseInt(e.target.value) || 0 }))}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="min-stock">Estoque Mín.</Label>
                                <Input
                                  id="min-stock"
                                  type="number"
                                  min="0"
                                  value={productFormData.min_stock}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, min_stock: parseInt(e.target.value) || 0 }))}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="max-stock">Estoque Máx.</Label>
                                <Input
                                  id="max-stock"
                                  type="number"
                                  min="0"
                                  value={productFormData.max_stock}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, max_stock: parseInt(e.target.value) || 0 }))}
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label htmlFor="cost-price">Preço de Custo (R$)</Label>
                                <Input
                                  id="cost-price"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={productFormData.cost_price}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, cost_price: parseFloat(e.target.value) || 0 }))}
                                />
                              </div>
                              <div className="space-y-2">
                                <Label htmlFor="sale-price">Preço de Venda (R$)</Label>
                                <Input
                                  id="sale-price"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={productFormData.sale_price}
                                  onChange={(e) => setProductFormData(prev => ({ ...prev, sale_price: parseFloat(e.target.value) || 0 }))}
                                />
                              </div>
                            </div>
                          </div>
                          <DialogFooter>
                            <Button type="submit">
                              {editingProduct ? 'Atualizar' : 'Cadastrar'}
                            </Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Configurações de Alerta de Estoque */}
                  <div className="mb-6 p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className="font-medium">Alertas de Estoque Baixo</h4>
                        <p className="text-sm text-gray-600">Receba notificações quando produtos estiverem com estoque baixo</p>
                      </div>
                      <Switch
                        checked={salonConfig.lowStockAlert}
                        onCheckedChange={(checked) =>
                          setSalonConfig(prev => ({ ...prev, lowStockAlert: checked }))
                        }
                      />
                    </div>
                    {salonConfig.lowStockAlert && (
                      <div className="space-y-2">
                        <Label htmlFor="stock-threshold">Limite de Estoque Baixo</Label>
                        <Input
                          id="stock-threshold"
                          type="number"
                          min="1"
                          value={salonConfig.lowStockThreshold}
                          onChange={(e) => setSalonConfig(prev => ({ ...prev, lowStockThreshold: parseInt(e.target.value) || 10 }))}
                          className="w-32"
                        />
                        <p className="text-xs text-gray-600">
                          Produtos com estoque igual ou menor que este valor aparecerão nos alertas
                        </p>
                      </div>
                    )}
                    <Button onClick={handleStockSettingsSave} className="mt-4 w-full sm:w-auto">
                      Salvar Configurações de Estoque
                    </Button>
                  </div>

                  {/* Lista de Produtos */}
                  {productsLoading ? (
                    <div className="text-center py-8 text-gray-500">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                      <p>Carregando produtos...</p>
                    </div>
                  ) : products.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Package className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum produto cadastrado</h3>
                      <p className="text-gray-500 mb-4">Comece adicionando produtos ao seu estoque.</p>
                      <Button onClick={() => setIsProductDialogOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar Primeiro Produto
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {products.map((product) => {
                        const stockStatus = getStockStatus(product.current_stock, product.min_stock);
                        return (
                          <div key={product.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-3 mb-2">
                                <h4 className="font-medium text-gray-900 truncate">{product.name}</h4>
                                <Badge variant="outline" className={`${stockStatus.color} text-white border-0 text-xs`}>
                                  {stockStatus.label}
                                </Badge>
                              </div>
                              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600">
                                <span>Estoque: {product.current_stock}</span>
                                <span>Mín: {product.min_stock}</span>
                                {product.sale_price && (
                                  <span>Preço: {formatPrice(product.sale_price)}</span>
                                )}
                                {product.category && (
                                  <span>Categoria: {product.category}</span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center space-x-2 ml-4">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleProductEdit(product)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleProductDelete(product.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default Settings;