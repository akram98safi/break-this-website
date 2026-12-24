import http from 'node:http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Server as SocketIOServer } from 'socket.io';
import { CONFIG } from './config.js';
import { chaosStore } from './state/chaosStore.js';
import { createApiRouter } from './routes/api.js';

const isOriginAllowed = (origin) => {
  if (!origin) return true;
  if (CONFIG.allowedOrigins.includes('*')) return true;
  const normalized = origin.replace(/\/+$/, '');
  return CONFIG.allowedOrigins.includes(normalized);
};

const corsOptions = {
  origin: (origin, callback) => {
    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin not allowed by CORS: ${origin}`));
  },
  methods: ['GET', 'POST', 'OPTIONS'],
  credentials: false,
};

const start = async () => {
  await chaosStore.init();

  const app = express();
  app.set('trust proxy', 1);

  const server = http.createServer(app);
  const io = new SocketIOServer(server, {
    cors: {
      origin: (origin, callback) => {
        if (isOriginAllowed(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Socket origin not allowed'));
      },
      methods: ['GET', 'POST'],
    },
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(cors(corsOptions));
  app.use(
    express.json({
      limit: '100kb',
      verify: (req, _res, buf) => {
        // Keep exact raw request bytes for HMAC webhook signature verification
        req.rawBody = buf;
      },
    })
  );

  app.use('/api', createApiRouter(io));

  app.get('/', (_req, res) => {
    res.json({
      name: 'Break This Website API',
      status: 'running',
      onlineCount: io.engine.clientsCount || 0,
      devSimulationEnabled: CONFIG.allowDevSimulation,
    });
  });

  app.use((err, _req, res, _next) => {
    if (err?.message?.startsWith('Origin not allowed')) {
      return res.status(403).json({ error: err.message });
    }
    console.error('[server] Unhandled error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  });

  // Read-only Socket.io channel: clients receive live global state updates only.
  io.on('connection', (socket) => {
    const onlineCount = io.engine.clientsCount || 1;
    socket.emit('state:sync', chaosStore.getPublicState(onlineCount));
    io.emit('online:update', { onlineCount });

    socket.on('disconnect', () => {
      const updatedCount = io.engine.clientsCount || 0;
      io.emit('online:update', { onlineCount: updatedCount });
    });
  });

  server.listen(CONFIG.port, () => {
    console.log(
      `[Break This Website] Server running on http://localhost:${CONFIG.port} | Dev Simulation: ${CONFIG.allowDevSimulation ? 'ON' : 'OFF'} | Provider: ${CONFIG.paymentProvider}`
    );
    console.log(`[Break This Website] Allowed origins: ${CONFIG.allowedOrigins.join(', ')}`);
  });
};

start().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
