const BASE_URL = 'http://localhost:3001/api/v1';

async function runTests() {
  const healthRes = await fetch(`${BASE_URL}/health`);
  const health = await healthRes.json();
  console.log('Health:', healthRes.status, health);

  const usersRes = await fetch(`${BASE_URL}/users`);
  const users = await usersRes.json();
  console.log('Users:', usersRes.status, `count=${users.data?.length ?? 0}`);
}

runTests().catch((err) => {
  console.error('API test failed:', err.message);
  process.exit(1);
});
