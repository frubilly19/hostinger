import http from 'node:http';
import worker from '../dist/server/index.js';

const portFlagIndex = process.argv.indexOf('--port');
const argumentPort =
  portFlagIndex >= 0 ? process.argv[portFlagIndex + 1] : undefined;

const port = Number(process.env.PORT || argumentPort || 3000);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('Invalid server port');
}

const server = http.createServer(async (req, res) => {
  try {
    const chunks = [];

    for await (const chunk of req) {
      chunks.push(Buffer.from(chunk));
    }

    const headers = new Headers();

    for (const [name, value] of Object.entries(req.headers)) {
      if (Array.isArray(value)) {
        for (const item of value) {
          headers.append(name, item);
        }
      } else if (value !== undefined) {
        headers.set(name, value);
      }
    }

    const forwardedProtocol = headers.get('x-forwarded-proto');
    const protocol = forwardedProtocol
      ? forwardedProtocol.split(',')[0].trim()
      : 'http';

    const host = headers.get('host') || 'localhost';
    const url = new URL(req.url || '/', `${protocol}://${host}`);

    const options = {
      method: req.method,
      headers,
    };

    if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
      options.body = Buffer.concat(chunks);
    }

    const request = new Request(url, options);

    // Pass Hostinger environment variables into the application.
    const response = await worker.fetch(request, process.env);

    res.statusCode = response.status;

    response.headers.forEach((value, name) => {
      if (name.toLowerCase() !== 'set-cookie') {
        res.setHeader(name, value);
      }
    });

    const cookies = response.headers.getSetCookie();

    if (cookies.length > 0) {
      res.setHeader('Set-Cookie', cookies);
    }

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error('Request failed:', error);

    if (!res.headersSent) {
      res.writeHead(500, {
        'Content-Type': 'text/plain; charset=utf-8',
      });
    }

    res.end('Application error');
  }
});

server.on('error', (error) => {
  console.error('Server failed:', error);
  process.exit(1);
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Server listening on port ${port}`);
});
