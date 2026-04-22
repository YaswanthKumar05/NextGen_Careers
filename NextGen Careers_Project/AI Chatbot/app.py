# app.py - SIMPLIFIED VERSION WITHOUT scikit-learn
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import os
import re
from datetime import datetime

app = Flask(__name__, static_folder='.', static_url_path='')
CORS(app)

print("=" * 60)
print("NEXTGEN CAREERS CHATBOT - SIMPLIFIED EDITION")

print("=" * 60)

# Load career data from JavaScript file
def load_career_data():
    """Load career data from careerData.js"""
    career_data = {}
    try:
        with open('careerData.js', 'r', encoding='utf-8') as f:
            content = f.read()
        
        # Extract the allBranches object
        # Simple regex to get the data (for this specific format)
        start = content.find('const allBranches = {')
        if start != -1:
            # Find matching braces
            brace_count = 0
            end = start
            
            for i in range(start, len(content)):
                if content[i] == '{':
                    brace_count += 1
                elif content[i] == '}':
                    brace_count -= 1
                    if brace_count == 0:
                        end = i + 1
                        break
            
            js_data = content[start:end]
            # Simple conversion - in production use proper parser
            # For now, we'll use a minimal version
            
    except Exception as e:
        print(f"Error loading career data: {e}")
    
    # Use hardcoded data for simplicity
    career_data = {
        'Computer Science': {
            'icon': 'fas fa-laptop-code',
            'careers': {
                'Software Development': {
                    'skills': ['Java/Python', 'Data Structures', 'Algorithms', 'OOP', 'Git', 'SDLC'],
                    'projects': ['Library Management System', 'E-commerce Platform', 'Chat Application'],
                    'resources': [
                        {'name': 'FreeCodeCamp', 'url': 'https://freecodecamp.org', 'free': True},
                        {'name': 'LeetCode', 'url': 'https://leetcode.com', 'free': True}
                    ],
                    'timeline': '6-12 months for job readiness',
                    'salary': '₹6-20 LPA (India) • $70k-150k (US)',
                    'companies': ['Google', 'Microsoft', 'Amazon', 'Adobe', 'Flipkart'],
                    'demand': 'Very High',
                    'difficulty': 'Medium'
                }
            }
        }
    }
    
    return career_data

career_data = load_career_data()

# Simple rule-based chatbot
class SimpleCareerChatbot:
    def __init__(self):
        print("Simple Career Chatbot initialized")
    
    def get_response(self, user_input):
        """Get response based on keywords"""
        user_input_lower = user_input.lower()
        
        # Greetings
        if any(word in user_input_lower for word in ['hello', 'hi', 'hey', 'greetings']):
            return "👋 Hello! I'm your AI Career Assistant. I can help you with career guidance for all engineering branches. What's your name?"
        
        # Thanks
        if any(word in user_input_lower for word in ['thanks', 'thank you', 'thank']):
            return "You're welcome! 😊 How else can I help with your career journey?"
        
        # Goodbye
        if any(word in user_input_lower for word in ['bye', 'goodbye', 'exit', 'quit']):
            return "Goodbye! 🚀 Remember: Small daily improvements lead to big career success!"
        
        # Help
        if any(word in user_input_lower for word in ['help', 'what can you do', 'features']):
            return """🤖 **I can help you with:**
• Career guidance for all engineering branches
• Skill recommendations and roadmaps
• Project ideas for your portfolio
• Learning resources with verified links
• Resume/CV building tips
• Interview preparation
• Salary information

Start by telling me your engineering branch!"""
        
        # Skills questions
        if any(word in user_input_lower for word in ['skill', 'learn', 'study']):
            return "🎯 **Skills to learn based on career:**\n\n• **Software Dev:** Python/Java, DSA, Git, Web Tech\n• **Data Science:** Python/R, Statistics, ML, SQL\n• **Cybersecurity:** Networking, Security Tools, Linux\n• **Web Dev:** HTML/CSS, JavaScript, React, Node.js\n\nTell me your specific career interest!"
        
        # Salary questions
        if any(word in user_input_lower for word in ['salary', 'earn', 'pay', 'package']):
            return "💰 **Salary Ranges (India, Entry Level):**\n\n• Software Developer: ₹6-12 LPA\n• Data Scientist: ₹8-15 LPA\n• Web Developer: ₹4-10 LPA\n• Cybersecurity: ₹7-14 LPA\n• AI Engineer: ₹10-20 LPA\n\n*Varies by location, company, and skills*"
        
        # Resources questions
        if any(word in user_input_lower for word in ['resource', 'course', 'learn', 'tutorial']):
            return "🎓 **Free Learning Resources:**\n\n• FreeCodeCamp (certifications)\n• YouTube channels\n• Coursera (audit mode)\n• LeetCode (coding practice)\n• GitHub Learning Lab\n• MDN Web Docs\n\n**Tip:** Start with one platform and be consistent!"
        
        # Project questions
        if any(word in user_input_lower for word in ['project', 'build', 'portfolio']):
            return "🚀 **Project Ideas:**\n\n• Todo List App (Beginner)\n• Weather App (Beginner)\n• E-commerce Website (Intermediate)\n• Blog Platform (Intermediate)\n• Chat Application (Advanced)\n• ML Model Deployment (Advanced)\n\n**Start simple, add features gradually!**"
        
        # Career guidance
        if any(word in user_input_lower for word in ['career', 'job', 'profession', 'path']):
            return "🎯 **Engineering Career Paths:**\n\n• **CSE:** Software Dev, Data Science, AI/ML, Cybersecurity\n• **ECE:** VLSI Design, Embedded Systems, IoT\n• **Mechanical:** Automotive, Robotics, HVAC\n• **Civil:** Structural, Construction, Environmental\n• **Electrical:** Power Systems, Renewable Energy\n• **Chemical:** Process, Petroleum, Pharmaceuticals\n\nWhich branch are you in?"
        
        # Default response
        return "I'm here to help with your engineering career! You can ask me about:\n• Career paths in different branches\n• Skills to learn\n• Project ideas\n• Learning resources\n• Salary information\n• Resume building\n\nWhat would you like to know?"

# Initialize chatbot
chatbot = SimpleCareerChatbot()

@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('.', path)

@app.route('/api/chat', methods=['POST'])
def chat():
    try:
        data = request.json
        user_message = data.get('message', '').strip()
        
        if not user_message:
            return jsonify({'response': 'Please enter a message.'})
        
        print(f"[CHAT] User: {user_message}")
        
        # Get response
        response = chatbot.get_response(user_message)
        
        print(f"[CHAT] Bot: {response[:50]}...")
        
        return jsonify({
            'response': response,
            'timestamp': datetime.now().strftime('%H:%M:%S')
        })
        
    except Exception as e:
        print(f"[ERROR] {e}")
        return jsonify({'response': 'Server error. Please try again.'})

@app.route('/api/branches', methods=['GET'])
def get_branches():
    """Get list of available engineering branches"""
    branches = list(career_data.keys())
    return jsonify({'branches': branches})

@app.route('/api/careers/<branch>', methods=['GET'])
def get_careers(branch):
    """Get careers for a specific branch"""
    if branch in career_data:
        careers = list(career_data[branch]['careers'].keys())
        return jsonify({'branch': branch, 'careers': careers})
    return jsonify({'branch': branch, 'careers': []})

@app.route('/api/career-info/<branch>/<career>', methods=['GET'])
def get_career_info(branch, career):
    """Get detailed career information"""
    if branch in career_data and career in career_data[branch]['careers']:
        info = career_data[branch]['careers'][career]
        return jsonify({
            'success': True,
            'branch': branch,
            'career': career,
            'info': info
        })
    return jsonify({'success': False, 'message': 'Career not found'})

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'running',
        'service': 'AI Career Genius',
        'version': '3.0',
        'branches': len(career_data),
        'backend': 'simplified'
    })

if __name__ == '__main__':
    print("Server: http://localhost:5000")
    print("Simple AI Career Assistant: ACTIVE")
    print("Branches Available: " + ", ".join(career_data.keys()))
    print("=" * 60)
    print("Open the URL in browser and start chatting!")
    print("=" * 60)
    app.run(debug=True, host='0.0.0.0', port=5000)