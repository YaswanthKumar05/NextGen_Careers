const request = require('supertest');
const app = require('../server');

// Using mock session secret for supertest isolated environment
process.env.SESSION_SECRET = 'test_secret';

describe('Express API Endpoints Validation', () => {
    let testUserCookie;
    const testEmail = 'e2e_api_test@test.com';
    const testPassword = 'password123';

    it('should successfully register a new user', async () => {
        const res = await request(app)
            .post('/api/auth/signup')
            .send({
                fullName: 'API Test User',
                email: testEmail,
                password: testPassword,
                academicYear: 3,
                branch: 'CSE',
                careerGoal: 'Software Engineer'
            });

        expect(res.statusCode).toEqual(200);
        expect(res.body.message).toEqual('User created');

        // Grab session cookie for subsequent requests if any
        if (res.headers['set-cookie']) {
            testUserCookie = res.headers['set-cookie'];
        }
    });

    it('should prevent duplicate email registration', async () => {
        const res = await request(app)
            .post('/api/auth/signup')
            .send({
                fullName: 'Another User',
                email: testEmail,
                password: 'password123',
                academicYear: 2,
                branch: 'ECE',
                careerGoal: 'Hardware Engineer'
            });

        expect(res.statusCode).toEqual(400);
        expect(res.text).toEqual('User with this email already exists');
    });

    it('should successfully log in the existing user', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({
                email: testEmail,
                password: testPassword
            });

        expect(res.statusCode).toEqual(200);
        expect(res.body.message).toEqual('Login successful');

        // Capture new session cookie
        if (res.headers['set-cookie']) {
            testUserCookie = res.headers['set-cookie'];
        }
    });

    it('should reject invalid credentials during login', async () => {
        const res = await request(app)
            .post('/api/auth/login')
            .send({
                email: testEmail,
                password: 'wrongpassword'
            });

        expect(res.statusCode).toEqual(401);
        expect(res.text).toEqual('Invalid email or password');
    });

    it('should reject /api/resume/saveV2 if user is NOT logged in', async () => {
        const res = await request(app)
            .post('/api/resume/saveV2')
            .send({
                mobile: '1234567890',
                location: 'Test City',
                objective: 'To test the API'
            });

        // 401 Unauthorized
        expect(res.statusCode).toEqual(401);
        expect(res.body.error).toEqual('Not logged in');
    });

    it('should successfully execute /api/resume/saveV2 when session exists', async () => {
        const res = await request(app)
            .post('/api/resume/saveV2')
            .set('Cookie', testUserCookie)
            .send({
                mobile: '1234567890',
                location: 'Test City',
                objective: 'To successfully save the resume',
                'edu_degree[]': 'BTech',
                'edu_college[]': 'IIT Test',
                'edu_gpa[]': '9.0',
                'edu_dates[]': '2022 - 2026',
                skill_prog: 'JavaScript, Python'
            });

        expect(res.statusCode).toEqual(200);
        expect(res.body.success).toBe(true);
        expect(res.body.resumeId).toBeDefined();
    });
});

describe('Questions API', () => {
    beforeAll(async () => {
        // Seed test questions for API tests
        const Question = require('../models/Question');
        await Question.create([
            {
                module: 'Arithmetic Ability',
                company: 'Google',
                category: 'it',
                difficulty: 'Medium',
                question: 'What is 2 + 2?',
                options: ['3', '4', '5', '6'],
                answer: '4',
                explanation: 'Basic addition',
                tags: ['math', 'basic']
            },
            {
                module: 'Java',
                company: 'Microsoft',
                category: 'it',
                difficulty: 'Easy',
                question: 'What is Java?',
                options: ['Coffee', 'Programming Language', 'Island', 'Car'],
                answer: 'Programming Language',
                explanation: 'Java is a programming language',
                tags: ['programming', 'java']
            }
        ]);
    });

    it('should fetch questions without authentication', async () => {
        const res = await request(app)
            .get('/api/questions')
            .query({ module: 'Arithmetic Ability', limit: 10 });

        expect(res.statusCode).toEqual(200);
        expect(res.body.data).toBeInstanceOf(Array);
        expect(res.body.pagination.total).toBeDefined();
        expect(res.body.pagination.pages).toBeDefined();
    });

    it('should filter questions by module', async () => {
        const res = await request(app)
            .get('/api/questions')
            .query({ module: 'Java' });

        expect(res.statusCode).toEqual(200);
        if (res.body.data.length > 0) {
            expect(res.body.data[0].module).toBe('Java');
        }
    });

    it('should support pagination', async () => {
        const res = await request(app)
            .get('/api/questions')
            .query({ page: 1, limit: 5 });

        expect(res.statusCode).toEqual(200);
        expect(res.body.pagination.page).toBe(1);
        expect(res.body.data.length <= 5).toBe(true);
    });
});

describe('Placement Companies API', () => {
    beforeAll(async () => {
        // Seed test companies for API tests
        const PlacementCompany = require('../models/PlacementCompany');
        await PlacementCompany.create([
            {
                name: 'Test Company IT',
                type: 'Product',
                tier: 'High',
                category: 'it',
                branch: ['CSE', 'ECE'],
                recruitmentPattern: ['Online Test', 'Interview'],
                avgRating: 4.5,
                totalReviews: 10,
                package: '12 LPA'
            },
            {
                name: 'Test Company Non-IT',
                type: 'Consulting',
                tier: 'Medium',
                category: 'non-it',
                branch: ['CSE', 'ECE'],
                recruitmentPattern: ['GD', 'PI'],
                avgRating: 3.8,
                totalReviews: 5,
                package: '8 LPA'
            }
        ]);
    });

    it('should fetch all companies', async () => {
        const res = await request(app)
            .get('/api/companies')
            .query({ limit: 10 });

        expect(res.statusCode).toEqual(200);
        expect(res.body.data).toBeInstanceOf(Array);
        expect(res.body.pagination.total >= 0).toBe(true);
    });

    it('should filter companies by category', async () => {
        const res = await request(app)
            .get('/api/companies')
            .query({ category: 'it' });

        expect(res.statusCode).toEqual(200);
        if (res.body.data.length > 0) {
            expect(res.body.data[0].category).toBe('it');
        }
    });

    it('should filter companies by tier', async () => {
        const res = await request(app)
            .get('/api/companies')
            .query({ tier: 'High' });

        expect(res.statusCode).toEqual(200);
        if (res.body.data.length > 0) {
            expect(res.body.data[0].tier).toBe('High');
        }
    });

    it('should get a single company by ID', async () => {
        const listRes = await request(app).get('/api/companies').query({ limit: 1 });
        if (listRes.body.data.length > 0) {
            const companyId = listRes.body.data[0]._id;
            const res = await request(app).get(`/api/companies/${companyId}`);
            expect(res.statusCode).toEqual(200);
            expect(res.body._id).toBe(companyId);
        }
    });
});

describe('Ratings API', () => {
    let sessionCookie;
    const testEmail = 'rating_test@test.com';
    const testPassword = 'password123';

    beforeAll(async () => {
        // Register and login a test user
        const signupRes = await request(app)
            .post('/api/auth/signup')
            .send({
                fullName: 'Rating Test User',
                email: testEmail,
                password: testPassword,
                academicYear: 3,
                branch: 'CSE',
                careerGoal: 'Developer'
            });

        if (signupRes.headers['set-cookie']) {
            sessionCookie = signupRes.headers['set-cookie'];
        }
    });

    it('should post a rating when logged in', async () => {
        if (!sessionCookie) {
            console.log('Skipping rating test - no session');
            return;
        }

        const res = await request(app)
            .post('/api/ratings')
            .set('Cookie', sessionCookie)
            .send({
                targetId: 'TestCompany',
                targetType: 'Placement',
                rating: 4,
                topic: 'Interview Quality'
            });

        expect([200, 201]).toContain(res.statusCode);
    });

    it('should prevent rating from non-logged-in users', async () => {
        const res = await request(app)
            .post('/api/ratings')
            .send({
                targetId: 'TestCompany',
                targetType: 'Placement',
                rating: 5
            });

        expect(res.statusCode).toEqual(401);
    });

    it('should fetch ratings for a target', async () => {
        const res = await request(app)
            .get('/api/ratings/Placement/TestCompany');

        expect(res.statusCode).toEqual(200);
        expect(res.body.average).toBeDefined();
        expect(res.body.total >= 0).toBe(true);
    });
});

describe('Comments API', () => {
    let sessionCookie;
    const testEmail = 'comment_test@test.com';
    const testPassword = 'password123';

    beforeAll(async () => {
        const signupRes = await request(app)
            .post('/api/auth/signup')
            .send({
                fullName: 'Comment Test User',
                email: testEmail,
                password: testPassword,
                academicYear: 2,
                branch: 'ECE',
                careerGoal: 'Developer'
            });

        if (signupRes.headers['set-cookie']) {
            sessionCookie = signupRes.headers['set-cookie'];
        }
    });

    it('should post a comment when logged in', async () => {
        if (!sessionCookie) {
            console.log('Skipping comment test - no session');
            return;
        }

        const res = await request(app)
            .post('/api/comments')
            .set('Cookie', sessionCookie)
            .send({
                targetId: 'Module123',
                targetType: 'Module',
                text: 'Great content!',
                topic: 'Technical Quality'
            });

        expect([200, 201]).toContain(res.statusCode);
    });

    it('should fetch comments for a target', async () => {
        const res = await request(app)
            .get('/api/comments/Module/Module123');

        expect(res.statusCode).toEqual(200);
        expect(res.body).toBeInstanceOf(Array);
    });
});
