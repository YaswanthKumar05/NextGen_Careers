const mongoose = require('mongoose');
const User = require('../models/User');
const Admin = require('../models/Admin');
const Resume = require('../models/Resume');
const Question = require('../models/Question');
const PlacementCompany = require('../models/PlacementCompany');
const Rating = require('../models/Rating');
const Comment = require('../models/Comment');

describe('Database Models Validation', () => {

    describe('User Model', () => {
        it('should require a fullName, email, and password', async () => {
            const user = new User();
            let err = null;
            try {
                await user.validate();
            } catch (error) {
                err = error;
            }
            expect(err).toBeDefined();
            expect(err.errors.fullName).toBeDefined();
            expect(err.errors.email).toBeDefined();
            expect(err.errors.password).toBeDefined();
        });

        it('should save a valid user successfully', async () => {
            const validUser = new User({
                fullName: 'Test Student',
                email: 'test@student.com',
                password: 'password123',
                branch: 'CSE',
                academicYear: 4,
                careerGoal: 'Developer'
            });
            const savedUser = await validUser.save();
            expect(savedUser._id).toBeDefined();
            expect(savedUser.email).toBe('test@student.com');
            expect(savedUser.surveyScore).toBe(0); // Default value
        });
    });

    describe('Admin Model', () => {
        it('should default role to admin', async () => {
            const admin = new Admin({
                email: 'super@admin.com',
                password: 'hashedpassword'
            });
            const savedAdmin = await admin.save();
            expect(savedAdmin.role).toBe('admin');
            expect(savedAdmin.createdAt).toBeDefined();
        });
    });

    describe('Resume Model', () => {
        it('should require a userId reference', async () => {
            const resume = new Resume({ skills: "JavaScript, React" });
            let err = null;
            try {
                await resume.validate();
            } catch (error) {
                err = error;
            }
            expect(err.errors.userId).toBeDefined();
        });

        it('should structure arrays correctly and default download count to 0', async () => {
            const resume = new Resume({
                userId: new mongoose.Types.ObjectId(),
                education: [
                    { degree: 'BTech', college: 'NSRIT', gpa: '8.5', year: '2026' }
                ],
                skills: "Python, C++"
            });

            const savedResume = await resume.save();
            expect(savedResume.download_count).toBe(0);
            expect(savedResume.education.length).toBe(1);
            expect(savedResume.education[0].college).toBe('NSRIT');
        });
    });

    describe('Question Model', () => {
        it('should create a question with valid data', async () => {
            const questionData = {
                module: 'Arithmetic Ability',
                company: 'Google',
                category: 'it',
                difficulty: 'Easy',
                question: 'What is 2+2?',
                options: ['3', '4', '5', '6'],
                answer: '4',
                explanation: '2+2 = 4'
            };

            const question = await Question.create(questionData);
            expect(question._id).toBeDefined();
            expect(question.question).toBe(questionData.question);
            expect(question.options.length).toBe(4);
        });

        it('should fail to create question without required fields', async () => {
            const invalidData = {
                question: 'What is 2+2?',
                options: ['3', '4', '5', '6']
            };

            await expect(Question.create(invalidData)).rejects.toThrow();
        });

        it('should fail if options length is not 4', async () => {
            const invalidData = {
                module: 'Arithmetic Ability',
                company: 'Google',
                category: 'it',
                question: 'What is 2+2?',
                options: ['3', '4', '5'],
                answer: '4',
                explanation: '2+2 = 4'
            };

            await expect(Question.create(invalidData)).rejects.toThrow();
        });

        it('should find questions by module', async () => {
            await Question.create({
                module: 'Java',
                company: 'Test Company',
                category: 'it',
                question: 'Test Q1',
                options: ['A', 'B', 'C', 'D'],
                answer: 'A',
                explanation: 'Explanation'
            });

            const questions = await Question.find({ module: 'Java' });
            expect(questions.length).toBeGreaterThan(0);
        });
    });

    describe('PlacementCompany Model', () => {
        it('should create a company with valid data', async () => {
            const companyData = {
                name: 'TestCorp ' + Date.now(),
                type: 'Product',
                tier: 'High',
                category: 'it',
                branch: ['CSE'],
                recruitmentPattern: ['Round 1', 'Round 2']
            };

            const company = await PlacementCompany.create(companyData);
            expect(company._id).toBeDefined();
            expect(company.name).toBe(companyData.name);
        });

        it('should find companies by category', async () => {
            await PlacementCompany.create({
                name: 'TestCompany' + Date.now(),
                type: 'Product',
                tier: 'High',
                category: 'non-it',
                branch: ['CIVIL'],
                recruitmentPattern: ['Round 1']
            });

            const companies = await PlacementCompany.find({ category: 'non-it' });
            expect(companies.length).toBeGreaterThan(0);
        });
    });

    describe('Rating Model', () => {
        let userId;

        beforeAll(async () => {
            userId = new mongoose.Types.ObjectId();
        });

        it('should create a rating between 1-5', async () => {
            const ratingData = {
                userId,
                targetId: 'TestTarget',
                targetType: 'General',
                rating: 5,
                topic: 'UI/UX'
            };

            const rating = await Rating.create(ratingData);
            expect(rating.rating).toBe(5);
            expect(rating.targetType).toBe('General');
        });

        it('should validate rating is between 1-5', async () => {
            const invalidRating = {
                userId,
                targetId: 'TestTarget',
                targetType: 'General',
                rating: 10,
                topic: 'Performance'
            };

            await expect(Rating.create(invalidRating)).rejects.toThrow();
        });
    });

    describe('Comment Model', () => {
        let userId;

        beforeAll(async () => {
            userId = new mongoose.Types.ObjectId();
        });

        it('should create a comment with user info', async () => {
            const commentData = {
                userId,
                userName: 'Test User',
                targetId: 'TestTarget',
                targetType: 'Module',
                text: 'This is a test comment',
                topic: 'General'
            };

            const comment = await Comment.create(commentData);
            expect(comment.text).toBe('This is a test comment');
            expect(comment.userName).toBe('Test User');
        });

        it('should allow sorting comments by date', async () => {
            const comments = await Comment.find({}).sort({ createdAt: -1 });
            expect(comments).toBeInstanceOf(Array);
        });

        it('should support likes counter', async () => {
            const comment = await Comment.create({
                userId,
                userName: 'Test User',
                targetId: 'Target',
                targetType: 'Module',
                text: 'Test',
                likes: 0
            });

            const updated = await Comment.findByIdAndUpdate(
                comment._id,
                { likes: 5 },
                { new: true }
            );

            expect(updated.likes).toBe(5);
        });
    });

});
