const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const http = require('http');
const socketIo = require('socket.io');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3001",
    methods: ["GET", "POST"]
  }
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3001",
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.'
  }
});

app.use(limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Mock Database
let users = new Map();
let skills = new Map();
let requests = new Map();
let messages = new Map();
let sessions = new Map();
let achievements = new Map();
let reviews = new Map();

// Initialize mock data
function initializeMockData() {
  // Mock skills
  skills.set('skill_1', {
    id: 'skill_1',
    name: 'JavaScript Programming',
    description: 'Learn modern JavaScript including ES6+, async programming, and frameworks',
    category: 'Programming',
    level: 'Advanced',
    userId: 'user_123',
    isPaid: true,
    price: 50,
    createdAt: new Date().toISOString()
  });

  skills.set('skill_2', {
    id: 'skill_2',
    name: 'Guitar Lessons',
    description: 'Learn guitar from basics to advanced techniques',
    category: 'Music',
    level: 'Intermediate',
    userId: 'user_123',
    isPaid: false,
    price: 0,
    createdAt: new Date().toISOString()
  });

  // Mock requests
  requests.set('req_1', {
    id: 'req_1',
    senderId: 'user_456',
    receiverId: 'user_123',
    skillId: 'skill_1',
    message: 'I want to learn JavaScript programming',
    type: 'paid',
    status: 'pending',
    createdAt: new Date().toISOString()
  });

  // Mock messages
  messages.set('msg_1', {
    id: 'msg_1',
    senderId: 'user_456',
    receiverId: 'user_123',
    message: 'Hi, I\'m interested in learning JavaScript!',
    type: 'text',
    requestId: 'req_1',
    isRead: false,
    createdAt: new Date().toISOString()
  });

  // Mock video sessions
  sessions.set('session_1', {
    id: 'session_1',
    requestId: 'req_1',
    meetingLink: 'https://meet.jit.si/skillswap-' + Math.random().toString(36).substr(2, 9),
    status: 'scheduled',
    scheduledTime: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
    createdAt: new Date().toISOString()
  });
}

initializeMockData();

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Simple auth routes for testing
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  if (email && password) {
    const user = {
      id: 'user_123',
      name: 'Test User',
      email: email,
      category: 1,
      rating: 4.5,
      xp: 100,
      isEmailVerified: true
    };
    
    users.set('user_123', user);
    
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        user: user,
        token: 'mock_jwt_token_12345'
      }
    });
  } else {
    res.status(400).json({
      success: false,
      message: 'Email and password are required'
    });
  }
});

app.post('/api/auth/register', (req, res) => {
  const { email, password, name } = req.body;
  
  if (email && password && name) {
    const user = {
      id: 'user_123',
      name: name,
      email: email,
      category: 3,
      rating: 0,
      xp: 0,
      isEmailVerified: false
    };
    
    users.set('user_123', user);
    
    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user: user,
        token: 'mock_jwt_token_12345'
      }
    });
  } else {
    res.status(400).json({
      success: false,
      message: 'All fields are required'
    });
  }
});

app.get('/api/auth/me', (req, res) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  
  if (token === 'mock_jwt_token_12345') {
    const user = users.get('user_123');
    res.status(200).json({
      success: true,
      data: {
        user: user
      }
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logout successful'
  });
});

// Skills Management
app.get('/api/skills', (req, res) => {
  const skillsArray = Array.from(skills.values());
  res.status(200).json({
    success: true,
    data: {
      skills: skillsArray,
      pagination: {
        page: 1,
        limit: 10,
        total: skillsArray.length,
        pages: 1
      }
    }
  });
});

app.post('/api/skills/add', (req, res) => {
  const { name, description, category, level } = req.body;
  
  if (name && description && category && level) {
    const skill = {
      id: 'skill_' + Date.now(),
      name,
      description,
      category,
      level,
      userId: 'user_123',
      isPaid: false,
      price: 0,
      createdAt: new Date().toISOString()
    };
    
    skills.set(skill.id, skill);
    
    res.status(201).json({
      success: true,
      message: 'Skill added successfully',
      data: { skill }
    });
  } else {
    res.status(400).json({
      success: false,
      message: 'All fields are required'
    });
  }
});

app.get('/api/skills/user/my', (req, res) => {
  const userSkills = Array.from(skills.values()).filter(skill => skill.userId === 'user_123');
  res.status(200).json({
    success: true,
    data: {
      skills: userSkills
    }
  });
});

// Skill Requests Management
app.get('/api/request', (req, res) => {
  const userRequests = Array.from(requests.values()).filter(
    req => req.senderId === 'user_123' || req.receiverId === 'user_123'
  );
  res.status(200).json({
    success: true,
    data: {
      requests: userRequests
    }
  });
});

app.post('/api/request', (req, res) => {
  const { receiverId, skillId, message, type } = req.body;
  
  if (receiverId && skillId && message && type) {
    const request = {
      id: 'req_' + Date.now(),
      senderId: 'user_123',
      receiverId,
      skillId,
      message,
      type,
      status: 'pending',
      createdAt: new Date().toISOString()
    };
    
    requests.set(request.id, request);
    
    res.status(201).json({
      success: true,
      message: 'Request sent successfully',
      data: { request }
    });
  } else {
    res.status(400).json({
      success: false,
      message: 'All fields are required'
    });
  }
});

app.put('/api/request/approve/:id', (req, res) => {
  const { id } = req.params;
  const request = requests.get(id);
  
  if (request && request.receiverId === 'user_123') {
    request.status = 'approved';
    requests.set(id, request);
    
    // Create video session
    const session = {
      id: 'session_' + Date.now(),
      requestId: id,
      meetingLink: 'https://meet.jit.si/skillswap-' + Math.random().toString(36).substr(2, 9),
      status: 'scheduled',
      scheduledTime: new Date(Date.now() + 3600000).toISOString(),
      createdAt: new Date().toISOString()
    };
    
    sessions.set(session.id, session);
    
    res.status(200).json({
      success: true,
      message: 'Request approved successfully',
      data: { request, session }
    });
  } else {
    res.status(404).json({
      success: false,
      message: 'Request not found or unauthorized'
    });
  }
});

app.put('/api/request/reject/:id', (req, res) => {
  const { id } = req.params;
  const request = requests.get(id);
  
  if (request && request.receiverId === 'user_123') {
    request.status = 'rejected';
    requests.set(id, request);
    
    res.status(200).json({
      success: true,
      message: 'Request rejected successfully',
      data: { request }
    });
  } else {
    res.status(404).json({
      success: false,
      message: 'Request not found or unauthorized'
    });
  }
});

// Real-time Chat
app.get('/api/messages', (req, res) => {
  const { requestId } = req.query;
  let userMessages = Array.from(messages.values()).filter(
    msg => msg.senderId === 'user_123' || msg.receiverId === 'user_123'
  );
  
  if (requestId) {
    userMessages = userMessages.filter(msg => msg.requestId === requestId);
  }
  
  res.status(200).json({
    success: true,
    data: {
      messages: userMessages
    }
  });
});

app.post('/api/messages', (req, res) => {
  const { receiverId, message, requestId } = req.body;
  
  if (receiverId && message && requestId) {
    const msg = {
      id: 'msg_' + Date.now(),
      senderId: 'user_123',
      receiverId,
      message,
      type: 'text',
      requestId,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    
    messages.set(msg.id, msg);
    
    // Emit real-time message
    io.emit('newMessage', msg);
    
    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: { message: msg }
    });
  } else {
    res.status(400).json({
      success: false,
      message: 'All fields are required'
    });
  }
});

// Video Sessions
app.get('/api/sessions', (req, res) => {
  const userSessions = Array.from(sessions.values()).filter(session => {
    const request = requests.get(session.requestId);
    return request && (request.senderId === 'user_123' || request.receiverId === 'user_123');
  });
  
  res.status(200).json({
    success: true,
    data: {
      sessions: userSessions
    }
  });
});

app.post('/api/sessions', (req, res) => {
  const { requestId, scheduledTime } = req.body;
  
  if (requestId && scheduledTime) {
    const request = requests.get(requestId);
    
    if (request && request.status === 'approved') {
      const session = {
        id: 'session_' + Date.now(),
        requestId,
        meetingLink: 'https://meet.jit.si/skillswap-' + Math.random().toString(36).substr(2, 9),
        status: 'scheduled',
        scheduledTime,
        createdAt: new Date().toISOString()
      };
      
      sessions.set(session.id, session);
      
      res.status(201).json({
        success: true,
        message: 'Session created successfully',
        data: { session }
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Request must be approved to create session'
      });
    }
  } else {
    res.status(400).json({
      success: false,
      message: 'Request ID and scheduled time are required'
    });
  }
});

// Reviews and Ratings
app.get('/api/reviews', (req, res) => {
  const userReviews = Array.from(reviews.values()).filter(
    review => review.reviewerId === 'user_123' || review.receiverId === 'user_123'
  );
  
  res.status(200).json({
    success: true,
    data: {
      reviews: userReviews
    }
  });
});

app.post('/api/reviews', (req, res) => {
  const { receiverId, requestId, rating, comment } = req.body;
  
  if (receiverId && requestId && rating && comment) {
    const review = {
      id: 'review_' + Date.now(),
      reviewerId: 'user_123',
      receiverId,
      requestId,
      rating: parseInt(rating),
      comment,
      createdAt: new Date().toISOString()
    };
    
    reviews.set(review.id, review);
    
    res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: { review }
    });
  } else {
    res.status(400).json({
      success: false,
      message: 'All fields are required'
    });
  }
});

// Gamification
app.get('/api/gamification/achievements', (req, res) => {
  const mockAchievements = [
    {
      id: 'ach_1',
      name: 'First Skill',
      description: 'Added your first skill',
      badge: '🎯',
      xp: 50,
      unlockedAt: new Date().toISOString()
    },
    {
      id: 'ach_2',
      name: 'Helper',
      description: 'Helped 5 people',
      badge: '🤝',
      xp: 100,
      unlockedAt: new Date().toISOString()
    }
  ];
  
  res.status(200).json({
    success: true,
    data: {
      achievements: mockAchievements
    }
  });
});

app.get('/api/gamification/leaderboard', (req, res) => {
  const mockLeaderboard = [
    { userId: 'user_123', name: 'Test User', xp: 100, rank: 1 },
    { userId: 'user_456', name: 'Another User', xp: 80, rank: 2 },
    { userId: 'user_789', name: 'Third User', xp: 60, rank: 3 }
  ];
  
  res.status(200).json({
    success: true,
    data: {
      leaderboard: mockLeaderboard
    }
  });
});

// Socket.io for real-time features
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('join', (userId) => {
    socket.join(userId);
    console.log(`User ${userId} joined their room`);
  });

  socket.on('privateMessage', ({ receiverId, message, requestId }) => {
    const msg = {
      id: 'msg_' + Date.now(),
      senderId: socket.userId || 'user_123',
      receiverId,
      message,
      type: 'text',
      requestId,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    
    messages.set(msg.id, msg);
    io.to(receiverId).emit('newMessage', msg);
  });

  socket.on('videoCallRequest', ({ receiverId, requestId }) => {
    const session = {
      id: 'session_' + Date.now(),
      requestId,
      meetingLink: 'https://meet.jit.si/skillswap-' + Math.random().toString(36).substr(2, 9),
      status: 'active',
      createdAt: new Date().toISOString()
    };
    
    sessions.set(session.id, session);
    io.to(receiverId).emit('videoCallRequest', session);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

const PORT = process.env.PORT || 3003;

server.listen(PORT, () => {
  console.log(`Enhanced server with all features running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Features: Skill Swapping, Real-time Chat, Video Sessions, Reviews, Gamification`);
});

module.exports = app;
