import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useToast } from '@/hooks/use-toast';
import { Settings, Store, Bell, Shield, Palette, Clock, Package, Plus, Edit, Trash2, Mail, Phone, MapPin, User } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';
import { supabase } from '@/integrations/supabase/client';
import { Product } from '@/types/database';

const SettingsPage = () => {
  const { toast } = useToast();
  const [salonSettings, setSalonSettings] = useState({
    name: 'Salão Beleza & Estilo',
    address: 'Rua das Flores, 123 - Centro',
    phone: '(11) 99999-9999',
    email: 'contato@salaobeleza.com',
    description: 'Seu salão de beleza de confiança há mais de 10 anos.',
    workingHours: {
      monday: { start: '08:00', end: '18:00', closed: false },
      tuesday: { start: '08:00', end: '18:00', closed: false },
      wednesday: { start: '08:00', end: '18:00', closed: false },
      thursday: { start: '08:00', end: '18:00', closed: false },
      friday: { start: '08:00', end: '18:00', closed: false },
      saturday: { start: '08:00', end: '16:00', closed: false },
      sunday: { start: '09:00', end: '15:00', closed: true }
    }
  });

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    smsNotifications: false,
    appointmentReminders: true,
    stockAlerts: true,
    paymentAlerts: true
  });

  const [appearance, setAppearance] = useState({
    theme: 'light',
    primaryColor: '#8B5CF6',
    compactMode: false
  });

  const [stockSettings, setStockSettings] = useState({
    lowStockAlert: true,
    autoReorder: false,
    minimumStockLevel: 10,
    emailAlerts: true,
    smsAlerts: false
  });

  const [products, setProducts] = useState<Product[]>([]);
  const [isProductDialogOpen, setIsProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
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
  const [loading, setLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(true);

  const handleSalonSettingsSave = () => {
    toast({
      title: "Configurações salvas",
      description: "As configurações do salão foram atualizadas com sucesso.",
    });
  };

  const handleNotificationsSave = () => {
    toast({
      title: "Notificações atualizadas",
      description: "Suas preferências de notificação foram salvas.",
    });
  };

  const handleAppearanceSave = () => {
    toast({
      title: "Aparência atualizada",
      description: "As configurações de aparência foram aplicadas.",
    });
  };

  const handleStockSettingsSave = () => {
    toast({
      title: "Configurações de estoque salvas",
      description: "As configurações de estoque foram atualizadas com sucesso.",
    });
  };

  // Funções para gerenciar produtos
  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        // Se a tabela não existir, criar com dados mock
        if (error.code === '42P01') {
          const mockProducts: Product[] = [
            {
              id: '1',
              name: 'Base Coat',
              description: 'Base para esmalte',
              category: 'Unhas',
              brand: '',
              unit: 'unidades',
              current_stock: 3,
              min_stock: 10,
              max_stock: 50,
              cost_price: 8.50,
              sale_price: 15.00,
              supplier: '',
              barcode: '',
              active: true,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            },
            {
              id: '2',
              name: 'Cera Depilatória',
              description: 'Cera para depilação corporal',
              category: 'Depilação',
              brand: '',
              unit: 'unidades',
              current_stock: 5,
              min_stock: 15,
              max_stock: 30,
              cost_price: 12.00,
              sale_price: 25.00,
              supplier: '',
              barcode: '',
              active: true,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
          ];
          setProducts(mockProducts);
        } else {
          throw error;
        }
      } else {
        setProducts(data || []);
      }
    } catch (error) {
      console.error('Erro ao carregar produtos:', error);
      toast({
        title: "Erro",
        description: "Não foi possível carregar os produtos.",
        variant: "destructive",
      });
    } finally {
      setProductsLoading(false);
    }
  };

  const resetProductForm = () => {
    setProductForm({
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

  const handleProductSubmit = async () => {
    if (!productForm.name.trim()) {
      toast({
        title: "❌ Campo Obrigatório",
        description: "O nome do produto é obrigatório para continuar",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      if (editingProduct) {
        // Editar produto existente
        const { error } = await supabase
          .from('products')
          .update({
            ...productForm,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingProduct.id);

        if (error) throw error;

        toast({
          title: "✅ Produto Atualizado!",
          description: `${productForm.name} foi atualizado com sucesso no seu estoque`,
          className: "bg-green-50 border-green-200 text-green-800",
        });
      } else {
        // Criar novo produto
        const { error } = await supabase
          .from('products')
          .insert([{
            ...productForm,
            active: true
          }]);

        if (error) throw error;

        toast({
          title: "🎉 Novo Produto Cadastrado!",
          description: `${productForm.name} foi adicionado ao seu estoque com sucesso`,
          className: "bg-blue-50 border-blue-200 text-blue-800",
        });
      }

      setIsProductDialogOpen(false);
      resetProductForm();
      fetchProducts();
    } catch (error) {
      console.error('Erro ao salvar produto:', error);
      toast({
        title: "⚠️ Erro no Sistema",
        description: "Não foi possível salvar o produto. Verifique sua conexão e tente novamente.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      description: product.description || '',
      category: product.category || '',
      brand: product.brand || '',
      unit: product.unit,
      current_stock: product.current_stock,
      min_stock: product.min_stock,
      max_stock: product.max_stock || 0,
      cost_price: product.cost_price || 0,
      sale_price: product.sale_price || 0,
      supplier: product.supplier || '',
      barcode: product.barcode || ''
    });
    setIsProductDialogOpen(true);
  };

  const handleDeleteProduct = async (productId: string) => {
    const product = products.find(p => p.id === productId);
    const productName = product?.name || 'produto';
    
    if (!confirm(`⚠️ Confirmar Exclusão\n\nDeseja realmente excluir "${productName}" do seu estoque?\n\nEsta ação não pode ser desfeita.`)) return;

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId);

      if (error) throw error;

      toast({
        title: "🗑️ Produto Removido",
        description: `${productName} foi excluído do seu estoque com sucesso`,
        className: "bg-orange-50 border-orange-200 text-orange-800",
      });
      fetchProducts();
    } catch (error) {
      console.error('Erro ao excluir produto:', error);
      toast({
        title: "❌ Erro na Exclusão",
        description: "Não foi possível excluir o produto. Verifique sua conexão e tente novamente.",
        variant: "destructive",
      });
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const dayNames = {
    monday: 'Segunda-feira',
    tuesday: 'Terça-feira',
    wednesday: 'Quarta-feira',
    thursday: 'Quinta-feira',
    friday: 'Sexta-feira',
    saturday: 'Sábado',
    sunday: 'Domingo'
  };

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground flex items-center gap-2 sm:gap-3">
            <Settings className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600" />
            Configurações
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-2">Gerencie as configurações do seu salão</p>
        </div>

        <Tabs defaultValue="salon" className="space-y-4 sm:space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1">
            <TabsTrigger value="salon" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3">
              <Store className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Salão</span>
              <span className="sm:hidden">Info</span>
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3">
              <Bell className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Notificações</span>
              <span className="sm:hidden">Notif</span>
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3">
              <Palette className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Aparência</span>
              <span className="sm:hidden">Tema</span>
            </TabsTrigger>
            <TabsTrigger value="stock" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3">
              <Package className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Estoque</span>
              <span className="sm:hidden">Stock</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3">
              <Shield className="h-3 w-3 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">Segurança</span>
              <span className="sm:hidden">Seg</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="salon" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Informações do Salão</CardTitle>
                <CardDescription className="text-sm">
                  Configure as informações básicas do seu salão
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="salon-name" className="text-sm font-medium">Nome do Salão</Label>
                    <Input
                      id="salon-name"
                      value={salonSettings.name}
                      onChange={(e) => setSalonSettings({...salonSettings, name: e.target.value})}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="salon-phone" className="text-sm font-medium">Telefone</Label>
                    <Input
                      id="salon-phone"
                      value={salonSettings.phone}
                      onChange={(e) => setSalonSettings({...salonSettings, phone: e.target.value})}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="salon-email" className="text-sm font-medium">E-mail</Label>
                    <Input
                      id="salon-email"
                      type="email"
                      value={salonSettings.email}
                      onChange={(e) => setSalonSettings({...salonSettings, email: e.target.value})}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="salon-address" className="text-sm font-medium">Endereço</Label>
                    <Input
                      id="salon-address"
                      value={salonSettings.address}
                      onChange={(e) => setSalonSettings({...salonSettings, address: e.target.value})}
                      className="text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="salon-description" className="text-sm font-medium">Descrição</Label>
                  <Textarea
                    id="salon-description"
                    value={salonSettings.description}
                    onChange={(e) => setSalonSettings({...salonSettings, description: e.target.value})}
                    rows={3}
                    className="text-sm"
                  />
                </div>
                <Button onClick={handleSalonSettingsSave} className="w-full sm:w-auto text-sm">
                  Salvar Configurações
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Clock className="h-4 w-4 sm:h-5 sm:w-5" />
                  Horário de Funcionamento
                </CardTitle>
                <CardDescription className="text-sm">
                  Configure os horários de funcionamento do salão
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 sm:space-y-4">
                {Object.entries(salonSettings.workingHours).map(([day, hours]) => (
                  <div key={day} className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-3 sm:p-4 border rounded-lg space-y-2 sm:space-y-0">
                    <div className="flex items-center gap-3 sm:gap-4">
                      <span className="font-medium text-sm sm:text-base w-20 sm:w-24">{dayNames[day as keyof typeof dayNames]}</span>
                      <Switch
                        checked={!hours.closed}
                        onCheckedChange={(checked) => {
                          setSalonSettings({
                            ...salonSettings,
                            workingHours: {
                              ...salonSettings.workingHours,
                              [day]: { ...hours, closed: !checked }
                            }
                          });
                        }}
                      />
                    </div>
                    {!hours.closed && (
                      <div className="flex items-center gap-2 text-sm">
                        <Input
                          type="time"
                          value={hours.start}
                          onChange={(e) => {
                            setSalonSettings({
                              ...salonSettings,
                              workingHours: {
                                ...salonSettings.workingHours,
                                [day]: { ...hours, start: e.target.value }
                              }
                            });
                          }}
                          className="w-20 sm:w-24 text-xs sm:text-sm"
                        />
                        <span className="text-xs sm:text-sm">às</span>
                        <Input
                          type="time"
                          value={hours.end}
                          onChange={(e) => {
                            setSalonSettings({
                              ...salonSettings,
                              workingHours: {
                                ...salonSettings.workingHours,
                                [day]: { ...hours, end: e.target.value }
                              }
                            });
                          }}
                          className="w-20 sm:w-24 text-xs sm:text-sm"
                        />
                      </div>
                    )}
                    {hours.closed && (
                      <span className="text-muted-foreground text-sm">Fechado</span>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Preferências de Notificação</CardTitle>
                <CardDescription className="text-sm">
                  Configure como você deseja receber notificações
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-start sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 flex-1">
                      <Label className="text-sm font-medium">Notificações por E-mail</Label>
                      <p className="text-xs sm:text-sm text-muted-foreground">Receba notificações importantes por e-mail</p>
                    </div>
                    <Switch
                      checked={notifications.emailNotifications}
                      onCheckedChange={(checked) => setNotifications({...notifications, emailNotifications: checked})}
                    />
                  </div>
                  <div className="flex items-start sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 flex-1">
                      <Label className="text-sm font-medium">Notificações por SMS</Label>
                      <p className="text-xs sm:text-sm text-muted-foreground">Receba notificações urgentes por SMS</p>
                    </div>
                    <Switch
                      checked={notifications.smsNotifications}
                      onCheckedChange={(checked) => setNotifications({...notifications, smsNotifications: checked})}
                    />
                  </div>
                  <div className="flex items-start sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 flex-1">
                      <Label className="text-sm font-medium">Lembretes de Agendamento</Label>
                      <p className="text-xs sm:text-sm text-muted-foreground">Notificações sobre próximos agendamentos</p>
                    </div>
                    <Switch
                      checked={notifications.appointmentReminders}
                      onCheckedChange={(checked) => setNotifications({...notifications, appointmentReminders: checked})}
                    />
                  </div>
                  <div className="flex items-start sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 flex-1">
                      <Label className="text-sm font-medium">Alertas de Estoque</Label>
                      <p className="text-xs sm:text-sm text-muted-foreground">Notificações quando produtos estão em baixa</p>
                    </div>
                    <Switch
                      checked={notifications.stockAlerts}
                      onCheckedChange={(checked) => setNotifications({...notifications, stockAlerts: checked})}
                    />
                  </div>
                  <div className="flex items-start sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 flex-1">
                      <Label className="text-sm font-medium">Alertas de Pagamento</Label>
                      <p className="text-xs sm:text-sm text-muted-foreground">Notificações sobre pagamentos pendentes</p>
                    </div>
                    <Switch
                      checked={notifications.paymentAlerts}
                      onCheckedChange={(checked) => setNotifications({...notifications, paymentAlerts: checked})}
                    />
                  </div>
                </div>
                <Button onClick={handleNotificationsSave} className="w-full sm:w-auto text-sm">
                  Salvar Preferências
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appearance" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base sm:text-lg">Configurações de Aparência</CardTitle>
                <CardDescription className="text-sm">
                  Personalize a aparência do sistema
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="space-y-3 sm:space-y-4">
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Tema</Label>
                    <div className="flex gap-2">
                      <Button
                        variant={appearance.theme === 'light' ? 'default' : 'outline'}
                        onClick={() => setAppearance({...appearance, theme: 'light'})}
                        className="flex-1 text-sm"
                      >
                        Claro
                      </Button>
                      <Button
                        variant={appearance.theme === 'dark' ? 'default' : 'outline'}
                        onClick={() => setAppearance({...appearance, theme: 'dark'})}
                        className="flex-1 text-sm"
                      >
                        Escuro
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="primary-color" className="text-sm font-medium">Cor Principal</Label>
                    <Input
                      id="primary-color"
                      type="color"
                      value={appearance.primaryColor}
                      onChange={(e) => setAppearance({...appearance, primaryColor: e.target.value})}
                      className="w-16 h-8 sm:w-20 sm:h-10"
                    />
                  </div>
                  <div className="flex items-start sm:items-center justify-between gap-3">
                    <div className="space-y-0.5 flex-1">
                      <Label className="text-sm font-medium">Modo Compacto</Label>
                      <p className="text-xs sm:text-sm text-muted-foreground">Interface mais compacta com menos espaçamento</p>
                    </div>
                    <Switch
                      checked={appearance.compactMode}
                      onCheckedChange={(checked) => setAppearance({...appearance, compactMode: checked})}
                    />
                  </div>
                </div>
                <Button onClick={handleAppearanceSave} className="w-full sm:w-auto text-sm">
                  Aplicar Configurações
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="stock" className="space-y-4 sm:space-y-6">
            {/* Cadastro de Produtos */}
            <Card>
              <CardHeader>
                <CardTitle className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-base sm:text-lg">
                  <span>Produtos em Estoque</span>
                  <Dialog open={isProductDialogOpen} onOpenChange={setIsProductDialogOpen}>
                    <DialogTrigger asChild>
                      <Button onClick={resetProductForm} className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg text-sm w-full sm:w-auto">
                        <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                        Novo Produto
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl w-[95vw] sm:w-full max-h-[95vh] sm:max-h-[90vh] overflow-y-auto bg-white border-0 shadow-2xl m-2 sm:m-4">
                      <DialogHeader className="pb-3 sm:pb-4 border-b border-gray-100 px-1 sm:px-0">
                        <DialogTitle className="text-base sm:text-lg lg:text-xl font-semibold text-gray-800 flex items-center gap-2">
                          {editingProduct ? (
                            <><Edit className="h-3 w-3 sm:h-4 sm:w-4 lg:h-5 lg:w-5 text-blue-600" /> Editar Produto</>
                          ) : (
                            <><Plus className="h-3 w-3 sm:h-4 sm:w-4 lg:h-5 lg:w-5 text-green-600" /> Cadastrar Novo Produto</>
                          )}
                        </DialogTitle>
                        <DialogDescription className="text-gray-600 mt-1 sm:mt-2 text-xs sm:text-sm lg:text-base">
                          {editingProduct ? 'Atualize as informações do produto.' : 'Preencha as informações do novo produto.'}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 py-3 sm:py-4 px-1 sm:px-0">
                        <div className="space-y-2">
                          <Label htmlFor="product-name" className="text-xs sm:text-sm font-medium text-gray-700 flex items-center gap-1">
                            Nome do Produto <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            id="product-name"
                            value={productForm.name}
                            onChange={(e) => setProductForm({...productForm, name: e.target.value})}
                            placeholder="Ex: Shampoo Hidratante..."
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 h-10 sm:h-10 text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="product-category" className="text-xs sm:text-sm font-medium text-gray-700">
                            Categoria
                          </Label>
                          <Select value={productForm.category} onValueChange={(value) => setProductForm({...productForm, category: value})}>
                            <SelectTrigger className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 h-10 sm:h-10 text-sm">
                              <SelectValue placeholder="Selecione uma categoria" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Cabelo">💇‍♀️ Cabelo</SelectItem>
                              <SelectItem value="Unhas">💅 Unhas</SelectItem>
                              <SelectItem value="Estética">✨ Estética</SelectItem>
                              <SelectItem value="Depilação">🪒 Depilação</SelectItem>
                              <SelectItem value="Maquiagem">💄 Maquiagem</SelectItem>
                              <SelectItem value="Equipamentos">🔧 Equipamentos</SelectItem>
                              <SelectItem value="Outros">📦 Outros</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="product-brand" className="text-xs sm:text-sm font-medium text-gray-700">
                            Marca
                          </Label>
                          <Input
                            id="product-brand"
                            value={productForm.brand}
                            onChange={(e) => setProductForm({...productForm, brand: e.target.value})}
                            placeholder="Ex: L'Oréal, Wella..."
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 h-10 sm:h-10 text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="product-unit" className="text-xs sm:text-sm font-medium text-gray-700">
                            Unidade de Medida
                          </Label>
                          <Select value={productForm.unit} onValueChange={(value) => setProductForm({...productForm, unit: value})}>
                            <SelectTrigger className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 h-10 sm:h-10 text-sm">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="unidades">📦 Unidades</SelectItem>
                              <SelectItem value="litros">🪣 Litros</SelectItem>
                              <SelectItem value="ml">💧 Mililitros</SelectItem>
                              <SelectItem value="kg">⚖️ Quilogramas</SelectItem>
                              <SelectItem value="g">📏 Gramas</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="current-stock" className="text-xs sm:text-sm font-medium text-gray-700">
                            Estoque Atual
                          </Label>
                          <Input
                            id="current-stock"
                            type="number"
                            min="0"
                            value={productForm.current_stock}
                            onChange={(e) => setProductForm({...productForm, current_stock: parseInt(e.target.value) || 0})}
                            placeholder="Quantidade disponível"
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 h-10 sm:h-10 text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="min-stock" className="text-xs sm:text-sm font-medium text-gray-700">
                            Estoque Mínimo
                          </Label>
                          <Input
                            id="min-stock"
                            type="number"
                            min="0"
                            value={productForm.min_stock}
                            onChange={(e) => setProductForm({...productForm, min_stock: parseInt(e.target.value) || 0})}
                            placeholder="Alerta quando atingir"
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 h-10 sm:h-10 text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="max-stock" className="text-xs sm:text-sm font-medium text-gray-700">
                            Estoque Máximo
                          </Label>
                          <Input
                            id="max-stock"
                            type="number"
                            min="0"
                            value={productForm.max_stock}
                            onChange={(e) => setProductForm({...productForm, max_stock: parseInt(e.target.value) || 0})}
                            placeholder="Capacidade máxima"
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 h-10 sm:h-10 text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="cost-price" className="text-xs sm:text-sm font-medium text-gray-700">
                            💰 Preço de Custo (R$)
                          </Label>
                          <Input
                            id="cost-price"
                            type="number"
                            min="0"
                            step="0.01"
                            value={productForm.cost_price}
                            onChange={(e) => setProductForm({...productForm, cost_price: parseFloat(e.target.value) || 0})}
                            placeholder="Quanto você pagou"
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 h-10 sm:h-10 text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="sale-price" className="text-xs sm:text-sm font-medium text-gray-700">
                            💵 Preço de Venda (R$)
                          </Label>
                          <Input
                            id="sale-price"
                            type="number"
                            min="0"
                            step="0.01"
                            value={productForm.sale_price}
                            onChange={(e) => setProductForm({...productForm, sale_price: parseFloat(e.target.value) || 0})}
                            placeholder="Preço para o cliente"
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 h-10 sm:h-10 text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="supplier" className="text-xs sm:text-sm font-medium text-gray-700">
                            🏪 Fornecedor
                          </Label>
                          <Input
                            id="supplier"
                            value={productForm.supplier}
                            onChange={(e) => setProductForm({...productForm, supplier: e.target.value})}
                            placeholder="Ex: Distribuidora ABC..."
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 h-10 sm:h-10 text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="barcode" className="text-xs sm:text-sm font-medium text-gray-700">
                            📊 Código de Barras
                          </Label>
                          <Input
                            id="barcode"
                            value={productForm.barcode}
                            onChange={(e) => setProductForm({...productForm, barcode: e.target.value})}
                            placeholder="Ex: 7891234567890"
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 h-10 sm:h-10 text-sm"
                          />
                        </div>
                        <div className="space-y-2 sm:col-span-2">
                          <Label htmlFor="product-description" className="text-xs sm:text-sm font-medium text-gray-700">
                            📝 Descrição do Produto
                          </Label>
                          <Textarea
                            id="product-description"
                            value={productForm.description}
                            onChange={(e) => setProductForm({...productForm, description: e.target.value})}
                            placeholder="Descreva as características..."
                            rows={3}
                            className="border-gray-300 focus:border-blue-500 focus:ring-blue-500 resize-none text-sm min-h-[72px]"
                          />
                        </div>
                      </div>
                      <DialogFooter className="pt-4 border-t border-gray-100 flex-col sm:flex-row gap-2">
                         <Button
                           variant="outline"
                           onClick={() => {
                             setIsProductDialogOpen(false);
                             resetProductForm();
                           }}
                           className="w-full sm:w-auto px-4 py-2 border-gray-300 text-gray-700 hover:bg-gray-50 h-10 text-sm"
                         >
                           Cancelar
                         </Button>
                         <Button 
                           onClick={handleProductSubmit} 
                           disabled={loading}
                           className={`w-full sm:w-auto px-4 py-2 h-10 text-sm font-medium shadow-lg transition-all duration-200 ${
                             editingProduct 
                               ? 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800' 
                               : 'bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800'
                           } text-white disabled:opacity-50 disabled:cursor-not-allowed`}
                         >
                          {loading ? (
                            <div className="flex items-center gap-2">
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                              Salvando...
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              {editingProduct ? (
                                <><Edit className="h-4 w-4" /> Atualizar Produto</>
                              ) : (
                                <><Plus className="h-4 w-4" /> Cadastrar Produto</>
                              )}
                            </div>
                          )}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Gerencie os produtos do seu estoque
                </CardDescription>
              </CardHeader>
              <CardContent>
                {productsLoading ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">Carregando produtos...</p>
                  </div>
                ) : products.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground mb-4">Nenhum produto cadastrado</p>
                    <Button onClick={() => setIsProductDialogOpen(true)} className="flex items-center gap-2">
                      <Plus className="h-4 w-4" />
                      Cadastrar Primeiro Produto
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                      {products.map((product) => (
                        <div key={product.id} className="border rounded-lg p-3 sm:p-4 space-y-2 sm:space-y-3">
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <h4 className="font-medium text-sm sm:text-base">{product.name}</h4>
                              {product.category && (
                                <p className="text-xs sm:text-sm text-muted-foreground">{product.category}</p>
                              )}
                              {product.brand && (
                                <p className="text-xs text-muted-foreground">{product.brand}</p>
                              )}
                            </div>
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditProduct(product)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteProduct(product.id)}
                                className="text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                          <div className="space-y-1 sm:space-y-2">
                            <div className="flex justify-between text-xs sm:text-sm">
                              <span>Estoque:</span>
                              <span className={`font-medium ${
                                product.current_stock <= product.min_stock 
                                  ? 'text-red-600' 
                                  : 'text-green-600'
                              }`}>
                                {product.current_stock} {product.unit}
                              </span>
                            </div>
                            <div className="flex justify-between text-xs sm:text-sm text-muted-foreground">
                              <span>Mínimo:</span>
                              <span>{product.min_stock} {product.unit}</span>
                            </div>
                            {product.sale_price && (
                              <div className="flex justify-between text-xs sm:text-sm text-muted-foreground">
                                <span>Preço:</span>
                                <span>R$ {product.sale_price.toFixed(2)}</span>
                              </div>
                            )}
                          </div>
                          {product.current_stock <= product.min_stock && (
                            <div className="bg-red-50 border border-red-200 rounded p-2">
                              <p className="text-xs text-red-600 font-medium">⚠️ Estoque baixo</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Configurações de Estoque */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Configurações de Estoque</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Gerencie as configurações de controle de estoque
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 flex-1 pr-3">
                      <Label className="text-sm sm:text-base">Alertas de Estoque Baixo</Label>
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        Receba notificações quando produtos estiverem com estoque baixo
                      </p>
                    </div>
                    <Switch
                      checked={stockSettings.lowStockAlert}
                      onCheckedChange={(checked) => setStockSettings({...stockSettings, lowStockAlert: checked})}
                    />
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5 flex-1 pr-3">
                      <Label className="text-sm sm:text-base">Reposição Automática</Label>
                      <p className="text-xs sm:text-sm text-muted-foreground">
                        Gerar pedidos automáticos quando estoque atingir nível mínimo
                      </p>
                    </div>
                    <Switch
                      checked={stockSettings.autoReorder}
                      onCheckedChange={(checked) => setStockSettings({...stockSettings, autoReorder: checked})}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="minimum-stock" className="text-xs sm:text-sm">Nível Mínimo de Estoque (unidades)</Label>
                    <Input
                      id="minimum-stock"
                      type="number"
                      value={stockSettings.minimumStockLevel}
                      onChange={(e) => setStockSettings({...stockSettings, minimumStockLevel: parseInt(e.target.value) || 0})}
                      className="max-w-xs h-10 text-sm"
                    />
                  </div>

                  <div className="space-y-3 sm:space-y-4">
                    <Label className="text-sm sm:text-base">Notificações de Estoque</Label>
                    
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5 flex-1 pr-3">
                        <Label className="text-xs sm:text-sm font-normal">Alertas por E-mail</Label>
                        <p className="text-xs text-muted-foreground">
                          Receber alertas de estoque por e-mail
                        </p>
                      </div>
                      <Switch
                        checked={stockSettings.emailAlerts}
                        onCheckedChange={(checked) => setStockSettings({...stockSettings, emailAlerts: checked})}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5 flex-1 pr-3">
                        <Label className="text-xs sm:text-sm font-normal">Alertas por SMS</Label>
                        <p className="text-xs text-muted-foreground">
                          Receber alertas de estoque por SMS
                        </p>
                      </div>
                      <Switch
                        checked={stockSettings.smsAlerts}
                        onCheckedChange={(checked) => setStockSettings({...stockSettings, smsAlerts: checked})}
                      />
                    </div>
                  </div>
                </div>
                
                <Button onClick={handleStockSettingsSave} className="w-full sm:w-auto h-10 text-sm">
                  Salvar Configurações
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-4 sm:space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Configurações de Segurança</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Gerencie a segurança da sua conta
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 sm:space-y-6">
                <div className="space-y-3 sm:space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="current-password" className="text-xs sm:text-sm">Senha Atual</Label>
                    <Input id="current-password" type="password" className="h-10 text-sm" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-password" className="text-xs sm:text-sm">Nova Senha</Label>
                    <Input id="new-password" type="password" className="h-10 text-sm" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password" className="text-xs sm:text-sm">Confirmar Nova Senha</Label>
                    <Input id="confirm-password" type="password" className="h-10 text-sm" />
                  </div>
                </div>
                <Button className="w-full sm:w-auto h-10 text-sm">
                  Alterar Senha
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg sm:text-xl">Sessões Ativas</CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Gerencie suas sessões ativas no sistema
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex items-center justify-between p-3 sm:p-4 border rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium text-sm sm:text-base">Sessão Atual</p>
                      <p className="text-xs sm:text-sm text-muted-foreground">Windows • Chrome • Agora</p>
                    </div>
                    <Button variant="outline" size="sm" className="text-xs">
                      Atual
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default SettingsPage;