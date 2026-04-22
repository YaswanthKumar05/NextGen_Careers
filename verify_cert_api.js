const fetch = require('node-fetch');

async function testCertAPI() {
    const baseUrl = 'http://localhost:3000';
    let cookie = '';

    console.log('--- Phase 1: Login ---');
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'test@example.com', password: 'password123' })
    });

    if (!loginRes.ok) {
        console.log('Login failed (creating user via signup...)');
        await fetch(`${baseUrl}/api/auth/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                fullName: 'Test User', 
                email: 'test@example.com', 
                password: 'password123',
                academicYear: '3rd Year',
                branch: 'CSE',
                careerGoal: 'Web Development'
            })
        });
        // Try login again
        const retryLogin = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: 'test@example.com', password: 'password123' })
        });
        cookie = retryLogin.headers.get('set-cookie');
    } else {
        cookie = loginRes.headers.get('set-cookie');
    }

    console.log('Cookie obtained:', cookie ? 'YES' : 'NO');

    console.log('\n--- Phase 2: POST Certificate ---');
    const postRes = await fetch(`${baseUrl}/api/certifications`, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json',
            'Cookie': cookie
        },
        body: JSON.stringify({
            name: 'Test Certificate',
            data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
            type: 'image/png',
            size: '1.2 KB',
            date: '19/03/2026'
        })
    });
    const postData = await postRes.json();
    console.log('POST Response:', postData);

    console.log('\n--- Phase 3: GET Certificates ---');
    const getRes = await fetch(`${baseUrl}/api/certifications`, {
        headers: { 'Cookie': cookie }
    });
    const getData = await getRes.json();
    console.log('GET Count:', getData.length);
    const certId = getData[0]._id;

    console.log('\n--- Phase 4: DELETE Certificate ---');
    const delRes = await fetch(`${baseUrl}/api/certifications/${certId}`, {
        method: 'DELETE',
        headers: { 'Cookie': cookie }
    });
    console.log('DELETE Status:', delRes.status);

    console.log('\n--- Phase 5: Verify Deletion ---');
    const verifyRes = await fetch(`${baseUrl}/api/certifications`, {
        headers: { 'Cookie': cookie }
    });
    const verifyData = await verifyRes.json();
    console.log('Final Count:', verifyData.length);
}

testCertAPI().catch(console.error);
