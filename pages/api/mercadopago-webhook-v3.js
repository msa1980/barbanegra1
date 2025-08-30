// Webhook simples do Mercado Pago - Versão 3
// Usando export default para compatibilidade com Vercel

export default async function handler(req, res) {
  console.log('🔧 Webhook V3 - Método:', req.method);
  console.log('🔧 Webhook V3 - Headers:', req.headers);
  
  // Configurar CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  
  // Responder OPTIONS para CORS preflight
  if (req.method === 'OPTIONS') {
    console.log('✅ Webhook V3 - Respondendo OPTIONS');
    return res.status(200).end();
  }
  
  // Responder GET para teste
  if (req.method === 'GET') {
    console.log('✅ Webhook V3 - Respondendo GET');
    return res.status(200).json({ 
      message: 'Webhook Mercado Pago V3 funcionando',
      timestamp: new Date().toISOString(),
      method: 'GET'
    });
  }
  
  // Processar POST (notificações do Mercado Pago)
  if (req.method === 'POST') {
    console.log('✅ Webhook V3 - Processando POST');
    console.log('📦 Body:', req.body);
    
    try {
      // Resposta básica para teste
      return res.status(200).json({
        message: 'Notificação recebida com sucesso',
        timestamp: new Date().toISOString(),
        method: 'POST',
        received: req.body
      });
    } catch (error) {
      console.error('❌ Erro no webhook V3:', error);
      return res.status(500).json({ 
        error: 'Erro interno do servidor',
        message: error.message 
      });
    }
  }
  
  // Método não permitido
  console.log('❌ Webhook V3 - Método não permitido:', req.method);
  return res.status(405).json({ 
    error: 'Método não permitido',
    allowed: ['GET', 'POST', 'OPTIONS']
  });
}

// Configuração para Vercel
export const config = {
  api: {
    bodyParser: {
      sizeLimit: '1mb',
    },
  },
};