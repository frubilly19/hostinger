import fs from 'node:fs';
import path from 'node:path';

const assets = {};

const types = {
  '.json': 'application/json; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.LICENSE': 'text/plain; charset=utf-8',
};

function collect(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const filePath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      collect(filePath);
      continue;
    }

    const ext = path.extname(filePath);
    const binary = ['.pdf', '.jpg', '.webp'].includes(ext);
    const assetPath =
      '/' + path.relative('src', filePath).split(path.sep).join('/');

    assets[assetPath] = [
      types[ext] || 'text/plain; charset=utf-8',
      binary,
      fs.readFileSync(filePath, binary ? 'base64' : 'utf8'),
    ];
  }
}

collect('src');

const core = fs.readFileSync('src/audit-core.js', 'utf8');
const validationStart = core.indexOf('function validateRows(');

if (validationStart === -1) {
  throw new Error('Cannot locate validateRows in src/audit-core.js');
}

// Keep investigation logic on the server.
assets['/audit-core.js'][2] =
  core.slice(0, validationStart) +
  'return {platforms,key,context,pick,adaptDetails};\n})();';

const api = [
  'server/openai-integration.js',
  'server/report-view.js',
  'server/auth.js',
  'server/customer.js',
  'server/api.js',
]
  .map((file) => fs.readFileSync(file, 'utf8'))
  .join('\n');

const masterCatalogue = fs.readFileSync(
  'src/master-criteria.json',
  'utf8'
);

const defaultRules = fs.readFileSync(
  'server/default-rules.json',
  'utf8'
);

const worker = `
${core}

const adminEngineSource = ${JSON.stringify(core)};
const masterCatalogue = ${masterCatalogue};
const defaultRules = ${defaultRules};

${api}

const assets = ${JSON.stringify(assets)};

export default {
  async fetch(request, env = {}) {
    const handled = await api(request, env);

    if (handled) {
      return withAuthCookies(request, handled);
    }

    const url = new URL(request.url);
    const assetPath =
      url.pathname === '/' ? '/index.html' : url.pathname;

    if (
      ['/master-criteria.json', '/criterion-availability.json']
        .includes(assetPath)
    ) {
      const who = await identity(request, env);

      if (!admin(who, env)) {
        return json(
          { error: 'Administrator access required.' },
          who.id ? 403 : 401
        );
      }
    }

    const entry = assets[assetPath];

    if (!entry) {
      return new Response('Not found', { status: 404 });
    }

    const [type, binary, body] = entry;

    return new Response(
      binary
        ? Uint8Array.from(atob(body), (character) =>
            character.charCodeAt(0)
          )
        : body,
      {
        headers: {
          'Content-Type': type,
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
        },
      }
    );
  },
};
`;

fs.rmSync('dist', { recursive: true, force: true });
fs.mkdirSync('dist/server', { recursive: true });
fs.writeFileSync('dist/server/index.js', worker);

fs.mkdirSync('dist/.openai', { recursive: true });

// These files are used by ChatGPT hosting.
// Skip copying them when they are absent on Hostinger.
if (fs.existsSync('.openai/hosting.json')) {
  fs.copyFileSync(
    '.openai/hosting.json',
    'dist/.openai/hosting.json'
  );
}

if (fs.existsSync('drizzle')) {
  fs.cpSync('drizzle', 'dist/.openai/drizzle', {
    recursive: true,
  });
}

console.log('Build completed: dist/server/index.js');
