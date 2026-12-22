'use strict';

const http = require('node:http');
const path = require('node:path');
const { createRequire } = require('node:module');
const { readFileSync } = require('node:fs');

let server;
let api;
const frontends = [];
let stopping = false;

async function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  server?.close();
  const forceExit = setTimeout(() => process.exit(code), 5000);
  forceExit.unref();
  await Promise.allSettled([api?.close(), ...frontends.map((app) => app.close())]);
  process.exit(code);
}
process.on('SIGTERM', () => void stop());
process.on('SIGINT', () => void stop());

async function main() {
  process.env.NODE_ENV = 'production';
  let handlers;
  server = http.createServer((req, res) => {
    if (!handlers) {
      res.writeHead(503, { 'Content-Type': 'text/plain', 'Retry-After': '5' });
      res.end('Application is starting. Please retry shortly.');
      return;
    }
    const pathname = new URL(req.url, 'http://localhost').pathname;
    const isApi = pathname === '/health' || pathname === '/api' || pathname.startsWith('/api/');
    const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
    if (isAdmin) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('X-Frame-Options', 'DENY');
      res.setHeader('Referrer-Policy', 'no-referrer');
    }
    const handler = isApi ? handlers.api : isAdmin ? handlers.admin : handlers.web;
    Promise.resolve()
      .then(() => handler(req, res))
      .catch((err) => {
        console.error('Request failed:', err);
        if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Service temporarily unavailable');
      });
  });
  server.once('error', (err) => {
    console.error(err);
    void stop(1);
  });
  // Hostinger requires listen() before application initialization finishes.
  server.listen(process.env.PORT || 3000);

  const apiRequire = createRequire(path.join(__dirname, 'api/package.json'));
  api = await apiRequire('./dist/bootstrap.js').createApi();
  await api.init();
  const webHandlers = {};
  for (const name of ['web', 'admin']) {
    const directory = path.join(__dirname, name, 'apps', name);
    const nextRequire = createRequire(path.join(directory, 'package.json'));
    const previousConfig = process.env.__NEXT_PRIVATE_STANDALONE_CONFIG;
    process.env.__NEXT_PRIVATE_STANDALONE_CONFIG = JSON.stringify(
      JSON.parse(readFileSync(path.join(directory, '.next/required-server-files.json'), 'utf8'))
        .config,
    );
    try {
      const app = nextRequire('next')({ dev: false, dir: directory, httpServer: server });
      frontends.push(app);
      await app.prepare();
      webHandlers[name] = app.getRequestHandler();
    } finally {
      if (previousConfig === undefined) delete process.env.__NEXT_PRIVATE_STANDALONE_CONFIG;
      else process.env.__NEXT_PRIVATE_STANDALONE_CONFIG = previousConfig;
    }
  }
  handlers = { api: api.getHttpAdapter().getInstance(), ...webHandlers };
  console.log('RemoteHaya website, API and admin are ready');
}

main().catch((err) => {
  console.error(err);
  void stop(1);
});
