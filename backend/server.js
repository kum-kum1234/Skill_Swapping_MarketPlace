const path = require('path');
const fs = require('fs');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// Load .env file
const envPath = path.resolve(__dirname, '.env');
console.log("ENV FILE EXISTS:", fs.existsSync(envPath));
console.log("ENV PATH:", envPath);

require('dotenv').config({ path: envPath });

// Debug: Check if environment variables are loaded
console.log('JWT_SECRET loaded:', process.env.JWT_SECRET ? 'YES' : 'NO');
console.log('DB_NAME loaded:', process.env.DB_NAME);

const express = require('express');

const sequelize = require('./models').sequelize;

// Import routes
const authRoutes = require('./routes/auth');
const skillRoutes = require('./routes/skills');
const courseRoutes = require('./routes/courses');
const requestRoutes = require('./routes/request');
const userRoutes = require('./routes/user');
const reviewRoutes = require('./routes/review');
const gamificationRoutes = require('./routes/gamification');
const messageRoutes = require('./routes/messages');
const feedRoutes = require('./routes/feed');
const bookingRoutes = require('./routes/bookings');
const wishlistRoutes = require('./routes/wishlist');
const dashboardRoutes = require('./routes/dashboard');
const moduleRoutes = require('./routes/modules');
const assignmentRoutes = require('./routes/assignments');
const quizRoutes = require('./routes/quizzes');
const enrollmentRoutes = require('./routes/enrollments');
const paymentRoutes = require('./routes/payments');
const certificateRoutes = require('./routes/certificates');
const sessionRoutes = require('./routes/sessions');

const app = express();
const server = http.createServer(app);
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://10.7.128.206:3000',
  'http://10.129.212.126:3000',
];

const io = socketIo(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"]
  }
});

// ================== MIDDLEWARE ==================

app.use(helmet());

app.use(cors({
  origin(origin, callback) {
    if (!origin || process.env.NODE_ENV !== 'production') {
      callback(null, true);
      return;
    }
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error(`CORS blocked: ${origin}`));
  },
  credentials: true,
}));

// Rate limiting (relaxed in development — polling + dashboard caused 429s at 100/15min)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 300 : 2000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests, try again later.',
  },
});

app.use('/api', limiter);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const recordingsDir = path.join(__dirname, 'uploads', 'recordings');
if (!fs.existsSync(recordingsDir)) {
  fs.mkdirSync(recordingsDir, { recursive: true });
}
app.use('/uploads/recordings', express.static(recordingsDir));

// ================== ROUTES ==================

app.use('/api/auth', authRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/request', requestRoutes);
app.use('/api/user', userRoutes);
app.use('/api/review', reviewRoutes);
app.use('/api/gamification', gamificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/feed', feedRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/modules', moduleRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/sessions', sessionRoutes);

// ================== HEALTH CHECK ==================

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// ================== SOCKET.IO ==================

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Join room + attach userId
  socket.on('join', (userId) => {
    socket.userId = userId;   // ✅ FIXED (was missing)
    socket.join(userId);
    console.log(`User ${userId} joined their room`);
  });

  // Private messaging
  socket.on('privateMessage', async ({ receiverId, message, requestId }) => {
    try {
      const Message = require('./models').Message;

      const newMessage = await Message.create({
        senderId: socket.userId,
        receiverId,
        message,
        requestId
      });

      io.to(receiverId).emit('newMessage', {
        id: newMessage.id,
        senderId: socket.userId,
        message: newMessage.message,
        timestamp: newMessage.createdAt,
        requestId
      });

      socket.emit('messageSent', {
        id: newMessage.id,
        receiverId,
        message: newMessage.message,
        timestamp: newMessage.createdAt,
        requestId
      });

    } catch (error) {
      console.error('Socket error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Typing indicator
  socket.on('typing', ({ receiverId }) => {
    socket.to(receiverId).emit('userTyping', { userId: socket.userId });
  });

  socket.on('stopTyping', ({ receiverId }) => {
    socket.to(receiverId).emit('userStopTyping', { userId: socket.userId });
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
  });
});

// ================== ERROR HANDLING ==================

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development'
      ? err.message
      : 'Internal server error'
  });
});

// ================== 404 HANDLER ==================
// ✅ FIXED (removed '*')
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

const PORT = process.env.PORT || 3002;

// ================== SERVER START ==================

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connected successfully.');

    const { syncSchema } = require('./scripts/syncSchema');
    await syncSchema();

    await sequelize.sync();
    console.log('Database synchronized.');

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(
          `\nPort ${PORT} is already in use. Stop the other backend process first:\n` +
            '  netstat -ano | findstr :3002\n' +
            '  taskkill /PID <pid> /F\n',
        );
      } else {
        console.error('Server error:', err);
      }
      process.exit(1);
    });

    server.listen(PORT, '0.0.0.0', () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Health: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
};

function shutdown(signal) {
  console.log(`\n${signal} received — shutting down...`);
  server.close(() => {
    sequelize.close().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 5000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled rejection:', reason);
});

startServer();

module.exports = { app, io };