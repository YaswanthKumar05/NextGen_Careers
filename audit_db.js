const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/nextgen_careers';

const QuestionSchema = new mongoose.Schema({ company: String, module: String });
const CompanySchema = new mongoose.Schema({ name: String, category: String });

const Question = mongoose.model('QuestionAudit', QuestionSchema, 'questions');
const Company = mongoose.model('CompanyAudit', CompanySchema, 'placementcompanies');

async function auditDB() {
    try {
        await mongoose.connect(MONGODB_URI);
        console.log('Connected to MongoDB');

        const questionCount = await Question.countDocuments();
        const companyCount = await Company.countDocuments();

        console.log(`Questions Count: ${questionCount}`);
        console.log(`Companies Count: ${companyCount}`);

        if (companyCount > 0) {
            const sampleCompanies = await Company.find().limit(5);
            console.log('Sample Companies:', sampleCompanies.map(c => c.name));
        }

        process.exit(0);
    } catch (err) {
        console.error('Audit Error:', err);
        process.exit(1);
    }
}

auditDB();
