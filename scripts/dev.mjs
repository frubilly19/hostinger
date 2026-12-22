import http from 'node:http';
import worker from '../dist/server/index.js';
import {connectStorage} from './hostinger-storage.mjs';

// Refuse header-based fallback authentication on a public Hostinger server.
if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(process.env.SUPABASE_URL || '') || !process.env.SUPABASE_PUBLISHABLE_KEY) {
  throw new Error('Configure SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY');
}
const bindings = await connectStorage();
const env = {...process.env, ...bindings};
const flag = process.argv.indexOf('--port');
const port = Number(process.env.PORT || (flag >= 0 ? process.argv[flag + 1] : undefined) || 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid server port');

const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 35 * 1024 * 1024) {
        res.writeHead(413, {'Content-Type': 'text/plain'});
        res.end('Request is too large');
        return;
      }
      chunks.push(Buffer.from(chunk));
    }
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      // Hosted ChatGPT authentication headers must never be accepted from visitors.
      if (name.startsWith('oai-authenticated-')) continue;
      if (Array.isArray(value)) value.forEach(item => headers.append(name, item));
      else if (value !== undefined) headers.set(name, value);
    }
    const protocol = headers.get('x-forwarded-proto')?.split(',')[0].trim() || 'http';
    const url = new URL(req.url || '/', `${protocol}://${headers.get('host') || 'localhost'}`);
    const options = {method: req.method, headers};
    if (!['GET', 'HEAD'].includes(req.method || 'GET')) options.body = Buffer.concat(chunks);
    const response = await worker.fetch(new Request(url, options), env);
    res.statusCode = response.status;
    response.headers.forEach((value, name) => {
      if (name.toLowerCase() !== 'set-cookie') res.setHeader(name, value);
    });
    const cookies = response.headers.getSetCookie();
    if (cookies.length) res.setHeader('Set-Cookie', cookies);
    res.end(req.method === 'HEAD' ? undefined : Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error('Request failed:', error);
    if (!res.headersSent) res.writeHead(500, {'Content-Type': 'text/plain; charset=utf-8'});
    res.end('Application error');
  }
});
server.on('error', error => { console.error('Server failed:', error); process.exit(1); });
server.listen(port, '0.0.0.0', () => console.log(`Server listening on port ${port}`));
