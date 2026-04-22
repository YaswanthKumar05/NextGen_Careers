@echo off
set BASE_URL=http://localhost:3000

echo [1/2] Fetching CSE AI/ML Beginner Courses...
curl -s "%BASE_URL%/api/courses?branch=CSE&category=AI%%2FML&skillLevel=Beginner" > cse_out.txt
type cse_out.txt

echo.
echo [2/2] Fetching MECH Courses (Should be empty array if not seeded)...
curl -s "%BASE_URL%/api/courses?branch=MECH" > mech_out.txt
type mech_out.txt

echo.
echo Done.
