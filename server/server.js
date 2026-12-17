const express = require('express');
const path = require('path');
const os = require('os');
const multer = require('multer');
const dotenv = require('dotenv');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
// Import Middleware
const loggerMiddleware = require('./middleware/logger');
const { attachAuthSession } = require('./middleware/authSession');
const { isPrivateUpload, servePrivateUpload } = require('./middleware/privateUploads');
const notFoundGuardian = require('./middleware/notFoundGuardian');
const serverErrorGuardian = require('./middleware/serverErrorGuardian');

// Import Routes
const userRoutes = require('./routes/userRoutes');
const academicRoutes = require('./routes/academicRoutes');
const apiUserRoutes = require('./routes/apiUserRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const apiAnnouncementRoutes = require('./routes/apiAnnouncementRoutes');
const jobRoutes = require('./routes/jobRoutes');
const apiJobRoutes = require('./routes/apiJobRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const apiApplicationRoutes = require('./routes/apiApplicationRoutes');
const apiIntegrationRoutes = require('./routes/apiIntegrationRoutes');
const oauthRoutes = require('./routes/oauthRoutes');
const adminRoutes = require('./routes/adminRoutes');
const exportRoutes = require('./routes/exportRoutes');

// Load environment variables
dotenv.config();

const app = express();

// Behind the Caddy reverse proxy in production: trust its X-Forwarded-* headers
// so req.secure / req.protocol reflect the visitor's HTTPS connection.
app.set('trust proxy', 1);
app.disable('x-powered-by');
const PORT = process.env.PORT || 5000;

// Send www.<domain> to the canonical host: cookies (session, OAuth state) are host-only,
// and the OAuth callback always returns to APP_BASE_URL.
let canonicalBase = null;
try { canonicalBase = new URL(process.env.APP_BASE_URL); } catch (_) {}
app.use((req, res, next) => {
  if (canonicalBase && req.hostname === `www.${canonicalBase.hostname}`) {
    return res.redirect(308, canonicalBase.origin + req.originalUrl);
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Middleware
app.use(loggerMiddleware);
// CVs are stored under public/uploads/resumes: keep them out of the static handler
const servePublic = express.static(path.join(__dirname, 'public'));
app.use((req, res, next) => (isPrivateUpload(req.path) ? next() : servePublic(req, res, next)));
app.use(attachAuthSession);
app.use(servePrivateUpload);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Browsers request /favicon.ico on every page
app.get('/favicon.ico', (req, res) => res.sendFile(path.join(__dirname, 'public', 'img', 'favicon.svg')));

// Swagger UI → /api/swagger
app.use('/api/swagger', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: 'Alumni Tracker API — Swagger',
  customfavIcon: '',
  swaggerOptions: {
    persistAuthorization: true,
    displayRequestDuration: true,
    docExpansion: 'list',
    filter: true,
    tryItOutEnabled: true
  }
}));

// Swagger JSON endpoint
app.get('/api/swagger.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

// ============================================================================
// Application Routes (Mounted to Modular Routers)
// ============================================================================
app.use('/api/users', apiUserRoutes);
app.use('/api/announcements', apiAnnouncementRoutes);
app.use('/api/jobs', apiJobRoutes);
app.use('/api/applications', apiApplicationRoutes);
app.use('/api/integrations', apiIntegrationRoutes);
app.use('/api/exports', exportRoutes);
app.use('/', academicRoutes);
app.use('/', userRoutes);
app.use('/', announcementRoutes);
app.use('/', jobRoutes);
app.use('/', applicationRoutes);
app.use('/', oauthRoutes);
app.use('/', adminRoutes);

// GET /hello/:name → Returns greeting message
app.get('/hello/:name', (req, res) => {
  res.type('text/plain').send(`Hello,${req.params.name}!`);
});

// GET /sum/:number1/:number2 → Returns sum of two numbers
app.get('/sum/:number1/:number2', (req, res) => {
  const num1 = Number(req.params.number1);
  const num2 = Number(req.params.number2);
  res.send(`${num1 + num2}`);
});

// GET /api/trigger-500 → Diagnostic endpoint to test 5xx Guardian
app.get('/api/trigger-500', (req, res, next) => {
  const err = new Error('Simulated database deadlock or unhandled exception during critical transaction.');
  err.status = 500;
  next(err);
});

// GET /error-test → Diagnostic web endpoint to test HTML 5xx Guardian
app.get('/error-test', (req, res, next) => {
  const err = new Error('Template rendering failed: Server could not render dynamic view.');
  err.status = 500;
  next(err);
});

// GET /api/health → Comprehensive server health status (JSON)
app.get('/api/health', (req, res) => {
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const memUsagePercent = ((usedMem / totalMem) * 100).toFixed(1);

  const cpus = os.cpus();
  const cpuLoad = cpus.map((cpu, i) => {
    const total = Object.values(cpu.times).reduce((a, b) => a + b, 0);
    const idle = cpu.times.idle;
    return {
      core: i,
      model: cpu.model,
      speed: `${cpu.speed} MHz`,
      usage: `${(((total - idle) / total) * 100).toFixed(1)}%`
    };
  });

  const uptimeSec = process.uptime();
  const days = Math.floor(uptimeSec / 86400);
  const hours = Math.floor((uptimeSec % 86400) / 3600);
  const minutes = Math.floor((uptimeSec % 3600) / 60);
  const seconds = Math.floor(uptimeSec % 60);

  const processMemory = process.memoryUsage();

  // Status classification: memory > 90% → critical, > 75% → warning
  let overallStatus = 'healthy';
  const checks = [];

  if (parseFloat(memUsagePercent) > 90) {
    overallStatus = 'critical';
    checks.push({ name: 'memory', status: 'critical', message: `System memory at ${memUsagePercent}% utilization` });
  } else if (parseFloat(memUsagePercent) > 75) {
    overallStatus = 'warning';
    checks.push({ name: 'memory', status: 'warning', message: `System memory at ${memUsagePercent}% utilization` });
  } else {
    checks.push({ name: 'memory', status: 'healthy', message: `System memory at ${memUsagePercent}% utilization` });
  }

  checks.push({ name: 'server', status: 'healthy', message: 'Express server running normally' });

  const formatBytes = (bytes) => {
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    if (bytes === 0) return '0 Bytes';
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(2)} ${sizes[i]}`;
  };

  // Machine details are for administrators; everyone else learns only whether the site is up
  if (!req.authUser || req.authUser.userRole !== 'admin') {
    return res.json({ status: overallStatus, timestamp: new Date().toISOString() });
  }

  res.json({
    status: overallStatus,
    timestamp: new Date().toISOString(),
    checks,
    server: {
      name: 'alumni-tracker-server',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      port: PORT,
      uptime: {
        raw: `${uptimeSec.toFixed(0)}s`,
        formatted: `${days}d ${hours}h ${minutes}m ${seconds}s`
      }
    },
    system: {
      platform: os.platform(),
      arch: os.arch(),
      hostname: os.hostname(),
      osType: os.type(),
      osRelease: os.release(),
      osUptime: `${Math.floor(os.uptime() / 3600)} hours`
    },
    memory: {
      system: {
        total: formatBytes(totalMem),
        used: formatBytes(usedMem),
        free: formatBytes(freeMem),
        usagePercent: `${memUsagePercent}%`
      },
      process: {
        rss: formatBytes(processMemory.rss),
        heapTotal: formatBytes(processMemory.heapTotal),
        heapUsed: formatBytes(processMemory.heapUsed),
        external: formatBytes(processMemory.external)
      }
    },
    cpu: {
      count: cpus.length,
      cores: cpuLoad
    },
    runtime: {
      nodeVersion: process.version,
      v8Version: process.versions.v8,
      pid: process.pid
    }
  });
});

// 404 Guardian Middleware (Catches unhandled routes and returns reason)
app.use(notFoundGuardian);

// 5xx Server Error Guardian Middleware (Catches internal exceptions and returns reason)
app.use(serverErrorGuardian);

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
