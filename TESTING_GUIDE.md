# NextGen Careers - Comprehensive Testing & Dynamic Project Guide

## 🎯 Project Overview
This document provides comprehensive testing and dynamic implementation guidelines for the NextGen Careers platform.

## 📊 Architecture Changes Made

### New Database Models Created
1. **Question Model** - Dynamic question storage with:
   - Module, Company, Category, Difficulty
   - 4 Multiple Choice Options
   - Answer and Detailed Explanation
   - Topic Tags for better organization
   - Automatic timestamps

2. **PlacementCompany Model** - Dynamic company data with:
   - Company Name, Type, Tier
   - Branch-wise availability
   - Recruitment Pattern
   - Package and CTC information
   - Rating and review tracking

### Enhanced Models
1. **Rating Model** - Now supports:
   - Multiple target types (Course, Placement, Resume, AI, General, Module)
   - Topic-based ratings
   - User Experience feedback

2. **Comment Model** - Now supports:
   - Multiple target types
   - Rating association
   - Likes tracking
   - Better indexing for queries

## 🔌 New API Endpoints

### Questions API
```javascript
GET  /api/questions?module=<module>&company=<company>&category=<category>&page=1&limit=10
GET  /api/questions/:id
POST /api/questions (Admin only)
PUT  /api/questions/:id (Admin only)
DELETE /api/questions/:id (Admin only)
```

### Companies API
```javascript
GET  /api/companies?category=it&branch=CSE&tier=High&page=1&limit=10
GET  /api/companies/:id
POST /api/companies (Admin only)
PUT  /api/companies/:id (Admin only)
DELETE /api/companies/:id (Admin only)
```

### Enhanced Feedback APIs
```javascript
POST /api/ratings
GET  /api/ratings/:targetType/:targetId
POST /api/comments
GET  /api/comments/:targetType/:targetId
DELETE /api/comments/:id
```

## 📋 Frontend Dynamic Loaders

### 1. DynamicQuestionLoader
- Path: `Frontend/assets/js/dynamicQuestionLoader.js`
- Features:
  - Fetch questions from API
  - Pagination support
  - Automatic pagination UI generation
  - Question card generation

### 2. DynamicCompanyLoader
- Path: `Frontend/assets/js/dynamicCompanyLoader.js`
- Features:
  - Fetch companies from API
  - Filter by category, tier, branch
  - Company card generation
  - Modal content generation

## 🧪 Testing Infrastructure

### Unit Tests
**Location:** `backend/tests/models.test.js`

Tests for:
- User Model
- Admin Model
- Resume Model
- Question Model (NEW)
- PlacementCompany Model (NEW)
- Rating Model (ENHANCED)
- Comment Model (ENHANCED)

### API Tests
**Location:** `backend/tests/api.test.js`

Tests for:
- Authentication (Signup, Login)
- Resume Endpoints
- Questions API (NEW)
- Companies API (NEW)
- Ratings API (NEW)
- Comments API (NEW)

### E2E Tests
**Location:** `tests/e2e/`

Files:
- `auth.spec.js` - Authentication flow testing
- `resume.spec.js` - Resume building testing

## 🚀 Running Tests

### Install Dependencies
```bash
npm install
```

### Run All Unit Tests
```bash
npm test
```

### Run Tests in Watch Mode
```bash
npm run test:watch
```

### Run Tests with Coverage Report
```bash
npm run test:coverage
```

### Run E2E Tests
```bash
npm run test:e2e
```

### Run All Tests (Unit + E2E)
```bash
npm run test:all
```

## 🌱 Database Seeding

### Seed Sample Data
```bash
npm run seed-database
```

This will:
- Clear existing questions and companies
- Add 10 sample questions across different topics
- Add 10 sample companies from IT, Non-IT, and Core sectors
- Create proper indexes for performance

### Seed Admin User
```bash
npm run seed-admin
```

## 🔄 Making the Project Fully Dynamic

### Step 1: Update practice-questions.html
Instead of hardcoded data:
```javascript
// OLD - Hardcoded
const questionData = {
    'Arithmetic Ability': [...]
};

// NEW - Dynamic
<script src="/assets/js/dynamicQuestionLoader.js"></script>
<script>
    const loader = new DynamicQuestionLoader('/api');
    const urlParams = new URLSearchParams(window.location.search);
    const module = urlParams.get('module');
    const company = urlParams.get('company');
    
    async function loadQuestions() {
        const data = await loader.fetchQuestions(module, company, 'it', 1);
        // Render questions using data
    }
    
    loadQuestions();
</script>
```

### Step 2: Update placementprep.html
Use DynamicCompanyLoader:
```javascript
const companyLoader = new DynamicCompanyLoader('/api');
async function loadCompanies(category) {
    const companies = await companyLoader.fetchCompanies(category, branch);
    // Render companies
}
```

### Step 3: Update feedback.html
Already updated to load real data from API endpoints.

## 📊 Test Coverage Areas

### Authentication
- ✅ Signup with valid data
- ✅ Signup with duplicate email
- ✅ Login with correct credentials
- ✅ Login with wrong password
- ✅ Protected routes access

### Questions
- ✅ Fetch questions with pagination
- ✅ Filter by module, company, category
- ✅ Create questions (Admin)
- ✅ Update questions (Admin)
- ✅ Delete questions (Admin)
- ✅ Validate question format (4 options required)

### Companies
- ✅ Fetch companies with filters
- ✅ Filter by category, tier, branch
- ✅ Get single company details
- ✅ Prevent duplicate company names
- ✅ CRUD operations (Admin)

### Feedback
- ✅ Submit ratings (Logged in users only)
- ✅ Rate between 1-5 stars
- ✅ Post comments
- ✅ Fetch ratings and comments
- ✅ Delete comments (Own or Admin)

## 🔒 Security Considerations

1. **Authentication Required:**
   - All POST/PUT/DELETE endpoints for feedback
   - Admin operations require admin session

2. **Data Validation:**
   - Rating must be 1-5
   - Questions must have exactly 4 options
   - Required fields validation

3. **CORS & Sessions:**
   - Session cookies are HttpOnly
   - Secure cookies in production
   - CSRF protection ready

## 📈 Performance Optimizations

1. **Database Indexes:**
   - Questions indexed by (module, company, category)
   - Companies indexed by (category, branch) and tier
   - Ratings & Comments indexed by targetId and userId

2. **Pagination:**
   - 3 questions per page (configurable)
   - 10 companies per page (configurable)
   - Reduces memory footprint

3. **Lazy Loading:**
   - Questions load on-demand
   - Companies filtered by category
   - Comments paginated in backend

## 🛠 Future Enhancements

1. **Analytics Dashboard:**
   - Track question attempts
   - Monitor company placements
   - User progress tracking

2. **Recommendation Engine:**
   - Suggest questions based on performance
   - Recommend companies based on profile
   - Personalized learning paths

3. **Advanced Filtering:**
   - Search by difficulty
   - Filter by success rate
   - Company-wise performance stats

4. **Mobile App:**
   - React Native/Flutter app
   - Offline question access
   - Progress sync

## 📝 Example: Running a Complete Test Cycle

```bash
# 1. Install dependencies
npm install

# 2. Seed database with sample data
npm run seed-database

# 3. Run unit tests
npm test

# 4. Run with coverage
npm run test:coverage

# 5. Start server
npm start

# 6. Run E2E tests (in another terminal)
npm run test:e2e

# 7. Check coverage report
open coverage/index.html
```

## 🐛 Troubleshooting Tests

### MongoDB Connection Error
```bash
# Ensure MongoDB is running
mongod

# Or use MongoDB Atlas connection string in .env
MONGODB_URI=mongodb+srv://user:password@cluster.mongodb.net/db
```

### Test Timeout
```bash
# Increase timeout in jest.config.js
testTimeout: 30000
```

### Port Already in Use
```bash
# kill port 3000
lsof -ti:3000 | xargs kill -9
```

## 📚 Resources

- Jest Documentation: https://jestjs.io/
- Supertest: https://github.com/visionmedia/supertest
- Playwright: https://playwright.dev/
- MongoDB: https://docs.mongodb.com/

