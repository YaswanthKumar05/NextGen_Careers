const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const PlacementCompany = require('./models/PlacementCompany');
const Question = require('./models/Question');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/nextgen_careers';

const companies = [
    { name: 'Google', type: 'Product', tier: 'High', category: 'it', branch: ['CSE', 'ECE'], recruitmentPattern: ['Online Test', 'Technical Interview 1', 'Technical Interview 2', 'HR Interview'], packageOffered: 'LPA 30-50', description: 'Search engine and tech giant.' },
    { name: 'Microsoft', type: 'Product', tier: 'High', category: 'it', branch: ['CSE', 'ECE'], recruitmentPattern: ['Online Test', 'Group Discussion', 'Technical Interview', 'HR Interview'], packageOffered: 'LPA 25-45', description: 'Windows and Azure cloud provider.' },
    { name: 'Amazon', type: 'Product', tier: 'High', category: 'it', branch: ['CSE', 'ECE'], recruitmentPattern: ['Online Assessment', 'Technical Interview', 'Bar Raiser Interview', 'HR Interview'], packageOffered: 'LPA 20-40', description: 'E-commerce and cloud services.' },
    { name: 'Meta', type: 'Product', tier: 'High', category: 'it', branch: ['CSE'], recruitmentPattern: ['Screening Test', 'Coding Interview', 'Behavioral Interview'], packageOffered: 'LPA 35-60', description: 'Social media and VR/AR leader.' },
    { name: 'TCS', type: 'Service', tier: 'Medium', category: 'it', branch: ['CSE', 'ECE', 'MECH', 'CIVIL'], recruitmentPattern: ['NQT Test', 'Technical Interview', 'Managerial Interview', 'HR Interview'], packageOffered: 'LPA 3.5-7.5', description: 'India\'s largest IT services company.' },
    { name: 'Infosys', type: 'Service', tier: 'Medium', category: 'it', branch: ['CSE', 'ECE', 'MECH', 'CIVIL'], recruitmentPattern: ['Assessment Test', 'Technical Interview', 'HR Interview'], packageOffered: 'LPA 3.6-8', description: 'Global consulting and IT services.' },
    { name: 'Wipro', type: 'Service', tier: 'Medium', category: 'it', branch: ['CSE', 'ECE', 'MECH', 'CIVIL'], recruitmentPattern: ['Elite NTH Test', 'Technical Interview', 'HR Interview'], packageOffered: 'LPA 3.5-6.5', description: 'IT, consulting and business process services.' },
    { name: 'Accenture', type: 'Service', tier: 'Medium', category: 'it', branch: ['CSE', 'ECE', 'MECH', 'CIVIL'], recruitmentPattern: ['Cognitive Assessment', 'Technical Interview', 'HR Interview'], packageOffered: 'LPA 4.5-9', description: 'Strategy and consulting services.' },
    { name: 'Deloitte', type: 'Consulting', tier: 'Medium', category: 'non-it', branch: ['CSE', 'ECE', 'MECH', 'CIVIL'], recruitmentPattern: ['Aptitude Test', 'Group Discussion', 'Case Study', 'HR Interview'], packageOffered: 'LPA 6-12', description: 'Big Four professional services firm.' },
    { name: 'Cisco', type: 'Product', tier: 'High', category: 'it', branch: ['CSE', 'ECE'], recruitmentPattern: ['Online Test', 'Technical Interview', 'Managerial Interview', 'HR Interview'], packageOffered: 'LPA 15-25', description: 'Networking hardware and cybersecurity.' },
    { name: 'IBM', type: 'Product', tier: 'High', category: 'it', branch: ['CSE', 'ECE', 'MECH', 'CIVIL'], recruitmentPattern: ['Cognitive Ability', 'Technical Interview', 'HR Interview'], packageOffered: 'LPA 7-15', description: 'Computing technology and AI (Watson).' },
    { name: 'Oracle', type: 'Product', tier: 'High', category: 'it', branch: ['CSE'], recruitmentPattern: ['Online Test', 'Technical Interview 1', 'Technical Interview 2', 'HR Interview'], packageOffered: 'LPA 12-22', description: 'Database and cloud software provider.' },
    { name: 'SAP', type: 'Product', tier: 'High', category: 'it', branch: ['CSE'], recruitmentPattern: ['Aptitude & Coding', 'Technical Interview', 'HR Interview'], packageOffered: 'LPA 10-18', description: 'Enterprise resource planning software.' },
    { name: 'Intel', type: 'Semiconductor/SW', tier: 'High', category: 'it', branch: ['CSE', 'ECE'], recruitmentPattern: ['Screening Test', 'Technical Interview', 'Managerial Interview'], packageOffered: 'LPA 15-30', description: 'Processors and semiconductor technology.' },
    { name: 'NVIDIA', type: 'GPU/AI', tier: 'High', category: 'it', branch: ['CSE', 'ECE'], recruitmentPattern: ['Coding Challenge', 'Domain Interview', 'HR Interview'], packageOffered: 'LPA 20-45', description: 'Graphics processing units and AI chips.' },
    { name: 'Samsung', type: 'Semiconductor/SW', tier: 'High', category: 'it', branch: ['CSE', 'ECE'], recruitmentPattern: ['GSAT Test', 'Technical Interview', 'HR Interview'], packageOffered: 'LPA 12-25', description: 'Consumer electronics and semiconductors.' },
    { name: 'HP', type: 'Hardware/Comm', tier: 'Medium', category: 'it', branch: ['CSE', 'ECE', 'MECH', 'CIVIL'], recruitmentPattern: ['Aptitude Test', 'Technical Interview', 'HR Interview'], packageOffered: 'LPA 6-12', description: 'Personal computing and printing.' },
    { name: 'Dell', type: 'Hardware/Comm', tier: 'Medium', category: 'it', branch: ['CSE', 'ECE', 'MECH', 'CIVIL'], recruitmentPattern: ['Assessment Test', 'Technical Interview', 'HR Interview'], packageOffered: 'LPA 6-12', description: 'Computers and tech infrastructure.' },
    { name: 'Qualcomm', type: 'Semiconductor/SW', tier: 'High', category: 'it', branch: ['CSE', 'ECE'], recruitmentPattern: ['Online Test', 'Technical Interview', 'HR Interview'], packageOffered: 'LPA 18-35', description: 'Wireless telecommunications and chips.' },
    { name: 'Tesla', type: 'Automobile', tier: 'High', category: 'it', branch: ['CSE', 'ECE', 'MECH', 'CIVIL'], recruitmentPattern: ['Design Challenge', 'Coding/Technical', 'HR Interview'], packageOffered: 'LPA 25-50', description: 'Electric vehicles and sustainable energy.' }
];

const modules = ['Arithmetic Ability', 'Quantitative Aptitude', 'Technical MCQs', 'Java', 'Python', 'DBMS', 'Logical Reasoning', 'HR Interview'];

const generateQuestions = () => {
    const qs = [];
    companies.forEach(comp => {
        modules.forEach(mod => {
            // Add 1 question per module per company for baseline coverage
            qs.push({
                module: mod,
                company: comp.name,
                category: comp.category,
                difficulty: 'Medium',
                question: `A typical ${mod} question for ${comp.name}.`,
                options: ['Option A', 'Option B', 'Option C', 'Option D'],
                answer: 'Option A',
                explanation: `Explanation for ${mod} at ${comp.name}.`,
                topic: mod,
                tags: [comp.name, mod.toLowerCase()]
            });
        });
    });
    return qs;
};

async function seed() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');

        // Clean existing
        await PlacementCompany.deleteMany({});
        await Question.deleteMany({});
        console.log('Cleared existing data');

        // Insert companies
        await PlacementCompany.insertMany(companies);
        console.log(`Inserted ${companies.length} companies`);

        // Insert questions
        const questions = generateQuestions();
        await Question.insertMany(questions);
        console.log(`Inserted ${questions.length} questions`);

        console.log('Seeding completed successfully');
        process.exit(0);
    } catch (err) {
        console.error('Seeding error:', err);
        process.exit(1);
    }
}

seed();
