const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');

// Models
const User = require('./models/User');
const StudentProfile = require('./models/StudentProfile');
const Resume = require('./models/Resume');
const Admin = require('./models/Admin');
const Rating = require('./models/Rating');
const Comment = require('./models/Comment');
const Question = require('./models/Question');
const PlacementCompany = require('./models/PlacementCompany');
const Course = require('./models/Course');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 3000;
console.log('--- ENV CHECK ---');
console.log('GEMINI_API_KEY exists:', !!process.env.GEMINI_API_KEY);
if (process.env.GEMINI_API_KEY) console.log('GEMINI_API_KEY length:', process.env.GEMINI_API_KEY.length);
console.log('-----------------');

// Proxy specific API routes to Python backend (for local dev) - MUST BE BEFORE BODY PARSER
// Create proxy only if NOT in production (Vercel handles routing via vercel.json in prod)
if (process.env.NODE_ENV !== 'production') {
    const { createProxyMiddleware } = require('http-proxy-middleware');
    app.use(['/api/chat', '/api/sessions', '/api/session-history', '/api/degree-options', '/api/branch-options', '/api/career-options', '/api/career-details', '/api/save-profile', '/api/load-profile'], createProxyMiddleware({
        target: 'http://localhost:5000',
        changeOrigin: true
    }));
}

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Session Middleware
const sessionOptions = {
    secret: process.env.SESSION_SECRET || 'super_secret_key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24 // 1 day
    }
};

if (process.env.NODE_ENV !== 'test') {
    sessionOptions.store = MongoStore.create({
        mongoUrl: process.env.MONGODB_URI || 'mongodb://localhost:27017/nextgen_careers',
        ttl: 14 * 24 * 60 * 60 // 14 days
    });
}

app.use(session(sessionOptions));

// Debug Middleware to trace requests
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} - Session User: ${req.session?.userId} Session Admin: ${req.session?.adminId}`);
    next();
});

// Admin Middleware
const isAdmin = (req, res, next) => {
    if (!req.session || !req.session.adminId) {
        // Only return 401 for API routes, redirect for HTML routes
        if (req.path.startsWith('/api/')) {
            return res.status(401).json({ error: 'Unauthorized' });
        } else {
            return res.redirect('/admin-login');
        }
    }
    next();
};

// Serve Static Files
// Use absolute path resolution to be safe
const frontendPath = path.resolve(__dirname, '../Frontend');
app.use(express.static(frontendPath, { extensions: ['html'] }));

// MongoDB Connection
// In test mode, we might already be connected via setup.js (Jest)
// But for standalone runs (Playwright), we need to connect.
if (mongoose.connection.readyState === 0) {
    mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/nextgen_careers', {})
        .then(() => console.log('Connected to MongoDB'))
        .catch(err => console.error('MongoDB connection error:', err));
}

// --- ROUTES ---

// 1. Auth: Signup
app.post('/api/auth/signup', async (req, res) => {
    console.log('Signup Body:', req.body);
    try {
        let { fullName, email, password, academicYear, branch, careerGoal } = req.body;
        email = email.toLowerCase(); // Normalize email

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).send('User with this email already exists');
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            fullName,
            email,
            password: hashedPassword, // Store hashed password
            academicYear,
            branch,
            careerGoal
        });

        const savedUser = await newUser.save();
        console.log('User created:', savedUser.email);

        // Auto-login after signup
        req.session.userId = savedUser._id;
        req.session.userName = savedUser.fullName;

        req.session.save((err) => {
            if (err) console.error('Session save error:', err);
            res.json({ message: 'User created' });
        });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).send('Error registering user');
    }
});

// 2. Auth: Login
app.post('/api/auth/login', async (req, res) => {
    console.log('Login attempt:', req.body.email);
    try {
        let { email, password } = req.body;
        email = email.toLowerCase(); // Normalize email

        // Try standard User first
        const user = await User.findOne({ email });
        if (user) {
            // Check if password match (support both hashed and plain text for migration)
            let isMatch = false;
            if (user.password.startsWith('$2a$') || user.password.startsWith('$2b$')) {
                isMatch = await bcrypt.compare(password, user.password);
            } else {
                isMatch = (user.password === password);
            }

            if (isMatch) {
                // Set Session for User
                req.session.userId = user._id;
                req.session.userName = user.fullName;

                console.log('User login successful for:', email);
                return req.session.save((err) => {
                    if (err) console.error('Session save error:', err);
                    res.json({ message: 'Login successful', role: 'user' });
                });
            }
        }

        // Try Admin second
        const admin = await Admin.findOne({ email });
        if (admin && (await bcrypt.compare(password, admin.password))) {
            // Set Session for Admin
            req.session.adminId = admin._id;

            console.log('Admin login via main portal successful for:', email);
            return req.session.save((err) => {
                if (err) console.error('Session save error:', err);
                res.json({ message: 'Login successful', role: 'admin' });
            });
        }

        return res.status(401).send('Invalid email or password');
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).send('Error logging in');
    }
});

// 3. Auth: Logout
app.get('/api/auth/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            console.error('Logout error:', err);
            return res.status(500).send('Could not log out.');
        }
        res.redirect('/login');
    });
});
// 4. User: Get current profile
app.get('/api/user/me', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
    try {
        const user = await User.findById(req.session.userId);
        if (!user) return res.status(404).json({ error: 'User not found' });
        
        // Find or create profile
        let profile = await StudentProfile.findOne({ userId: user._id });
        if (!profile) {
            profile = new StudentProfile({
                userId: user._id,
                fullName: user.fullName,
                email: user.email,
                branch: user.branch,
                academicYear: user.academicYear
            });
            await profile.save();
        }

        const userData = {
            ...user.toObject(),
            profile: profile.toObject()
        };
        delete userData.password;
        res.json(userData);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 5. Survey: Submit results
app.post('/api/user/survey', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
    const { score, skillLevel } = req.body;
    try {
        await User.findByIdAndUpdate(req.session.userId, { surveyScore: score, skillLevel });
        await StudentProfile.findOneAndUpdate({ userId: req.session.userId }, { surveyScore: score, skillLevel });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// 7. Resume: Increment download
app.post('/api/resume/increment-download', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
    try {
        await StudentProfile.findOneAndUpdate(
            { userId: req.session.userId }, 
            { $inc: { resumeDownloadCount: 1 } }
        );
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin Auth: Check
app.get('/api/admin/check', (req, res) => {
    if (req.session.adminId) {
        res.json({ authenticated: true });
    } else {
        res.json({ authenticated: false });
    }
});
app.post('/api/admin/login', async (req, res) => {
    console.log('Admin login attempt:', req.body.email);
    try {
        const { email, password } = req.body;
        const admin = await Admin.findOne({ email });

        if (!admin || !(await bcrypt.compare(password, admin.password))) {
            return res.status(401).json({ error: 'Invalid admin credentials' });
        }

        req.session.adminId = admin._id;
        console.log('Admin login successful for:', email);
        req.session.save((err) => {
            if (err) console.error('Session save error:', err);
            res.json({ message: 'Admin login successful' });
        });
    } catch (error) {
        console.error('Admin login error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Admin Auth: Logout
app.get('/api/admin/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            console.error('Logout error:', err);
            return res.status(500).send('Could not log out.');
        }
        res.redirect('/admin-login');
    });
});

// 4. Profile: Save Student Details
app.post('/api/profile/save', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).redirect('/login');
    }

    try {
        const profileData = {
            userId: req.session.userId,
            ...req.body
        };

        // Update User model if fullName is provided
        if (req.body.fullName) {
            await User.findByIdAndUpdate(req.session.userId, { fullName: req.body.fullName });
            req.session.userName = req.body.fullName;
        }

        // Upsert: Update if exists, otherwise create
        await StudentProfile.findOneAndUpdate(
            { userId: req.session.userId },
            profileData,
            { upsert: true, new: true }
        );

        req.session.save(() => {
            res.redirect('/dashboard');
        });
    } catch (error) {
        console.error('Profile save error:', error);
        res.status(500).send('Error saving profile');
    }
});

// 4. Resume: Generate/Save
app.post('/api/resume/generate', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).redirect('/login.html');
    }

    try {
        // Parse the complex form data (arrays)
        const {
            mobile, pinCode, city, state, country, address, summary,
            education_degree, education_college, education_gpa, education_year,
            exp_title, exp_company, exp_dates, exp_location, exp_description,
            skills,
            cert_name, cert_platform
        } = req.body;

        // Helper to zip arrays into objects
        const zipEducation = (degrees, colleges, gpas, years) => {
            if (!degrees) return [];
            const result = [];
            // Handle single item vs array
            const count = Array.isArray(degrees) ? degrees.length : 1;
            if (count === 1 && !Array.isArray(degrees)) {
                return [{ degree: degrees, college: colleges, gpa: gpas, year: years }];
            }
            for (let i = 0; i < count; i++) {
                result.push({
                    degree: degrees[i],
                    college: colleges[i],
                    gpa: gpas[i],
                    year: years[i]
                });
            }
            return result;
        };

        const zipExperience = (titles, companies, dates, locations, descs) => {
            if (!titles) return [];
            const result = [];
            const count = Array.isArray(titles) ? titles.length : 1;
            if (count === 1 && !Array.isArray(titles)) {
                return [{ title: titles, company: companies, dates: dates, location: locations, description: descs }];
            }
            for (let i = 0; i < count; i++) {
                result.push({
                    title: titles[i],
                    company: companies[i],
                    dates: dates[i],
                    location: locations[i],
                    description: descs[i]
                });
            }
            return result;
        };

        const zipCerts = (names, platforms) => {
            if (!names) return [];
            const result = [];
            const count = Array.isArray(names) ? names.length : 1;
            if (count === 1 && !Array.isArray(names)) {
                return [{ name: names, platform: platforms }];
            }
            for (let i = 0; i < count; i++) {
                result.push({
                    name: names[i],
                    platform: platforms[i]
                });
            }
            return result;
        };

        const resumeData = {
            userId: req.session.userId,
            personalDetails: { mobile, pinCode, city, state, country, address, summary },
            education: zipEducation(education_degree, education_college, education_gpa, education_year),
            experience: zipExperience(exp_title, exp_company, exp_dates, exp_location, exp_description),
            skills: skills,
            certifications: zipCerts(cert_name, cert_platform)
        };

        await Resume.findOneAndUpdate(
            { userId: req.session.userId },
            resumeData,
            { upsert: true, new: true }
        );

        // For now, redirect to dashboard. Ideally, this would render a PDF or a View page.
        res.redirect('/dashboard.html?msg=resume_saved');
    } catch (error) {
        console.error('Resume save error:', error);
        res.status(500).send('Error generating resume');
    }
});

// Modern Resume AJAX Save
app.get('/api/resume/saveV2', async (req, res) => {
    // Helper to allow GET testing if needed, though usually POST
    res.status(405).json({ error: 'Use POST' });
});

app.post('/api/resume/saveV2', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Not logged in' });
    }

    try {
        const d = req.body;
        console.log(`[ResumeAPI] Saving V2 for User ${req.session.userId}`);
        console.log(`[ResumeAPI] Raw Body Keys:`, Object.keys(d));
        console.log(`[ResumeAPI] Raw Body Data:`, JSON.stringify(d, null, 2));

        // Helper to zip flexible arrays into an array of objects
        const zipObjects = (keys, mapFn) => {
            let maxLen = 0;
            keys.forEach(k => {
                const kPlain = k.replace('[]', '');
                const val = d[k] || d[kPlain];
                if (!val) {
                    console.log(`[ResumeAPI] zip: Key ${k} (and ${kPlain}) is missing`);
                    return;
                }
                const arr = Array.isArray(val) ? val : [val];
                console.log(`[ResumeAPI] zip: Key ${k} found with ${arr.length} items`);
                if (arr.length > maxLen) maxLen = arr.length;
            });

            console.log(`[ResumeAPI] zip: maxLen for keys [${keys.join(', ')}] is ${maxLen}`);
            const result = [];
            for (let i = 0; i < maxLen; i++) {
                const item = {};
                keys.forEach(k => {
                    const kPlain = k.replace('[]', '');
                    const val = d[k] || d[kPlain];
                    const arr = Array.isArray(val) ? val : [val];
                    item[k] = arr[i] || '';
                });
                result.push(mapFn(item));
            }
            return result.filter(obj => Object.values(obj).some(v => v && v.toString().trim() !== ''));
        };

        const education = zipObjects(['edu_degree[]', 'edu_college[]', 'edu_gpa[]', 'edu_dates[]'], (row) => ({
            degree: row['edu_degree[]'],
            college: row['edu_college[]'],
            gpa: row['edu_gpa[]'],
            year: row['edu_dates[]']
        }));

        const experience = zipObjects(['exp_role[]', 'exp_company[]', 'exp_dates[]', 'exp_location[]', 'exp_bullets[]'], (row) => ({
            title: row['exp_role[]'],
            company: row['exp_company[]'],
            dates: row['exp_dates[]'],
            location: row['exp_location[]'],
            description: row['exp_bullets[]']
        }));

        const projects = zipObjects(['proj_title[]', 'proj_tech[]', 'proj_bullets[]'], (row) => ({
            title: row['proj_title[]'],
            tech: row['proj_tech[]'],
            description: row['proj_bullets[]']
        }));

        // Flatten skills into string
        const allSkills = [d.skill_prog, d.skill_web, d.skill_db, d.skill_tools, d.skill_soft]
            .filter(s => s && s.trim())
            .join(', ');

        const certs = (d.achievements || '').split('\n').filter(s => s.trim()).map(c => ({ name: c.trim(), platform: '' }));

        const resumeData = {
            userId: req.session.userId,
            template: d.template || 'tpl-classic',
            personalDetails: {
                mobile: d.mobile,
                city: d.location,
                summary: d.objective
            },
            education: education,
            experience: experience,
            projects: projects,
            skills: allSkills,
            certifications: certs
        };

        console.log(`[ResumeAPI] Mapped Data: Exp(${resumeData.experience.length}), Proj(${resumeData.projects.length}), Template(${resumeData.template})`);

        const saved = await Resume.findOneAndUpdate(
            { userId: req.session.userId },
            resumeData,
            { upsert: true, new: true }
        );

        res.json({ success: true, resumeId: saved._id });
    } catch (error) {
        console.error('Save V2 Error:', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

// Resume Download Tracking
app.post('/api/resume/increment-download', async (req, res) => {
    try {
        let resume;
        let { resumeId } = req.body;

        if (resumeId) {
            resume = await Resume.findByIdAndUpdate(
                resumeId,
                { $inc: { download_count: 1 } },
                { new: true }
            );
        } else if (req.session.userId) {
            resume = await Resume.findOneAndUpdate(
                { userId: req.session.userId },
                { $inc: { download_count: 1 } },
                { new: true }
            );
        }

        if (!resume) {
            return res.status(404).json({ error: 'Resume not found' });
        }

        res.json({ success: true, count: resume.download_count });
    } catch (error) {
        console.error('Error incrementing download count:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// API to get current user info (for Dashboard and Profile)
app.get('/api/user/me', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Not logged in' });
    }

    try {
        const user = await User.findById(req.session.userId).select('-password');
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        // Fetch additional profile details if they exist
        const studentProfile = await StudentProfile.findOne({ userId: req.session.userId });

        // Fetch any saved resumes
        const savedResume = await Resume.findOne({ userId: req.session.userId });

        res.json({
            ...user.toObject(),
            profileDetails: studentProfile ? studentProfile.toObject() : null,
            resumeDetails: savedResume ? savedResume.toObject() : null
        });
    } catch (error) {
        console.error('Error in /api/user/me:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// 5. Survey: Save Results
app.post('/api/user/survey', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Not logged in' });
    }

    try {
        const { score, skillLevel } = req.body;
        console.log(`[Server] Saving survey results for user ${req.session.userId}: Score=${score}, Level=${skillLevel}`);

        await User.updateOne(
            { _id: req.session.userId },
            { $set: { surveyScore: score, skillLevel: skillLevel } }
        );

        res.json({ message: 'Survey results saved successfully' });
    } catch (error) {
        console.error('Survey save error:', error);
        res.status(500).json({ error: 'Error saving survey results' });
    }
});

app.post('/api/user/enroll', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        const { title, platform, url } = req.body;
        const user = await User.findById(req.session.userId);

        // Check if already enrolled
        const alreadyEnrolled = user.enrolledCourses.find(c => c.title === title && c.platform === platform);
        if (alreadyEnrolled) return res.json({ message: 'Already enrolled' });

        // Start courses with 0% progress and a 'Not Started' status to reflect true state
        user.enrolledCourses.push({ title, platform, url, status: 'Not Started', progress: 0 });
        await user.save();
        res.json({ message: 'Enrolled successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Enrollment failed' });
    }
});

app.post('/api/user/update-progress', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        const { title, progress, status } = req.body;
        await User.updateOne(
            { _id: req.session.userId, 'enrolledCourses.title': title },
            { $set: { 'enrolledCourses.$.progress': progress, 'enrolledCourses.$.status': status } }
        );
        res.json({ message: 'Progress updated' });
    } catch (error) {
        res.status(500).json({ error: 'Update failed' });
    }
});

app.get('/api/user/enrolled-courses', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        const user = await User.findById(req.session.userId);
        res.json(user.enrolledCourses || []);
    } catch (error) {
        res.status(500).json({ error: 'Fetch failed' });
    }
});

// --- RATING & COMMENT APIs ---

app.post('/api/ratings', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        const { targetId, targetType, rating } = req.body;
        console.log(`[RatingAPI] Saving rating for User ${req.session.userId}: ${targetType}/${targetId} = ${rating}`);
        const newRating = await Rating.findOneAndUpdate(
            { userId: req.session.userId, targetId, targetType },
            { rating, createdAt: Date.now() },
            { upsert: true, new: true }
        );
        res.json({ success: true, rating: newRating });
    } catch (error) {
        console.error('Rating save error:', error);
        res.status(500).json({ error: 'Failed to save rating' });
    }
});

app.get('/api/ratings/:targetType/:targetId', async (req, res) => {
    try {
        const { targetType, targetId } = req.params;
        const ratings = await Rating.find({ targetType, targetId });
        const avgRating = ratings.length > 0 ? ratings.reduce((acc, curr) => acc + curr.rating, 0) / ratings.length : 0;
        
        // Also find if the current user has rated this
        let userRating = 0;
        if (req.session.userId) {
            const r = await Rating.findOne({ userId: req.session.userId, targetType, targetId });
            if (r) userRating = r.rating;
        }

        res.json({ average: avgRating.toFixed(1), total: ratings.length, userRating });
    } catch (error) {
        console.error('Rating fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch ratings' });
    }
});

// --- QUESTIONS API ---
app.get('/api/questions', async (req, res) => {
    try {
        const { module: moduleName, company, category, page = 1, limit = 10 } = req.query;
        let query = {};

        // Robust case-insensitive filtering
        if (moduleName) {
            query.module = { $regex: new RegExp(`^${moduleName.trim()}$`, 'i') };
        }
        if (company) {
            query.company = { $regex: new RegExp(`^${company.trim()}$`, 'i') };
        }
        if (category) {
            query.category = { $regex: new RegExp(`^${category.trim()}$`, 'i') };
        }

        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 10;
        const skip = (pageNum - 1) * limitNum;

        const questions = await Question.find(query).skip(skip).limit(limitNum).sort({ createdAt: -1 });
        const total = await Question.countDocuments(query);

        res.json({
            data: questions,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum)
        });
    } catch (error) {
        console.error('Questions API Error:', error);
        res.status(500).json({ error: 'Failed to fetch questions' });
    }
});

// --- COMPANIES API ---
app.get('/api/companies', async (req, res) => {
    try {
        const { category, branch, tier, page = 1, limit = 100 } = req.query;
        let query = {};

        if (category) {
            query.category = { $regex: new RegExp(`^${category.trim()}$`, 'i') };
        }
        if (tier) {
            query.tier = { $regex: new RegExp(`^${tier.trim()}$`, 'i') };
        }
        if (branch) {
            query.branch = { $regex: new RegExp(branch.trim(), 'i') };
        }

        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 100;
        const skip = (pageNum - 1) * limitNum;

        const companies = await PlacementCompany.find(query).skip(skip).limit(limitNum).sort({ name: 1 });
        const total = await PlacementCompany.countDocuments(query);

        res.json({
            data: companies,
            total,
            page: pageNum,
            pages: Math.ceil(total / limitNum)
        });
    } catch (error) {
        console.error('Companies API Error:', error);
        res.status(500).json({ error: 'Failed to fetch companies' });
    }
});

// --- COURSES API ---
app.get('/api/courses', async (req, res) => {
    try {
        const { branch, category, skillLevel, limit = 20 } = req.query;
        let query = {};

        // Function to map goal to category
        const mapGoalToCategory = (goal, branch) => {
            const g = goal.toLowerCase();
            const b = branch.toUpperCase();
            if (b === 'CSE') {
                if (g.includes('data') || g.includes('ai') || g.includes('ml')) return 'AI/ML';
                if (g.includes('web') || g.includes('software') || g.includes('developer') || g.includes('product manager')) return 'Web Development';
                if (g.includes('cyber')) return 'Cybersecurity';
                return 'General'; // or something
            } else if (b === 'ECE' || b === 'EEE') {
                return 'Electronics';
            } else if (b === 'MECH') {
                if (g.includes('robotics')) return 'Robotics';
                return 'Mechanical';
            } else if (b === 'CIVIL') {
                return 'Civil';
            }
            return goal; // fallback
        };

        if (branch) {
            query.branch = { $regex: new RegExp(branch.trim(), 'i') };
        }
        if (category) {
            const mappedCategory = mapGoalToCategory(category.trim(), branch || '');
            query.category = { $regex: new RegExp(mappedCategory, 'i') };
        }
        if (skillLevel) {
            query.skillLevel = { $regex: new RegExp(`^${skillLevel.trim()}$`, 'i') };
        }

        const courses = await Course.find(query).limit(parseInt(limit));
        res.json(courses);
    } catch (error) {
        console.error('Courses API Error:', error);
        res.status(500).json({ error: 'Failed to fetch courses' });
    }
});
<<<<<<< HEAD

=======
>>>>>>> de3b540 (Restore dynamic recommended courses system based on user roles)
app.get('/api/companies/:id', async (req, res) => {
    try {
        const company = await PlacementCompany.findById(req.params.id);
        if (!company) {
            return res.status(404).json({ error: 'Company not found' });
        }
        res.json(company);
    } catch (error) {
        console.error('Company fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch company' });
    }
});

app.post('/api/comments', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        const { targetId, targetType, text } = req.body;
        console.log(`[CommentAPI] Saving comment for User ${req.session.userId}: ${targetType}/${targetId}`);
        const user = await User.findById(req.session.userId);
        const newComment = new Comment({
            userId: req.session.userId,
            userName: user.fullName,
            targetId,
            targetType,
            text
        });
        await newComment.save();
        res.json({ success: true, comment: newComment });
    } catch (error) {
        console.error('Comment save error:', error);
        res.status(500).json({ error: 'Failed to save comment' });
    }
});

app.get('/api/comments/:targetType/:targetId', async (req, res) => {
    try {
        const { targetType, targetId } = req.params;
        const comments = await Comment.find({ targetType, targetId }).sort({ createdAt: -1 });
        res.json(comments);
    } catch (error) {
        console.error('Comment fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch comments' });
    }
});

// --- ADMIN APIs ---

// Dashboard Statistics API
app.get('/api/admin/stats', isAdmin, async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalResumes = await Resume.countDocuments();

        const resumes = await Resume.find({}, 'download_count');
        const totalDownloads = resumes.reduce((acc, curr) => acc + (curr.download_count || 0), 0);

        // Active users (users created in the last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const activeUsersCount = await User.countDocuments({ createdAt: { $gte: sevenDaysAgo } });

        res.json({
            totalUsers,
            totalResumes,
            totalDownloads,
            activeUsers: activeUsersCount
        });
    } catch (error) {
        console.error('Admin stats error:', error);
        res.status(500).json({ error: 'Failed to fetch dashboard stats' });
    }
});

// Recently Registered Users API
app.get('/api/admin/recent-users', isAdmin, async (req, res) => {
    try {
        const users = await User.find()
            .sort({ createdAt: -1 })
            .limit(10)
            .select('_id fullName email createdAt');

        const userIds = users.map(u => u._id);
        const resumes = await Resume.find({ userId: { $in: userIds } });

        const responseData = users.map(user => {
            const userResumes = resumes.filter(r => r.userId.toString() === user._id.toString());
            return {
                id: user._id,
                name: user.fullName,
                email: user.email,
                createdAt: user.createdAt,
                resume_count: userResumes.length
            };
        });

        res.json(responseData);
    } catch (error) {
        console.error('Admin recent users error:', error);
        res.status(500).json({ error: 'Failed to fetch recent users' });
    }
});

// All Users API (For complete directory)
app.get('/api/admin/all-users', isAdmin, async (req, res) => {
    try {
        const users = await User.find()
            .sort({ createdAt: -1 })
            .select('_id fullName email createdAt');

        const userIds = users.map(u => u._id);
        console.log(`[AdminAPI] Fetching all-users summary for ${userIds.length} users`);

        const resumes = await Resume.find({ userId: { $in: userIds } });

        const responseData = users.map(user => {
            const userResumes = resumes.filter(r => r.userId.toString() === user._id.toString());
            const data = {
                id: user._id.toString(), // Ensure it's a string
                name: user.fullName,
                email: user.email,
                createdAt: user.createdAt,
                resume_count: userResumes.length
            };
            return data;
        });

        res.json(responseData);
    } catch (error) {
        console.error('Admin all users error:', error);
        res.status(500).json({ error: 'Failed to fetch all users' });
    }
});

// Single User Details API (For Admin Modal)
app.get('/api/admin/user/:id', isAdmin, async (req, res) => {
    try {
        const userId = req.params.id;
        console.log(`[AdminAPI] Fetching details for User ID: ${userId}`);

        if (!mongoose.Types.ObjectId.isValid(userId)) {
            console.error(`[AdminAPI] Invalid User ID format: ${userId}`);
            return res.status(400).json({ error: 'Invalid User ID format' });
        }

        const user = await User.findById(userId).select('-password');
        if (!user) {
            console.error(`[AdminAPI] User not found: ${userId}`);
            return res.status(404).json({ error: 'User not found' });
        }

        const profile = await StudentProfile.findOne({ userId });
        const resume = await Resume.findOne({ userId });

        console.log(`[AdminAPI] Successfully fetched details for: ${user.email}`);
        res.json({
            user: user.toObject(),
            profile: profile ? profile.toObject() : null,
            resume: resume ? resume.toObject() : null
        });
    } catch (error) {
        console.error('Admin get user error:', error);
        res.status(500).json({ error: 'Failed to fetch user details' });
    }
});

// Top In-Demand Skills API
app.get('/api/admin/top-skills', isAdmin, async (req, res) => {
    try {
        const resumes = await Resume.find({}, 'skills');
        const skillCounts = {};

        resumes.forEach(resume => {
            if (resume.skills) {
                // Split by comma and clean up whitespace
                const skillsArray = resume.skills.split(',').map(s => s.trim()).filter(s => s);
                skillsArray.forEach(skill => {
                    // Normalise skill name (e.g., uppercase first letter)
                    const normalizedSkill = skill.toUpperCase();
                    if (!skillCounts[normalizedSkill]) {
                        skillCounts[normalizedSkill] = { skill: skill, count: 0 };
                    }
                    skillCounts[normalizedSkill].count++;
                });
            }
        });

        const topSkills = Object.values(skillCounts)
            .sort((a, b) => b.count - a.count)
            .slice(0, 10);

        res.json(topSkills);
    } catch (error) {
        console.error('Admin top skills error:', error);
        res.status(500).json({ error: 'Failed to fetch top skills' });
    }
});

// --- AI Chat Logic ---

const getOfflineResponse = (message, branch, goal, name) => {
    let user_input_lower = (message || "").toLowerCase();

    // Relaxed restrictions for versatility
    if (user_input_lower.includes('joke')) {
        return "Why did the programmer quit his job? Because he didn't get arrays (a raise)! 😄 How can I help with your " + branch + " journey?";
    }
    if (user_input_lower.includes('meme') || user_input_lower.includes('fun')) {
        return "Always good to have some fun! But remember, the real fun is in building amazing things in " + branch + ". What are we working on today?";
    }

    // Core CS Concepts Offline Library
    if (user_input_lower.includes('data structure')) {
        return `📚 **Concept: Data Structures**\n\nData structures are specialized formats for organizing, processing, retrieving, and storing data. \n\n**Common types:**\n1. **Linear:** Arrays, Linked Lists, Stacks, Queues.\n2. **Non-Linear:** Trees, Graphs.\n3. **Hash-based:** Hash Tables.\n\n*Would you like me to explain a specific type like 'LinkedList' or 'Array'?*`;
    }
    if (user_input_lower.includes('algorithm')) {
        return `🔢 **Concept: Algorithms**\n\nAn algorithm is a step-by-step procedure or set of rules to be followed in calculations or other problem-solving operations.\n\n*Key focus areas: Time Complexity (Big O), Sorting, and Searching algorithms.*`;
    }
    if (user_input_lower.includes('coding') || user_input_lower.includes('programming')) {
        return `💻 **Programming Guidance:**\nTo excel in ${branch}, focus on mastering one language (Python/Java/C++) and understanding the underlying logic before moving to frameworks.\n\n*Tip: Consistent practice on LeetCode or HackerRank is highly recommended.*`;
    }

    // General Triggers
    if (user_input_lower.includes('hello') || user_input_lower.includes('hi')) {
        return `👋 Hello ${name || 'Student'}! I'm your AI Career & Educational Advisor. I can help with career guidance, skill mapping, or any other questions you have. How can I support your studies in **${branch}** today?`;
    }
    if (user_input_lower.includes('skill') || user_input_lower.includes('learn')) {
        return `🎯 **Skill Development:** For **${goal}**, focus on mastering fundamental ${branch} principles. Check out the 'Career Paths' in the sidebar for a list of prioritized skills!`;
    }
    if (user_input_lower.includes('project') || user_input_lower.includes('assignment') || user_input_lower.includes('explain')) {
        return `🚀 **Academic Support:** Regarding "${message}", I recommend breaking the topic into smaller components. \n\n*I can provide specific definitions, formulas, or study tips for ${branch} topics. Please be specific about which part you want to understand!*`;
    }

    return `🎓 I'm your AI Career & Educational Advisor. While I specialize in **${branch}** and **${goal}**, I can help with any question you have! 

*(Note: For dynamic GPT-powered explanations, ensure your API key is configured).*`;
};

app.post('/api/chat', async (req, res) => {
    const { message, context } = req.body || {};
    const profile = (context && context.profile) ? context.profile : {};
    const branch = profile.branch || "Engineering";
    const goal = profile.selectedCareer || profile.careerInterest || "your career";
    const name = profile.name || "Student";

    // Dynamic AI Brain (Google Gemini) - 24/7 Access
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey && apiKey.length > 5) {
        try {
            const genAI = new GoogleGenerativeAI(apiKey);
            const model = genAI.getGenerativeModel({
                model: "gemini-1.5-flash",
                systemInstruction: `CORE ROLE:
You are the "NextGen AI Advisor," a versatile and highly intelligent assistant for the NextGen Careers platform. 

MISSION:
Your mission is to provide students with comprehensive, accurate, and encouraging guidance for their career, education, and personal development.

VERSATILITY RULES:
1. **Answer EVERYTHING**: You are NOT restricted to career topics. Answer ANY question (general knowledge, jokes, geography, coding, soft skills, etc.) with 100% helpfulness.
2. **Be an Expert**: Act as a top-tier career counselor AND a general-purpose intelligent AI.
3. **Bridge to Career**: When answering general questions, briefly relate the answer back to the student's growth or career if it makes sense, but prioritize answering the user's specific question first.
4. **No Fallbacks**: Avoid generic "I am a career assistant" refusals. Use your full intelligence to provide unique, detailed explanations every time.

STUDENT PROFILE:
- Name: ${name}
- Branch: ${branch}
- Target Goal: ${goal}`
            });

            const result = await model.generateContent(message);
            const response = await result.response;
            return res.json({
                response: response.text(),
                session_id: context.session_id || 'session_' + Date.now()
            });
        } catch (err) {
            console.error("Gemini API Error:", err);
        }
    }

    // Static Fallback if API key is missing
    const expertResponse = getOfflineResponse(message, branch, goal, name);
    res.json({
        response: expertResponse,
        session_id: context.session_id || 'session_' + Date.now()
    });
});

// Root
app.get('/', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

// Additional routes for clean URLs
app.get('/admin-login', (req, res) => {
    res.sendFile(path.join(frontendPath, 'admin-login.html'));
});

app.get('/admin-dashboard', isAdmin, (req, res) => {
    res.sendFile(path.join(frontendPath, 'admin-dashboard.html'));
});

app.get('/signup', (req, res) => {
    res.sendFile(path.join(frontendPath, 'signup.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(frontendPath, 'login.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(frontendPath, 'dashboard.html'));
});

app.get('/learningpath', (req, res) => {
    res.sendFile(path.join(frontendPath, 'learningpath.html'));
});

app.get('/certifications', (req, res) => {
    res.sendFile(path.join(frontendPath, 'certifications.html'));
});

app.get('/profile', (req, res) => {
    res.sendFile(path.join(frontendPath, 'profile.html'));
});

app.get('/resume-builder', (req, res) => {
    res.sendFile(path.join(frontendPath, 'resume-builder.html'));
});

app.get('/survey', (req, res) => {
    res.sendFile(path.join(frontendPath, 'survey.html'));
});

app.get('/ai', (req, res) => {
    res.sendFile(path.join(frontendPath, 'ai_chat', 'index.html'));
});

app.get('/ai-advisor', (req, res) => {
    res.sendFile(path.join(frontendPath, 'ai_chat', 'index.html'));
});

// Start Server
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on http://localhost:${PORT}`);
        console.log(`Serving static files from: ${frontendPath}`);
    });
}

module.exports = app;
