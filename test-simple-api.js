import axios from 'axios';

const baseUrl = 'https://elegance1-9f3eimnui-marcelos-projects-5557eeb7.vercel.app';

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