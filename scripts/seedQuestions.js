const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const Question = require('../backend/models/Question');
const PlacementCompany = require('../backend/models/PlacementCompany');

dotenv.config({ path: path.join(__dirname, '../.env') });

const questions = [];

// Helper to add questions for all companies with slight variation or specific tagging
function addModuleQuestions(moduleName, questionBank, companies) {
    companies.forEach(comp => {
        questionBank.forEach((q, index) => {
            questions.push({
                module: moduleName,
                company: comp,
                category: 'it',
                difficulty: q.difficulty || 'Medium',
                question: `[${comp}] ${q.question}`,
                options: q.options,
                answer: q.answer,
                explanation: q.explanation
            });
        });
    });
    
    // Add same to "Global"
    questionBank.forEach(q => {
        questions.push({
            module: moduleName,
            company: 'Global',
            category: 'it',
            difficulty: q.difficulty || 'Medium',
            question: `[Universal] ${q.question}`,
            options: q.options,
            answer: q.answer,
            explanation: q.explanation
        });
    });
}

const arithmeticQuestions = [
    {
        question: 'If 20% of a number is 120, what is 120% of that number?',
        options: ['480', '720', '360', '600'],
        answer: '720',
        explanation: '20% of x = 120 => x = 600. 120% of 600 = 720.'
    },
    {
        question: 'A train 240 m long passes a pole in 24 seconds. How long will it take to pass a platform 650 m long?',
        options: ['89s', '100s', '150s', '200s'],
        answer: '89s',
        explanation: 'Speed = 240/24 = 10 m/s. Total distance = 240 + 650 = 890m. Time = 890/10 = 89s.'
    },
    {
        question: 'The average of first five multiples of 3 is:',
        options: ['3', '9', '12', '15'],
        answer: '9',
        explanation: 'Sum = 3+6+9+12+15 = 45. Average = 45/5 = 9.'
    },
    {
        question: 'Find the odd man out: 3, 5, 11, 14, 17, 21',
        options: ['14', '17', '21', '11'],
        answer: '14',
        explanation: '14 is the only even number in the list.'
    },
    {
        question: 'A sum of money at simple interest amounts to Rs. 815 in 3 years and to Rs. 854 in 4 years. The sum is:',
        options: ['Rs. 650', 'Rs. 690', 'Rs. 698', 'Rs. 700'],
        answer: 'Rs. 698',
        explanation: 'Interest for 1 year = 854 - 815 = 39. Interest for 3 years = 39 * 3 = 117. Principle = 815 - 117 = 698.'
    }
];

const diQuestions = [
    {
        question: 'If the total sales of a company in 2021 was 50,000 units and it grew by 20% in 2022, what was the growth in units?',
        options: ['5,000', '10,000', '12,000', '15,000'],
        answer: '10,000',
        explanation: '20% of 50,000 = 10,000.'
    },
    {
        question: 'In a class of 60 students, 40% passed in Math only and 20% passed in Science only. If 10% failed in both, how many passed in both?',
        options: ['18', '20', '25', '30'],
        answer: '18',
        explanation: 'Total students = 60. Math only = 24. Science only = 12. Fail both = 6. Total fixed = 24+12+6 = 42. Pass both = 60 - 42 = 18.'
    }
];

const javaQuestions = [
    {
        question: 'What is the default value of an Object variable in Java?',
        options: ['undefined', 'null', '0', 'default'],
        answer: 'null',
        explanation: 'In Java, any object reference variable that is not explicitly initialized defaults to null.'
    },
    {
        question: 'Which keyword is used to prevent a class from being inherited?',
        options: ['static', 'final', 'private', 'abstract'],
        answer: 'final',
        explanation: 'A final class cannot be subclassed.'
    },
    {
        question: 'What is the size of int in Java?',
        options: ['16-bit', '32-bit', '64-bit', 'Depends on OS'],
        answer: '32-bit',
        explanation: 'An int is always 32 bits (4 bytes) in Java, regardless of the platform.'
    }
];

const pythonQuestions = [
    {
        question: 'Which of the following is used for comments in Python?',
        options: ['//', '#', '/*', '<!--'],
        answer: '#',
        explanation: '# is used for single-line comments.'
    },
    {
        question: 'What is the output of print(2**3)?',
        options: ['6', '8', '9', 'Error'],
        answer: '8',
        explanation: '** is the exponentiation operator.'
    }
];

const dbmsQuestions = [
    {
        question: 'What does SQL stand for?',
        options: ['Standard Query Language', 'Structured Query Language', 'Sequential Query Language', 'Simple Query Language'],
        answer: 'Structured Query Language',
        explanation: 'SQL stands for Structured Query Language.'
    },
    {
        question: 'Which key uniquely identifies a record in a table?',
        options: ['Foreign Key', 'Primary Key', 'Candidate Key', 'Super Key'],
        answer: 'Primary Key',
        explanation: 'A Primary Key uniquely identifies each row in a table.'
    }
];

const hrQuestions = [
    {
        question: 'How do you handle conflict in a team setting?',
        options: ['Ignore it', 'Escalate to manager', 'Communicate and find common ground', 'Leave the team'],
        answer: 'Communicate and find common ground',
        explanation: 'HR looks for emotional intelligence and conflict resolution skills.'
    },
    {
        question: 'Where do you see yourself in 5 years?',
        options: ['On vacation', 'In a leadership role', 'In another company', 'Don\'t know'],
        answer: 'In a leadership role',
        explanation: 'This question tests your long-term planning and loyalty to the career path.'
    }
];

const technicalInterviewQuestions = [
    {
        question: 'Explain the difference between a Process and a Thread.',
        options: ['Same thing', 'Thread is inside a process', 'Process is inside a thread', 'No difference'],
        answer: 'Thread is inside a process',
        explanation: 'A process is an execution of a program, while a thread is a unit of execution within a process.'
    }
];

const genericQuestions = [
    {
        question: `Fundamental practice question.`,
        options: ['Option A', 'Option B', 'Option C', 'Target Concept'],
        answer: 'Target Concept',
        explanation: `Basic principles are essential for placement.`
    },
    {
        question: `Scenario based question.`,
        options: ['Scenario 1', 'Scenario 2', 'Scenario 3', 'Optimal Solution'],
        answer: 'Optimal Solution',
        explanation: 'HR and Technical rounds often use scenarios.'
    }
];

async function seed() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');
        
        // Fetch all companies from database
        const dbCompanies = await PlacementCompany.distinct('name');
        console.log(`Found ${dbCompanies.length} companies in database: ${dbCompanies.join(', ')}`);
        
        // Ensure some defaults just in case
        const targetCompanies = Array.from(new Set([...dbCompanies, 'Google', 'TCS', 'Amazon', 'Accenture', 'Infosys', 'Microsoft', 'Adobe', 'Wipro']));
        
        await Question.deleteMany({});
        console.log('Deleted existing questions...');
        
        // Add specific module questions
        addModuleQuestions('Arithmetic Ability', arithmeticQuestions, targetCompanies);
        addModuleQuestions('Data Interpretation', diQuestions, targetCompanies);
        addModuleQuestions('Java', javaQuestions, targetCompanies);
        addModuleQuestions('Python', pythonQuestions, targetCompanies);
        addModuleQuestions('DBMS', dbmsQuestions, targetCompanies);
        addModuleQuestions('HR Interview', hrQuestions, targetCompanies);
        addModuleQuestions('Technical Interview', technicalInterviewQuestions, targetCompanies);
        
        // Add generic placeholders for everything else
        const otherModules = [
            'Quantitative Aptitude', 'Number System', 'Probability',
            'Logical Reasoning', 'Verbal Reasoning', 'Non Verbal Reasoning', 'Verbal Ability',
            'C Programming', 'Operating System', 'Networking',
            'Group Discussion', 'Case Study', 'Placement Papers'
        ];
        
        otherModules.forEach(mod => {
            addModuleQuestions(mod, genericQuestions, targetCompanies);
        });

        await Question.insertMany(questions);
        console.log(`Successfully seeded ${questions.length} questions covering ${targetCompanies.length} companies and ALL modules.`);
        
        process.exit(0);
    } catch (error) {
        console.error('Seed error:', error);
        process.exit(1);
    }
}

seed();
