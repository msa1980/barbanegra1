// Teste simples para verificar se as funções serverless estão funcionando
export default async function handler(req, res) {
  // Configurar CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  console.log(`[TEST] Recebida requisição ${req.method}`);

  // Responder a requisições OPTIONS (preflight)
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Responder a requisições GET
  if (req.method === 'GET') {
    return res.status(200).json({ 
      message: 'Função serverless funcionando!',
      timestamp: new Date().toISOString(),
      method: req.method,
      environment: process.env.NODE_ENV || 'development'
    });
  }

  // Responder a requisições POST
  if (req.method === 'POST') {
    return res.status(200).json({
      message: 'POST recebido com sucesso!',
      timestamp: new Date().toISOString(),
      body: req.body
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}