// The only file that talks to the server.
//   const products = await api.get('/products');
//   await api.post('/sales', { ... });
//   await api.patch('/products/3', { quantity: 10 });

async function request(method, path, body) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('The shop is not connected. Check that the server is running.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.message || 'Something went wrong. Please try again.');
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  patch: (path, body) => request('PATCH', path, body),
  remove: (path) => request('DELETE', path),
};
