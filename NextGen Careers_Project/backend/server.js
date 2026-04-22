require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const session = require('express-session');
const path = require('path');

// Models
const User = require('./models/User');
const StudentProfile = require('./models/StudentProfile');
const Resume = require('./models/Resume');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Session Setup - IMPROVED
app.use(session({
    secret: 'nextgen-careers-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: false, // set to true if using https
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
}));

// Debug Middleware to trace requests
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url} - Session User: ${req.session.userId}`);
    next();
});

// Serve Static Files
// Use absolute path resolution to be safe
const frontendPath = path.resolve(__dirname, '../Frontend');
app.use(express.static(frontendPath));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/nextgen_careers')
    .then(() => console.log('Connected to MongoDB'))
    .catch(err => console.error('MongoDB connection error:', err));

// --- ROUTES ---

// 1. Auth: Signup
app.post('/api/auth/signup', async (req, res) => {
    console.log('Signup Body:', req.body);
    try {
        const { fullName, email, password, academicYear, branch, careerGoal } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).send('User with this email already exists');
        }

        const newUser = new User({
            fullName,
            email,
            password,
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
            res.redirect('/dashboard.html');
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
        const { email, password } = req.body;

        const user = await User.findOne({ email });
        if (!user || user.password !== password) {
            return res.status(401).send('Invalid email or password');
        }

        // Set Session
        req.session.userId = user._id;
        req.session.userName = user.fullName;

        console.log('Login successful for:', email);
        req.session.save((err) => {
            if (err) console.error('Session save error:', err);
            res.redirect('/dashboard.html');
        });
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
        res.redirect('/login.html');
    });
});

// 4. Profile: Save Student Details
app.post('/api/profile/save', async (req, res) => {
    if (!req.session.userId) {
        return res.status(401).redirect('/login.html');
    }

    try {
        const profileData = {
            userId: req.session.userId,
            ...req.body
        };

        // Upsert: Update if exists, otherwise create
        await StudentProfile.findOneAndUpdate(
            { userId: req.session.userId },
            profileData,
            { upsert: true, new: true }
        );

        res.redirect('/dashboard.html');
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

        res.json({
            ...user.toObject(),
            profileDetails: studentProfile ? studentProfile.toObject() : null
        });
    } catch (error) {
        console.error('Error in /api/user/me:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Root
app.get('/', (req, res) => {
    res.sendFile(path.join(frontendPath, 'index.html'));
});

// Additional routes for clean URLs
app.get('/signup', (req, res) => {
    res.sendFile(path.join(frontendPath, 'signup.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(frontendPath, 'login.html'));
});

app.get('/dashboard', (req, res) => {
    res.sendFile(path.join(frontendPath, 'dashboard.html'));
});

app.get('/profile', (req, res) => {
    res.sendFile(path.join(frontendPath, 'profile.html'));
});

app.get('/resume-builder', (req, res) => {
    res.sendFile(path.join(frontendPath, 'resume-builder.html'));
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Serving static files from: ${frontendPath}`);
});
