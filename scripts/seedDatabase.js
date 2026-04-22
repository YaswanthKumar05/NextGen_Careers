#!/usr/bin/env node
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const Question = require('../backend/models/Question');
const PlacementCompany = require('../backend/models/PlacementCompany');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/nextgen_careers';

async function seedDatabase() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('✅ Connected to MongoDB');

        // Clear existing data
        await Question.deleteMany({});
        await PlacementCompany.deleteMany({});
        console.log('🧹 Cleared existing data');

        // Seed Questions
        const questions = [
            // Arithmetic Ability - Google
            {
                module: 'Arithmetic Ability',
                company: 'Google',
                category: 'it',
                difficulty: 'Medium',
                question: 'A train 240 m long passes a pole in 24 seconds. How long will it take to pass a platform 650 m long?',
                options: ['65 sec', '89 sec', '100 sec', '150 sec'],
                answer: '89 sec',
                explanation: 'Speed = 240/24 = 10 m/sec. Total distance to pass platform = 240 + 650 = 890 m. Time = Distance/Speed = 890/10 = 89 sec.',
                tags: ['Speed Distance Time', 'Trains']
            },
            {
                module: 'Arithmetic Ability',
                company: 'Google',
                category: 'it',
                difficulty: 'Easy',
                question: 'A sum of money at simple interest amounts to Rs. 815 in 3 years and to Rs. 854 in 4 years. The sum is:',
                options: ['Rs. 650', 'Rs. 690', 'Rs. 698', 'Rs. 700'],
                answer: 'Rs. 698',
                explanation: 'S.I. for 1 year = Rs. (854 - 815) = Rs. 39. S.I. for 3 years = Rs. (39 x 3) = Rs. 117. Principal = Rs. (815 - 117) = Rs. 698.',
                tags: ['Simple Interest', 'Finance']
            },
            {
                module: 'Arithmetic Ability',
                company: 'Amazon',
                category: 'it',
                difficulty: 'Medium',
                question: 'In a group of 15, 7 can speak Spanish, 8 can speak Italian and 3 can speak neither. How many speak both?',
                options: ['2', '3', '4', '5'],
                answer: '3',
                explanation: 'Total speaking at least one = 15 - 3 = 12. Using formula: n(A∪B) = n(A) + n(B) - n(A∩B). 12 = 7 + 8 - x => x = 3.',
                tags: ['Set Theory', 'Logic']
            },
            {
                module: 'Arithmetic Ability',
                company: 'Microsoft',
                category: 'it',
                difficulty: 'Hard',
                question: 'A sum of money at compound interest amounts to thrice itself in 3 years. In how many years will it be 9 times itself?',
                options: ['6 years', '9 years', '12 years', '5 years'],
                answer: '6 years',
                explanation: 'In 3 years, P becomes 3P. In next 3 years, 3P becomes 3(3P) = 9P. Total time = 3 + 3 = 6 years.',
                tags: ['Compound Interest', 'Finance']
            },
            // Technical MCQs - Google
            {
                module: 'Technical MCQs',
                company: 'Google',
                category: 'it',
                difficulty: 'Medium',
                question: 'What is the output of the following C++ code? int x = 5; cout << ++x << x++;',
                options: ['66', '67', '56', 'Compiler Error'],
                answer: '66',
                explanation: 'Pre-increment (++x) increments x to 6 and returns 6. Post-increment (x++) returns 6 and then increments x to 7. The output is 66.',
                tags: ['Operator Precedence', 'C++']
            },
            {
                module: 'Technical MCQs',
                company: 'Google',
                category: 'it',
                difficulty: 'Medium',
                question: 'Which data structure is best for implementing LIFO (Last In First Out) behavior?',
                options: ['Queue', 'Stack', 'Linked List', 'Tree'],
                answer: 'Stack',
                explanation: 'A Stack follows LIFO principle where the last element inserted is the first one to be removed.',
                tags: ['Data Structures', 'Stack']
            },
            // Java - TCS
            {
                module: 'Java',
                company: 'TCS',
                category: 'it',
                difficulty: 'Easy',
                question: 'Which of these keywords is used to define a package in Java?',
                options: ['pkg', 'Pkg', 'package', 'pack'],
                answer: 'package',
                explanation: 'The \'package\' keyword is used to group related classes in Java.',
                tags: ['Java Basics', 'Packages']
            },
            // DBMS - Infosys
            {
                module: 'DBMS',
                company: 'Infosys',
                category: 'it',
                difficulty: 'Medium',
                question: 'Which of the following is used to uniquely identify a tuple in a relation?',
                options: ['Foreign Key', 'Primary Key', 'Attribute', 'Domain'],
                answer: 'Primary Key',
                explanation: 'A primary key is a field or combination of fields that uniquely identifies each record in a table.',
                tags: ['DBMS', 'Keys']
            },
            // Verbal Ability - Deloitte
            {
                module: 'Verbal Ability',
                company: 'Deloitte',
                category: 'non-it',
                difficulty: 'Easy',
                question: 'Identify the synonym for \'Eloquent\'.',
                options: ['Fluent', 'Silent', 'Dull', 'Confused'],
                answer: 'Fluent',
                explanation: 'Eloquent means having fluent, forceful, and appropriate speech. Fluent is the closest synonym.',
                tags: ['Vocabulary', 'Synonyms']
            },
            // HR Interview - McKinsey
            {
                module: 'HR Interview',
                company: 'McKinsey',
                category: 'non-it',
                difficulty: 'Medium',
                question: 'Why should we hire you?',
                options: [
                    'Because I need a job',
                    'Because I am the smartest',
                    'Aligning your skills with company needs',
                    'I don\'t know'
                ],
                answer: 'Aligning your skills with company needs',
                explanation: 'Focus on your unique value proposition, specific skills that solve company pain points, and your cultural fit.',
                tags: ['HR', 'Soft Skills']
            }
        ];

        const createdQuestions = await Question.insertMany(questions);
        console.log(`✅ Seeded ${createdQuestions.length} questions`);

        // Seed Companies
        const companies = [
            // IT Companies
            {
                name: 'Google',
                type: 'Product',
                tier: 'High',
                category: 'it',
                branch: ['CSE', 'ECE'],
                recruitmentPattern: ['Online Assessment', 'Technical Interview (3-4)', 'Googliness Round'],
                packageOffered: '20-25 LPA',
                ctc: '20-25 LPA',
                description: 'Google is a leader in AI and cloud computing.'
            },
            {
                name: 'Amazon',
                type: 'Product',
                tier: 'High',
                category: 'it',
                branch: ['CSE', 'ECE'],
                recruitmentPattern: ['OA (Coding + SDE Simulation)', 'Technical Round (2-3)', 'Bar Raiser Round'],
                packageOffered: '18-22 LPA',
                ctc: '18-22 LPA',
                description: 'Amazon recruiting for SDE and leadership roles.'
            },
            {
                name: 'Microsoft',
                type: 'Product',
                tier: 'High',
                category: 'it',
                branch: ['CSE', 'ECE'],
                recruitmentPattern: ['Codility Test', 'Technical Round (3)', 'System Design (Senior)'],
                packageOffered: '17-21 LPA',
                ctc: '17-21 LPA',
                description: 'Microsoft looking for talented engineers and architects.'
            },
            {
                name: 'TCS',
                type: 'Service',
                tier: 'Medium',
                category: 'it',
                branch: ['CSE', 'ECE', 'MECH'],
                recruitmentPattern: ['TCS NQT (Aptitude + Coding)', 'Technical Interview', 'HR Round'],
                packageOffered: '3.5-4.5 LPA',
                ctc: '3.5-4.5 LPA',
                description: 'Tata Consultancy Services - Global IT services leader.'
            },
            {
                name: 'Infosys',
                type: 'Service',
                tier: 'Medium',
                category: 'it',
                branch: ['CSE', 'ECE', 'MECH'],
                recruitmentPattern: ['InfyTQ / HackWithInfy', 'Adv. Technical', 'HR Round'],
                packageOffered: '3.5-4.5 LPA',
                ctc: '3.5-4.5 LPA',
                description: 'Infosys - Global IT and consulting services firm.'
            },
            // Non-IT Companies
            {
                name: 'Deloitte',
                type: 'Consulting',
                tier: 'High',
                category: 'non-it',
                branch: ['CSE', 'ECE', 'MECH', 'CIVIL'],
                recruitmentPattern: ['Aptitude + Versant', 'Group Discussion', 'Technical + HR'],
                packageOffered: '12-15 LPA',
                ctc: '12-15 LPA',
                description: 'Deloitte - Leading global consulting firm.'
            },
            {
                name: 'McKinsey',
                type: 'Consulting',
                tier: 'High',
                category: 'non-it',
                branch: ['CSE', 'ECE', 'MECH', 'CIVIL'],
                recruitmentPattern: ['Imbellus Game', 'Case Interviews', 'PEI Interview'],
                packageOffered: '15-20 LPA',
                ctc: '15-20 LPA',
                description: 'McKinsey & Company - Top management consulting firm.'
            },
            // Core Companies
            {
                name: 'Intel',
                type: 'Semiconductor/SW',
                tier: 'High',
                category: 'core',
                branch: ['CSE', 'ECE'],
                recruitmentPattern: ['Coding Test', 'Technical Round', 'Architectural Round'],
                packageOffered: '14-18 LPA',
                ctc: '14-18 LPA',
                description: 'Intel - Leading semiconductor and software company.'
            },
            {
                name: 'Qualcomm',
                type: 'Hardware/Comm',
                tier: 'High',
                category: 'core',
                branch: ['ECE'],
                recruitmentPattern: ['Aptitude + Digital Core', 'Technical (VLSI/Embed)', 'HR'],
                packageOffered: '13-17 LPA',
                ctc: '13-17 LPA',
                description: 'Qualcomm - Wireless technology and semiconductor leader.'
            },
            {
                name: 'Tata Motors',
                type: 'Automobile',
                tier: 'Medium',
                category: 'core',
                branch: ['MECH', 'ECE'],
                recruitmentPattern: ['Tech OA', 'CAD Test', 'In-person Tech'],
                packageOffered: '5-8 LPA',
                ctc: '5-8 LPA',
                description: 'Tata Motors - Automotive manufacturing and engineering.'
            }
        ];

        const createdCompanies = await PlacementCompany.insertMany(companies);
        console.log(`✅ Seeded ${createdCompanies.length} companies`);

        console.log('\n🎉 Database seeding completed successfully!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding failed:', error);
        process.exit(1);
    }
}

seedDatabase();
