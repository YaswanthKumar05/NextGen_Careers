const fetch = require('node-fetch');

async function testSignup() {
    try {
        const response = await fetch('http://localhost:3000/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                fullName: 'Test User',
                email: 'test@example.com',
                password: 'password123',
                academicYear: '3',
                branch: 'CSE',
                careerGoal: 'Software Engineer'
            })
        });
        const data = await response.json();
        console.log('Signup Response:', response.status, data);
    } catch (err) {
        console.error('Test failed:', err);
    }
}

testSignup();
