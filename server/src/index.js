import { createApp } from './app.js';

const PORT = Number.parseInt(process.env.PORT || '3001', 10);
const HOST = process.env.HOST || '127.0.0.1';

const app = createApp();

const server = app.listen(PORT, HOST, () => {
  console.log(`Geo Portfolio API listening at http://${HOST}:${PORT}`);
});

function shutdown(signal) {
  console.log(`Received ${signal}, closing HTTP server gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
