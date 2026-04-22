const http = require('http');

const data = JSON.stringify({
    fullName: 'Test User',
    email: 'test@example.com',
    password: 'password123',
    academicYear: '3',
    branch: 'CSE',
    careerGoal: 'Software Engineer'
});

const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/signup',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length
    }
};

const req = http.request(options, (res) => {
    let responseBody = '';
    res.on('data', (chunk) => { responseBody += chunk; });
    res.on('end', () => {
        console.log('Status:', res.statusCode);
        console.log('Body:', responseBody);
    });
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

req.write(data);
req.end();
