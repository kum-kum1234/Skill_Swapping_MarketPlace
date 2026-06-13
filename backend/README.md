# Skill Swap Marketplace Backend

A complete, scalable backend for a skill exchange marketplace built with Node.js, Express.js, and MySQL.

## 🚀 Features

### Authentication System
- JWT-based authentication
- OAuth integration (Google, GitHub)
- Email/password login
- Password hashing with bcrypt
- Protected route middleware

### User Management
- User profiles with skills
- Profile photo upload (Cloudinary)
- User categorization (Exchanger, Tutor, Learner)
- XP and rating system

### Skills System
- Dynamic skill management
- User skill associations (have/want)
- Skill categories and levels
- Search and filtering

### Request System
- Free and paid skill requests
- Request approval workflow
- Scheduling and location
- Status tracking

### Payment Integration
- Razorpay and Stripe support
- Secure payment processing
- Transaction history
- Payment verification

### Real-time Features
- Socket.io chat system
- Real-time messaging
- Typing indicators
- Online status

### Video Calls
- Jitsi Meet integration
- Meeting link generation
- Session management
- Recording support

### Gamification
- Achievement system
- XP rewards
- Leaderboard
- Progress tracking

### Review System
- 5-star rating system
- Detailed reviews
- Helpful votes
- Rating aggregation

## 📁 Project Structure

```
backend/
├── config/
│   ├── database.js          # Database configuration
│   └── auth.js             # JWT and auth utilities
├── controllers/
│   ├── authController.js    # Authentication logic
│   ├── userController.js    # User management
│   ├── skillController.js   # Skills management
│   ├── requestController.js # Request handling
│   ├── paymentController.js # Payment processing
│   ├── feedController.js    # Feed algorithms
│   ├── gamificationController.js # Gamification
│   └── reviewController.js # Review system
├── models/
│   ├── User.js             # User model
│   ├── Skill.js            # Skill model
│   ├── UserSkill.js        # User-skill association
│   ├── Request.js          # Request model
│   ├── Payment.js          # Payment model
│   ├── Message.js          # Chat messages
│   ├── Session.js          # Video sessions
│   ├── Achievement.js      # Achievements
│   ├── Review.js           # Reviews
│   └── index.js           # Model associations
├── routes/
│   ├── auth.js             # Auth routes
│   ├── user.js             # User routes
│   ├── skills.js           # Skill routes
│   ├── request.js          # Request routes
│   ├── payment.js          # Payment routes
│   ├── feed.js             # Feed routes
│   ├── gamification.js     # Gamification routes
│   └── review.js           # Review routes
├── middlewares/
│   └── auth.js             # Authentication middleware
├── services/
│   ├── cloudinaryService.js # File uploads
│   └── jitsiService.js    # Video calls
├── utils/
│   └── validators.js       # Input validation
├── .env.example          # Environment variables
├── package.json          # Dependencies
└── server.js             # Main server file
```

## 🛠️ Installation

1. Clone the repository
2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

4. Configure your database and services in `.env`

5. Start the server:
```bash
npm run dev
```

## 📊 Database Schema

### Users Table
- id (UUID, Primary Key)
- name, email, password (hashed)
- bio, age, gender, phone
- profilePhoto (Cloudinary URL)
- category (1: Exchanger, 2: Tutor, 3: Learner)
- rating, xp
- OAuth IDs (Google, GitHub)

### Skills Table
- id (UUID, Primary Key)
- name, description
- category, level
- isActive flag

### User Skills Association
- Links users to skills
- type: 'have' or 'want'
- proficiency level, experience

### Requests Table
- senderId, receiverId, skillId
- type: 'free' or 'paid'
- status: pending/approved/rejected/completed
- schedule, location, price

### Payments Table
- Links to requests and users
- Multiple payment methods
- Transaction tracking

### Messages Table
- Real-time chat messages
- Sender/receiver relationships
- Message types (text, image, file)

### Sessions Table
- Video call sessions
- Jitsi integration
- Meeting links and status

### Achievements Table
- Gamification system
- XP rewards and badges
- Progress tracking

### Reviews Table
- 5-star rating system
- Detailed feedback
- Helpful votes

## 🔐 Security Features

- JWT authentication with expiration
- Password hashing with bcrypt
- Rate limiting
- Input validation and sanitization
- CORS configuration
- SQL injection protection (Sequelize ORM)
- File upload security

## 🚀 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `GET /api/auth/google` - Google OAuth
- `GET /api/auth/github` - GitHub OAuth

### Users
- `GET /api/user/profile/:id` - Get user profile
- `PUT /api/user/update` - Update profile
- `POST /api/user/upload-photo` - Upload profile photo
- `GET /api/user/me` - Get user stats
- `GET /api/user/search` - Search users

### Skills
- `GET /api/skills` - Get all skills
- `GET /api/skills/:id` - Get skill by ID
- `POST /api/skills/add` - Add new skill
- `POST /api/skills/user/add` - Add skill to profile
- `GET /api/skills/user/my` - Get user skills
- `DELETE /api/skills/user/:id` - Remove user skill

### Requests
- `POST /api/request/send` - Send request
- `GET /api/request/` - Get user requests
- `PUT /api/request/approve/:id` - Approve request
- `PUT /api/request/reject/:id` - Reject request
- `PUT /api/request/complete/:id` - Complete request

### Payments
- `POST /api/payment/create` - Create payment order
- `POST /api/payment/verify` - Verify payment
- `GET /api/payment/history` - Payment history

### Feed
- `GET /api/feed/` - Get personalized feed
- `GET /api/feed/recommendations` - Get recommendations

### Gamification
- `GET /api/gamification/achievements` - Get user achievements
- `GET /api/gamification/leaderboard` - Get leaderboard

### Reviews
- `POST /api/review/` - Create review
- `GET /api/review/user` - Get user reviews
- `GET /api/review/request/:requestId` - Get request reviews

## 🎮 Gamification System

### XP Rewards
- Profile completion: +10 XP
- First skill: +10 XP
- First exchange: +25 XP
- Completed exchange: +50 XP
- Positive review: +5 XP

### Achievements
- 🎯 First Skill
- 🤝 First Exchange
- 🌟 Helper (5 exchanges)
- ⭐ Expert Helper (10 exchanges)
- 🏆 Master Helper (25 exchanges)
- ⭐ Top Rated (4.5+ rating)
- 💝 Dedicated Helper (10 positive reviews)
- 📚 Eager Learner (10 positive reviews)
- 🎓 Skill Expert (5 verified skills)
- 🦋 Social Butterfly (20 connections)

## 📱 Real-time Features

### Socket.io Events
- `join` - Join user room
- `privateMessage` - Send private message
- `newMessage` - Receive message
- `typing` - User typing indicator
- `stopTyping` - User stopped typing
- `messageSent` - Message sent confirmation

## 🔧 Environment Variables

```env
# Server
PORT=3000
NODE_ENV=development

# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=skill_swap
DB_USER=root
DB_PASSWORD=your_password

# JWT
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRE=7d

# OAuth
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Payments
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_SECRET_KEY=your_stripe_secret_key

# Jitsi
JITSI_URL=https://meet.jit.si
JITSI_APP_ID=your_app_id
JITSI_APP_SECRET=your_app_secret
```

## 🚀 Deployment

### Production Setup
1. Set `NODE_ENV=production`
2. Configure production database
3. Set up SSL certificates
4. Configure reverse proxy (nginx)
5. Set up monitoring and logging

### Docker Support
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["npm", "start"]
```

## 📝️ Development

### Running Tests
```bash
npm test
```

### Database Migrations
```bash
npm run migrate
```

### Seeding Data
```bash
npm run seed
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the API endpoints

---

**Built with ❤️ for the skill sharing community**
