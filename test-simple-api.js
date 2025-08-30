const axios = require('axios');

const baseUrl = 'https://beauti-manage.vercel.app';

async function testSimpleAPI() {
  console.log('Testando API simples...');
  
  try {
    // Test GET
    console.log('1. Testando GET...');
    const getResponse = await axios.get(`${baseUrl}/api/test`);
    console.log('GET Response:', getResponse.data);
    
    // Test POST
    console.log('\n2. Testando POST...');
    const postResponse = await axios.post(`${baseUrl}/api/test`, { test: 'data' });
    console.log('POST Response:', postResponse.data);
    
  } catch (error) {
    console.error('Erro no teste:', {
      status: error.response?.status,
      statusText: error.response?.statusText,
      data: error.response?.data,
      code: error.code
    });
  }
}

testSimpleAPI();