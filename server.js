const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const ROOT = __dirname;

app.disable('x-powered-by');

app.use(
  '/assets',
  express.static(path.join(ROOT, 'assets'), {
    maxAge: '1h',
    fallthrough: true,
  })
);

app.get('/manifest.webmanifest', (_req, res) => {
  res.type('application/manifest+json');
  res.sendFile(path.join(ROOT, 'manifest.webmanifest'));
});

app.get('/firebase-applet-config.json', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
  res.type('application/json');
  res.sendFile(path.join(ROOT, 'firebase-applet-config.json'));
});

const noCache = res => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
};

app.get('/sw.js', (_req, res) => {
  noCache(res);
  res.type('application/javascript');
  res.sendFile(path.join(ROOT, 'sw.js'));
});

app.get('/', (_req, res) => {
  noCache(res);
  res.sendFile(path.join(ROOT, 'index.html'));
});

app.get('/index.html', (_req, res) => {
  noCache(res);
  res.sendFile(path.join(ROOT, 'index.html'));
});

app.use((req, res) => {
  if (req.method === 'GET' && req.accepts('html')) {
    noCache(res);
    return res.sendFile(path.join(ROOT, 'index.html'));
  }
  res.status(404).end();
});

app.listen(PORT, HOST, () => {
  console.log(`GTAIM6 server listening on http://${HOST}:${PORT}`);
});
