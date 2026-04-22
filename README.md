# NextGen Careers Platform

A comprehensive career guidance and placement preparation platform built with Node.js, Express, MongoDB, and modern web technologies.

## 🚀 Features

- **Dynamic Question Bank**: Practice questions loaded from database with filtering
- **Company Database**: Placement company information with ratings and reviews
- **AI Career Advisor**: Powered by Google Gemini for personalized guidance
- **User Authentication**: Secure signup/login with session management
- **Resume Builder**: Interactive resume creation tool
- **Admin Dashboard**: Administrative controls and analytics
- **Responsive Design**: Mobile-friendly interface

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js, MongoDB
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla + Tailwind CSS)
- **AI**: Google Generative AI (Gemini)
- **Testing**: Jest, Supertest, Playwright
- **Deployment**: Vercel

## 📋 Prerequisites

- Node.js 18+
- MongoDB database
- Google Gemini API key

## 🔧 Local Development Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd nextgen-careers
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Variables**
   Create a `.env` file in the root directory:
   ```env
   MONGODB_URI=mongodb://localhost:27017/nextgen_careers
   GEMINI_API_KEY=your_gemini_api_key_here
   SESSION_SECRET=your_session_secret_here
   NODE_ENV=development
   ```

4. **Seed the database**
   ```bash
   npm run seed-database
   ```

5. **Start the development server**
   ```bash
   npm start
   ```

6. **Run tests**
   ```bash
   npm test          # Unit & API tests
   npm run test:e2e  # E2E tests
   ```

## 🌐 Vercel Deployment

### 1. Connect to Vercel

1. **Import your GitHub repository** to Vercel
2. **Configure environment variables** in Vercel dashboard:
   - `MONGODB_URI`: Your MongoDB connection string
   - `GEMINI_API_KEY`: Your Google Gemini API key
   - `SESSION_SECRET`: A secure random string
   - `NODE_ENV`: `production`

### 2. Database Setup

- Use MongoDB Atlas or any MongoDB cloud provider
- Run the seeding script locally or in MongoDB shell:
  ```bash
  npm run seed-database
  ```

### 3. Deploy

Vercel will automatically:
- Install dependencies
- Build the application
- Deploy to production

### 4. Post-Deployment

1. **Create admin user** (run locally or via MongoDB):
   ```bash
   npm run seed-admin
   ```

2. **Verify deployment** by visiting your Vercel URL

## 📊 API Endpoints

### Questions
- `GET /api/questions` - Get questions with filtering
- Query params: `module`, `company`, `category`, `page`, `limit`

### Companies
- `GET /api/companies` - Get companies with filtering
- `GET /api/companies/:id` - Get single company
- Query params: `category`, `branch`, `tier`, `page`, `limit`

### Authentication
- `POST /api/auth/signup` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout

### Ratings & Comments
- `POST /api/ratings` - Submit rating
- `GET /api/ratings/:targetType/:targetId` - Get ratings
- `POST /api/comments` - Submit comment
- `GET /api/comments/:targetType/:targetId` - Get comments

### AI Chat
- `POST /api/chat` - AI conversation endpoint

## 🧪 Testing

```bash
# Run all tests
npm run test:all

# Run API tests only
npm run test

# Run E2E tests only
npm run test:e2e

# Run with coverage
npm run test:coverage
```

## 📁 Project Structure

```
├── api/                    # Vercel serverless functions
│   └── index.js           # Main API server
├── backend/               # Local development server
│   ├── models/           # MongoDB models
│   ├── tests/            # Test files
│   └── server.js         # Express server
├── Frontend/              # Static HTML/CSS/JS files
├── scripts/               # Database seeding scripts
├── tests/                 # E2E tests
└── vercel.json           # Vercel configuration
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Run tests: `npm run test:all`
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

---

**Deployment Update**: 03/17/2026 16:27:00
**Status**: ✅ Ready for Vercel deployment
