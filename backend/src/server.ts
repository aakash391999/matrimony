import http, { Server as HttpServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { initSocketServer } from './sockets/index.js';

export interface StartedServer {
  httpServer: HttpServer;
  port: number;
}

export async function startServer(port: number = env.PORT): Promise<StartedServer> {
  await connectDatabase();

  const app = createApp();
  const httpServer = http.createServer(app);

  initSocketServer(httpServer);

  await new Promise<void>((resolve) => {
    httpServer.listen(port, () => {
      resolve();
    });
  });

  return { httpServer, port };
}

const isMainModule =
  typeof process.argv[1] === 'string' &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule && env.NODE_ENV !== 'test') {
  startServer()
    .then(({ port }) => {
      console.log(`Parinay backend listening on port ${port}`);
    })
    .catch((err: unknown) => {
      console.error('Failed to start server:', err);
      process.exit(1);
    });
}
