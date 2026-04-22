// chatbot.js - Complete AI Career Assistant with GEMINI AI INTEGRATION

// ==================== CONSTANTS ====================
const ROADMAP_OPTIONS = {
    FULL: 1,
    SKILLS_ONLY: 2,
    PROJECTS_ONLY: 3,
    RESOURCES_ONLY: 4,
    ALL: 5
};

const AVAILABLE_BRANCHES = [
    'Computer Science',
    'Electronics & Communication',
    'Mechanical Engineering',
    'Civil Engineering',
    'Electrical Engineering',
    'Chemical Engineering'
];

// ==================== GEMINI AI INTEGRATION ====================
// 🔑 REPLACE THIS WITH YOUR ACTUAL API KEY FROM https://aistudio.google.com/
const GEMINI_API_KEY = 'AIzaSyAcTRj4n3vuGmSYGcdr76pWlnOyzTnR8qk';

/**
 * Calls Google Gemini API with the user's question.
 * Returns a promise that resolves to the AI's answer text, or null if failed.
 */
async function callGeminiAPI(question) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;
    const systemPrompt = `You are a helpful career assistant for engineering students. 
Your job is to provide concise, practical advice about engineering careers, skills, projects, learning resources, resumes, and job preparation.
Answer the user's question briefly and helpfully. If the question is not related to engineering careers, politely redirect them.`;

    const requestBody = {
        contents: [
            {
                parts: [
                    { text: systemPrompt + "\n\nUser question: " + question }
                ]
            }
        ],
        generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 500
        }
    };

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`API error: ${errorData.error?.message || response.status}`);
        }

        const data = await response.json();
        const aiAnswer = data.candidates[0].content.parts[0].text;
        return aiAnswer;
    } catch (error) {
        console.error('Gemini API call failed:', error);
        return null;
    }
}

// ==================== USER DATA (with localStorage) ====================
let userData = {
    name: '',
    branch: '',
    year: '',
    selectedCareer: null,
    step: 0,
    complete: false
};

// Load saved data from localStorage
function loadUserData() {
    const saved = localStorage.getItem('nextgen_userData');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            userData = { ...userData, ...parsed };
            // Restore UI
            document.getElementById('userNameDisplay').textContent = userData.name || 'Guest User';
            document.getElementById('userBranchDisplay').textContent = userData.branch || 'Select Your Branch';
            document.getElementById('userYearDisplay').textContent = userData.year || '-';
            document.getElementById('userInterestDisplay').textContent = userData.selectedCareer || '-';
            if (userData.branch) updateCareerOptions(userData.branch);
            updateProgress();
        } catch (e) {
            console.warn('Failed to load saved data', e);
        }
    }
}

// Save current userData to localStorage
function saveUserData() {
    localStorage.setItem('nextgen_userData', JSON.stringify(userData));
}

// ==================== CONVERSATION STEPS ====================
const conversationSteps = [
    {
        question: "👋 <strong>Welcome to NextGen Careers!</strong><br><br>" +
            "I’m your AI Career & Resume Chatbot. I help students with career guidance, skill analysis, resume building, and learning roadmaps.<br><br>" +
            "I’ll guide you through personalized career planning for <strong>all engineering branches</strong> with verified resources and real career data.<br><br>" +
            "Let’s start with your <strong>name</strong>:",
        type: 'name',
        field: 'name'
    },
    {
        question: "Thanks, {name}! Which <strong>engineering branch</strong> are you in?<br><br>Options: Computer Science, Electronics & Communication, Mechanical, Civil, Electrical, Chemical<br><br>You can type: CSE, ECE, Mechanical, Civil, EE, Chem",
        type: 'branch',
        field: 'branch'
    },
    {
        question: "Great! What's your current <strong>academic year</strong>?<br><br>1st year, 2nd year, 3rd year, 4th year, or Graduate?",
        type: 'year',
        field: 'year'
    },
    {
        question: "Perfect! Now, which <strong>career path</strong> interests you most from {branch}?<br><br>I'll show you specific options based on your branch...",
        type: 'career',
        field: 'selectedCareer'
    },
    {
        question: "Excellent choice! I'll now create a <strong>personalized roadmap</strong> for {career}.<br><br>Would you like:<br>1. Full detailed roadmap<br>2. Just key skills<br>3. Project ideas<br>4. Learning resources<br>5. All of the above",
        type: 'roadmap',
        field: 'roadmapChoice'
    }
];

// ==================== INITIALIZATION ====================
document.addEventListener('DOMContentLoaded', function() {
    loadUserData();
    setTimeout(() => {
        const userInput = document.getElementById('userInput');
        if (userInput) userInput.focus();
    }, 1000);
    
    document.getElementById('userInput').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') sendMessage();
    });
    
    document.addEventListener('click', function() {
        document.getElementById('userInput').focus();
    });
});

// ==================== MESSAGE RENDERING ====================
function addUserMessage(message) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'max-w-3xl ml-auto animate-fadeIn';
    messageDiv.innerHTML = `
        <div class="message user-message rounded-2xl p-4 text-white">
            <div class="flex items-start space-x-3">
                <div class="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center flex-shrink-0 mt-1">
                    <i class="fas fa-user text-white text-sm"></i>
                </div>
                <div class="flex-1">
                    <p class="font-medium">${escapeHtml(message)}</p>
                </div>
            </div>
        </div>
    `;
    chatMessages.appendChild(messageDiv);
    scrollToBottom();
}

function addBotMessage(message, showTyping = true) {
    const chatMessages = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = 'max-w-3xl animate-fadeIn';
    messageDiv.innerHTML = `
        <div class="message bot-message rounded-2xl p-5 bg-gradient-to-br from-gray-800 to-gray-900 border border-gray-700/50">
            <div class="flex items-start space-x-3">
                <div class="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0 mt-1">
                    <i class="fas fa-robot text-white text-sm"></i>
                </div>
                <div class="flex-1">
                    <div id="botMessageContent">
                        ${showTyping ? '<div class="typing-dots"><span></span><span></span><span></span></div>' : message}
                    </div>
                </div>
            </div>
        </div>
    `;
    chatMessages.appendChild(messageDiv);
    scrollToBottom();
    
    if (showTyping) {
        setTimeout(() => {
            const lastMessage = chatMessages.lastElementChild;
            if (lastMessage) {
                const contentDiv = lastMessage.querySelector('#botMessageContent');
                if (contentDiv) {
                    contentDiv.innerHTML = message;
                    scrollToBottom();
                }
            }
        }, 1500);
    }
}

// ==================== INPUT HANDLING ====================
function sendMessage() {
    const input = document.getElementById('userInput');
    const message = input.value.trim();
    if (message === '') return;
    
    addUserMessage(message);
    input.value = ''; // clear after sending
    
    try {
        processUserInput(message);
    } catch (e) {
        console.error(e);
        addBotMessage("😅 Something went wrong. Please try again or restart the conversation.");
    }
}

function processUserInput(input) {
    if (userData.complete) {
        // Free-form Q&A mode – now with AI!
        // Show typing indicator immediately
        addBotMessage('<div class="typing-dots"><span></span><span></span><span></span></div>', false);
        
        // Call the async AI handler
        handleAIQuestion(input).then(aiResponse => {
            // Replace the typing indicator with the actual answer
            const lastMsg = document.getElementById('chatMessages').lastElementChild;
            if (lastMsg) {
                const contentDiv = lastMsg.querySelector('#botMessageContent');
                if (contentDiv) {
                    contentDiv.innerHTML = aiResponse;
                    scrollToBottom();
                }
            }
        });
        return;
    }
    
    const currentStep = conversationSteps[userData.step];
    if (!currentStep) return;
    
    // Store the original input in case we need to restore it on error
    const previousInput = input;
    
    switch (currentStep.type) {
        case 'name':
            if (input.length < 2) {
                addBotMessage("Please enter a valid name (at least 2 characters).");
                document.getElementById('userInput').value = previousInput; // restore
                return;
            }
            userData.name = input;
            document.getElementById('userNameDisplay').textContent = input;
            saveUserData();
            break;
            
        case 'branch':
            const normalizedBranch = normalizeBranch(input);
            if (AVAILABLE_BRANCHES.includes(normalizedBranch)) {
                userData.branch = normalizedBranch;
                document.getElementById('userBranchDisplay').textContent = normalizedBranch;
                updateCareerOptions(normalizedBranch);
                // Update next question's branch placeholder
                const nextStep = conversationSteps[userData.step + 1];
                if (nextStep) {
                    nextStep.question = nextStep.question.replace('{branch}', normalizedBranch);
                }
                saveUserData();
            } else {
                addBotMessage(`Please choose from available branches:<br><br>• Computer Science (CSE)<br>• Electronics & Communication (ECE)<br>• Mechanical Engineering<br>• Civil Engineering<br>• Electrical Engineering<br>• Chemical Engineering`);
                document.getElementById('userInput').value = previousInput;
                return;
            }
            break;
            
        case 'year':
            if (isValidYear(input)) {
                userData.year = input;
                document.getElementById('userYearDisplay').textContent = input;
                saveUserData();
            } else {
                addBotMessage("Please enter a valid year: 1st year, 2nd year, 3rd year, 4th year, or Graduate");
                document.getElementById('userInput').value = previousInput;
                return;
            }
            break;
            
        case 'career':
            if (!userData.branch) {
                addBotMessage("Please select your branch first!");
                document.getElementById('userInput').value = previousInput;
                return;
            }
            const branchCareers = Object.keys(allBranches[userData.branch]?.careers || {});
            const normalizedCareer = findMatchingCareer(input, branchCareers);
            if (normalizedCareer) {
                userData.selectedCareer = normalizedCareer;
                document.getElementById('userInterestDisplay').textContent = normalizedCareer;
                // Update roadmap question's career placeholder
                const roadmapStep = conversationSteps[userData.step + 1];
                if (roadmapStep) {
                    roadmapStep.question = roadmapStep.question.replace('{career}', normalizedCareer);
                }
                saveUserData();
            } else {
                addBotMessage(`Please choose from available careers in ${userData.branch}:<br><br>${branchCareers.join('<br>')}`);
                document.getElementById('userInput').value = previousInput;
                return;
            }
            break;
            
        case 'roadmap':
            generateDetailedRoadmap(input);
            userData.complete = true;
            saveUserData();
            updateProgress();
            return;
    }
    
    // Move to next step
    userData.step++;
    saveUserData();
    updateProgress();
    
    if (userData.step < conversationSteps.length) {
        setTimeout(() => {
            let question = conversationSteps[userData.step].question
                .replace('{name}', userData.name || '')
                .replace('{branch}', userData.branch || '')
                .replace('{career}', userData.selectedCareer || '');
            addBotMessage(question);
        }, 500);
    } else {
        userData.complete = true;
        saveUserData();
        updateProgress();
    }
}

// ==================== AI QUESTION HANDLER (with Gemini) ====================
async function handleAIQuestion(question) {
    // First, try to get a response from Gemini
    const aiResponse = await callGeminiAPI(question);
    
    if (aiResponse) {
        // Convert plain text to HTML (replace newlines with <br>)
        return `<p>${aiResponse.replace(/\n/g, '<br>')}</p>`;
    } else {
        // Fallback to your existing rule-based handlers
        return fallbackRuleBasedHandler(question);
    }
}

// ==================== FALLBACK RULE-BASED HANDLERS ====================
// (These are your original handlers, kept exactly as before)
const resumeHandlers = [
    {
        keywords: ['no experience', 'first resume', 'fresher resume', 'no work experience', 'beginner resume'],
        handler: () => `<strong>📝 Resume for Freshers with No Experience:</strong><br><br>
                <strong>✅ What to include:</strong><br>
                1. <span class="text-green-400">Academic Projects</span> - Show 3-4 detailed projects<br>
                2. <span class="text-green-400">Skills Section</span> - Technical + Soft skills<br>
                3. <span class="text-green-400">Education</span> - CGPA, relevant courses<br>
                4. <span class="text-green-400">Certifications</span> - Online courses, workshops<br>
                5. <span class="text-green-400">Extracurricular</span> - Clubs, volunteering, sports<br>
                6. <span class="text-green-400">Achievements</span> - Hackathons, competitions<br><br>
                <strong>🎯 Focus on:</strong><br>
                • Quality over quantity in projects<br>
                • Action verbs in descriptions (Developed, Created, Implemented)<br>
                • Specific technologies used in projects<br>
                • Results/impact of your projects<br><br>
                <strong>❌ Avoid:</strong><br>
                • Writing "No experience"<br>
                • Vague descriptions<br>
                • Irrelevant personal details<br><br>
                <em>💡 Tip: 2 strong academic projects > 1 internship for freshers!</em>`
    },
    {
        keywords: ['resume length', '1 page', '2 page', 'how long', 'resume pages'],
        handler: () => `<strong>📄 Resume Length for Freshers:</strong><br><br>
                <strong>✅ Ideal: 1 Page</strong><br>
                • Recruiters spend 6-10 seconds initially<br>
                • Keep it concise and relevant<br>
                • Remove unnecessary details<br><br>
                <strong>📏 When to use 2 pages:</strong><br>
                1. If you have 5+ major projects<br>
                2. Multiple internships/co-ops<br>
                3. Extensive research/publications<br>
                4. Many certifications (relevant ones)<br><br>
                <strong>🚫 Never more than 2 pages</strong> for entry-level roles<br><br>
                <strong>🎯 Golden Rule:</strong><br>
                • 1 page = Perfect for 90% freshers<br>
                • Quality content > Quantity of pages<br>
                • Every line should add value to your candidacy<br><br>
                <em>💡 Tip: Use single column layout, 10-11pt font, proper margins</em>`
    },
    {
        keywords: ['resume structure', 'what comes first', 'order of resume', 'education first', 'skills first'],
        handler: () => `<strong>🏗️ Resume Structure for Freshers:</strong><br><br>
                <strong>📌 Recommended Order:</strong><br>
                1. <span class="text-blue-400">Contact Information</span> - Name, Phone, Email, LinkedIn, GitHub<br>
                2. <span class="text-blue-400">Career Objective</span> (Optional but recommended for freshers)<br>
                3. <span class="text-blue-400">Education</span> - Degree, College, CGPA, Year<br>
                4. <span class="text-blue-400">Technical Skills</span> - Categorized (Languages, Tools, etc.)<br>
                5. <span class="text-blue-400">Projects</span> - 3-4 detailed projects<br>
                6. <span class="text-blue-400">Internships/Training</span> (if any)<br>
                7. <span class="text-blue-400">Certifications</span><br>
                8. <span class="text-blue-400">Achievements</span><br>
                9. <span class="text-blue-400">Extracurricular Activities</span><br><br>
                <strong>🎯 Placement/Job Fair Order:</strong><br>
                1. Contact Info<br>
                2. Education (Most important for campus placements)<br>
                3. Skills<br>
                4. Projects<br>
                5. Internships<br><br>
                <em>💡 Tip: For software roles, GitHub link is more important than address!</em>`
    },
    {
        keywords: ['what skills', 'skill level', 'how to mention skills', 'technical skills', 'soft skills'],
        handler: () => `<strong>💼 Skills Section for Freshers:</strong><br><br>
                <strong>✅ Technical Skills Format:</strong><br>
                • <span class="text-green-400">Programming Languages:</span> Java, Python, C++<br>
                • <span class="text-green-400">Web Technologies:</span> HTML, CSS, JavaScript, React<br>
                • <span class="text-green-400">Databases:</span> MySQL, MongoDB<br>
                • <span class="text-green-400">Tools:</span> Git, VS Code, Eclipse<br>
                • <span class="text-green-400">Concepts:</span> OOP, Data Structures, Algorithms<br><br>
                <strong>✅ Soft Skills to Include:</strong><br>
                • Communication Skills<br>
                • Teamwork & Collaboration<br>
                • Problem Solving<br>
                • Time Management<br>
                • Leadership (if applicable)<br><br>
                <strong>🎯 Skill Level Indicators:</strong><br>
                • <span class="text-green-400">Beginner:</span> Basic understanding, completed courses<br>
                • <span class="text-yellow-400">Intermediate:</span> Built projects, comfortable with concepts<br>
                • <span class="text-red-400">Advanced:</span> Complex projects, contributions, expertise<br><br>
                <strong>💡 When to mention a skill:</strong><br>
                • You can explain it in interview<br>
                • You've used it in projects<br>
                • You have certification/training<br>
                • You're comfortable discussing it<br><br>
                <em>⚠️ Warning: Don't list skills you cannot explain!</em>`
    },
    {
        keywords: ['describe project', 'project description', 'how to write project', 'simple project', 'academic project'],
        handler: () => `<strong>🚀 How to Describe Projects in Resume:</strong><br><br>
                <strong>📌 Project Template:</strong><br>
                • <span class="text-blue-400">Project Name:</span> E-commerce Website<br>
                • <span class="text-blue-400">Technologies:</span> HTML, CSS, JavaScript, Node.js, MongoDB<br>
                • <span class="text-blue-400">Duration:</span> 3 months (Jan-Mar 2024)<br>
                • <span class="text-blue-400">Description:</span> Developed a full-stack e-commerce platform...<br><br>
                <strong>✅ What to include:</strong><br>
                1. Problem statement/Objective<br>
                2. Technologies & Tools used<br>
                3. Your specific contribution/role<br>
                4. Key features implemented<br>
                5. Challenges faced & solutions<br>
                6. Results/outcomes<br><br>
                <strong>📝 Example - Good Description:</strong><br>
                "<span class="text-green-400">Developed</span> a weather app using React that <span class="text-green-400">fetches real-time data</span> from OpenWeather API. 
                <span class="text-green-400">Implemented</span> features like location detection, 7-day forecast, and responsive design. 
                <span class="text-green-400">Reduced</span> API calls by 40% through caching mechanism."<br><br>
                <strong>✅ Action Verbs to Use:</strong><br>
                • Developed, Designed, Created, Built<br>
                • Implemented, Integrated, Configured<br>
                • Optimized, Improved, Enhanced<br>
                • Tested, Debugged, Deployed<br>
                • Collaborated, Led, Managed<br><br>
                <strong>💡 For Simple Projects:</strong><br>
                • Focus on learning outcomes<br>
                • Mention technologies practiced<br>
                • Show problem-solving approach<br>
                • Include GitHub link if available<br><br>
                <em>🎯 Quality > Complexity: A well-explained simple project > poorly described complex project</em>`
    },
    {
        keywords: ['certification', 'certificate', 'online course', 'coursera', 'udemy'],
        handler: () => `<strong>🏆 Certifications for Freshers:</strong><br><br>
                <strong>✅ Which to Include:</strong><br>
                1. <span class="text-green-400">Industry-recognized:</span> AWS, Google, Microsoft, Oracle<br>
                2. <span class="text-green-400">Platform-based:</span> Coursera, Udemy, edX (if relevant)<br>
                3. <span class="text-green-400">Technical skills:</span> Programming, Tools, Technologies<br>
                4. <span class="text-green-400">Soft skills:</span> Communication, Project Management<br><br>
                <strong>✅ Format:</strong><br>
                • <span class="text-blue-400">Certification Name</span>, Issuing Organization (Month Year)<br>
                • <span class="text-blue-400">Example:</span> AWS Cloud Practitioner, Amazon Web Services (Mar 2024)<br><br>
                <strong>🚫 Which to Skip:</strong><br>
                • Very basic/introductory courses<br>
                • Irrelevant to job role<br>
                • Completion certificates without assessment<br>
                • Expired certifications<br><br>
                <strong>💡 Online Course Certificates:</strong><br>
                • <span class="text-green-400">Valid if:</span> From reputed platforms, have assessments, relevant skills<br>
                • <span class="text-green-400">Mention:</span> Course name, platform, skills learned, completion date<br>
                • <span class="text-green-400">Example:</span> "The Web Developer Bootcamp" - Udemy (JavaScript, HTML, CSS, Node.js)<br><br>
                <em>🎯 Quality over Quantity: 3 relevant certifications > 10 generic ones</em>`
    },
    {
        keywords: ['career objective', 'objective statement', 'resume objective', 'summary'],
        handler: () => `<strong>🎯 Career Objective for Freshers:</strong><br><br>
                <strong>✅ Should Include:</strong><br>
                1. Your field/domain interest<br>
                2. Key skills you possess<br>
                3. What you aim to achieve<br>
                4. Value you can bring<br><br>
                <strong>📝 Good Examples:</strong><br>
                • "<span class="text-green-400">Computer Science graduate</span> seeking a <span class="text-green-400">Software Developer</span> role to utilize my skills in <span class="text-green-400">Java and Python</span> for developing efficient solutions."<br>
                • "<span class="text-green-400">Electrical Engineering student</span> with strong foundation in <span class="text-green-400">circuit design and MATLAB</span> seeking an <span class="text-green-400">internship</span> to contribute to innovative projects."<br><br>
                <strong>❌ Bad Examples:</strong><br>
                • "To get a job in a reputed company" (Too generic)<br>
                • "Seeking challenging position" (Overused)<br>
                • "To utilize my skills" (Vague)<br><br>
                <strong>💡 Optional but Recommended for:</strong><br>
                • Freshers with no experience<br>
                • Career changers<br>
                • Specific role applications<br><br>
                <strong>✅ Keep it:</strong><br>
                • 2-3 lines maximum<br>
                • Specific to role/company<br>
                • Honest and realistic<br>
                • Tailored for each application<br><br>
                <em>Tip: Replace with "Professional Summary" after 2+ years experience</em>`
    },
    {
        keywords: ['personal detail', 'date of birth', 'photo', 'aadhaar', 'address'],
        handler: () => `<strong>👤 Personal Details in Resume:</strong><br><br>
                <strong>✅ Must Include:</strong><br>
                1. <span class="text-green-400">Full Name</span><br>
                2. <span class="text-green-400">Phone Number</span> (with country code)<br>
                3. <span class="text-green-400">Email Address</span> (professional: name.surname@gmail.com)<br>
                4. <span class="text-green-400">LinkedIn Profile</span> (optional but recommended)<br>
                5. <span class="text-green-400">GitHub/Portfolio</span> (for technical roles)<br><br>
                <strong>❌ Avoid Including:</strong><br>
                1. <span class="text-red-400">Date of Birth</span> (Age discrimination concerns)<br>
                2. <span class="text-red-400">Photograph</span> (Unless specifically requested)<br>
                3. <span class="text-red-400">Aadhaar/PAN Number</span> (Privacy risk)<br>
                4. <span class="text-red-400">Full Address</span> (City & State sufficient)<br>
                5. <span class="text-red-400">Marital Status</span><br>
                6. <span class="text-red-400">Religion/Caste</span><br>
                7. <span class="text-red-400">Father's Name</span> (Unless government job)<br><br>
                <strong>📍 Address Format:</strong><br>
                • <span class="text-blue-400">Good:</span> Bangalore, Karnataka<br>
                • <span class="text-blue-400">Better:</span> Bangalore, KA - 560001<br>
                • <span class="text-red-400">Avoid:</span> Full street address, house number<br><br>
                <strong>💡 Professional Email Tips:</strong><br>
                • Use: firstname.lastname@gmail.com<br>
                • Avoid: coolguy123, xyz1999, nicknames<br>
                • Create new email for job applications<br><br>
                <em>⚠️ Privacy First: Share sensitive details only during final hiring stages</em>`
    },
    {
        keywords: ['ats', 'applicant tracking', 'resume scanner', 'machine readable', 'format friendly'],
        handler: () => `<strong>🤖 ATS-Friendly Resume Guide:</strong><br><br>
                <strong>✅ ATS-Safe Format:</strong><br>
                1. <span class="text-green-400">File Type:</span> PDF (preferred) or Word DOCX<br>
                2. <span class="text-green-400">Font:</span> Arial, Calibri, Times New Roman, Helvetica<br>
                3. <span class="text-green-400">Font Size:</span> 10-12pt (Headings 14-16pt)<br>
                4. <span class="text-green-400">Layout:</span> Single column, left-aligned<br>
                5. <span class="text-green-400">Margins:</span> 0.5-1 inch all sides<br><br>
                <strong>❌ ATS-Unfriendly:</strong><br>
                1. <span class="text-red-400">Graphics/Icons</span> (Use text instead)<br>
                2. <span class="text-red-400">Tables/Columns</span> (Confuses parsing)<br>
                3. <span class="text-red-400">Headers/Footers</span> (May not be read)<br>
                4. <span class="text-red-400">Fancy Fonts</span> (Stick to standard)<br>
                5. <span class="text-red-400">Text Boxes</span><br><br>
                <strong>🎯 Keywords Strategy:</strong><br>
                1. <span class="text-blue-400">Job Description:</span> Mirror their language<br>
                2. <span class="text-blue-400">Skills:</span> Mention exact technologies<br>
                3. <span class="text-blue-400">Synonyms:</span> Include variations (Java/J2EE)<br>
                4. <span class="text-blue-400">Certifications:</span> Full names with abbreviations<br><br>
                <strong>✅ Section Headings:</strong><br>
                • Use standard headings: Education, Experience, Skills, Projects<br>
                • Avoid creative headings like "My Journey" or "What I Do"<br><br>
                <em>💡 Test: Copy-paste your resume into Notepad. If it reads well, it's ATS-friendly!</em>`
    },
    {
        keywords: ['lie', 'exaggerate', 'fake', 'truth', 'honest'],
        handler: () => `<strong>⚠️ Honesty in Resume - The Golden Rule:</strong><br><br>
                <strong>✅ What's Acceptable:</strong><br>
                1. <span class="text-green-400">Highlighting strengths</span> - Emphasize what you're good at<br>
                2. <span class="text-green-400">Professional phrasing</span> - "Familiar with" instead of "Expert in"<br>
                3. <span class="text-green-400">Relevant skills</span> - List skills you can demonstrate<br>
                4. <span class="text-green-400">Learning in progress</span> - Mention ongoing courses<br><br>
                <strong>❌ What's NOT Acceptable:</strong><br>
                1. <span class="text-red-400">Fake degrees/certifications</span> - Instant rejection if caught<br>
                2. <span class="text-red-400">Fake job experience</span> - Background checks will reveal<br>
                3. <span class="text-red-400">Exaggerated titles</span> - Intern → Manager is risky<br>
                4. <span class="text-red-400">Skills you cannot explain</span> - Interview failure guaranteed<br><br>
                <strong>💡 Smart Approach:</strong><br>
                • <span class="text-blue-400">Be honest about skill level</span> - "Learning", "Familiar", "Proficient"<br>
                • <span class="text-blue-400">Focus on what you CAN do</span> - Not what you pretend to do<br>
                • <span class="text-blue-400">Learn before claiming</span> - Take a course if needed<br><br>
                <strong>🎯 Consequences of Lying:</strong><br>
                • Immediate rejection if caught<br>
                • Blacklisted by companies<br>
                • Damage to reputation<br>
                • Legal issues (for serious fraud)<br><br>
                <em>💡 Truth: A genuine beginner with potential > A fake expert caught in interview</em>`
    },
    {
        keywords: ['multiple resume', 'different resume', 'how many resume', 'tailor resume'],
        handler: () => `<strong>📑 How Many Resumes Should You Have?</strong><br><br>
                <strong>✅ Recommended Approach:</strong><br>
                1. <span class="text-green-400">Master Resume</span> - Contains ALL your skills, projects, experiences<br>
                2. <span class="text-green-400">Role-Specific Versions</span> - Customized for different job types<br>
                3. <span class="text-green-400">Company-Specific</span> - Tailored for dream companies<br><br>
                <strong>🎯 When to Create Different Resumes:</strong><br>
                • <span class="text-blue-400">Different Roles:</span> Software Dev vs Data Science vs Testing<br>
                • <span class="text-blue-400">Different Industries:</span> IT vs Finance vs Healthcare<br>
                • <span class="text-blue-400">Different Experience Levels:</span> Internship vs Full-time<br>
                • <span class="text-blue-400">Different Countries:</span> India vs US vs Europe formats<br><br>
                <strong>💡 How to Tailor:</strong><br>
                1. <span class="text-blue-400">Read Job Description</span> - Identify key requirements<br>
                2. <span class="text-blue-400">Reorder Skills</span> - Put relevant ones first<br>
                3. <span class="text-blue-400">Highlight Projects</span> - Most relevant projects first<br>
                4. <span class="text-blue-400">Customize Objective</span> - Mention company/role specifically<br><br>
                <strong>📊 For Freshers:</strong><br>
                • 1 General Resume (for campus placements)<br>
                • 1-2 Specialized Resumes (for off-campus applications)<br>
                • Update master resume monthly with new learnings<br><br>
                <em>💡 Tip: Save versions as "Resume_Software_Dev.pdf", "Resume_Data_Science.pdf"</em>`
    },
    {
        keywords: ['common mistake', 'rejection', 'mistakes to avoid', 'why rejected'],
        handler: () => `<strong>❌ Top 10 Resume Mistakes That Cause Rejection:</strong><br><br>
                1. <span class="text-red-400">Spelling/Grammar Errors</span> - Shows carelessness<br>
                2. <span class="text-red-400">Poor Formatting</span> - Hard to read, unprofessional<br>
                3. <span class="text-red-400">Too Long/Too Short</span> - Wrong length for experience level<br>
                4. <span class="text-red-400">Generic Objective</span> - "To work in a challenging environment"<br>
                5. <span class="text-red-400">Irrelevant Information</span> - Hobbies, family details<br>
                6. <span class="text-red-400">No Quantifiable Results</span> - "Did project" vs "Improved efficiency by 30%"<br>
                7. <span class="text-red-400">Missing Contact Info</span> - No phone/email/LinkedIn<br>
                8. <span class="text-red-400">Unexplained Gaps</span> - Long periods with no activity<br>
                9. <span class="text-red-400">Using "I" excessively</span> - Sounds repetitive<br>
                10. <span class="text-red-400">No Keywords</span> - ATS can't match to job description<br><br>
                <strong>✅ How to Fix:</strong><br>
                • <span class="text-green-400">Proofread 3 times</span> - Use Grammarly, ask friends<br>
                • <span class="text-green-400">Use templates</span> - Professional, clean designs<br>
                • <span class="text-green-400">Be specific</span> - Numbers, results, impacts<br>
                • <span class="text-green-400">Tailor content</span> - Match job requirements<br>
                • <span class="text-green-400">Get feedback</span> - From seniors, career counselors<br><br>
                <em>💡 Pro Tip: Read your resume aloud. If it sounds awkward, fix it!</em>`
    },
    {
        keywords: ['cgpa', 'percentage', 'marks', 'grade', 'low marks'],
        handler: () => `<strong>📊 CGPA/Percentage in Resume:</strong><br><br>
                <strong>✅ When to Include:</strong><br>
                1. <span class="text-green-400">CGPA ≥ 7.5/10 or 75%+</span> - Definitely include<br>
                2. <span class="text-green-400">CGPA 6.5-7.5</span> - Include if company asks<br>
                3. <span class="text-green-400">Relevant Course Grades</span> - If excellent in specific subjects<br>
                4. <span class="text-green-400">First Class/Division</span> - Mention if applicable<br><br>
                <strong>❌ When to Skip:</strong><br>
                1. <span class="text-red-400">CGPA < 6.0</span> - Focus on skills/projects instead<br>
                2. <span class="text-red-400">Backlogs pending</span> - Mention only if cleared<br>
                3. <span class="text-red-400">Inconsistent performance</span> - Don't draw attention<br><br>
                <strong>💡 If Your Marks Are Low:</strong><br>
                1. <span class="text-blue-400">Highlight Skills</span> - Technical abilities matter more<br>
                2. <span class="text-blue-400">Show Projects</span> - Practical work speaks volumes<br>
                3. <span class="text-blue-400">Mention Certifications</span> - Prove your knowledge<br>
                4. <span class="text-blue-400">Include Extracurriculars</span> - Leadership, teamwork skills<br>
                5. <span class="text-blue-400">Be Prepared to Explain</span> - Have honest reasons ready<br><br>
                <strong>🎯 Format:</strong><br>
                • <span class="text-blue-400">Good:</span> CGPA: 8.5/10 (First Class with Distinction)<br>
                • <span class="text-blue-400">Better:</span> CGPA: 8.5/10 | Percentage: 85%<br>
                • <span class="text-blue-400">Best:</span> Relevant Courses: Data Structures (A), Algorithms (A-)<br><br>
                <em>💡 Remember: Many successful professionals had average marks. Skills matter more!</em>`
    },
    {
        keywords: ['extracurricular', 'ncc', 'sports', 'volunteering', 'clubs'],
        handler: () => `<strong>🎭 Extracurricular Activities in Resume:</strong><br><br>
                <strong>✅ Include These (If Relevant):</strong><br>
                1. <span class="text-green-400">Leadership Roles</span> - Club President, Event Organizer<br>
                2. <span class="text-green-400">Technical Clubs</span> - Coding Club, Robotics Team<br>
                3. <span class="text-green-400">Sports Achievements</span> - University/State level<br>
                4. <span class="text-green-400">NCC/NSS</span> - Shows discipline, social responsibility<br>
                5. <span class="text-green-400">Volunteering</span> - Community service, teaching<br>
                6. <span class="text-green-400">Cultural Activities</span> - Debates, theater, music<br><br>
                <strong>✅ How to Present:</strong><br>
                • <span class="text-blue-400">Show Skills Gained</span>: Leadership, teamwork, time management<br>
                • <span class="text-blue-400">Quantify Impact</span>: "Organized event for 500+ students"<br>
                • <span class="text-blue-400">Be Specific</span>: "Captain of basketball team" not "Played sports"<br>
                • <span class="text-blue-400">Keep it Brief</span>: 2-3 lines maximum per activity<br><br>
                <strong>❌ Avoid:</strong><br>
                • <span class="text-red-400">Too many activities</span> - Looks unfocused<br>
                • <span class="text-red-400">Irrelevant hobbies</span> - Gaming, movies (unless game dev role)<br>
                • <span class="text-red-400">Vague descriptions</span> - "Participated in events"<br><br>
                <strong>🎯 Do Companies Care?</strong><br>
                • <span class="text-green-400">Yes for:</span> Soft skills assessment, cultural fit<br>
                • <span class="text-green-400">Especially for:</span> Leadership programs, consulting roles<br>
                • <span class="text-green-400">Less for:</span> Pure technical coding roles<br><br>
                <em>💡 Tip: Extracurriculars show you're well-rounded, not just bookish!</em>`
    },
    {
        keywords: ['english', 'grammar', 'vocabulary', 'language', 'write resume'],
        handler: () => `<strong>📝 Writing Resume Content in Simple English:</strong><br><br>
                <strong>✅ Do's:</strong><br>
                1. <span class="text-green-400">Use Simple Words</span> - "Created" not "Fabricated"<br>
                2. <span class="text-green-400">Short Sentences</span> - 15-20 words maximum<br>
                3. <span class="text-green-400">Active Voice</span> - "Developed app" not "App was developed"<br>
                4. <span class="text-green-400">Bullet Points</span> - Easy to scan, organized<br>
                5. <span class="text-green-400">Consistent Tense</span> - Past tense for completed work<br><br>
                <strong>❌ Don'ts:</strong><br>
                1. <span class="text-red-400">Complex Vocabulary</span> - Keep it professional but simple<br>
                2. <span class="text-red-400">Long Paragraphs</span> - Hard to read quickly<br>
                3. <span class="text-red-400">Jargon/Slang</span> - Use industry terms appropriately<br>
                4. <span class="text-red-400">Personal Pronouns</span> - Avoid "I", "My", "Me"<br>
                5. <span class="text-red-400">Repetition</span> - Use variety in action verbs<br><br>
                <strong>💡 Grammar Check Tools:</strong><br>
                • <span class="text-blue-400">Grammarly</span> - Free browser extension<br>
                • <span class="text-blue-400">Hemingway Editor</span> - Simplifies complex sentences<br>
                • <span class="text-blue-400">Google Docs</span> - Built-in spell check<br>
                • <span class="text-blue-400">Peer Review</span> - Ask friends to proofread<br><br>
                <strong>🎯 Example - Before & After:</strong><br>
                • <span class="text-red-400">Bad:</span> "I was responsible for doing the project"<br>
                • <span class="text-green-400">Good:</span> "Developed and deployed a weather application"<br><br>
                <strong>✅ Action Verbs List:</strong><br>
                • Created, Developed, Built, Designed<br>
                • Implemented, Integrated, Configured<br>
                • Managed, Led, Organized, Coordinated<br>
                • Improved, Optimized, Enhanced<br>
                • Analyzed, Tested, Debugged, Deployed<br><br>
                <em>💡 Remember: Clear communication > Fancy vocabulary. Recruiters appreciate simplicity!</em>`
    }
];

const careerHandlers = [
    {
        keywords: ['link', 'website', 'resource', 'course'],
        handler: () => {
            if (!userData.selectedCareer || !userData.branch) return null;
            const careerInfo = allBranches[userData.branch]?.careers[userData.selectedCareer];
            if (!careerInfo || !careerInfo.resources) return null;
            let response = `<strong>🔗 Verified Learning Resources for ${userData.selectedCareer}:</strong><br><br>`;
            careerInfo.resources.forEach((r, i) => {
                const freeBadge = r.free ? '<span class="text-xs bg-green-500/20 text-green-300 px-2 py-0.5 rounded ml-2">FREE</span>' : '';
                response += `${i+1}. <a href="${r.url}" target="_blank" class="text-blue-400 hover:text-blue-300 underline">${r.name}</a> ${freeBadge}<br>`;
            });
            response += `<br><em>💡 All links open in new tabs. Start with free resources first!</em>`;
            return response;
        }
    },
    {
        keywords: ['skill', 'learn', 'what should i learn'],
        handler: () => {
            if (!userData.selectedCareer) return null;
            const careerInfo = allBranches[userData.branch]?.careers[userData.selectedCareer];
            if (!careerInfo) return null;
            return `<strong>🎯 Essential Skills for ${userData.selectedCareer}:</strong><br><br>` +
                careerInfo.skills.map((s, i) => `${i+1}. ${s}`).join('<br>') +
                `<br><br><em>💡 Focus on first 3 skills for 2 months, then add 2 more each month.</em>`;
        }
    },
    {
        keywords: ['project', 'build', 'portfolio'],
        handler: () => {
            if (!userData.selectedCareer) return null;
            const careerInfo = allBranches[userData.branch]?.careers[userData.selectedCareer];
            if (!careerInfo) return null;
            return `<strong>🚀 Project Ideas for ${userData.selectedCareer}:</strong><br><br>` +
                careerInfo.projects.map((p, i) => `${i+1}. ${p}`).join('<br>') +
                `<br><br><em>💡 Start with the first project - it's designed for beginners!</em>`;
        }
    },
    {
        keywords: ['salary', 'package', 'money', 'earn'],
        handler: () => {
            if (!userData.selectedCareer) return null;
            const careerInfo = allBranches[userData.branch]?.careers[userData.selectedCareer];
            if (!careerInfo) return null;
            return `<strong>💰 Salary Range for ${userData.selectedCareer}:</strong><br><br>` +
                `• ${careerInfo.salary}<br><br>` +
                `<em>💡 Note: Salaries vary by location, experience, and company. Entry-level positions start at the lower end.</em>`;
        }
    },
    {
        keywords: ['job', 'company', 'hire', 'placement'],
        handler: () => {
            if (!userData.selectedCareer) return null;
            const careerInfo = allBranches[userData.branch]?.careers[userData.selectedCareer];
            if (!careerInfo || !careerInfo.companies) return null;
            return `<strong>🏢 Top Companies hiring ${userData.selectedCareer}:</strong><br><br>` +
                careerInfo.companies.map(c => `• ${c}`).join('<br>') +
                `<br><br><strong>📝 To get hired:</strong><br>1. Build 2-3 strong projects<br>2. Learn relevant tools<br>3. Network on LinkedIn<br>4. Practice interview questions<br>5. Apply for internships`;
        }
    },
    {
        keywords: ['time', 'how long', 'duration', 'when'],
        handler: () => {
            if (!userData.selectedCareer) return null;
            const careerInfo = allBranches[userData.branch]?.careers[userData.selectedCareer];
            if (!careerInfo) return null;
            const timeMap = {
                '1st year': '3-4 years (focus on fundamentals)',
                '2nd year': '2-3 years (start specialization)',
                '3rd year': '1-2 years (build projects, internships)',
                '4th year': '6-12 months (job preparation)',
                'Graduate': '3-6 months (upskilling)'
            };
            return `<strong>⏰ Timeline to become job-ready in ${userData.selectedCareer}:</strong><br><br>` +
                `• Based on ${userData.year}: ${timeMap[userData.year] || '1-2 years'}<br>` +
                `• Recommended path: ${careerInfo.timeline}<br><br>` +
                `<em>💡 Dedicate 2-3 hours daily for consistent progress!</em>`;
        }
    }
];

const generalHandlers = [
    {
        keywords: ['hello', 'hi', 'hey'],
        handler: (q) => `Hello${userData.name ? ' ' + userData.name : ''}! 👋 I'm your AI Career Assistant. How can I help with your ${userData.branch || 'career'} journey today?`
    },
    {
        keywords: ['thank', 'thanks'],
        handler: () => `You're welcome${userData.name ? ' ' + userData.name : ''}! 😊 I'm here to help. Feel free to ask more questions about ${userData.selectedCareer || 'your career path'}.`
    },
    {
        keywords: ['weather', 'movie', 'game', 'sport', 'politics', 'personal'],
        handler: () => "🎓 I'm specialized in career guidance and education. I can help you with:<br><br>" +
            "• Career path selection<br>" +
            "• Skills to learn<br>" +
            "• Project ideas<br>" +
            "• Learning resources<br>" +
            "• Job preparation<br>" +
            "• Resume building<br>" +
            "• Interview preparation<br><br>" +
            "Please ask me about your career development!"
    }
];

function fallbackRuleBasedHandler(question) {
    const lowerQ = question.toLowerCase().trim();
    
    // Try resume handlers
    for (const h of resumeHandlers) {
        if (h.keywords.some(kw => lowerQ.includes(kw))) {
            return h.handler(question);
        }
    }
    
    // Try career handlers
    for (const h of careerHandlers) {
        if (h.keywords.some(kw => lowerQ.includes(kw))) {
            const resp = h.handler(question);
            if (resp) return resp;
        }
    }
    
    // Try general handlers
    for (const h of generalHandlers) {
        if (h.keywords.some(kw => lowerQ.includes(kw))) {
            return h.handler(question);
        }
    }
    
    // Default response (similar to your old default)
    return `I understand you're asking about "${question}". As your career assistant, I can help you with:<br><br>
            • Choosing the right career path in ${userData.branch || 'engineering'}<br>
            • Skills development roadmap<br>
            • Project portfolio building<br>
            • Learning resources with verified links<br>
            • Resume building and optimization<br>
            • Job search strategies<br>
            • Interview preparation<br><br>
            Could you please rephrase your question related to career development?`;
}

// ==================== BRANCH NORMALIZATION ====================
function normalizeBranch(input) {
    const branchMap = {
        'cse': 'Computer Science',
        'cs': 'Computer Science',
        'computer science': 'Computer Science',
        'computer': 'Computer Science',
        'comps': 'Computer Science',
        'computer engineering': 'Computer Science',
        'ece': 'Electronics & Communication',
        'electronics': 'Electronics & Communication',
        'electronics and communication': 'Electronics & Communication',
        'ec': 'Electronics & Communication',
        'e&c': 'Electronics & Communication',
        'mech': 'Mechanical Engineering',
        'mechanical': 'Mechanical Engineering',
        'mechanical engineering': 'Mechanical Engineering',
        'me': 'Mechanical Engineering',
        'civil': 'Civil Engineering',
        'civil engineering': 'Civil Engineering',
        'ce': 'Civil Engineering',
        'ee': 'Electrical Engineering',
        'electrical': 'Electrical Engineering',
        'electrical engineering': 'Electrical Engineering',
        'eee': 'Electrical Engineering',
        'chem': 'Chemical Engineering',
        'chemical': 'Chemical Engineering',
        'chemical engineering': 'Chemical Engineering',
        'ch': 'Chemical Engineering'
    };
    
    const lowerInput = input.toLowerCase().trim();
    
    // Direct match
    if (branchMap[lowerInput]) return branchMap[lowerInput];
    
    // Partial match
    for (const [key, value] of Object.entries(branchMap)) {
        if (lowerInput.includes(key) || key.includes(lowerInput)) return value;
    }
    
    // Check for common stems
    if (lowerInput.includes('mech') || lowerInput.includes('mechanical')) return 'Mechanical Engineering';
    if (lowerInput.includes('civil')) return 'Civil Engineering';
    if (lowerInput.includes('electrical') || lowerInput.includes('ee')) return 'Electrical Engineering';
    if (lowerInput.includes('chemical') || lowerInput.includes('chem')) return 'Chemical Engineering';
    if (lowerInput.includes('computer') || lowerInput.includes('cs') || lowerInput.includes('cse')) return 'Computer Science';
    if (lowerInput.includes('electronics') || lowerInput.includes('ece') || lowerInput.includes('ec')) return 'Electronics & Communication';
    
    return input; // no match
}

// ==================== ROADMAP GENERATION ====================
function generateDetailedRoadmap(choice) {
    const careerInfo = allBranches[userData.branch]?.careers[userData.selectedCareer];
    if (!careerInfo) {
        addBotMessage("I couldn't find career information. Please restart and select a valid career path.");
        return;
    }
    
    const choiceNum = parseInt(choice) || ROADMAP_OPTIONS.ALL;
    
    let response = `
        <div class="space-y-4">
            <div class="text-center mb-6">
                <h3 class="text-2xl font-bold gradient-text mb-2">🎯 Your Personalized Career Roadmap</h3>
                <p class="text-gray-300">${userData.name} • ${userData.branch} • ${userData.year} Student</p>
                <div class="inline-flex items-center px-4 py-2 mt-3 rounded-full bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-500/30">
                    <i class="fas ${allBranches[userData.branch]?.icon || 'fas fa-briefcase'} text-purple-300 mr-2"></i>
                    <span class="font-semibold text-white">${userData.selectedCareer}</span>
                </div>
            </div>
    `;
    
    // Always show overview
    response += `
        <div class="glass rounded-xl p-5">
            <h4 class="font-semibold text-white mb-3 flex items-center">
                <i class="fas fa-map text-blue-400 mr-2"></i> Career Overview
            </h4>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div class="bg-gray-800/50 rounded-lg p-3">
                    <p class="text-xs text-gray-400 mb-1">Timeline</p>
                    <p class="font-bold text-white">${careerInfo.timeline}</p>
                </div>
                <div class="bg-gray-800/50 rounded-lg p-3">
                    <p class="text-xs text-gray-400 mb-1">Difficulty</p>
                    <p class="font-bold text-white">${careerInfo.difficulty}</p>
                </div>
                <div class="bg-gray-800/50 rounded-lg p-3">
                    <p class="text-xs text-gray-400 mb-1">Demand</p>
                    <p class="font-bold ${careerInfo.demand === 'Very High' || careerInfo.demand === 'Extremely High' ? 'text-green-400' : 'text-yellow-400'}">${careerInfo.demand}</p>
                </div>
                <div class="bg-gray-800/50 rounded-lg p-3">
                    <p class="text-xs text-gray-400 mb-1">Avg Salary</p>
                    <p class="font-bold text-white">${careerInfo.salary.split('•')[0]}</p>
                </div>
            </div>
        </div>
    `;
    
    if (choiceNum === ROADMAP_OPTIONS.FULL || choiceNum === ROADMAP_OPTIONS.ALL) {
        response += `
            <div class="glass rounded-xl p-5">
                <h4 class="font-semibold text-white mb-3 flex items-center">
                    <i class="fas fa-road text-purple-400 mr-2"></i> Complete Roadmap
                </h4>
                <div class="space-y-4">
                    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div class="p-4 rounded-lg bg-gradient-to-br from-blue-500/10 to-blue-500/5 border border-blue-500/20">
                            <div class="text-center mb-2">
                                <div class="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center mx-auto mb-2">
                                    <span class="text-white font-bold">1</span>
                                </div>
                                <p class="font-semibold text-white">Month 1-3</p>
                                <p class="text-xs text-gray-400">Foundation</p>
                            </div>
                            <ul class="text-xs text-gray-300 space-y-1">
                                <li>• Learn core concepts</li>
                                <li>• Setup development environment</li>
                                <li>• Complete basic tutorials</li>
                            </ul>
                        </div>
                        
                        <div class="p-4 rounded-lg bg-gradient-to-br from-purple-500/10 to-purple-500/5 border border-purple-500/20">
                            <div class="text-center mb-2">
                                <div class="w-10 h-10 rounded-full bg-purple-500 flex items-center justify-center mx-auto mb-2">
                                    <span class="text-white font-bold">2</span>
                                </div>
                                <p class="font-semibold text-white">Month 4-6</p>
                                <p class="text-xs text-gray-400">Projects</p>
                            </div>
                            <ul class="text-xs text-gray-300 space-y-1">
                                <li>• Build 2 beginner projects</li>
                                <li>• Learn version control (Git)</li>
                                <li>• Join online communities</li>
                            </ul>
                        </div>
                        
                        <div class="p-4 rounded-lg bg-gradient-to-br from-green-500/10 to-green-500/5 border border-green-500/20">
                            <div class="text-center mb-2">
                                <div class="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center mx-auto mb-2">
                                    <span class="text-white font-bold">3</span>
                                </div>
                                <p class="font-semibold text-white">Month 7-9</p>
                                <p class="text-xs text-gray-400">Advanced</p>
                            </div>
                            <ul class="text-xs text-gray-300 space-y-1">
                                <li>• Complete complex project</li>
                                <li>• Prepare for interviews</li>
                                <li>• Apply for internships</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
    
    if (choiceNum === ROADMAP_OPTIONS.SKILLS_ONLY || choiceNum === ROADMAP_OPTIONS.ALL) {
        response += `
            <div class="glass rounded-xl p-5">
                <h4 class="font-semibold text-white mb-3 flex items-center">
                    <i class="fas fa-tools text-blue-400 mr-2"></i> Skills to Master
                </h4>
                <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
                    ${careerInfo.skills.map((skill, index) => `
                        <div class="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-lg p-3 border border-gray-700/50">
                            <div class="flex items-center justify-between mb-2">
                                <span class="text-xs text-gray-400">Skill ${index + 1}</span>
                                <span class="text-xs ${index < 3 ? 'text-green-400' : 'text-blue-400'}">
                                    ${index < 3 ? 'Priority' : 'Advanced'}
                                </span>
                            </div>
                            <p class="font-semibold text-white">${skill}</p>
                        </div>
                    `).join('')}
                </div>
                <div class="mt-4 p-3 bg-gradient-to-r from-blue-500/10 to-cyan-500/10 rounded-lg">
                    <p class="text-sm text-gray-300">
                        <i class="fas fa-lightbulb text-yellow-400 mr-2"></i>
                        <strong>Learning Strategy:</strong> Focus on first 3 skills for 2 months, then add 2 more each month.
                    </p>
                </div>
            </div>
        `;
    }
    
    if (choiceNum === ROADMAP_OPTIONS.PROJECTS_ONLY || choiceNum === ROADMAP_OPTIONS.ALL) {
        response += `
            <div class="glass rounded-xl p-5">
                <h4 class="font-semibold text-white mb-3 flex items-center">
                    <i class="fas fa-project-diagram text-green-400 mr-2"></i> Project Portfolio
                </h4>
                <div class="space-y-3">
                    ${careerInfo.projects.map((project, index) => `
                        <div class="flex items-start space-x-3 p-3 rounded-lg ${index < 2 ? 'bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/20' : 'bg-gray-800/50'}">
                            <div class="w-8 h-8 rounded-full ${index < 2 ? 'bg-green-500' : 'bg-gray-700'} flex items-center justify-center flex-shrink-0">
                                <span class="text-white font-bold text-sm">${index + 1}</span>
                            </div>
                            <div class="flex-1">
                                <p class="font-medium text-white">${project}</p>
                                ${index < 2 ? '<p class="text-xs text-green-400 mt-1"><i class="fas fa-star mr-1"></i>Recommended to start with</p>' : ''}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }
    
    if (choiceNum === ROADMAP_OPTIONS.RESOURCES_ONLY || choiceNum === ROADMAP_OPTIONS.ALL) {
        response += `
            <div class="glass rounded-xl p-5">
                <h4 class="font-semibold text-white mb-3 flex items-center">
                    <i class="fas fa-book text-yellow-400 mr-2"></i> Verified Learning Resources
                </h4>
                <div class="space-y-3">
                    ${careerInfo.resources.map((resource, index) => `
                        <a href="${resource.url}" target="_blank" 
                           class="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-gray-800/50 to-gray-900/50 hover:from-gray-700/50 hover:to-gray-800/50 transition-all group border border-gray-700/50">
                            <div class="flex items-center space-x-3">
                                <div class="w-10 h-10 rounded-lg ${index === 0 ? 'bg-gradient-to-br from-yellow-500 to-amber-500' : resource.free ? 'bg-green-500/20' : 'bg-blue-500/20'} flex items-center justify-center">
                                    <i class="fas ${index === 0 ? 'fa-crown' : resource.free ? 'fa-gift' : 'fa-external-link-alt'} text-white"></i>
                                </div>
                                <div>
                                    <p class="font-medium text-white group-hover:text-blue-300 transition-colors">${resource.name}</p>
                                    <p class="text-xs text-gray-400">${resource.free ? 'Free Resource' : 'Paid Course'} • ${index === 0 ? 'Best for beginners' : 'Advanced learning'}</p>
                                </div>
                            </div>
                            <i class="fas fa-chevron-right text-gray-500 group-hover:text-blue-400 transition-colors"></i>
                        </a>
                    `).join('')}
                </div>
                <div class="mt-4 p-3 bg-gradient-to-r from-yellow-500/10 to-amber-500/10 rounded-lg border border-yellow-500/20">
                    <p class="text-sm text-gray-300">
                        <i class="fas fa-exclamation-circle text-yellow-400 mr-2"></i>
                        <strong>Note:</strong> All links open in new tabs. Start with the crowned resource - it's curated for beginners!
                    </p>
                </div>
            </div>
        `;
    }
    
    // Year-based action plan
    const plans = {
        '1st year': [
            'Focus on college fundamentals and CGPA',
            'Join coding/technical clubs and societies',
            'Build basic programming and technical skills',
            'Explore different career options through workshops'
        ],
        '2nd year': [
            'Choose specialization area of interest',
            'Start building small projects in chosen field',
            'Learn industry-relevant tools and software',
            'Network with seniors and alumni'
        ],
        '3rd year': [
            'Build 2 major portfolio projects',
            'Apply for summer internships',
            'Prepare for campus placements',
            'Learn interview and soft skills'
        ],
        '4th year': [
            'Finalize job/internship offers',
            'Complete final year project',
            'Polish resume and LinkedIn profile',
            'Prepare for company onboarding'
        ],
        'Graduate': [
            'Upskill with advanced certification courses',
            'Build professional portfolio website',
            'Network actively on LinkedIn',
            'Apply for entry-level positions'
        ]
    };
    
    const userPlan = plans[userData.year] || plans['3rd year'];
    
    response += `
        <div class="glass rounded-xl p-5">
            <h4 class="font-semibold text-white mb-3 flex items-center">
                <i class="fas fa-calendar-check text-purple-400 mr-2"></i> ${userData.year.toUpperCase()} Action Plan
            </h4>
            <div class="space-y-3">
                ${userPlan.map((task, index) => `
                    <div class="flex items-center space-x-3 p-3 rounded-lg bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20">
                        <div class="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center flex-shrink-0">
                            <span class="text-white font-bold text-sm">${index + 1}</span>
                        </div>
                        <p class="text-gray-300">${task}</p>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    
    // Next steps
    response += `
        <div class="glass rounded-xl p-5 border border-green-500/20">
            <h4 class="font-semibold text-green-300 mb-3 flex items-center">
                <i class="fas fa-rocket text-green-400 mr-2"></i> Ready to Start?
            </h4>
            <p class="text-gray-300 mb-3">Your personalized journey begins now! Here's what to do next:</p>
            <ol class="space-y-2 text-sm">
                <li class="flex items-center">
                    <span class="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                        <i class="fas fa-check text-white text-xs"></i>
                    </span>
                    <span class="text-gray-300">Bookmark this page for future reference</span>
                </li>
                <li class="flex items-center">
                    <span class="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                        <span class="text-white text-xs font-bold">2</span>
                    </span>
                    <span class="text-gray-300">Start with the first skill/resource today</span>
                </li>
                <li class="flex items-center">
                    <span class="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center mr-3 flex-shrink-0">
                        <span class="text-white text-xs font-bold">3</span>
                    </span>
                    <span class="text-gray-300">Set up weekly learning goals</span>
                </li>
            </ol>
        </div>
        
        <div class="text-center mt-6">
            <p class="text-gray-400 text-sm">
                <strong>💡 Pro Tip:</strong> You can now ask me specific questions like:<br>
                "What skills should I learn first?" • "Show me project ideas" • "Give me learning links"<br>
                "What's the salary range?" • "Which companies hire for this?" • "How to build resume?"
            </p>
        </div>
    `;
    
    response += `</div>`;
    
    addBotMessage('<div class="typing-dots"><span></span><span></span><span></span></div>');
    setTimeout(() => {
        const lastMsg = document.getElementById('chatMessages').lastElementChild;
        if (lastMsg) {
            const contentDiv = lastMsg.querySelector('#botMessageContent');
            if (contentDiv) {
                contentDiv.innerHTML = response;
                scrollToBottom();
            }
        }
    }, 2000);
}

// ==================== SIDEBAR FUNCTIONS ====================
function updateCareerOptions(branch) {
    const container = document.querySelector('.career-options-container');
    if (!container) return;
    
    const careers = allBranches[branch]?.careers;
    if (!careers) {
        container.innerHTML = `<div class="text-center py-4 text-gray-500">
            <i class="fas fa-exclamation-triangle mb-2"></i>
            <p class="text-sm">No career data available for this branch</p>
        </div>`;
        return;
    }
    
    let html = '';
    Object.entries(careers).forEach(([career, data]) => {
        html += `
            <button onclick="selectCareerFromSidebar('${career}')" 
                    class="w-full text-left p-3 rounded-lg hover:bg-gray-800/50 transition-all flex items-center space-x-3 group">
                <div class="w-8 h-8 rounded-lg ${allBranches[branch]?.color || 'bg-gray-500/20'} flex items-center justify-center group-hover:opacity-80 transition-all">
                    <i class="${allBranches[branch]?.icon || 'fas fa-briefcase'} text-white"></i>
                </div>
                <div>
                    <p class="font-medium text-white">${career}</p>
                    <p class="text-xs text-gray-400">${data.skills.slice(0, 2).join(', ')}</p>
                </div>
            </button>
        `;
    });
    container.innerHTML = html;
}

function selectCareerFromSidebar(career) {
    if (userData.step >= 3) {
        userData.selectedCareer = career;
        document.getElementById('userInterestDisplay').textContent = career;
        saveUserData();
        addBotMessage(`✅ Switched to <strong>${career}</strong> in ${userData.branch}! I've updated your career path. Ask me anything about this field or say "roadmap" for detailed plan.`);
        updateProgress();
    } else {
        addBotMessage("Please complete your profile first by answering the questions above!");
    }
}

// ==================== DEMO MODE ====================
function quickFillDemo() {
    userData = {
        name: 'Alex Johnson',
        branch: 'Computer Science',
        year: '3rd year',
        selectedCareer: 'Software Development',
        step: 5,
        complete: true
    };
    saveUserData();
    
    document.getElementById('userNameDisplay').textContent = userData.name;
    document.getElementById('userBranchDisplay').textContent = userData.branch;
    document.getElementById('userYearDisplay').textContent = userData.year;
    document.getElementById('userInterestDisplay').textContent = userData.selectedCareer;
    updateCareerOptions(userData.branch);
    
    // Simulate conversation steps with delays
    const steps = [
        () => addUserMessage(userData.name),
        () => addBotMessage("Nice to meet you, Alex!"),
        () => addUserMessage(userData.branch),
        () => addBotMessage("Great choice! Computer Science has excellent opportunities."),
        () => addUserMessage(userData.year),
        () => addBotMessage("Perfect timing! 3rd year is ideal for specialization."),
        () => addUserMessage(userData.selectedCareer),
        () => addBotMessage("Excellent choice! Software Development is in high demand."),
        () => addUserMessage('5'),
        () => generateDetailedRoadmap('5')
    ];
    
    let i = 0;
    function runStep() {
        if (i < steps.length) {
            steps[i]();
            i++;
            setTimeout(runStep, 800);
        }
    }
    runStep();
}

// ==================== START OVER ====================
function startOver() {
    userData = {
        name: '',
        branch: '',
        year: '',
        selectedCareer: null,
        step: 0,
        complete: false
    };
    saveUserData();
    
    document.getElementById('userNameDisplay').textContent = 'Guest User';
    document.getElementById('userBranchDisplay').textContent = 'Select Your Branch';
    document.getElementById('userYearDisplay').textContent = '-';
    document.getElementById('userInterestDisplay').textContent = '-';
    
    const container = document.querySelector('.career-options-container');
    if (container) {
        container.innerHTML = `<div class="text-center py-4 text-gray-500">
            <i class="fas fa-info-circle mb-2"></i>
            <p class="text-sm">Select your branch to see career options</p>
        </div>`;
    }
    
    const chat = document.getElementById('chatMessages');
    while (chat.children.length > 1) chat.lastChild.remove();
    
    updateProgress();
    setTimeout(() => addBotMessage(conversationSteps[0].question), 500);
}

// ==================== UTILITIES ====================
function showExample() {
    addBotMessage("💡 <strong>Example responses:</strong><br><br>" +
        "• <span class='text-blue-300'>'Alex'</span> (for name)<br>" +
        "• <span class='text-blue-300'>'Computer Science'</span> or <span class='text-blue-300'>'CSE'</span> (for branch)<br>" +
        "• <span class='text-blue-300'>'3rd year'</span> (for year)<br>" +
        "• <span class='text-blue-300'>'Software Development'</span> (for career)<br>" +
        "• <span class='text-blue-300'>'5'</span> (for complete roadmap)<br><br>" +
        "You can also use Demo Mode for instant setup!");
}

function showBranchOptions() {
    const info = `
        <div class="space-y-3">
            <h4 class="font-semibold text-white mb-2">🎓 Available Engineering Branches:</h4>
            <div class="grid grid-cols-2 gap-2">
                <div class="bg-blue-500/10 p-2 rounded-lg">
                    <p class="font-medium text-white">Computer Science</p>
                    <p class="text-xs text-gray-400">Software, AI, Cybersecurity, Data Science</p>
                </div>
                <div class="bg-purple-500/10 p-2 rounded-lg">
                    <p class="font-medium text-white">Electronics & Communication</p>
                    <p class="text-xs text-gray-400">VLSI, Embedded Systems, Telecommunications</p>
                </div>
                <div class="bg-green-500/10 p-2 rounded-lg">
                    <p class="font-medium text-white">Mechanical Engineering</p>
                    <p class="text-xs text-gray-400">Automotive, Robotics, HVAC, Design</p>
                </div>
                <div class="bg-yellow-500/10 p-2 rounded-lg">
                    <p class="font-medium text-white">Civil Engineering</p>
                    <p class="text-xs text-gray-400">Structural, Construction, Environmental</p>
                </div>
                <div class="bg-red-500/10 p-2 rounded-lg">
                    <p class="font-medium text-white">Electrical Engineering</p>
                    <p class="text-xs text-gray-400">Power Systems, Renewable Energy, Control</p>
                </div>
                <div class="bg-cyan-500/10 p-2 rounded-lg">
                    <p class="font-medium text-white">Chemical Engineering</p>
                    <p class="text-xs text-gray-400">Process, Petroleum, Pharmaceuticals</p>
                </div>
            </div>
            <p class="text-sm text-gray-300 mt-2">You can type the full branch name or use abbreviations like CSE, ECE, etc.</p>
        </div>
    `;
    addBotMessage(info, false);
}

function updateProgress() {
    let progress = 0;
    if (userData.name) progress += 20;
    if (userData.branch) progress += 20;
    if (userData.year) progress += 20;
    if (userData.selectedCareer) progress += 20;
    if (userData.complete) progress += 20;
    
    const bar = document.getElementById('progressBar');
    const text = document.getElementById('progressText');
    if (bar && text) {
        bar.style.width = progress + '%';
        text.textContent = progress + '%';
        if (progress === 100) bar.classList.add('pulse');
        else bar.classList.remove('pulse');
    }
}

function scrollToBottom() {
    const chat = document.getElementById('chatMessages');
    if (chat) chat.scrollTop = chat.scrollHeight;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function findMatchingCareer(input, careers) {
    const lower = input.toLowerCase();
    return careers.find(c => lower.includes(c.toLowerCase()) || c.toLowerCase().includes(lower)) || null;
}

function isValidYear(year) {
    return /(1st|2nd|3rd|4th|first|second|third|fourth|freshman|sophomore|junior|senior|graduate)/i.test(year);
}

// ==================== FOOTER ACTIONS ====================
function savePlan() {
    if (!userData.name) {
        alert("Please complete your profile first!");
        return;
    }
    alert("✅ Your career plan has been saved locally!");
    addBotMessage("💾 Your career plan has been saved to your browser's local storage. It will be here when you return.");
}

function generateResume() {
    if (!userData.name) {
        alert("Please complete your profile first!");
        return;
    }
    addBotMessage("📄 Opening a professional resume builder in a new tab...");
    setTimeout(() => window.open('https://resume.io/create-resume', '_blank'), 1000);
}

function sharePlan() {
    if (!userData.name) {
        alert("Please complete your profile first!");
        return;
    }
    const text = `My NextGen Career Plan:\nName: ${userData.name}\nBranch: ${userData.branch}\nYear: ${userData.year}\nCareer: ${userData.selectedCareer}`;
    if (navigator.share) {
        navigator.share({ title: 'My Career Plan', text, url: window.location.href });
    } else {
        prompt("Copy this link to share:", window.location.href);
    }
}

// ==================== MOBILE SIDEBAR TOGGLE ====================
function toggleSidebar() {
    const sidebar = document.querySelector('aside');
    if (sidebar) sidebar.classList.toggle('sidebar-visible');
}