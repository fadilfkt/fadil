/**
 * Minimal offline mock used for local development and CI demos (OFFLINE=true).
 * It mimics the JSON contracts of JSONPlaceholder and the Practice Software Testing API
 * so the API + HTTP-header suites can run without internet access.
 * It is NOT a substitute for running against the real targets.
 */
import http from 'node:http';

const PORT = Number(process.env.MOCK_PORT ?? 4010);

const posts = Array.from({ length: 100 }, (_, i) => ({
  userId: Math.floor(i / 10) + 1,
  id: i + 1,
  title: `post title ${i + 1}`,
  body: `post body ${i + 1}`,
}));

const users = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  name: `User ${i + 1}`,
  username: `user${i + 1}`,
  email: `user${i + 1}@example.com`,
  address: { street: 'Main St', suite: 'Apt. 1', city: 'Testville', zipcode: '12345', geo: { lat: '0.0', lng: '0.0' } },
  phone: '555-0100',
  website: 'example.com',
  company: { name: 'Example Co', catchPhrase: 'Quality first', bs: 'synergize' },
}));

const products = [
  { id: '01HMOCKPRODUCT000000000001', name: 'Mock Hammer', price: 14.15 },
  { id: '01HMOCKPRODUCT000000000002', name: 'Mock Saw', price: 19.99 },
  { id: '01HMOCKPRODUCT000000000003', name: 'Mock Drill', price: 49.0 },
];

const DEMO_USER = { email: 'customer@practicesoftwaretesting.com', password: 'welcome01' };
const TOKEN = 'mock-access-token-0123456789abcdef';

const send = (res, status, body, headers = {}) => {
  const isJson = typeof body !== 'string';
  res.writeHead(status, { 'Content-Type': isJson ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8', ...headers });
  res.end(isJson ? JSON.stringify(body) : body);
};

const readJson = (req) =>
  new Promise((resolve) => {
    let raw = '';
    req.on('data', (c) => (raw += c));
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch { resolve({}); }
    });
  });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const path = url.pathname;
  const method = req.method;

  if (path === '/health') return send(res, 200, { status: 'ok' });
  if (method === 'TRACE') return send(res, 405, { error: 'Method Not Allowed' });

  if (path === '/' && method === 'GET') {
    return send(res, 200, '<!doctype html><title>Mock</title><h1>Mock target</h1>', { Server: 'mock-server' });
  }

  // ---- Practice Software Testing style API ----
  // (route paths do not collide with the JSONPlaceholder-style paths below, so both share one root)
  const p = path;
  if (/^\/(users\/(login|me)|products|brands|categories)/.test(p)) {
    if (p === '/users/login' && method === 'POST') {
      const body = await readJson(req);
      if (body.email === DEMO_USER.email && body.password === DEMO_USER.password) {
        return send(res, 200, { access_token: TOKEN, token_type: 'bearer', expires_in: 300 });
      }
      return send(res, 401, { error: 'Unauthorized' });
    }
    if (p === '/users/me' && method === 'GET') {
      if (req.headers.authorization === `Bearer ${TOKEN}`) {
        return send(res, 200, { id: '01HMOCKUSER0000000000001', email: DEMO_USER.email, first_name: 'Jane', last_name: 'Doe' });
      }
      return send(res, 401, { message: 'Unauthorized' });
    }
    if (p === '/products' && method === 'GET') {
      const perPage = 2;
      const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
      const start = (page - 1) * perPage;
      const data = products.slice(start, start + perPage);
      return send(res, 200, {
        current_page: page, data, from: start + 1, last_page: Math.ceil(products.length / perPage),
        per_page: perPage, to: start + data.length, total: products.length,
      });
    }
    const prod = p.match(/^\/products\/([^/]+)$/);
    if (prod && method === 'GET') {
      const found = products.find((x) => x.id === prod[1]);
      return found ? send(res, 200, found) : send(res, 404, { message: 'Requested item not found' });
    }
    if ((p === '/brands' || p === '/categories') && method === 'GET') {
      return send(res, 200, [{ id: '1', name: 'Mock item', slug: 'mock-item' }]);
    }
    return send(res, 404, { message: 'Not found' });
  }

  // ---- JSONPlaceholder style API ----
  const postsMatch = path.match(/^\/posts(?:\/(\d+))?$/);
  if (postsMatch) {
    const id = postsMatch[1] ? Number(postsMatch[1]) : undefined;
    if (method === 'GET' && id === undefined) {
      const userId = url.searchParams.get('userId');
      return send(res, 200, userId ? posts.filter((x) => x.userId === Number(userId)) : posts);
    }
    if (method === 'GET') {
      const post = posts.find((x) => x.id === id);
      return post ? send(res, 200, post) : send(res, 404, {});
    }
    if (method === 'POST' && id === undefined) return send(res, 201, { ...(await readJson(req)), id: 101 });
    if (method === 'PUT' && id !== undefined) return send(res, 200, { ...(await readJson(req)), id });
    if (method === 'PATCH' && id !== undefined) {
      const base = posts.find((x) => x.id === id) ?? {};
      return send(res, 200, { ...base, ...(await readJson(req)), id });
    }
    if (method === 'DELETE' && id !== undefined) return send(res, 200, {});
  }

  const commentsMatch = path.match(/^\/posts\/(\d+)\/comments$/);
  if (commentsMatch && method === 'GET') {
    const postId = Number(commentsMatch[1]);
    return send(res, 200, Array.from({ length: 5 }, (_, i) => ({
      postId, id: (postId - 1) * 5 + i + 1, name: `comment ${i + 1}`, email: `commenter${i + 1}@example.com`, body: 'comment body',
    })));
  }

  const userMatch = path.match(/^\/users\/(\d+)$/);
  if (userMatch && method === 'GET') {
    const user = users.find((u) => u.id === Number(userMatch[1]));
    return user ? send(res, 200, user) : send(res, 404, {});
  }

  return send(res, 404, '<h1>Not Found</h1>');
});

server.listen(PORT, () => console.log(`Mock server listening on http://localhost:${PORT}`));
