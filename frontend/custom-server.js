const http = require('http');
const next = require('next');

const dev = true;
const hostname = '0.0.0.0';
const port = 3000;

// Explicitly disable turbopack to avoid Node 26 native turbopack bus error
const app = next({ dev, hostname, port, turbopack: false });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  const server = http.createServer((req, res) => {
    handle(req, res);
  });

  server.listen(port, hostname, (err) => {
    if (err) throw err;
    console.log(`> GarageHub PWA ready on http://${hostname}:${port}`);
  });
}).catch((err) => {
  console.error('Failed to start Next.js custom server:', err);
  process.exit(1);
});
