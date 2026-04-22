# intelligent_responder.py
import json
import re
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import pickle
import os

class IntelligentCareerResponder:
    def __init__(self, knowledge_file='career_knowledge.json'):
        self.knowledge_file = knowledge_file
        self.knowledge_base = None
        self.vectorizer = TfidfVectorizer(stop_words='english', max_features=1000)
        self.load_knowledge_base()
        self.prepare_qa_corpus()
        
    def load_knowledge_base(self):
        """Load the comprehensive knowledge base"""
        try:
            with open(self.knowledge_file, 'r', encoding='utf-8') as f:
                self.knowledge_base = json.load(f)
            print(f"[OK] Loaded knowledge base from {self.knowledge_file}")
        except Exception as e:
            print(f"[ERROR] Failed to load knowledge base: {e}")
            self.knowledge_base = {}
    
    def prepare_qa_corpus(self):
        """Prepare QA corpus for semantic search"""
        self.questions = []
        self.answers = []
        
        if not self.knowledge_base:
            return
        
        # Extract questions from QA knowledge base
        qa_sections = ['skills_development', 'salary_information', 
                      'learning_resources', 'career_guidance', 'project_ideas']
        
        for section in qa_sections:
            if section in self.knowledge_base.get('qa_knowledge_base', {}):
                for qa in self.knowledge_base['qa_knowledge_base'][section]:
                    self.questions.append(qa['question'].lower())
                    self.answers.append(qa['answer'])
        
        # Add degree/branch/career information
        if 'degree_branch_mapping' in self.knowledge_base:
            for degree, branches in self.knowledge_base['degree_branch_mapping'].items():
                for branch, info in branches.items():
                    # Add degree questions
                    self.questions.append(f"what is {degree}")
                    self.answers.append(f"{degree} focuses on {info.get('description', 'this field')}")
                    
                    # Add branch questions
                    self.questions.append(f"what is {branch}")
                    self.answers.append(f"{branch} is a branch of {degree}. {info.get('description', '')}")
                    
                    # Add career path questions
                    if 'career_paths' in info:
                        for career in info['career_paths']:
                            self.questions.append(f"what is {career['name']}")
                            self.answers.append(f"{career['name']}: {career['description']}. Skills needed: {', '.join(career['skills'][:3])}...")
        
        # Vectorize questions
        if self.questions:
            self.question_vectors = self.vectorizer.fit_transform(self.questions)
    
    def find_best_answer(self, user_question, threshold=0.3):
        """Find the best matching answer using semantic similarity"""
        if not self.questions or not hasattr(self, 'question_vectors'):
            return None
        
        # Vectorize user question
        user_vector = self.vectorizer.transform([user_question.lower()])
        
        # Calculate similarity scores
        similarities = cosine_similarity(user_vector, self.question_vectors)
        
        # Find best match
        best_idx = np.argmax(similarities)
        best_score = similarities[0][best_idx]
        
        if best_score >= threshold:
            return self.answers[best_idx], best_score
        
        return None
    
    def extract_career_info(self, degree, branch, career_name):
        """Extract detailed career information"""
        try:
            if (degree in self.knowledge_base.get('degree_branch_mapping', {}) and
                branch in self.knowledge_base['degree_branch_mapping'][degree]):
                
                branch_info = self.knowledge_base['degree_branch_mapping'][degree][branch]
                
                if 'career_paths' in branch_info:
                    for career in branch_info['career_paths']:
                        if career['name'].lower() == career_name.lower():
                            return career
                
                # Try partial match
                for career in branch_info.get('career_paths', []):
                    if career_name.lower() in career['name'].lower():
                        return career
            
            return None
        except:
            return None
    
    def get_degree_options(self):
        """Get available degree options"""
        if 'degree_branch_mapping' in self.knowledge_base:
            return list(self.knowledge_base['degree_branch_mapping'].keys())
        return []
    
    def get_branch_options(self, degree):
        """Get branch options for a degree"""
        if (degree in self.knowledge_base.get('degree_branch_mapping', {})):
            return list(self.knowledge_base['degree_branch_mapping'][degree].keys())
        return []
    
    def get_career_options(self, degree, branch):
        """Get career options for a branch"""
        try:
            if (degree in self.knowledge_base.get('degree_branch_mapping', {}) and
                branch in self.knowledge_base['degree_branch_mapping'][degree]):
                
                branch_info = self.knowledge_base['degree_branch_mapping'][degree][branch]
                return [career['name'] for career in branch_info.get('career_paths', [])]
        except:
            pass
        return []
    
    def generate_detailed_response(self, user_input, user_context=None):
        """Generate detailed response based on user input and context"""
        user_input_lower = user_input.lower()
        
        # Check for greeting
        if any(word in user_input_lower for word in ['hello', 'hi', 'hey', 'greetings']):
            return self.knowledge_base.get('general_responses', {}).get('greeting', 'Hello! How can I help you?')
        
        # Check for help
        if any(word in user_input_lower for word in ['help', 'what can you do', 'features']):
            return self.knowledge_base.get('general_responses', {}).get('help', 'I can help with career guidance.')
        
        # Try to find answer in QA knowledge base
        best_match = self.find_best_answer(user_input)
        if best_match:
            answer, confidence = best_match
            if confidence > 0.4:  # Good match threshold
                return answer
        
        # Check if it's asking about specific career/topic
        career_keywords = ['software', 'web', 'data', 'cyber', 'cloud', 'ai', 'machine learning', 
                          'developer', 'engineer', 'analyst', 'designer', 'administrator']
        
        if any(keyword in user_input_lower for keyword in career_keywords):
            # Try to extract and respond about specific career
            for keyword in career_keywords:
                if keyword in user_input_lower:
                    # Look for this career in knowledge base
                    for degree in self.knowledge_base.get('degree_branch_mapping', {}).values():
                        for branch_info in degree.values():
                            for career in branch_info.get('career_paths', []):
                                if keyword in career['name'].lower():
                                    response = f"**{career['name']}**\n\n"
                                    response += f"**Description:** {career['description']}\n\n"
                                    response += f"**Key Skills:** {', '.join(career['skills'][:5])}\n\n"
                                    response += f"**Salary Range:** {career.get('salary_range', 'Varies')}\n\n"
                                    response += f"**Companies:** {', '.join(career.get('companies', ['Various'])[:3])}"
                                    return response
        
        # Check for salary-related questions
        if any(word in user_input_lower for word in ['salary', 'earn', 'pay', 'income', 'package']):
            return self.generate_salary_response(user_input_lower)
        
        # Check for resource-related questions
        if any(word in user_input_lower for word in ['learn', 'resource', 'course', 'tutorial', 'book', 'study']):
            return self.generate_resource_response()
        
        # Check for project-related questions
        if any(word in user_input_lower for word in ['project', 'build', 'portfolio', 'create']):
            return self.generate_project_response(user_input_lower)
        
        # Check for interview-related questions
        if any(word in user_input_lower for word in ['interview', 'resume', 'cv', 'job search', 'apply']):
            return self.generate_interview_response()
        
        # If no good match, check if it's career-related
        career_related_words = ['career', 'job', 'skill', 'programming', 'coding', 'technology', 
                               'computer', 'it', 'information technology', 'study', 'education']
        
        if any(word in user_input_lower for word in career_related_words):
            # Provide general career guidance
            return self.knowledge_base.get('general_responses', {}).get('fallback', '').format(query=user_input)
        
        # Unrelated question
        return self.knowledge_base.get('general_responses', {}).get('unrelated', 
            "I specialize in career guidance. Please ask questions related to education, careers, technology, or skill development.")
    
    def generate_salary_response(self, query):
        """Generate salary-related response"""
        salary_info = """
        **Salary Information for IT Careers in India (2024):**
        
        **Entry Level (0-2 years):**
        • Software Developer: ₹4-8 LPA
        • Web Developer: ₹3-6 LPA  
        • Data Analyst: ₹4-7 LPA
        • Network Engineer: ₹3-5 LPA
        • System Administrator: ₹3-5 LPA
        
        **Mid Level (3-5 years):**
        • Senior Developer: ₹10-20 LPA
        • Data Scientist: ₹12-25 LPA
        • Cloud Engineer: ₹10-18 LPA
        • Cybersecurity Analyst: ₹8-15 LPA
        • DevOps Engineer: ₹12-22 LPA
        
        **Senior Level (5+ years):**
        • Tech Lead: ₹20-35 LPA
        • Data Science Manager: ₹25-45 LPA
        • Cloud Architect: ₹25-50 LPA
        • Cybersecurity Manager: ₹20-40 LPA
        • Product Manager: ₹25-60 LPA
        
        **Factors affecting salary:**
        1. Location (Metro cities pay more)
        2. Company type (Product > Service)
        3. Skills & certifications
        4. Interview performance
        5. Education & projects
        
        **Highest paying skills currently:**
        • Machine Learning/AI
        • Cloud Architecture (AWS/Azure)
        • Cybersecurity
        • Blockchain
        • DevOps & Automation
        """
        return salary_info
    
    def generate_resource_response(self):
        """Generate learning resource response"""
        resources = """
        **Recommended Learning Resources:**
        
        **Free Platforms:**
        • FreeCodeCamp (certifications & projects)
        • Coursera (audit courses from universities)
        • edX (MIT, Harvard courses)
        • YouTube channels: Web Dev Simplified, Traversy Media, FreeCodeCamp, TechWorld with Nana
        • GitHub Learning Lab
        • MDN Web Docs (web technologies)
        • W3Schools (tutorials & references)
        
        **Paid Platforms (Wait for sales):**
        • Udemy (courses at ₹399-499)
        • Pluralsight (technology skills)
        • Frontend Masters (frontend focus)
        • LinkedIn Learning (professional skills)
        
        **Practice Platforms:**
        • LeetCode (coding interview preparation)
        • HackerRank (coding challenges)
        • Codewars (coding katas)
        • Frontend Mentor (frontend projects)
        • Kaggle (data science competitions)
        • TryHackMe (cybersecurity labs)
        
        **Books:**
        • "You Don't Know JS" series
        • "Clean Code" by Robert Martin
        • "The Pragmatic Programmer"
        • "Cracking the Coding Interview"
        • "Design of Everyday Things"
        
        **Learning Strategy:**
        1. Follow structured curriculum
        2. Code daily (30 mins minimum)
        3. Build projects (apply learning)
        4. Join communities (Discord, Reddit)
        5. Get feedback on your code
        6. Teach others (reinforces learning)
        """
        return resources
    
    def generate_project_response(self, query):
        """Generate project ideas response"""
        projects = """
        **Project Ideas for Your Portfolio:**
        
        **Beginner Projects (1-2 weeks):**
        1. Personal Portfolio Website
        2. Todo List Application
        3. Calculator
        4. Weather App
        5. Quiz Game
        
        **Intermediate Projects (2-4 weeks):**
        1. E-commerce Website
        2. Blog Platform with CMS
        3. Expense Tracker
        4. Recipe Finder App
        5. Chat Application
        
        **Advanced Projects (1-2 months):**
        1. Social Media Clone
        2. Real-time Dashboard
        3. Machine Learning Model Deployment
        4. Mobile App with Backend
        5. Automation Tool
        
        **Project Guidelines:**
        • Start simple, add features gradually
        • Use version control (Git)
        • Write clean, documented code
        • Deploy online (Netlify, Heroku, Vercel)
        • Get user feedback
        • Write README with screenshots
        
        **Tech Stack Suggestions:**
        • Frontend: React.js, Vue.js, HTML/CSS
        • Backend: Node.js, Python (Django/Flask)
        • Database: MongoDB, PostgreSQL, MySQL
        • Deployment: Netlify, Vercel, Heroku, AWS
        
        **Showcase Your Projects:**
        1. GitHub repository with clean code
        2. Live demo link
        3. Project documentation
        4. Video demonstration
        5. Blog post about challenges & solutions
        """
        return projects
    
    def generate_interview_response(self):
        """Generate interview preparation response"""
        interview = """
        **Interview Preparation Guide:**
        
        **Technical Preparation:**
        1. **Coding Problems:** Solve 100+ LeetCode problems (focus on medium difficulty)
        2. **System Design:** Study scalability, databases, caching, load balancing
        3. **CS Fundamentals:** Review OS, DBMS, Networks, OOP concepts
        4. **Framework Knowledge:** Know your tech stack deeply
        
        **Behavioral Preparation:**
        1. **STAR Method:** Situation, Task, Action, Result for all experiences
        2. **Common Questions:** Prepare answers for strengths/weaknesses, conflicts, achievements
        3. **Company Research:** Understand their products, culture, recent news
        4. **Your Questions:** Prepare 5-10 questions for the interviewer
        
        **Resume Preparation:**
        1. **Quantify Achievements:** "Improved performance by 40%" not "Worked on optimization"
        2. **Action Verbs:** Developed, Implemented, Optimized, Led, Created
        3. **Projects:** Include GitHub links, live demos
        4. **Skills:** List relevant technologies, tools
        5. **Format:** Clean, 1-page, no errors
        
        **Mock Interviews:**
        1. Practice with friends/peers
        2. Record yourself answering questions
        3. Join interview practice platforms
        4. Get feedback and improve
        
        **Day Before Interview:**
        1. Review your projects and code
        2. Practice coding without IDE
        3. Prepare outfit and setup
        4. Get good sleep
        5. Plan to join 10 minutes early
        
        **During Interview:**
        1. Think aloud while solving problems
        2. Ask clarifying questions
        3. Write clean, readable code
        4. Test your solution with examples
        5. Stay calm and positive
        """
        return interview

# Test the responder
if __name__ == "__main__":
    responder = IntelligentCareerResponder()
    
    test_questions = [
        "What skills do I need for web development?",
        "How much salary for data science?",
        "Best resources to learn programming?",
        "Project ideas for my resume",
        "How to prepare for interviews?",
        "What is software development?",
        "Tell me about cloud computing",
        "What should I study?",
        "What is the weather today?",
        "Tell me a joke"
    ]
    
    for question in test_questions:
        print(f"\nQ: {question}")
        print(f"A: {responder.generate_detailed_response(question)[:200]}...")