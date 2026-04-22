const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;

jest.setTimeout(30000);

beforeAll(async () => {
    console.log('--- SETUP START: MongoMemoryServer ---');
    mongoServer = await MongoMemoryServer.create();
    const mongoUri = mongoServer.getUri();
    console.log('--- MongoMemoryServer URI:', mongoUri);

    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }

    await mongoose.connect(mongoUri, {});
    console.log('--- Mongoose Connected to Memory Server ---');
});

afterAll(async () => {
    console.log('--- TEARDOWN START ---');
    if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    }
    if (mongoServer) {
        await mongoServer.stop();
    }
    console.log('--- TEARDOWN COMPLETE ---');
});
