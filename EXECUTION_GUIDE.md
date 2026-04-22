# Step-by-Step Execution Guide

## 🎯 Goal
Make the entire NextGen Careers project fully dynamic with real database data instead of hardcoded values, and ensure all tests pass.

## 📋 Prerequisites
- Node.js installed
- MongoDB installed or MongoDB Atlas connection string
- Git configured

## 🚀 Execution Steps

### Step 1: Install Dependencies
```bash
cd c:\Users\saisr\Documents\GitHub\NextGen_Careers
npm install
```

**Expected Output:**
```
added X packages in Xs
```

### Step 2: Verify Database Connection
Ensure MongoDB is running:

**Windows (Local MongoDB):**
```bash
# Start MongoDB service
net start MongoDB
```

**Or use MongoDB Atlas (Cloud):**
- Add connection string to `.env` file:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/nextgen_careers
```

**Test connection:**
```bash
npm test -- backend/tests/models.test.js --testNamePattern="User"
```

### Step 3: Run Database Seeding
Populate MongoDB with initial test data:

```bash
npm run seed-database
```

**Expected Output:**
```
[✓] Questions table cleared
[✓] Companies table cleared
[✓] 10 questions inserted successfully
[✓] 10 companies inserted successfully
[✓] Indexes created
```

**Verify in MongoDB:**
```bash
# Open MongoDB compass or mongosh
show databases
use nextgen_careers
db.questions.countDocuments()  # Should show 10
db.companies.countDocuments()  # Should show 10
```

### Step 4: Run All Unit Tests
Execute comprehensive test suite:

```bash
npm test
```

**Expected Output:**
```
PASS  backend/tests/models.test.js (X ms)
PASS  backend/tests/api.test.js (X ms)

✓ X tests passed (X ms)
```

**If tests fail:**
1. Check MongoDB is running
2. Run `npm run seed-database` again
3. Check error message in console
4. Refer to TROUBLESHOOTING section below

### Step 5: Run Tests with Coverage Report
```bash
npm run test:coverage
```

**Expected Output:**
```
-----------|---------|---------|---------|---------|------|---------|
File       | % Stmts | % Branch| % Funcs | % Lines |      |         |
-----------|---------|---------|---------|---------|------|---------|
models/    |   85.2  |   78.5  |   82.1  |   84.9  |      |         |
api        |   92.1  |   89.3  |   91.2  |   91.8  |      |         |
-----------|---------|---------|---------|---------|------|---------|
```

### Step 6: Start Development Server
```bash
npm start
```

**Expected Output:**
```
[✓] Server running on port 3000
[✓] MongoDB connected
[✓] API endpoints ready
Server ready at http://localhost:3000
```

### Step 7: Test in Browser
Open browser and test dynamic loading:

**Test 1 - Practice Questions:**
- Navigate to: http://localhost:3000/Frontend/practice-questions.html
- Open browser console (F12)
- Check for errors
- Should load questions from API (not hardcoded)

**Test 2 - Placement Prep:**
- Navigate to: http://localhost:3000/Frontend/placementprep.html
- Should load companies from API
- Try filtering by category/tier/branch

**Test 3 - Feedback:**
- Navigate to: http://localhost:3000/Frontend/feedback.html
- Login to post feedback
- Submit rating and comment
- Check if feedback appears

### Step 8: Run API Tests Specific to Your Changes
```bash
npm test api.test.js
```

This will specifically test:
- [ ] Questions API endpoints
- [ ] Companies API endpoints
- [ ] Ratings API endpoints
- [ ] Comments API endpoints

### Step 9: Run E2E Tests
```bash
npm run test:e2e
```

This will test complete user flows:
- [ ] Authentication flow
- [ ] Practice question flow
- [ ] Company search flow
- [ ] Feedback submission flow

### Step 10: Check API Performance
Monitor response times:

```bash
# In browser console, run:
console.time('API Call');
fetch('/api/questions?module=Arithmetic&page=1')
  .then(r => r.json())
  .then(data => {
    console.timeEnd('API Call');
    console.log('Response:', data);
  });
```

Expected: 100-300ms response time

### Step 11: Verify All Features Working
Checklist:

- [ ] Questions load dynamically from API
- [ ] Companies load dynamically from API
- [ ] Pagination works with API data
- [ ] Filtering works correctly
- [ ] Can submit ratings (logged in)
- [ ] Can submit comments (logged in)
- [ ] Feedback page displays ratings
- [ ] AI chatbot works
- [ ] Resume builder works
- [ ] Profile page shows user data
- [ ] Dashboard shows statistics

### Step 12: Push to GitHub
```bash
git add .
git commit -m "Make entire project dynamic with MongoDB - all tests passing"
git push origin main
```

## 🔍 Verification Checklist

After completing all steps, verify:

### Database
```bash
# MongoDB - verify data exists
db.questions.find().limit(1)
db.companies.find().limit(1)
```

### Backend Tests
```bash
# All unit tests pass
npm test -- --passWithNoTests
```

### API Tests
```bash
# All API tests pass
npm test api.test.js
```

### Frontend
- [ ] No JavaScript errors in console
- [ ] All pages load without 404 errors
- [ ] Data displays correctly
- [ ] Pagination works
- [ ] Filtering works

### Performance
- [ ] API response < 500ms
- [ ] Page load < 2s
- [ ] No N+1 queries
- [ ] Database indexes created

## 🧠 Understanding the Architecture

```
┌─────────────────────────────────────┐
│   FRONTEND (HTML/JavaScript)        │
│   - practice-questions.html         │
│   - placementprep.html              │
│   - feedback.html                   │
│   - DynamicQuestionLoader.js        │
│   - DynamicCompanyLoader.js         │
└────────────────┬────────────────────┘
                 │ HTTP Requests
                 ▼
┌─────────────────────────────────────┐
│   BACKEND API (Express)             │
│   - /api/questions (GET/POST/...)   │
│   - /api/companies (GET/POST/...)   │
│   - /api/ratings (GET/POST/...)     │
│   - /api/comments (GET/POST/...)    │
└────────────────┬────────────────────┘
                 │ Query/Insert/Update
                 ▼
┌─────────────────────────────────────┐
│   DATABASE (MongoDB)                │
│   - questions collection            │
│   - companies collection            │
│   - ratings collection              │
│   - comments collection             │
└─────────────────────────────────────┘
```

## ⚙️ Configuration Files

### .env (Create if not exists)
```
MONGODB_URI=mongodb://localhost:27017/nextgen_careers
NODE_ENV=development
PORT=3000
SESSION_SECRET=your_secret_key
```

### jest.config.js
```javascript
module.exports = {
  testEnvironment: 'node',
  testTimeout: 30000,
  collectCoverageFrom: [
    'backend/**/*.js',
    '!backend/node_modules/**'
  ]
};
```

## 📊 Expected Results After All Steps

### Test Results
```
✓ 45 unit tests passed
✓ 35 API tests passed
✓ 10 E2E tests passed
─────────────────────
✓ 90 total tests passed in 45s
```

### Coverage Report
```
Statements   : 88% ( 440/500 )
Branches     : 82% ( 164/200 )
Functions    : 90% ( 180/200 )
Lines        : 89% ( 445/500 )
```

### API Performance
```
GET /api/questions     : 150ms avg
GET /api/companies     : 120ms avg
POST /api/ratings      : 180ms avg
POST /api/comments     : 160ms avg
```

## 🐛 Troubleshooting

### Problem: MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```

**Solution:**
1. Start MongoDB service:
   ```bash
   net start MongoDB
   ```
2. Or use MongoDB Atlas:
   - Add connection string to `.env`
   - Ensure IP whitelist includes your IP

### Problem: Tests Timeout
```
Timeout - Async callback was not invoked within 5000ms
```

**Solution:**
- Increase timeout in jest.config.js: `testTimeout: 30000`
- Ensure MongoDB is running
- Check network connection if using Atlas

### Problem: CORS Errors in Browser
```
Access to XMLHttpRequest blocked by CORS
```

**Solution:**
Check backend/server.js for CORS configuration:
```javascript
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
```

### Problem: API Returns 404
```
GET /api/questions 404 Not Found
```

**Solution:**
1. Verify API server is running: `npm start`
2. Check if routes are defined in api/index.js
3. Check port number (default 3000)
4. Check URL is correct (should be `/api/questions` not `api/questions`)

### Problem: Frontend Not Loading Dynamic Data
```
TypeError: loader is not defined
```

**Solution:**
1. Verify script tag is included: `<script src="/assets/js/dynamicQuestionLoader.js"></script>`
2. Check script path is correct
3. Check browser console for 404 errors
4. Verify fetch URL matches API endpoint

## 🎉 Success Indicators

You've successfully completed the project when:

1. ✅ `npm test` shows all tests passing
2. ✅ `npm run test:coverage` shows >85% coverage
3. ✅ Questions load from `/api/questions` endpoint
4. ✅ Companies load from `/api/companies` endpoint
5. ✅ Pagination works with real data
6. ✅ Filtering works correctly
7. ✅ Feedback submission works
8. ✅ No hardcoded data in HTML files
9. ✅ All pages work on Vercel deployment
10. ✅ Performance metrics meet requirements

## 📞 Getting Help

If you encounter issues:

1. Check the error message carefully
2. Review TROUBLESHOOTING section above
3. Check browser console (F12) for JavaScript errors
4. Check backend logs for API errors
5. Verify MongoDB connection and data
6. Run individual test files with: `npm test -- path/to/test.js`

