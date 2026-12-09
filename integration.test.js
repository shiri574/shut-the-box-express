const test = require('node:test');
const assert = require('node:assert'); 
const http = require('node:http');
const app = require('./server');

test('integration: GET / responds with 200 ok', async () => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  try {
    const response = await fetch(`http://localhost:${port}`);
    assert.strictEqual(response.status, 200);
  } finally {
    server.close();
  }
});

