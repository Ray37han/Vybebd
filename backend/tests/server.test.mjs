import { describe, it, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const expectedFrontendIndexPath = path.resolve(__dirname, '..', '..', 'frontend', 'dist', 'index.html');

async function importServer(caseName, { nodeEnv, mockMissingBuild = false } = {}) {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevDisableAutoStart = process.env.VYBE_DISABLE_AUTO_START;
  const hasPrevResendApiKey = Object.prototype.hasOwnProperty.call(process.env, 'RESEND_API_KEY');
  const prevResendApiKey = process.env.RESEND_API_KEY;
  const originalSetInterval = globalThis.setInterval;
  const originalExistsSync = fs.existsSync.bind(fs);

  let existsSyncMock = null;

  function restoreEnv() {
    if (prevNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = prevNodeEnv;
    }
    if (prevDisableAutoStart === undefined) {
      delete process.env.VYBE_DISABLE_AUTO_START;
    } else {
      process.env.VYBE_DISABLE_AUTO_START = prevDisableAutoStart;
    }
    if (!hasPrevResendApiKey) {
      delete process.env.RESEND_API_KEY;
    } else {
      process.env.RESEND_API_KEY = prevResendApiKey;
    }
  }

  if (nodeEnv !== undefined) {
    process.env.NODE_ENV = nodeEnv;
  }
  process.env.VYBE_DISABLE_AUTO_START = '1';
  if (!process.env.RESEND_API_KEY) {
    process.env.RESEND_API_KEY = 're_test_dummy';
  }

  globalThis.setInterval = (...args) => {
    const timer = originalSetInterval(...args);
    if (timer && typeof timer.unref === 'function') {
      timer.unref();
    }
    return timer;
  };

  if (mockMissingBuild) {
    existsSyncMock = mock.method(fs, 'existsSync', (targetPath, ...rest) => {
      if (typeof targetPath === 'string' && path.resolve(targetPath) === expectedFrontendIndexPath) {
        return false;
      }
      return originalExistsSync(targetPath, ...rest);
    });
  }

  try {
    const mod = await import(`../server.js?case=${encodeURIComponent(caseName)}-${Date.now()}`);
    return {
      mod,
      restoreEnv,
    };
  } catch (err) {
    restoreEnv();
    throw err;
  } finally {
    if (existsSyncMock) {
      existsSyncMock.mock.restore();
    }
    globalThis.setInterval = originalSetInterval;
  }
}

async function startEphemeralServer(httpServer) {
  await new Promise((resolve, reject) => {
    const onError = (err) => {
      httpServer.off('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      httpServer.off('error', onError);
      resolve();
    };
    httpServer.once('error', onError);
    httpServer.once('listening', onListening);
    httpServer.listen(0, '127.0.0.1');
  });
  const addr = httpServer.address();
  return `http://127.0.0.1:${addr.port}`;
}

async function stopEphemeralServer(httpServer, io) {
  if (io) {
    await new Promise((resolve) => io.close(() => resolve()));
  }
  if (httpServer?.listening) {
    await new Promise((resolve) => httpServer.close(() => resolve()));
  }
}

describe('isAllowedOrigin allow/deny matrix', () => {
  let mod;
  let restoreEnv;

  before(async () => {
    const loaded = await importServer('origin-matrix', { nodeEnv: 'test' });
    mod = loaded.mod;
    restoreEnv = loaded.restoreEnv;
  });

  after(async () => {
    await stopEphemeralServer(mod?.httpServer, mod?.io);
    restoreEnv?.();
  });

  const allowedOrigins = [
    ['production apex', 'https://vybe.bd'],
    ['production www subdomain', 'https://www.vybe.bd'],
    ['store apex', 'https://vybebd.store'],
    ['store subdomain', 'https://shop.vybebd.store'],
    ['vercel deployment', 'https://my-app.vercel.app'],
    ['localhost', 'http://localhost:3000'],
    ['loopback', 'http://127.0.0.1:5173'],
    ['LAN 192.168.x.x', 'http://192.168.1.50:3000'],
    ['LAN 10.x.x.x', 'http://10.0.0.5:3000'],
    ['undefined origin', undefined],
    ['empty string origin', ''],
    ['null origin', null],
  ];

  for (const [label, origin] of allowedOrigins) {
    it(`allows ${label} (${String(origin)})`, () => {
      assert.equal(mod.isAllowedOrigin(origin), true);
    });
  }

  const deniedOrigins = [
    ['hyphen prefix spoof', 'https://evil-vybe.bd.com'],
    ['missing dot prefix spoof', 'https://evilvybe.bd'],
    ['suffix domain spoof', 'https://vybe.bd.evil.com'],
    ['plain http production domain', 'http://vybe.bd'],
    ['store suffix spoof', 'https://evil-vybebd.store.com'],
    ['vercel suffix spoof', 'https://evil.vercel.app.attacker.com'],
    ['vercel multi-level subdomain', 'https://a.b.vercel.app'],
    ['localhost suffix spoof', 'http://localhost.evil.com'],
    ['LAN IP suffix spoof', 'http://192.168.1.1.evil.com'],
    ['non-string origin', 12345],
  ];

  for (const [label, origin] of deniedOrigins) {
    it(`denies ${label} (${String(origin)})`, () => {
      assert.equal(mod.isAllowedOrigin(origin), false);
    });
  }
});

describe('NODE_ENV=production with missing frontend/dist/index.html', () => {
  let mod;
  let restoreEnv;
  let baseUrl;

  before(async () => {
    const loaded = await importServer('prod-missing-build', {
      nodeEnv: 'production',
      mockMissingBuild: true,
    });
    mod = loaded.mod;
    restoreEnv = loaded.restoreEnv;
    baseUrl = await startEphemeralServer(mod.httpServer);
  });

  after(async () => {
    await stopEphemeralServer(mod?.httpServer, mod?.io);
    restoreEnv?.();
  });

  it('computes hasFrontendBuild as false', () => {
    assert.equal(mod.hasFrontendBuild, false);
  });

  it('GET / returns 200 JSON health payload with zero ENOENT or stack traces', async () => {
    const logs = [];
    const logMock = mock.method(console, 'log', (...args) => logs.push(args.join(' ')));
    const errMock = mock.method(console, 'error', (...args) => logs.push(args.join(' ')));
    try {
      const res = await fetch(`${baseUrl}/`);
      const text = await res.text();
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type') || '', /application\/json/i);
      const body = JSON.parse(text);
      assert.equal(body.success, true);
      assert.equal(body.status, 'ok');
      assert.doesNotMatch(text, /ENOENT|\n\s+at\s+/);
      const combinedLogs = logs.join('\n');
      assert.doesNotMatch(combinedLogs, /ENOENT|\n\s+at\s+/);
    } finally {
      logMock.mock.restore();
      errMock.mock.restore();
    }
  });

  it('GET /missing returns 404 JSON with zero ENOENT or stack traces', async () => {
    const logs = [];
    const logMock = mock.method(console, 'log', (...args) => logs.push(args.join(' ')));
    const errMock = mock.method(console, 'error', (...args) => logs.push(args.join(' ')));
    try {
      const res = await fetch(`${baseUrl}/missing`);
      const text = await res.text();
      assert.equal(res.status, 404);
      assert.match(res.headers.get('content-type') || '', /application\/json/i);
      const body = JSON.parse(text);
      assert.equal(body.success, false);
      assert.doesNotMatch(text, /ENOENT|\n\s+at\s+/);
      const combinedLogs = logs.join('\n');
      assert.doesNotMatch(combinedLogs, /ENOENT|\n\s+at\s+/);
    } finally {
      logMock.mock.restore();
      errMock.mock.restore();
    }
  });
});

const hasDiskBuild = fs.existsSync(expectedFrontendIndexPath);

describe('NODE_ENV=production with present frontend/dist/index.html', {
  skip: hasDiskBuild ? false : 'frontend/dist/index.html not present on disk',
}, () => {
  let mod;
  let restoreEnv;
  let baseUrl;

  before(async () => {
    const loaded = await importServer('prod-present-build', {
      nodeEnv: 'production',
      mockMissingBuild: false,
    });
    mod = loaded.mod;
    restoreEnv = loaded.restoreEnv;
    baseUrl = await startEphemeralServer(mod.httpServer);
  });

  after(async () => {
    await stopEphemeralServer(mod?.httpServer, mod?.io);
    restoreEnv?.();
  });

  it('computes hasFrontendBuild as true', () => {
    assert.equal(mod.hasFrontendBuild, true);
  });

  it('GET / and GET /some-spa-route serve 200 text/html', async () => {
    for (const route of ['/', '/some-spa-route']) {
      const res = await fetch(`${baseUrl}${route}`);
      const html = await res.text();
      assert.equal(res.status, 200);
      assert.match(res.headers.get('content-type') || '', /text\/html/i);
      assert.match(html, /<html|<!doctype html/i);
    }
  });

  it('GET /api/missing returns 404 JSON', async () => {
    const res = await fetch(`${baseUrl}/api/missing`);
    const body = await res.json();
    assert.equal(res.status, 404);
    assert.equal(body.success, false);
  });
});

describe('CORS preflight & Socket.IO origin enforcement', () => {
  let mod;
  let restoreEnv;
  let baseUrl;

  before(async () => {
    const loaded = await importServer('cors-preflight', {
      nodeEnv: 'production',
      mockMissingBuild: true,
    });
    mod = loaded.mod;
    restoreEnv = loaded.restoreEnv;
    baseUrl = await startEphemeralServer(mod.httpServer);
  });

  after(async () => {
    await stopEphemeralServer(mod?.httpServer, mod?.io);
    restoreEnv?.();
  });

  it('OPTIONS /api/analytics/session with allowed Origin returns 204 and ACAO header', async () => {
    const res = await fetch(`${baseUrl}/api/analytics/session`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://vybe.bd',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.equal(res.status, 204);
    assert.equal(res.headers.get('access-control-allow-origin'), 'https://vybe.bd');
    assert.equal(res.headers.get('access-control-allow-credentials'), 'true');
  });

  it('OPTIONS /api/analytics/session with blocked Origin returns 403, logs one CORS warning, and zero No token provided logs', async () => {
    const logs = [];
    const logMock = mock.method(console, 'log', (...args) => logs.push(args.join(' ')));
    const errMock = mock.method(console, 'error', (...args) => logs.push(args.join(' ')));
    try {
      const res = await fetch(`${baseUrl}/api/analytics/session`, {
        method: 'OPTIONS',
        headers: {
          Origin: 'https://evil-vybe.bd.com',
          'Access-Control-Request-Method': 'POST',
        },
      });
      assert.equal(res.status, 403);
      assert.equal(res.headers.get('access-control-allow-origin'), null);

      const corsWarnings = logs.filter((line) => line.includes('Blocked CORS origin'));
      const noTokenLogs = logs.filter((line) => line.includes('No token provided'));
      assert.equal(corsWarnings.length, 1);
      assert.match(corsWarnings[0], /https:\/\/evil-vybe\.bd\.com/);
      assert.equal(noTokenLogs.length, 0);
    } finally {
      logMock.mock.restore();
      errMock.mock.restore();
    }
  });

  it('Socket.IO cors config enables credentials and enforces isAllowedOrigin', async () => {
    assert.equal(mod.io.opts.cors.credentials, true);
    assert.equal(typeof mod.io.opts.cors.origin, 'function');

    const allowedResult = await new Promise((resolve) => {
      mod.io.opts.cors.origin('https://vybe.bd', (err, ok) => resolve({ err, ok }));
    });
    assert.equal(allowedResult.err, null);
    assert.equal(allowedResult.ok, true);

    const logs = [];
    const logMock = mock.method(console, 'log', (...args) => logs.push(args.join(' ')));
    let blockedResult;
    try {
      blockedResult = await new Promise((resolve) => {
        mod.io.opts.cors.origin('https://evil-vybe.bd.com', (err, ok) => resolve({ err, ok }));
      });
    } finally {
      logMock.mock.restore();
    }
    assert.equal(blockedResult.err, null);
    assert.equal(blockedResult.ok, false);
    assert.equal(logs.some((line) => line.includes('evil-vybe.bd.com')), true);

    const allowedPoll = await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling`, {
      headers: { Origin: 'https://vybe.bd' },
    });
    assert.equal(allowedPoll.status, 200);
    assert.equal(allowedPoll.headers.get('access-control-allow-origin'), 'https://vybe.bd');
    assert.equal(allowedPoll.headers.get('access-control-allow-credentials'), 'true');
    await allowedPoll.body?.cancel();

    const blockedPoll = await fetch(`${baseUrl}/socket.io/?EIO=4&transport=polling`, {
      headers: { Origin: 'https://evil-vybe.bd.com' },
    });
    assert.equal(blockedPoll.headers.get('access-control-allow-origin'), null);
    await blockedPoll.body?.cancel();
  });

  it('GET /health and GET /api/health return 200 OK with uptime and DB state', async () => {
    for (const healthPath of ['/health', '/api/health']) {
      const res = await fetch(`${baseUrl}${healthPath}`);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get('cache-control'), 'no-store');
      const body = await res.json();
      assert.equal(body.status, 'ok');
      assert.equal(typeof body.uptime, 'number');
      assert.equal(typeof body.db, 'string');
      assert.equal(typeof body.dbReadyState, 'number');
      assert.ok(['disconnected', 'connected', 'connecting', 'disconnecting'].includes(body.db));
    }
  });

  it('isAllowedOrigin honors CORS_ORIGINS env var and strips trailing slashes', () => {
    const prevCors = process.env.CORS_ORIGINS;
    process.env.CORS_ORIGINS = 'https://staging.vybe-custom.example/, https://partner.example';
    try {
      assert.equal(mod.isAllowedOrigin('https://staging.vybe-custom.example'), true);
      assert.equal(mod.isAllowedOrigin('https://partner.example'), true);
      assert.equal(mod.isAllowedOrigin('https://evil.example'), false);
    } finally {
      if (prevCors === undefined) delete process.env.CORS_ORIGINS;
      else process.env.CORS_ORIGINS = prevCors;
    }
  });
});
