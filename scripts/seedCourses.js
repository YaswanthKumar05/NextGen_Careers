const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const Course = require('../backend/models/Course');

dotenv.config({ path: path.join(__dirname, '../.env') });

const courses = [
    // --- CSE / AI & ML ---
    {
        title: 'Deep Learning Specialization (Audit)',
        platform: 'Coursera',
        url: 'https://www.coursera.org/specializations/deep-learning',
        category: 'AI/ML',
        branch: ['CSE'],
        skillLevel: 'Intermediate',
        type: 'Specialization',
        badgeColor: 'blue'
    },
    {
        title: 'CS50\'s AI with Python (Harvard)',
        platform: 'EdX',
        url: 'https://www.edx.org/course/cs50s-introduction-to-artificial-intelligence-with-python',
        category: 'AI/ML',
        branch: ['CSE'],
        skillLevel: 'Beginner',
        type: 'Course',
        badgeColor: 'red'
    },
    {
        title: 'Intro to Machine Learning',
        platform: 'Kaggle',
        url: 'https://www.kaggle.com/learn/intro-to-machine-learning',
        category: 'AI/ML',
        branch: ['CSE'],
        skillLevel: 'Beginner',
        type: 'Free Certificate',
        badgeColor: 'green'
    },
    {
        title: 'Machine Learning Crash Course',
        platform: 'Google',
        url: 'https://developers.google.com/machine-learning/crash-course',
        category: 'AI/ML',
        branch: ['CSE'],
        skillLevel: 'Beginner',
        type: 'Free Training',
        badgeColor: 'red'
    },
    
    // --- CSE / Web Development ---
    {
        title: 'Meta Front-End Developer Professional Certificate',
        platform: 'Coursera',
        url: 'https://www.coursera.org/professional-certificates/meta-front-end-developer',
        category: 'Web Development',
        branch: ['CSE'],
        skillLevel: 'Beginner',
        type: 'Professional Certificate',
        badgeColor: 'blue'
    },
    {
        title: 'Responsive Web Design',
        platform: 'FreeCodeCamp',
        url: 'https://www.freecodecamp.org/learn/responsive-web-design/',
        category: 'Web Development',
        branch: ['CSE'],
        skillLevel: 'Beginner',
        type: 'Free Certification',
        badgeColor: 'orange'
    },
    {
        title: 'Full Stack JavaScript Path',
        platform: 'The Odin Project',
        url: 'https://www.theodinproject.com/',
        category: 'Web Development',
        branch: ['CSE'],
        skillLevel: 'Intermediate',
        type: 'Free Path',
        badgeColor: 'blue'
    },

    // --- ECE / EEE ---
    {
        title: 'Embedded Software and Hardware Architecture',
        platform: 'Coursera',
        url: 'https://www.coursera.org/specializations/embedded-systems',
        category: 'Electronics',
        branch: ['ECE', 'EEE'],
        skillLevel: 'Intermediate',
        type: 'Specialization',
        badgeColor: 'blue'
    },
    {
        title: 'Circuits and Electronics (MIT)',
        platform: 'EdX',
        url: 'https://www.edx.org/course/circuits-and-electronics-1-basic-circuit-analysis',
        category: 'Electronics',
        branch: ['ECE', 'EEE'],
        skillLevel: 'Beginner',
        type: 'Course',
        badgeColor: 'red'
    },

    // --- MECH ---
    {
        title: 'Autodesk Certified Professional: Mechanical Design',
        platform: 'Coursera',
        url: 'https://www.coursera.org/professional-certificates/autodesk-cad-cam-cae-mechanical-engineering',
        category: 'Mechanical',
        branch: ['MECH'],
        skillLevel: 'Intermediate',
        type: 'Professional Certificate',
        badgeColor: 'blue'
    },
    {
        title: 'Robotics (Columbia)',
        platform: 'EdX',
        url: 'https://www.edx.org/professional-certificate/columbiax-robotics',
        category: 'Robotics',
        branch: ['MECH', 'CSE'],
        skillLevel: 'Intermediate',
        type: 'Professional Certificate',
        badgeColor: 'red'
    }
];

async function seed() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');
        
        await Course.deleteMany({});
        console.log('Cleared existing courses');
        
        await Course.insertMany(courses);
        console.log(`Successfully seeded ${courses.length} courses`);
        
        process.exit(0);
    } catch (error) {
        console.error('Seed error:', error);
        process.exit(1);
    }
}

seed();
