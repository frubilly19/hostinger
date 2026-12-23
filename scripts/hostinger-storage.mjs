import { rootCertificates } from 'node:tls';

// Server-only adapter for database and private file storage.
export function createBindings(query, config, fetcher = fetch) {
  const allowed = new Set([
    'rule_versions',
    'customer_accounts',
    'customer_files',
    'customer_audits',
    'human_reviews',
    'provider_settings'
  ]);

  function prepare(sql) {
    let index = 0;

    // Convert bound parameters while preserving quoted strings.
    const translated = sql
      .replace(/'(?:''|[^'])*'|\?/g, token =>
        token === '?' ? '$' + (++index) : token
      )
      .replace(
        /\b(FROM|JOIN|INTO|UPDATE)\s+([a-z_][a-z_0-9]*)/gi,
        (whole, keyword, table) =>
          allowed.has(table.toLowerCase())
            ? `${keyword} adpilot_hostinger.${table}`
            : whole
      );

    function statement(values = []) {
      async function execute() {
        if (values.length !== index) {
          throw new Error('Database parameter count mismatch');
        }

        return query(translated, values);
      }

      return {
        bind: (...next) => statement(next),

        async first(column) {
          const result = await execute();
          const row = result.rows[0];

          return row
            ? column
              ? row[column]
              : row
            : null;
        },

        async all() {
          const result = await execute();

          return {
            results: result.rows,
            success: true
          };
        },

        async run() {
          const result = await execute();

          return {
            success: true,
            meta: { changes: result.count },
            changes: result.count
          };
        }
      };
    }

    return statement();
  }

  const base = config.SUPABASE_URL?.replace(/\/$/, '');
  const secret = config.SUPABASE_SERVICE_ROLE_KEY;
  const bucket =
    config.SUPABASE_STORAGE_BUCKET || 'adpilot-private';

  if (!base || !secret) {
    throw new Error(
      'Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY'
    );
  }

  const headers = {
    apikey: secret,
    Authorization: `Bearer ${secret}`
  };

  function objectURL(key) {
    if (
      !key ||
      key.split('/').some(part => part === '.' || part === '..')
    ) {
      throw new Error('Invalid storage key');
    }

    const encodedKey = key
      .split('/')
      .map(encodeURIComponent)
      .join('/');

    return (
      `${base}/storage/v1/object/` +
      `${encodeURIComponent(bucket)}/${encodedKey}`
    );
  }

  async function check(response, action) {
    if (!response.ok) {
      console.error(
        `Storage ${action} failed (${response.status})`
      );

      throw new Error(
        `Private storage ${action} failed. Check server configuration.`
      );
    }
  }

  return {
    DB: { prepare },

    BUCKET: {
      async put(key, body, options = {}) {
        const response = await fetcher(objectURL(key), {
          method: 'POST',
          headers: {
            ...headers,
            'Content-Type':
              options.httpMetadata?.contentType ||
              'application/octet-stream',
            'x-upsert': 'true'
          },
          body,
          signal: AbortSignal.timeout(60000)
        });

        await check(response, 'upload');
      },

      async get(key) {
        const response = await fetcher(objectURL(key), {
          headers,
          signal: AbortSignal.timeout(60000)
        });

        if (response.status === 404) {
          return null;
        }

        await check(response, 'download');

        return {
          body: response.body,
          json: () => response.json(),
          arrayBuffer: () => response.arrayBuffer(),
          text: () => response.text()
        };
      },

      async delete(key) {
        const response = await fetcher(
          `${base}/storage/v1/object/${encodeURIComponent(bucket)}`,
          {
            method: 'DELETE',
            headers: {
              ...headers,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({ prefixes: [key] }),
            signal: AbortSignal.timeout(60000)
          }
        );

        await check(response, 'delete');
      }
    }
  };
}

export async function connectStorage(config = process.env) {
  if (!config.DATABASE_URL) {
    throw new Error('Configure DATABASE_URL in Hostinger');
  }

  const { default: postgres } = await import('postgres');
  const url = new URL(config.DATABASE_URL);

  // Configure TLS explicitly below.
  for (const key of [
    'sslmode',
    'sslcert',
    'sslkey',
    'sslrootcert'
  ]) {
    url.searchParams.delete(key);
  }

  const customCertificate = config.SUPABASE_DB_CA_CERT
    ?.replace(/\\n/g, '\n')
    .trim();

  const sql = postgres(url.toString(), {
    max: 3,
    prepare: false,
    connect_timeout: 15,
    idle_timeout: 20,

    // Trust standard certificate authorities and the supplied CA.
    ssl: {
      rejectUnauthorized: true,
      ca: [
        ...rootCertificates,
        ...(customCertificate ? [customCertificate] : [])
      ]
    }
  });

  const query = async (text, values) => {
    const rows = await sql.unsafe(text, values);

    return {
      rows,
      count: rows.count
    };
  };

  try {
    await query(
      'SELECT user_id FROM adpilot_hostinger.customer_accounts LIMIT 0',
      []
    );

    const bindings = createBindings(query, config);

    const bucket =
      config.SUPABASE_STORAGE_BUCKET || 'adpilot-private';

    const base = config.SUPABASE_URL.replace(/\/$/, '');

    const response = await fetch(
      `${base}/storage/v1/bucket/${encodeURIComponent(bucket)}`,
      {
        headers: {
          apikey: config.SUPABASE_SERVICE_ROLE_KEY,
          Authorization:
            `Bearer ${config.SUPABASE_SERVICE_ROLE_KEY}`
        },
        signal: AbortSignal.timeout(15000)
      }
    );

    if (!response.ok) {
      throw new Error('Cannot access private Supabase bucket');
    }

    const bucketDetails = await response.json();

    if (bucketDetails.public !== false) {
      throw new Error('Supabase bucket must be private');
    }

    return bindings;
  } catch (error) {
    await sql.end();
    throw error;
  }
}
