import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { Settings, Store, Bell, Shield, Palette, Clock } from 'lucide-react';
import DashboardLayout from '@/components/DashboardLayout';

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
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
            <Settings className="h-8 w-8 text-purple-600" />
            Configurações
          </h1>
          <p className="text-muted-foreground mt-2">Gerencie as configurações do seu salão</p>
        </div>

        <Tabs defaultValue="salon" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="salon" className="flex items-center gap-2">
              <Store className="h-4 w-4" />
              Salão
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Notificações
            </TabsTrigger>
            <TabsTrigger value="appearance" className="flex items-center gap-2">
              <Palette className="h-4 w-4" />
              Aparência
            </TabsTrigger>
            <TabsTrigger value="security" className="flex items-center gap-2">
              <Shield className="h-4 w-4" />
              Segurança
            </TabsTrigger>
          </TabsList>

          <TabsContent value="salon" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Informações do Salão</CardTitle>
                <CardDescription>
                  Configure as informações básicas do seu salão
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="salon-name">Nome do Salão</Label>
                    <Input
                      id="salon-name"
                      value={salonSettings.name}
                      onChange={(e) => setSalonSettings({...salonSettings, name: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="salon-phone">Telefone</Label>
                    <Input
                      id="salon-phone"
                      value={salonSettings.phone}
                      onChange={(e) => setSalonSettings({...salonSettings, phone: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="salon-email">E-mail</Label>
                    <Input
                      id="salon-email"
                      type="email"
                      value={salonSettings.email}
                      onChange={(e) => setSalonSettings({...salonSettings, email: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="salon-address">Endereço</Label>
                    <Input
                      id="salon-address"
                      value={salonSettings.address}
                      onChange={(e) => setSalonSettings({...salonSettings, address: e.target.value})}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="salon-description">Descrição</Label>
                  <Textarea
                    id="salon-description"
                    value={salonSettings.description}
                    onChange={(e) => setSalonSettings({...salonSettings, description: e.target.value})}
                    rows={3}
                  />
                </div>
                <Button onClick={handleSalonSettingsSave} className="w-full md:w-auto">
                  Salvar Configurações
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Horário de Funcionamento
                </CardTitle>
                <CardDescription>
                  Configure os horários de funcionamento do salão
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {Object.entries(salonSettings.workingHours).map(([day, hours]) => (
                  <div key={day} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <span className="font-medium w-24">{dayNames[day as keyof typeof dayNames]}</span>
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
                      <div className="flex items-center gap-2">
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
                          className="w-24"
                        />
                        <span>às</span>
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
                          className="w-24"
                        />
                      </div>
                    )}
                    {hours.closed && (
                      <span className="text-muted-foreground">Fechado</span>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Preferências de Notificação</CardTitle>
                <CardDescription>
                  Configure como você deseja receber notificações
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Notificações por E-mail</Label>
                      <p className="text-sm text-muted-foreground">Receba notificações importantes por e-mail</p>
                    </div>
                    <Switch
                      checked={notifications.emailNotifications}
                      onCheckedChange={(checked) => setNotifications({...notifications, emailNotifications: checked})}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Notificações por SMS</Label>
                      <p className="text-sm text-muted-foreground">Receba notificações urgentes por SMS</p>
                    </div>
                    <Switch
                      checked={notifications.smsNotifications}
                      onCheckedChange={(checked) => setNotifications({...notifications, smsNotifications: checked})}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Lembretes de Agendamento</Label>
                      <p className="text-sm text-muted-foreground">Notificações sobre próximos agendamentos</p>
                    </div>
                    <Switch
                      checked={notifications.appointmentReminders}
                      onCheckedChange={(checked) => setNotifications({...notifications, appointmentReminders: checked})}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Alertas de Estoque</Label>
                      <p className="text-sm text-muted-foreground">Notificações quando produtos estão em baixa</p>
                    </div>
                    <Switch
                      checked={notifications.stockAlerts}
                      onCheckedChange={(checked) => setNotifications({...notifications, stockAlerts: checked})}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Alertas de Pagamento</Label>
                      <p className="text-sm text-muted-foreground">Notificações sobre pagamentos pendentes</p>
                    </div>
                    <Switch
                      checked={notifications.paymentAlerts}
                      onCheckedChange={(checked) => setNotifications({...notifications, paymentAlerts: checked})}
                    />
                  </div>
                </div>
                <Button onClick={handleNotificationsSave} className="w-full md:w-auto">
                  Salvar Preferências
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appearance" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Configurações de Aparência</CardTitle>
                <CardDescription>
                  Personalize a aparência do sistema
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Tema</Label>
                    <div className="flex gap-2">
                      <Button
                        variant={appearance.theme === 'light' ? 'default' : 'outline'}
                        onClick={() => setAppearance({...appearance, theme: 'light'})}
                        className="flex-1"
                      >
                        Claro
                      </Button>
                      <Button
                        variant={appearance.theme === 'dark' ? 'default' : 'outline'}
                        onClick={() => setAppearance({...appearance, theme: 'dark'})}
                        className="flex-1"
                      >
                        Escuro
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="primary-color">Cor Principal</Label>
                    <Input
                      id="primary-color"
                      type="color"
                      value={appearance.primaryColor}
                      onChange={(e) => setAppearance({...appearance, primaryColor: e.target.value})}
                      className="w-20 h-10"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Modo Compacto</Label>
                      <p className="text-sm text-muted-foreground">Interface mais compacta com menos espaçamento</p>
                    </div>
                    <Switch
                      checked={appearance.compactMode}
                      onCheckedChange={(checked) => setAppearance({...appearance, compactMode: checked})}
                    />
                  </div>
                </div>
                <Button onClick={handleAppearanceSave} className="w-full md:w-auto">
                  Aplicar Configurações
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Configurações de Segurança</CardTitle>
                <CardDescription>
                  Gerencie a segurança da sua conta
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="current-password">Senha Atual</Label>
                    <Input id="current-password" type="password" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-password">Nova Senha</Label>
                    <Input id="new-password" type="password" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">Confirmar Nova Senha</Label>
                    <Input id="confirm-password" type="password" />
                  </div>
                </div>
                <Button className="w-full md:w-auto">
                  Alterar Senha
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Sessões Ativas</CardTitle>
                <CardDescription>
                  Gerencie suas sessões ativas no sistema
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 border rounded-lg">
                    <div>
                      <p className="font-medium">Sessão Atual</p>
                      <p className="text-sm text-muted-foreground">Windows • Chrome • Agora</p>
                    </div>
                    <Button variant="outline" size="sm">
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