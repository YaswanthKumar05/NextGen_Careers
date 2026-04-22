@echo off
set BASE_URL=http://localhost:3000
set COOKIE_FILE=cookies.txt

echo [1/5] Signing up test user...
curl -s -X POST %BASE_URL%/api/auth/signup -H "Content-Type: application/json" -d "{\"fullName\":\"Test User\",\"email\":\"test_cert@example.com\",\"password\":\"password123\",\"academicYear\":\"3rd Year\",\"branch\":\"CSE\",\"careerGoal\":\"Web Development\"}" > signup_out.txt

echo [2/5] Logging in...
curl -s -c %COOKIE_FILE% -X POST %BASE_URL%/api/auth/login -H "Content-Type: application/json" -d "{\"email\":\"test_cert@example.com\",\"password\":\"password123\"}" > login_out.txt

echo [3/5] Posting Certificate...
curl -s -b %COOKIE_FILE% -X POST %BASE_URL%/api/certifications -H "Content-Type: application/json" -d "{\"name\":\"Verified Cert\",\"data\":\"base64data\",\"type\":\"image/png\",\"size\":\"10KB\",\"date\":\"20/03/2026\"}" > post_out.txt
type post_out.txt

echo.
echo [4/5] Fetching Certificates...
curl -s -b %COOKIE_FILE% %BASE_URL%/api/certifications > get_out.txt
type get_out.txt

echo.
echo [5/5] Done. Check outputs.
