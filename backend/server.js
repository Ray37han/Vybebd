import 'dotenv/config';
import { createServer } from 'http';
import express from 'express';
import { Server as SocketIOServer } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import helmet from 'helmet';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Import routes
import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import cartRoutes from './routes/cart.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payment.js';
import adminRoutes from './routes/admin.js';
import featuredPostersRoutes from './routes/featuredPosters.js';
import imageRoutes from './routes/images.js';
import heroItemsRoutes from './routes/heroItems.js';
import customizationRoutes from './routes/customizations.js';
import customApprovalsRoutes from './routes/customApprovals.js';
import bulkImportRoutes from './routes/bulkImport.js';
import sitemapRoute from './routes/sitemap.js';
import ogRoute from './routes/og.js';
import analyticsRoutes from './routes/analytics.js';
import pipelineRoutes from './routes/pipeline.js';
import categoryRoutes from './routes/categories.js';

// Import Redis config
import { connectRedis, closeRedis } from './config/redis.js';

// Import analytics service
import { setSocketIO, activeSessions, deactivateSession, broadcastActiveCount, sanitizeSessionId } from './services/analyticsService.js';

// Import security middleware
import { generalLimiter } from './middleware/security.js';

// Import cache warming
import { warmCache } from './middleware/cache.js';

// Set Node environment (default to production on Azure App Service)
const IS_AZURE = !!process.env.WEBSITE_INSTANCE_ID;
process.env.NODE_ENV = process.env.NODE_ENV || (IS_AZURE ? 'production' : 'development');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDistPath = path.join(__dirname, '..', 'frontend', 'dist');
const frontendIndexPath = path.join(frontendDistPath, 'index.html');
const hasFrontendBuild = fs.existsSync(frontendIndexPath);

const isDirectEntry = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === __filename;
const shouldStartServer = (isDirectEntry || process.env.pm_id !== undefined)
  && process.env.NODE_ENV !== 'test'
  && process.env.VYBE_DISABLE_AUTO_START !== '1';

const app = express();
// Trust Azure's reverse proxy so req.ip/secure cookies work correctly
app.set('trust proxy', 1);
const httpServer = createServer(app);
const PORT = process.env.PORT || 5000;

// Middleware
const azureHost = process.env.WEBSITE_HOSTNAME
  ? `https://${process.env.WEBSITE_HOSTNAME}`
  : null;



// Security middleware - Helmet for HTTP headers protection
app.use(helmet({
  contentSecurityPolicy: false, // Disable CSP for now (can be configured later)
  crossOriginEmbedderPolicy: false, // Allow embedded content
  crossOriginResourcePolicy: { policy: "cross-origin" } // Allow cross-origin resources
}));

const ALLOWED_ORIGIN_PATTERNS = [
  /^https:\/\/([a-z0-9-]+\.)?vybe\.bd$/,
  /^https:\/\/([a-z0-9-]+\.)?vybebd\.store$/,
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/,
  /^https?:\/\/localhost(:\d+)?$/,
  /^https?:\/\/127\.0\.0\.1(:\d+)?$/,
  /^https?:\/\/(192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3})(:\d+)?$/,
];

const getAllowedEnvOrigins = () => {
  const raw = [process.env.CORS_ORIGINS || '', process.env.CLIENT_URL || '']
    .join(',')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  return new Set(raw);
};

const isAllowedOrigin = (origin) => {
  if (!origin) return true;
  if (typeof origin !== 'string') return false;
  const normalized = origin.trim().replace(/\/+$/, '');
  if (getAllowedEnvOrigins().has(normalized)) return true;
  return ALLOWED_ORIGIN_PATTERNS.some((pattern) => pattern.test(normalized));
};

const corsOptions = {
  origin(origin, callback) {
    if (isAllowedOrigin(origin)) {
      return callback(null, true);
    }
    console.log(`⚠️  Blocked CORS origin: ${origin}`);
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Cookie', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Set-Cookie', 'Authorization', 'X-Total-Count'],
  maxAge: 86400,
  optionsSuccessStatus: 204
};

app.use(cors(corsOptions));

// Terminate blocked preflight OPTIONS requests before route/auth middleware
app.options('*', (req, res) => res.sendStatus(403));

// Apply general rate limiting to all routes
// Socket.IO — mounted on same HTTP server, separate path to avoid CORS conflicts
const io = new SocketIOServer(httpServer, {
  path: '/socket.io',
  cors: {
    origin: (origin, cb) => {
      if (isAllowedOrigin(origin)) {
        return cb(null, true);
      }
      console.log(`⚠️  Blocked Socket.IO CORS origin: ${origin}`);
      return cb(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST'],
  },
  // Accept both polling and websocket; client starts with polling, upgrades to ws
  transports: ['polling', 'websocket'],
  allowEIO3: true,           // compatibility with older socket.io-client versions
  pingTimeout: 60000,
  pingInterval: 25000,
  upgradeTimeout: 30000,
});

// Provide IO to analytics service so it can broadcast
setSocketIO(io);

// Socket.IO connection handler
io.on('connection', (socket) => {
  const rawSid = socket.handshake.query.sessionId;
  const sessionId = sanitizeSessionId(rawSid);

  // Admin clients join a dedicated room to receive broadcast events
  socket.on('join-admin', () => {
    socket.join('admin-room');
    // Send current count immediately upon admin joining
    socket.emit('active-visitors', { count: activeSessions.size, timestamp: Date.now() });
  });

  if (sessionId) {
    activeSessions.add(sessionId);
    broadcastActiveCount();
  }

  socket.on('heartbeat', () => {
    // Client sends periodic heartbeats to confirm they are still active
    if (sessionId) {
      activeSessions.add(sessionId); // refresh membership
      broadcastActiveCount();
    }
  });

  socket.on('disconnect', () => {
    if (sessionId) {
      activeSessions.delete(sessionId);
      broadcastActiveCount();
      // Mark session inactive in DB (non-blocking)
      deactivateSession(sessionId).catch(() => {});
    }
  });
});

// DB connection state map
const MONGO_READY_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

// Lightweight health check (placed before rate limiter so uptime monitors never throttle)
const healthHandler = (req, res) => {
  const dbReadyState = mongoose.connection.readyState;
  res.set('Cache-Control', 'no-store');
  res.status(200).json({
    status: 'ok',
    uptime: Math.round(process.uptime()),
    db: MONGO_READY_STATES[dbReadyState] || 'unknown',
    dbReadyState,
    message: 'VYBE API is running',
    emailConfigured: Boolean(process.env.RESEND_API_KEY || (process.env.EMAIL_USER && process.env.EMAIL_PASS)),
    timestamp: new Date().toISOString()
  });
};

app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

app.use('/api/', generalLimiter);

// Compression middleware - must come before routes
app.use(compression({
  level: 6, // Compression level (0-9)
  threshold: 1024, // Only compress responses larger than 1KB
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  }
}));

// Increase body size limits for large file uploads (50MB)
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(cookieParser());

// Request logging middleware (for debugging and device tracking)
app.use((req, res, next) => {
  if (process.env.NODE_ENV === 'development') {
    console.log(`📱 ${req.method} ${req.path}`);
    console.log(`🌐 Origin: ${req.headers.origin || 'No origin'}`);
    console.log(`🔑 Auth: ${req.headers.authorization ? 'Bearer token present' : 'No auth header'}`);
    console.log(`🍪 Cookie: ${req.headers.cookie ? 'Cookie present' : 'No cookie'}`);
    console.log(`📦 Content-Type: ${req.headers['content-type'] || 'Not set'}`);
    console.log(`💻 User-Agent: ${req.headers['user-agent']?.substring(0, 60) || 'Not set'}`);
    console.log(`🌍 IP: ${req.ip || req.connection.remoteAddress}`);
  }
  next();
});

// MongoDB connection with retry & listeners (only when running as server entrypoint)
const MAX_MONGO_RETRIES = 5;
const connectMongoDB = async (attempt = 1) => {
  const mongoUri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/vybe-store';
  try {
    await mongoose.connect(mongoUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log('✅ MongoDB connected successfully');
    connectRedis();
  } catch (err) {
    console.error(`❌ MongoDB connection error (attempt ${attempt}/${MAX_MONGO_RETRIES}):`, err.message);
    if (attempt < MAX_MONGO_RETRIES) {
      const delayMs = Math.min(1000 * 2 ** (attempt - 1), 15000);
      console.log(`🔄 Retrying MongoDB connection in ${delayMs}ms...`);
      setTimeout(() => {
        connectMongoDB(attempt + 1);
      }, delayMs).unref();
    } else {
      console.error('❌ MongoDB connection failed after maximum retries.');
    }
  }
};

if (shouldStartServer) {
  if (!process.env.JWT_SECRET) {
    if (process.env.NODE_ENV === 'production') {
      console.error('❌ FATAL: JWT_SECRET environment variable is required in production');
      process.exit(1);
    } else {
      console.warn('⚠️  JWT_SECRET is not set — auth token signing/verification will fail.');
    }
  }

  mongoose.connection.on('error', (err) => {
    console.error('❌ MongoDB runtime error:', err.message);
  });
  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️  MongoDB disconnected');
  });
  mongoose.connection.on('reconnected', () => {
    console.log('✅ MongoDB reconnected');
  });

  connectMongoDB();
}

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/featured-posters', featuredPostersRoutes);
app.use('/api/images', imageRoutes);
app.use('/api/hero-items', heroItemsRoutes);
app.use('/api/customizations', customizationRoutes);
app.use('/api/admin/custom-approvals', customApprovalsRoutes);
app.use('/api/admin/bulk-import', bulkImportRoutes);
app.use('/api', sitemapRoute);
app.use('/api/og', ogRoute);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/pipeline', pipelineRoutes);
app.use('/api/categories', categoryRoutes);

// Serve frontend in production only when a frontend build exists
if (process.env.NODE_ENV === 'production' && hasFrontendBuild) {
  app.use(express.static(frontendDistPath));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api')) {
      return res.status(404).json({ success: false, message: 'Not found' });
    }
    res.sendFile(frontendIndexPath);
  });
  app.use((req, res) => res.status(404).json({ success: false, message: 'Not found' }));
} else {
  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      message: 'VYBE Backend API',
      status: 'ok',
      version: '1.0.0',
      endpoints: {
        health: '/api/health',
        auth: '/api/auth',
        products: '/api/products',
        cart: '/api/cart',
        orders: '/api/orders',
        payment: '/api/payment',
        admin: '/api/admin'
      }
    });
  });
  app.use((req, res) => res.status(404).json({ success: false, message: 'Not found' }));
}

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// Start server with increased timeout for file uploads
// Bind to 0.0.0.0 to allow external access (global network)
if (shouldStartServer) {
  const server = httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Server running on port ${PORT}`);

    // Warm Redis cache for popular routes after server starts
    setTimeout(() => {
      warmCache(`http://localhost:${PORT}/api`).catch(() => {});
    }, 3000);
    console.log(`🌍 Accessible on your network at:`);
    
    // Get all network interfaces
    const networkInterfaces = os.networkInterfaces();
    
    Object.keys(networkInterfaces).forEach(interfaceName => {
      networkInterfaces[interfaceName].forEach(iface => {
        // Skip internal and non-IPv4 addresses
        if (iface.family === 'IPv4' && !iface.internal) {
          console.log(`   http://${iface.address}:${PORT}`);
        }
      });
    });
    
    console.log(`📱 Local: http://localhost:${PORT}`);
  });

  // Increase timeout for large file uploads (5 minutes)
  server.timeout = 300000; // 5 minutes
  server.keepAliveTimeout = 65000; // Keep alive for 65 seconds
  server.headersTimeout = 66000; // Headers timeout slightly longer than keep alive

  // Graceful shutdown (Heroku sends SIGTERM with a 30s kill window)
  let shuttingDown = false;
  const gracefulShutdown = (signal, exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`👋 ${signal} signal received: shutting down gracefully`);

    const forceTimer = setTimeout(() => {
      console.error('⏱️  Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
    forceTimer.unref();

    const finish = async () => {
      try {
        await mongoose.connection.close();
        console.log('🔒 MongoDB connection closed');
      } catch (err) {
        console.error('⚠️  Error closing MongoDB:', err.message);
      }
      try {
        await closeRedis();
      } catch (err) {
        console.error('⚠️  Error closing Redis:', err.message);
      }
      clearTimeout(forceTimer);
      process.exit(exitCode);
    };

    try {
      io.close(() => {
        server.close(() => {
          console.log('🔒 HTTP server closed');
          finish();
        });
      });
    } catch (err) {
      console.error('⚠️  Error closing server:', err.message);
      finish();
    }
  };

  process.on('SIGTERM', () => gracefulShutdown('SIGTERM', 0));
  process.on('SIGINT', () => gracefulShutdown('SIGINT', 0));

  process.on('unhandledRejection', (reason) => {
    console.error('❌ Unhandled Promise Rejection:', reason);
  });

  process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err);
    gracefulShutdown('uncaughtException', 1);
  });
}

export {
  app,
  httpServer,
  io,
  isAllowedOrigin,
  corsOptions,
  frontendDistPath,
  frontendIndexPath,
  hasFrontendBuild,
};

export default app;
