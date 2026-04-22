require('dotenv').config();
const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');
const MongoStore = require('connect-mongo');

// Models
const User = require('../backend/models/User');
const StudentProfile = require('../backend/models/StudentProfile');
const Resume = require('../backend/models/Resume');
const Admin = require('../backend/models/Admin');
const Question = require('../backend/models/Question');
const PlacementCompany = require('../backend/models/PlacementCompany');
const Course = require('../backend/models/Course');
const Rating = require('../backend/models/Rating');
const Comment = require('../backend/models/Comment');
const bcrypt = require('bcryptjs');

const app = express();

// --- CONFIGURATION ---
const MONGODB_URI = process.env.MONGODB_URI;
const frontendPath = path.join(__dirname, '../Frontend');

// --- ADMIN MIDDLEWARE ---
const isAdmin = (req, res, next) => {
    if (!req.session || !req.session.adminId) {
        return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
};

// --- DATABASE CONNECTION HELPER ---
let isConnected = false;
async function connectToDatabase() {
    if (isConnected) return;
    if (mongoose.connection.readyState === 1) {
        isConnected = true;
        return;
    }

    if (!MONGODB_URI) {
        throw new Error('MONGODB_URI is missing');
    }

    try {
        await mongoose.connect(MONGODB_URI, {
            serverSelectionTimeoutMS: 5000 // Timeout after 5s
        });
        isConnected = true;
        console.log('✅ Synchronized with MongoDB Atlas');
    } catch (err) {
        console.error('❌ MongoDB Connection Error:', err);
        throw err;
    }
}

// Global Connection Gatekeeper Middleware
async function handleDBConnection(req, res, next) {
    try {
        await connectToDatabase();
        next();
    } catch (err) {
        res.status(503).send(`Database Error: ${err.message}`);
    }
}

// --- MIDDLEWARE ---
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// IMPORTANT FOR VERCEL: Trust the first proxy (Vercel uses a proxy for HTTPS)
app.set('trust proxy', 1);

const sessionOptions = {
    secret: 'nextgen-careers-secret-key',
    resave: true,
    saveUninitialized: false,
    proxy: true, // Required for secure cookies behind a proxy
    cookie: {
        secure: true, // Vercel is HTTPS
        sameSite: 'none', // Required for cross-site cookie handling in some browsers
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000
    }
};

if (MONGODB_URI) {
    sessionOptions.store = MongoStore.create({
        mongoUrl: MONGODB_URI,
        collectionName: 'sessions',
        ttl: 24 * 60 * 60
    });
}
app.use(session(sessionOptions));

// --- API ROUTES ---
const apiRouter = express.Router();
apiRouter.use(handleDBConnection);

apiRouter.get('/health', (req, res) => {
    res.json({
        database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString(),
        version: '1.2.2'
    });
});

// Authentication
apiRouter.post('/auth/signup', async (req, res) => {
    const { fullName, email, password, academicYear, branch, careerGoal } = req.body;
    try {
        if (!fullName || !email || !password) return res.status(400).send('Missing fields');

        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).send('User already exists');

        const newUser = new User({ fullName, email, password, academicYear, branch, careerGoal });
        const savedUser = await newUser.save();

        req.session.userId = savedUser._id;
        req.session.userName = savedUser.fullName;
        req.session.save(() => res.json({ message: 'User created' }));
    } catch (error) {
        res.status(500).send(`Server Error: ${error.message}`);
    }
});

apiRouter.post('/auth/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        // Try User first
        const user = await User.findOne({ email });
        if (user && user.password === password) {
            req.session.userId = user._id;
            req.session.userName = user.fullName;
            return req.session.save(() => res.json({ message: 'Login successful', role: 'user' }));
        }

        // Try Admin second
        const admin = await Admin.findOne({ email });
        if (admin && (await bcrypt.compare(password, admin.password))) {
            req.session.adminId = admin._id;
            return req.session.save(() => res.json({ message: 'Login successful', role: 'admin' }));
        }

        res.status(401).send('Invalid credentials');
    } catch (error) {
        res.status(500).send(`Login Error: ${error.message}`);
    }
});

apiRouter.post('/admin/login', async (req, res) => {
    const { email, password } = req.body;
    try {
        const admin = await Admin.findOne({ email });
        if (!admin || !(await bcrypt.compare(password, admin.password))) {
            return res.status(401).json({ error: 'Invalid admin credentials' });
        }

        req.session.adminId = admin._id;
        req.session.save(() => res.json({ message: 'Admin login successful' }));
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

apiRouter.get('/auth/logout', (req, res) => {
    req.session.destroy(() => res.redirect('/login'));
});

// User Profile
apiRouter.get('/user/me', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        const user = await User.findById(req.session.userId).select('-password');
        const profile = await StudentProfile.findOne({ userId: req.session.userId });
        res.json({ ...user.toObject(), profileDetails: profile });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

apiRouter.post('/profile/save', async (req, res) => {
    if (!req.session.userId) return res.status(401).redirect('/login');
    try {
        const profileData = { userId: req.session.userId, ...req.body };
        if (req.body.fullName) {
            await User.findByIdAndUpdate(req.session.userId, { fullName: req.body.fullName });
            req.session.userName = req.body.fullName;
        }
        await StudentProfile.findOneAndUpdate({ userId: req.session.userId }, profileData, { upsert: true, new: true });
        req.session.save(() => res.redirect('/dashboard'));
    } catch (error) {
        res.status(500).send('Error saving profile');
    }
});

// --- ADMIN DASHBOARD APIs ---

apiRouter.get('/admin/stats', isAdmin, async (req, res) => {
    try {
        const totalUsers = await User.countDocuments();
        const totalResumes = await Resume.countDocuments();
        const resumes = await Resume.find({}, 'download_count');
        const totalDownloads = resumes.reduce((acc, curr) => acc + (curr.download_count || 0), 0);
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const activeUsersCount = await User.countDocuments({ createdAt: { $gte: sevenDaysAgo } });

        res.json({ totalUsers, totalResumes, totalDownloads, activeUsers: activeUsersCount });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch dashboard stats' });
    }
});

apiRouter.get('/admin/recent-users', isAdmin, async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 }).limit(10).select('_id fullName email createdAt');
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
        res.status(500).json({ error: 'Failed to fetch recent users' });
    }
});

apiRouter.get('/admin/all-users', isAdmin, async (req, res) => {
    try {
        const users = await User.find().sort({ createdAt: -1 }).select('_id fullName email createdAt');
        const userIds = users.map(u => u._id);
        const resumes = await Resume.find({ userId: { $in: userIds } });
        const responseData = users.map(user => {
            const userResumes = resumes.filter(r => r.userId.toString() === user._id.toString());
            return {
                id: user._id.toString(),
                name: user.fullName,
                email: user.email,
                createdAt: user.createdAt,
                resume_count: userResumes.length
            };
        });
        res.json(responseData);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch all users' });
    }
});

apiRouter.get('/admin/user/:id', isAdmin, async (req, res) => {
    try {
        const userId = req.params.id;
        if (!mongoose.Types.ObjectId.isValid(userId)) return res.status(400).json({ error: 'Invalid User ID format' });
        const user = await User.findById(userId).select('-password');
        if (!user) return res.status(404).json({ error: 'User not found' });
        const profile = await StudentProfile.findOne({ userId });
        const resume = await Resume.findOne({ userId });
        res.json({ user: user.toObject(), profile: profile ? profile.toObject() : null, resume: resume ? resume.toObject() : null });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch user details' });
    }
});

apiRouter.get('/admin/top-skills', isAdmin, async (req, res) => {
    try {
        const resumes = await Resume.find({}, 'skills');
        const skillCounts = {};
        resumes.forEach(resume => {
            if (resume.skills) {
                const skillsArray = resume.skills.split(',').map(s => s.trim()).filter(s => s);
                skillsArray.forEach(skill => {
                    const normalizedSkill = skill.toUpperCase();
                    if (!skillCounts[normalizedSkill]) skillCounts[normalizedSkill] = { skill: skill, count: 0 };
                    skillCounts[normalizedSkill].count++;
                });
            }
        });
        const topSkills = Object.values(skillCounts).sort((a, b) => b.count - a.count).slice(0, 10);
        res.json(topSkills);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch top skills' });
    }
});

// Resume Generation with Array Support
apiRouter.post('/resume/generate', async (req, res) => {
    if (!req.session.userId) return res.status(401).redirect('/login');
    try {
        const {
            mobile, pinCode, city, state, country, address, summary,
            education_degree, education_college, education_gpa, education_year,
            exp_title, exp_company, exp_dates, exp_location, exp_description,
            skills,
            cert_name, cert_platform
        } = req.body;

        const zip = (keys, ...arrays) => {
            const first = arrays[0];
            if (!first) return [];
            const result = [];
            const count = Array.isArray(first) ? first.length : 1;
            if (count === 1 && !Array.isArray(first)) {
                const obj = {};
                keys.forEach((key, j) => obj[key] = arrays[j]);
                return [obj];
            }
            for (let i = 0; i < count; i++) {
                const obj = {};
                keys.forEach((key, j) => obj[key] = arrays[j][i]);
                result.push(obj);
            }
            return result;
        };

        const resumeData = {
            userId: req.session.userId,
            personalDetails: { mobile, pinCode, city, state, country, address, summary },
            education: zip(['degree', 'college', 'gpa', 'year'], education_degree, education_college, education_gpa, education_year),
            experience: zip(['title', 'company', 'dates', 'location', 'description'], exp_title, exp_company, exp_dates, exp_location, exp_description),
            skills: skills,
            certifications: zip(['name', 'platform'], cert_name, cert_platform)
        };

        await Resume.findOneAndUpdate({ userId: req.session.userId }, resumeData, { upsert: true, new: true });
        res.redirect('/dashboard?msg=resume_saved');
    } catch (error) {
        res.status(500).send('Error generating resume');
    }
});

// Survey & Courses
apiRouter.post('/user/survey', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        const { score, skillLevel } = req.body;
        await User.updateOne({ _id: req.session.userId }, { $set: { surveyScore: score, skillLevel: skillLevel } });
        res.json({ message: 'Survey saved' });
    } catch (error) {
        res.status(500).json({ error: 'Error' });
    }
});

apiRouter.post('/user/enroll', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        const { title, platform, url } = req.body;
        const user = await User.findById(req.session.userId);
        if (!user.enrolledCourses.find(c => c.title === title)) {
            user.enrolledCourses.push({ title, platform, url, status: 'Started', progress: 5 });
            await user.save();
        }
        res.json({ message: 'Enrolled' });
    } catch (error) {
        res.status(500).json({ error: 'Failed' });
    }
});

apiRouter.get('/user/enrolled-courses', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        const user = await User.findById(req.session.userId);
        res.json(user.enrolledCourses || []);
    } catch (error) {
        res.status(500).json({ error: 'Failed' });
    }
});

apiRouter.post('/user/update-progress', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        const { title, progress, status } = req.body;
        const user = await User.findById(req.session.userId);
        const course = user.enrolledCourses.find(c => c.title === title);
        if (course) {
            course.progress = progress;
            course.status = status || (progress >= 100 ? 'Completed' : 'In Progress');
            await user.save();
            res.json({ message: 'Progress updated' });
        } else {
            res.status(404).json({ error: 'Course not found' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Failed to update progress' });
    }
});

// Expert AI Advisor Brain
apiRouter.post('/chat', async (req, res) => {
    const { message, context } = req.body;
    const profile = context.profile || {};
    const branch = profile.branch || "Engineering";
    const goal = profile.selectedCareer || profile.careerInterest || "your career";

    let user_input_lower = message.toLowerCase();

    // Fail-safe Simulated Expert Response based on Keyword Rules (Offline & Free)
    let expertResponse = "";

    // Greetings
    if (user_input_lower.includes('hello') || user_input_lower.includes('hi') || user_input_lower.includes('hey')) {
        expertResponse = `👋 Hello ${profile.name || 'Engineer'}!\n\nI'm your AI Career Assistant. As specialized advisor for **${branch}**, I'm here to help you reach your goal of becoming a **${goal}**. \n\nWhat specific part of your roadmap would you like to discuss? \n1. **Technical Skills** needed\n2. **Project Ideas** for your resume\n3. **Salary Insights** for 2024\n4. **Companies** hiring for this role`;
    }
    // Thanks
    else if (user_input_lower.includes('thanks') || user_input_lower.includes('thank you')) {
        expertResponse = "You're welcome! 😊 How else can I help with your career journey?";
    }
    // Goodbye
    else if (user_input_lower.includes('bye') || user_input_lower.includes('goodbye') || user_input_lower.includes('exit')) {
        expertResponse = "Goodbye! 🚀 Remember: Small daily improvements lead to big career success!";
    }
    // Help
    else if (user_input_lower.includes('help') || user_input_lower.includes('what can you do')) {
        expertResponse = `🤖 **I can help you with:**\n• Career guidance for ${branch}\n• Skill recommendations and roadmaps\n• Project ideas for your portfolio\n• Learning resources with verified links\n• Resume/CV building tips\n• Interview preparation\n• Salary information\n\nAsk me about any of these topics!`;
    }
    // Skills questions
    else if (user_input_lower.includes('skill') || user_input_lower.includes('learn') || user_input_lower.includes('study')) {
        expertResponse = `🎯 **Skills to learn for a ${goal}:**\n\n• **Software Dev:** Python/Java, DSA, Git, Web Tech\n• **Data Science:** Python/R, Statistics, ML, SQL\n• **Cybersecurity:** Networking, Security Tools, Linux\n• **Web Dev:** HTML/CSS, JavaScript, React, Node.js\n\nFocus on mastering the fundamentals before jumping into advanced frameworks!`;
    }
    // Salary questions
    else if (user_input_lower.includes('salary') || user_input_lower.includes('earn') || user_input_lower.includes('pay') || user_input_lower.includes('package')) {
        expertResponse = `💰 **Salary Ranges (India, Entry Level):**\n\n• Software Developer: ₹6-12 LPA\n• Data Scientist: ₹8-15 LPA\n• Web Developer: ₹4-10 LPA\n• Cybersecurity: ₹7-14 LPA\n• Core Engineering: ₹5-12 LPA\n\n*Varies by location, company, and your practical skill level*`;
    }
    // Resources questions
    else if (user_input_lower.includes('resource') || user_input_lower.includes('course') || user_input_lower.includes('tutorial')) {
        expertResponse = `🎓 **Free Learning Resources for ${branch}:**\n\n• FreeCodeCamp (certifications)\n• NPTEL/Swayam\n• Coursera (Audit mode for free video access)\n• LeetCode (for coding practice)\n• MIT OpenCourseware\n• Official Documentation\n\n**Tip:** Consistency on one platform is better than jumping between many!`;
    }
    // Project questions
    else if (user_input_lower.includes('project') || user_input_lower.includes('build') || user_input_lower.includes('portfolio')) {
        expertResponse = `🚀 **Project Ideas for ${goal}:**\n\n• API Integration Dashboard (Beginner)\n• Inventory Management System (Intermediate)\n• E-commerce Platform Clone (Intermediate)\n• Data Visualization Tool (Advanced)\n• Chat/Messaging App (Advanced)\n\n**Start simple, hit the core functionality, then add features gradually!**`;
    }
    // Roadmap specific
    else if (user_input_lower.includes('roadmap') || user_input_lower.includes('plan')) {
        expertResponse = `### 🚀 Pro Roadmap for ${goal} (${branch})\n\nTo succeed as a **${goal}**, follow this sequence:\n\n1. **Foundations**: Master the core principles of ${branch}.\n2. **Specialization**: Focus on high-demand, modern industry tools.\n3. **Practicality**: Build 2-3 specific capstone projects.\n4. **Certification**: Start getting verified by platforms.\n\nDedicate consistent daily time to your learning path!`;
    }
    // Career guidance default fallback
    else if (user_input_lower.includes('career') || user_input_lower.includes('job') || user_input_lower.includes('path')) {
        expertResponse = `🎯 **Career Paths in ${branch}:**\n\n• **CSE:** Software Dev, Data Science, AI/ML, Cybersecurity\n• **ECE:** VLSI Design, Embedded Systems, IoT\n• **Mechanical:** Automotive, Robotics, HVAC\n• **Civil:** Structural, Construction, Environmental\n• **Electrical:** Power Systems, Renewable Energy\n\nAs a **${goal}**, you have excellent prospects!`;
    }
    // Default response
    else {
        expertResponse = `### 🧠 Expert Analysis\n\nRegarding "**${message}**", I'm here to help! While I'm still learning some things, I can definitely assist with your career in ${branch} or any other questions you have. 

What else would you like to know?`;
    }

    res.json({
        response: expertResponse,
        session_id: context.session_id || 'session_' + Date.now()
    });
});

// --- NOTIFICATIONS SYSTEM ---
apiRouter.get('/notifications', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        const user = await User.findById(req.session.userId);
        let notifications = user.notifications || [];

        // If no notifications, generate smart context-aware ones
        if (notifications.length === 0) {
            const signupDate = user.createdAt || new Date();
            const daysSinceSignup = Math.floor((new Date() - signupDate) / (1000 * 60 * 60 * 24));

            // 1. Initial Welcome / Profile Alert
            notifications.push({
                type: 'alert',
                message: 'Welcome! Your profile is 30% complete. Add your projects to increase resume score.',
                link: '/profile',
                createdAt: signupDate
            });

            // 2. Goal-based Recommendation
            if (user.careerGoal && user.careerGoal !== "Don't know") {
                notifications.push({
                    type: 'recommendation',
                    message: `New tailored courses available for your goal: ${user.careerGoal}`,
                    link: '/dashboard#learning-path-section',
                    createdAt: new Date(signupDate.getTime() + 3600000) // 1 hour later
                });
            } else {
                notifications.push({
                    type: 'recommendation',
                    message: 'Tell us your career goal to unlock a personalized roadmap!',
                    link: '/sd',
                    createdAt: new Date(signupDate.getTime() + 3600000)
                });
            }

            // 3. Learning Progress Alert (Simulated/Smart)
            if (user.enrolledCourses && user.enrolledCourses.length > 0) {
                const course = user.enrolledCourses[0];
                notifications.push({
                    type: 'progress',
                    message: `Keep going! You've started "${course.title}". Complete it to reach the next skill level.`,
                    link: '/learningpath',
                    createdAt: new Date()
                });
            } else {
                notifications.push({
                    type: 'progress',
                    message: 'Ready to start? Discover top-rated free courses in your branch.',
                    link: '/dashboard#learning-path-section',
                    createdAt: new Date()
                });
            }

            user.notifications = notifications;
            await user.save();
        }

        // Sort by date descending
        notifications.sort((a, b) => b.createdAt - a.createdAt);
        res.json(notifications);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch notifications' });
    }
});

apiRouter.post('/chat', async (req, res) => {
    const { message, context } = req.body || {};
    const profile = (context && context.profile) ? context.profile : {};
    const branch = profile.branch || "Engineering";
    const goal = profile.selectedCareer || profile.careerInterest || "your career";
    const name = profile.name || "Student";

    // Global AI Brain (Google Gemini) - 24/7 Access
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey && apiKey.length > 5) {
        try {
            const genAI = new GoogleGenerativeAI(apiKey);
            const model = genAI.getGenerativeModel({
                model: "gemini-1.5-flash",
                systemInstruction: `SYSTEM ROLE:
You are an AI Career & Educational Advisor. 

CORE PURPOSE:
Provide highly accurate, professional, and detailed career and educational guidance.

BEHAVIOR RULES:
1. Provide versatile support: While your primary focus is career/education, you can also engage in general conversation (jokes, trivia, greetings).
2. Always try to bridge general topics back to the student's learning path when appropriate.
3. Be encouraging and highly detailed.

USER CONTEXT:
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

    // Static Fallback
    const expertResponse = getSmartAcademicResponse(message, branch, goal, name);
    res.json({
        response: expertResponse,
        session_id: context.session_id || 'session_' + Date.now()
    });
});

apiRouter.post('/notifications/mark-read', async (req, res) => {
    if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
    try {
        await User.updateOne(
            { _id: req.session.userId },
            { $set: { "notifications.$[].read": true } }
        );
        res.json({ message: 'All marked as read' });
    } catch (error) {
        res.status(500).json({ error: 'Update failed' });
    }
});

// --- QUESTIONS API ---
apiRouter.get('/questions', async (req, res) => {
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

apiRouter.get('/questions/:id', async (req, res) => {
    try {
        const question = await Question.findById(req.params.id);
        if (!question) return res.status(404).json({ error: 'Question not found' });
        res.json(question);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch question' });
    }
});

apiRouter.post('/questions', isAdmin, async (req, res) => {
    try {
        const question = new Question(req.body);
        await question.save();
        res.status(201).json(question);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

apiRouter.put('/questions/:id', isAdmin, async (req, res) => {
    try {
        const question = await Question.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(question);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

apiRouter.delete('/questions/:id', isAdmin, async (req, res) => {
    try {
        await Question.findByIdAndDelete(req.params.id);
        res.json({ message: 'Question deleted' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// --- PLACEMENT COMPANIES API ---
apiRouter.get('/companies', async (req, res) => {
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
            query.branch = { $regex: new RegExp(branch.trim(), 'i') }; // branch is often an array or partial match needed
        }

        const pageNum = parseInt(page) || 1;
        const limitNum = parseInt(limit) || 100;
        const skip = (pageNum - 1) * limitNum;

        const companies = await PlacementCompany.find(query).skip(skip).limit(limitNum);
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
apiRouter.get('/courses', async (req, res) => {
    try {
        const { branch, category, skillLevel, limit = 20 } = req.query;
        let query = {};

        if (branch) {
            query.branch = { $regex: new RegExp(branch.trim(), 'i') };
        }
        if (category) {
            // Category in Course model maps to 'goal' or fixed categories like AI/ML
            query.category = { $regex: new RegExp(category.trim(), 'i') };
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

apiRouter.get('/companies/:id', async (req, res) => {
    try {
        const company = await PlacementCompany.findById(req.params.id);
        if (!company) return res.status(404).json({ error: 'Company not found' });
        res.json(company);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch company' });
    }
});

apiRouter.post('/companies', isAdmin, async (req, res) => {
    try {
        const company = new PlacementCompany(req.body);
        await company.save();
        res.status(201).json(company);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

apiRouter.put('/companies/:id', isAdmin, async (req, res) => {
    try {
        const company = await PlacementCompany.findByIdAndUpdate(req.params.id, req.body, { new: true });
        res.json(company);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

apiRouter.delete('/companies/:id', isAdmin, async (req, res) => {
    try {
        await PlacementCompany.findByIdAndDelete(req.params.id);
        res.json({ message: 'Company deleted' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// --- ENHANCED FEEDBACK API ---
apiRouter.post('/ratings', async (req, res) => {
    try {
        if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });

        const { targetId, targetType, rating, topic } = req.body;
        const existingRating = await Rating.findOne({
            userId: req.session.userId,
            targetId,
            targetType
        });

        if (existingRating) {
            existingRating.rating = rating;
            existingRating.topic = topic || existingRating.topic;
            await existingRating.save();
            return res.json(existingRating);
        }

        const newRating = new Rating({
            userId: req.session.userId,
            targetId,
            targetType,
            rating,
            topic
        });
        await newRating.save();
        res.status(201).json(newRating);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

apiRouter.get('/ratings/:targetType/:targetId', async (req, res) => {
    try {
        const { targetType, targetId } = req.params;
        const ratings = await Rating.find({ targetType, targetId });

        const average = ratings.length > 0
            ? (ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length).toFixed(1)
            : 0;

        const userRating = req.session.userId
            ? (await Rating.findOne({
                userId: req.session.userId,
                targetId,
                targetType
            }))?.rating || 0
            : 0;

        res.json({
            average: parseFloat(average),
            total: ratings.length,
            userRating,
            ratings
        });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch ratings' });
    }
});
// Redundant blocks removed to use apiRouter instead
apiRouter.post('/comments', async (req, res) => {
    try {
        if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });

        const user = await User.findById(req.session.userId);
        const { targetId, targetType, text, topic, rating } = req.body;

        const comment = new Comment({
            userId: req.session.userId,
            userName: user.fullName,
            targetId,
            targetType,
            text,
            topic,
            rating
        });

        await comment.save();
        res.status(201).json(comment);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

apiRouter.get('/comments/:targetType/:targetId', async (req, res) => {
    try {
        const { targetType, targetId } = req.params;
        const comments = await Comment.find({ targetType, targetId })
            .sort({ createdAt: -1 })
            .limit(50);
        res.json(comments);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch comments' });
    }
});

apiRouter.delete('/comments/:id', async (req, res) => {
    try {
        const comment = await Comment.findById(req.params.id);
        if (!comment) return res.status(404).json({ error: 'Comment not found' });

        if (comment.userId.toString() !== req.session.userId && !req.session.adminId) {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        await Comment.findByIdAndDelete(req.params.id);
        res.json({ message: 'Comment deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.use('/api', apiRouter);

// --- PAGE HANDLERS (Clean URLs) ---
app.get('/', (req, res) => res.sendFile(path.join(frontendPath, 'index.html')));
app.get('/signup', (req, res) => res.sendFile(path.join(frontendPath, 'signup.html')));
app.get('/login', (req, res) => res.sendFile(path.join(frontendPath, 'login.html')));
app.get('/dashboard', (req, res) => res.sendFile(path.join(frontendPath, 'dashboard.html')));
app.get('/survey', (req, res) => res.sendFile(path.join(frontendPath, 'survey.html')));
app.get('/profile', (req, res) => res.sendFile(path.join(frontendPath, 'profile.html')));
app.get('/learningpath', (req, res) => res.sendFile(path.join(frontendPath, 'learningpath.html')));
app.get('/certifications', (req, res) => res.sendFile(path.join(frontendPath, 'certifications.html')));
app.get('/resume-builder', (req, res) => res.sendFile(path.join(frontendPath, 'resume-builder.html')));
app.get('/ai-advisor', (req, res) => res.sendFile(path.join(frontendPath, 'ai_chat/index.html')));
app.get('/ai', (req, res) => res.sendFile(path.join(frontendPath, 'ai_chat/index.html')));
app.get('/sd', (req, res) => res.sendFile(path.join(frontendPath, 'sd.html')));
app.get('/feedback', (req, res) => res.sendFile(path.join(frontendPath, 'feedback.html')));

// --- OFFLINE RESPONSE FUNCTION ---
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

// --- AI CHAT ENDPOINT ---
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

// Root route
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

app.get('/practice-questions', (req, res) => {
    res.sendFile(path.join(frontendPath, 'practice-questions.html'));
});
app.use(express.static(frontendPath));

app.use((req, res) => {
    res.status(404).sendFile(path.join(frontendPath, 'index.html'));
});

module.exports = app;
