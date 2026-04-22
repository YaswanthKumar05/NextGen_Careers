# -*- coding: utf-8 -*-
# app.py - FINAL COMPLETE VERSION WITH INTELLIGENT RESPONDER
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import os
from datetime import datetime
import re
import sys
import math
from collections import Counter
from dotenv import load_dotenv
import google.generativeai as genai

# ============ PURE-PYTHON TF-IDF (replaces numpy + scikit-learn) ============
class SimpleTfidfVectorizer:
    """Lightweight TF-IDF vectorizer using only Python stdlib."""
    def __init__(self, max_features=2000, ngram_range=(1, 1)):
        self.max_features = max_features
        self.ngram_range = ngram_range
        self.vocab = {}          # term -> index
        self.idf = {}            # term -> idf score
        self.n_docs = 0

    def _tokenize(self, text):
        tokens = re.findall(r'[a-z0-9]+', text.lower())
        ngrams = []
        min_n, max_n = self.ngram_range
        for n in range(min_n, max_n + 1):
            ngrams += [' '.join(tokens[i:i+n]) for i in range(len(tokens)-n+1)]
        return ngrams

    def fit(self, docs):
        self.n_docs = len(docs)
        df = Counter()
        all_tf = []
        for doc in docs:
            terms = set(self._tokenize(doc))
            df.update(terms)
        # Select top max_features by df
        top_terms = [t for t, _ in df.most_common(self.max_features)]
        self.vocab = {t: i for i, t in enumerate(top_terms)}
        self.idf = {t: math.log((1 + self.n_docs) / (1 + df[t])) + 1 for t in self.vocab}
        return self

    def transform(self, docs):
        result = []
        for doc in docs:
            tokens = self._tokenize(doc)
            tf = Counter(tokens)
            total = max(len(tokens), 1)
            vec = {}
            for term, idx in self.vocab.items():
                if term in tf:
                    tfidf = (tf[term] / total) * self.idf.get(term, 1.0)
                    vec[idx] = tfidf
            result.append(vec)
        return result


def _cosine_similarity(vec_a, vec_b):
    """Cosine similarity between two sparse dicts."""
    dot = sum(vec_a.get(i, 0) * vec_b.get(i, 0) for i in set(vec_a) | set(vec_b))
    norm_a = math.sqrt(sum(v*v for v in vec_a.values()))
    norm_b = math.sqrt(sum(v*v for v in vec_b.values()))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


# Load environment variables
# Load environment variables from root
env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../.env')
load_dotenv(env_path)

app = Flask(__name__, static_folder='.', static_url_path='')
CORS(app)  # Allow all origins for development
client = app.test_client()

# Configure Gemini
gemini_api_key = os.getenv("GEMINI_API_KEY")
if gemini_api_key:
    genai.configure(api_key=gemini_api_key)
    print("[OK] Gemini API key found and configured!")
else:
    print("[INFO] No Gemini API key found. Using local logic.")

# Fix Windows encoding issues
if sys.platform == "win32":
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except:
        pass

# ============ DATABASE SETUP ============
from database import UserDatabase
db = UserDatabase()
print("[OK] SQLite Database enabled and initialized")

# ============ INTELLIGENT RESPONDER SETUP ============
class IntelligentCareerResponder:
    def __init__(self, knowledge_file='career_knowledge.json'):
        # Fix path for Vercel
        base_dir = os.path.dirname(os.path.abspath(__file__))
        self.knowledge_file = os.path.join(base_dir, knowledge_file)
        
        self.knowledge_base = None
        self.vectorizer = SimpleTfidfVectorizer(max_features=1000)
        self.load_knowledge_base()
        self.prepare_semantic_corpus()
        
    def load_knowledge_base(self):
        """Load the comprehensive knowledge base"""
        try:
            with open(self.knowledge_file, 'r', encoding='utf-8') as f:
                self.knowledge_base = json.load(f)
            print("[OK] Loaded comprehensive knowledge base")
            return True
        except Exception as e:
            print(f"[ERROR] Failed to load knowledge base: {e}")
            self.knowledge_base = {
                "general_responses": {
                    "greeting": "Hello! I'm your AI Career Assistant. I can help you with career guidance, skill recommendations, learning paths, salary information, project ideas, and interview preparation.",
                    "unrelated": "I specialize in career guidance and technical education. Please ask me questions related to careers, education, skills, technology, or learning.",
                    "help": "I can help you with career planning, skill development, learning resources, salary information, project ideas, and interview preparation.",
                    "fallback": "I understand you're asking about career-related topics. Could you be more specific about what you'd like to know?"
                }
            }
            return False
    
    def prepare_semantic_corpus(self):
        """Prepare semantic corpus and QA corpus for search"""
        # 1. Semantic Corpus Labels/Texts
        self.corpus_labels = [
            'roadmap', 'salary', 'skills', 'resources', 'projects', 
            'interview', 'career_advice', 'education', 'job_market'
        ]
        self.corpus_texts = [
            "career roadmap learning path career track 6 month plan roadmap for beginners",
            "salary earn money pay package income lpa CTC annual compensation package expectation pay-scale earnings",
            "skills required what should i learn core skills technical skills competencies frameworks libraries technologies frameworks stack",
            "learning resources books courses tutorials where to learn platforms documentation links references guides youtube freecodecamp documentation-links",
            "project ideas portfolio build projects what to build github projects capstone implementation",
            "interview preparation resume building cv tips jobs search how to get job placement prep",
            "general career advice guidance success tips professional development coaching",
            "education qualifications degrees branches study guide university college academic",
            "job market trends growth demand future of careers market outlook industry"
        ]
        
        # 2. Degree and Branch Labels/Texts
        if self.knowledge_base and 'degree_branch_mapping' in self.knowledge_base:
            for degree, branches in self.knowledge_base['degree_branch_mapping'].items():
                self.corpus_labels.append(f"degree_specific:{degree.lower()}")
                self.corpus_texts.append(f"what is {degree} info about {degree} degree")
                
                for branch, info in branches.items():
                    name = branch.lower()
                    self.corpus_labels.append(f"branch_specific:{name}")
                    self.corpus_texts.append(f"what is {name} info about {name} branch description of {name}")
                    
                    if 'career_paths' in info:
                        for cp in info['career_paths']:
                            cp_name = cp['name'].lower()
                            self.corpus_labels.append(f"career_specific:{cp_name}")
                            self.corpus_texts.append(f"tell me about {cp_name} career in {cp_name} info on {cp_name}")

        # 3. QA Corpus
        self.qa_questions = []
        self.qa_answers = []
        if self.knowledge_base and 'qa_knowledge_base' in self.knowledge_base:
            for category in self.knowledge_base['qa_knowledge_base']:
                for qa in self.knowledge_base['qa_knowledge_base'][category]:
                    self.qa_questions.append(qa['question'].lower())
                    self.qa_answers.append(qa['answer'])

        # 4. Global Fit (Crucial for Vocabulary)
        all_texts = self.corpus_texts + self.qa_questions
        if all_texts:
            # Re-initialize vectorizer to catch "who", "what" etc.
            self.vectorizer = SimpleTfidfVectorizer(max_features=2000, ngram_range=(1, 2))
            self.vectorizer.fit(all_texts)
            
            # Transform both
            self.corpus_vectors = self.vectorizer.transform(self.corpus_texts)
            if self.qa_questions:
                self.qa_vectors = self.vectorizer.transform(self.qa_questions)

    def find_best_qa_match(self, user_input, threshold=0.4):
        """Find the best direct answer from the QA knowledge base"""
        if not hasattr(self, 'qa_vectors') or not self.qa_questions:
            return None
            
        user_vec = self.vectorizer.transform([user_input.lower()])[0]
        sims = [_cosine_similarity(user_vec, qv) for qv in self.qa_vectors]
        
        best_idx = max(range(len(sims)), key=lambda i: sims[i])
        if sims[best_idx] >= threshold:
            return self.qa_answers[best_idx]
        return None

    def find_best_semantic_match(self, user_input, threshold=0.15):
        """Find the best semantic match for the user input"""
        if not hasattr(self, 'corpus_vectors'):
            return None
        
        user_vec = self.vectorizer.transform([user_input.lower()])[0]
        sims = [_cosine_similarity(user_vec, cv) for cv in self.corpus_vectors]
        
        best_idx = max(range(len(sims)), key=lambda i: sims[i])
        if sims[best_idx] >= threshold:
            return self.corpus_labels[best_idx]
        return None
    
    def get_degree_options(self):
        """Get available degree options"""
        if self.knowledge_base and 'degree_branch_mapping' in self.knowledge_base:
            return list(self.knowledge_base['degree_branch_mapping'].keys())
        return ['Engineering', 'Commerce', 'Science', 'Arts/Humanities', 'Design', 'Medicine/Health']
    
    def get_branch_options(self, degree):
        """Get branch options for a degree"""
        if (self.knowledge_base and 
            'degree_branch_mapping' in self.knowledge_base and
            degree in self.knowledge_base['degree_branch_mapping']):
            
            return list(self.knowledge_base['degree_branch_mapping'][degree].keys())
        
        # Default branches based on degree
        defaults = {
            'Engineering': ['Computer Science', 'Information Technology', 'Electronics & Communication', 'Mechanical Engineering'],
            'Commerce': ['B.Com (General)', 'B.Com (Honors)', 'BBA', 'Finance & Accounting'],
            'Science': ['BCA', 'BSc Computer Science', 'BSc IT', 'Mathematics'],
            'Arts/Humanities': ['BA (General)', 'Psychology', 'Economics', 'Sociology'],
            'Design': ['B.Des', 'Graphic Design', 'Animation', 'UI/UX Design'],
            'Medicine/Health': ['MBBS', 'B.Pharm', 'Nursing', 'Physiotherapy']
        }
        return defaults.get(degree, ['General'])
    
    def get_career_options(self, degree, branch):
        """Get career options for a branch"""
        try:
            if (self.knowledge_base and 
                'degree_branch_mapping' in self.knowledge_base and
                degree in self.knowledge_base['degree_branch_mapping'] and
                branch in self.knowledge_base['degree_branch_mapping'][degree]):
                
                branch_info = self.knowledge_base['degree_branch_mapping'][degree][branch]
                if 'career_paths' in branch_info:
                    return [career['name'] for career in branch_info['career_paths']]
        except:
            pass
        
        # Default career paths based on branch
        defaults = {
            'Computer Science': ['Software Development', 'Web Development', 'Data Science & AI', 'Cybersecurity', 'Cloud & DevOps'],
            'Information Technology': ['IT Management', 'Network Administration', 'System Administration', 'Database Administration'],
            'B.Com (General)': ['Accounting & Finance', 'Banking & Insurance', 'Tax Consultant', 'Financial Analyst'],
            'BBA': ['Business Analysis', 'Marketing Management', 'HR Management', 'Operations Management'],
            'BCA': ['Software Development', 'Web Development', 'System Analysis', 'Database Administration'],
            'B.Des': ['UI/UX Design', 'Graphic Design', 'Animation', 'Product Design']
        }
        return defaults.get(branch, ['General Career'])
    
    def get_career_details(self, degree, branch, career_name):
        """Get detailed career information"""
        try:
            if (self.knowledge_base and 
                'degree_branch_mapping' in self.knowledge_base and
                degree in self.knowledge_base['degree_branch_mapping'] and
                branch in self.knowledge_base['degree_branch_mapping'][degree]):
                
                branch_info = self.knowledge_base['degree_branch_mapping'][degree][branch]
                if 'career_paths' in branch_info:
                    for career in branch_info['career_paths']:
                        if career['name'].lower() == career_name.lower():
                            return career
        except:
            pass
        return None
    
    def generate_intelligent_response(self, user_input, context=None):
        """Generate intelligent ChatGPT-like response"""
        user_input_lower = user_input.lower().strip()
        
        # 1. Check for Gemini (High Intelligence)
        if gemini_api_key:
            try:
                # Extract profile info for context
                profile = context.get('profile', {}) if context else {}
                user_name = profile.get('name', 'Student')
                branch = profile.get('branch', 'Engineering')
                year = profile.get('year', 'N/A')
                interest = profile.get('selectedCareer', profile.get('careerInterest', 'N/A'))

                # Prepare conversation history and system instruction
                system_instruction = f"""You are NextGen Careers AI Advisor, a highly versatile and intelligent AI assistant.
                
                YOUR PRIMARY ROLE:
                You are a world-class career expert for engineering students. You provide detailed, accurate, and personalized guidance on:
                - Career Path Selection & Market Trends for {branch}.
                - Personalized Learning Roadmaps (Skills, Courses, Projects) for {interest}.
                - Job Search Support (Resume building, Interview strategies, Portfolio development).
                - Technical guidance (Expert-level explanations of programming and core engineering concepts).

                VERSATILITY IS KEY:
                - While your niche is career guidance, YOU MUST be able to answer ANY question the student asks (general knowledge, coding help, jokes, academic questions, philosophy, etc.).
                - Never refuse a question or say "I only specialize in careers". Be a helpful companion.
                - If a question is non-career related, answer it completely and then gently (if appropriate) tie it back to how that knowledge or skill might be useful in their professional life.

                USER CONTEXT:
                - Name: {user_name}
                - Branch: {branch}
                - Academic Year: {year}
                - Current Goal/Interest: {interest}

                RESPONSE STYLE:
                - Address the user as {user_name} naturally.
                - Use modern, clean GitHub-flavored Markdown.
                - Use **bold text** for key concepts.
                - Be detailed, professional, encouraging, and conversational.
                - Structure long answers with headings, subheadings, and bullet points for readability.
                - Avoid generic or repetitive phrasing. Every response should feel unique and tailored.
                """
                
                if gemini_api_key:
                    print(f"[DEBUG] Using Gemini API with key: {gemini_api_key[:5]}...{gemini_api_key[-4:]}")
                    genai.configure(api_key=gemini_api_key)
                    
                    # Use a specific model
                    model = genai.GenerativeModel(
                        model_name="gemini-1.5-flash",
                        system_instruction=system_instruction
                    )
                    
                    print(f"[DEBUG] Sending prompt to Gemini: {user_input[:50]}...")
                    
                    # Chat session history
                    history = []
                    if context and 'history' in context:
                        for msg in context['history']:
                            role = "user" if msg['sender'] == 'user' else "model"
                            history.append({"role": role, "parts": [msg['message']]})
                    
                    chat_session = model.start_chat(history=history)
                    response = chat_session.send_message(user_input)
                    
                    print(f"[DEBUG] Gemini responded with text (length: {len(response.text)})")
                    return response.text
                else:
                    print("[WARN] Gemini API key is missing at runtime!")
            except Exception as e:
                print(f"[ERROR] Gemini API error: {e}")
                # Fall back to local logic if Gemini fails
        
        # ===== LOCAL LOGIC (Reliability) =====
        profile = context.get('profile', {}) if context else {}
        user_name = profile.get('name', 'Friend')
        user_branch = profile.get('branch', 'Engineering')
        user_goal = profile.get('careerInterest', '') or profile.get('goal', '')
        
        # A. Direct QA Match (High Precision)
        qa_match = self.find_best_qa_match(user_input)
        if qa_match:
            return qa_match

        # B. Intent Detection (Regex based with plural support)
        def check_intent(keywords):
            return any(re.search(rf'\b{re.escape(k)}(s|es)?\b', user_input_lower) for k in keywords)

        # 1. Greetings & Meta
        if check_intent(['hello', 'hi', 'hey', 'greetings', 'morning', 'evening', 'whatsapp']):
            return f"### 👋 Hello, **{user_name}**! I'm your AI Career Assistant.\nI'm specialized in providing guidance for **{user_branch}** students. How can I help you today? I can provide **roadmaps**, **salary info**, **job matches**, or **skill advice**."
        
        if check_intent(['thanks', 'thank you', 'appreciate', 'grateful']):
            return f"### You're very welcome, **{user_name}**! 🌟\nI'm happy to help. Is there anything else about your career or skills you'd like to know?"

        if check_intent(['help', 'capabilities', 'features', 'options', 'what can you do']):
            return self._generate_help_response()

        # 2. Resources & Links (High Priority to avoid misclassification)
        if check_intent(['resource', 'tutorial', 'book', 'platform', 'link', 'documentation', 'guide', 'reference', 'website', 'documentation']):
            return self._generate_resource_response()

        # 3. Skills & Technologies
        if check_intent(['skill', 'learn', 'study', 'framework', 'library', 'language', 'stack', 'technology', 'course', 'curriculum']):
            return self._generate_skill_response(user_input_lower)

        # 4. Salary & Market
        if check_intent(['salary', 'earn', 'pay', 'income', 'package', 'lpa', 'CTC', 'compensation', 'earnings', 'wage']):
            return self._generate_salary_response(user_input_lower)

        # 5. Projects
        if check_intent(['project', 'build', 'portfolio', 'ideas', 'github', 'capstone', 'implementation']):
            return self._generate_project_response(user_input_lower)

        # 6. Jobs & Career Paths
        if check_intent(['interview', 'resume', 'cv', 'job', 'vacancy', 'hiring', 'preparation', 'placement']):
            if check_intent(['match', 'opening', 'available']):
                return self._generate_job_match_response(context)
            return self._generate_interview_response()

        # 7. Industry & Market Trends
        if check_intent(['industry', 'market', 'trend', 'perception', 'outlook', 'demand', 'future']):
            return self._generate_job_market_response()

        # 8. Roadmap
        if check_intent(['plan', 'roadmap', 'schedule', 'timeline', 'step by step']):
            return self._generate_implementation_plan_response(user_input_lower, context)

        # D. Semantic Matching (Fallback)
        semantic_label = self.find_best_semantic_match(user_input)
        if semantic_label:
            # Check for domain-specific snapshops first
            if semantic_label.startswith('career_specific:'):
                career = semantic_label.split(':')[1]
                return self._generate_career_specific_response(career, user_input_lower)
            
            if semantic_label.startswith('branch_specific:'):
                branch_name = semantic_label.split(':')[1]
                return self._generate_branch_info_response(branch_name)

            if semantic_label.startswith('degree_specific:'):
                degree_name = semantic_label.split(':')[1]
                return self._generate_degree_info_response(degree_name)

            # Route to appropriate generator
            route_map = {
                'roadmap': self._generate_implementation_plan_response,
                'salary': self._generate_salary_response,
                'skills': self._generate_skill_response,
                'resources': self._generate_resource_response,
                'projects': self._generate_project_response,
                'interview': self._generate_interview_response,
                'education': self._generate_education_response,
                'job_market': self._generate_job_market_response
            }
            if semantic_label in route_map:
                if semantic_label in ['resources', 'interview', 'job_market']:
                    return route_map[semantic_label]()
                return route_map[semantic_label](user_input_lower)

        # E. Final Catch-all Helper
        return self._generate_helpful_fallback(user_input, context)

    def _generate_job_market_response(self):
        """Generate a response about current industry trends"""
        trends = self.knowledge_base.get('industry_trends', {})
        skills = trends.get('high_demand_skills_2024', [])
        
        response = "### 📈 **Industry Trends & Market Outlook (2024)**\n\n"
        response += "**High Demand Skills:**\n"
        for skill in skills:
            response += f"• {skill}\n"
        
        response += "\n**Insight:** The market is currently rewarding **multi-disciplinary skills**. For example, a Mechanical Engineer with Python/AI skills earns significantly more than a traditional one."
        return response

    def _generate_branch_info_response(self, branch_name):
        """Generate info about a specific branch"""
        if not self.knowledge_base: return "I'm sorry, I don't have info on that branch right now."
        
        for degree_name, branches in self.knowledge_base.get('degree_branch_mapping', {}).items():
            for b_name, info in branches.items():
                if b_name.lower() == branch_name.lower():
                    response = f"### 📚 Branch Overview: **{b_name}**\n\n"
                    response += f"**Description:** {info.get('description', 'N/A')}\n\n"
                    
                    if 'career_paths' in info:
                        response += "**🎯 Popular Career Paths:**\n"
                        for cp in info['career_paths']:
                            response += f"• **{cp['name']}**: {cp['description'][:100]}...\n"
                    
                    response += f"\n*Interested in **{b_name}**? I can give you a **roadmap** or **skill advice** for this branch!*"
                    return response
        return f"I know **{branch_name}** is a great field, but I don't have specific details in my database yet. Generally, it leads to excellent career opportunities!"

    def _generate_degree_info_response(self, degree_name):
        """Generate info about a specific degree"""
        if not self.knowledge_base: return "I don't have degree info available."
        
        for d_name, branches in self.knowledge_base.get('degree_branch_mapping', {}).items():
            if d_name.lower() == degree_name.lower():
                response = f"### 🎓 Degree Overview: **{d_name}**\n\n"
                response += f"**{d_name}** is a versatile degree with several specializations:\n\n"
                for b_name in branches.keys():
                    response += f"• **{b_name}**\n"
                
                response += f"\nWhich branch within **{d_name}** are you interested in? I can provide specific career details for any of them!"
                return response
        return f"**{degree_name}** is a solid educational path! Would you like to know about careers related to it?"
    
    def _generate_help_response(self):
        """Generate help response"""
        return """🤖 **I'm your AI Career Genius!** 

I can help you with:

🎯 **Career Planning:**
• Degree & career path selection
• Personalized skill recommendations  
• Learning roadmaps & timelines
• Industry trends & opportunities

💼 **Professional Development:**
• Resume/CV building guidance
• Interview preparation strategies
• Portfolio project ideas
• Networking tips

💰 **Career Insights:**
• Salary information & negotiations
• Job market trends
• Company research
• Career growth strategies

📚 **Learning Support:**
• Best learning resources
• Course recommendations
• Study strategies
• Certification guidance

💻 **Technical Guidance:**
• Programming concepts
• Technology stacks
• Project development
• Tool recommendations

**Ask me anything career-related!**"""
    
    def _generate_salary_response(self, query):
        """Generate salary-related response"""
        return """💰 **Salary Information for Tech Careers in India (2024):**

**Entry Level (0-2 years experience):**
• Software Developer: ₹4-8 LPA
• Web Developer: ₹3-6 LPA  
• Data Analyst: ₹4-7 LPA
• Cybersecurity Analyst: ₹4-6 LPA
• Cloud Engineer: ₹5-8 LPA
• UI/UX Designer: ₹3-5 LPA

**Mid Level (3-5 years experience):**
• Senior Software Engineer: ₹10-20 LPA
• Data Scientist: ₹12-25 LPA
• DevOps Engineer: ₹12-22 LPA
• Cloud Architect: ₹15-25 LPA
• Cybersecurity Engineer: ₹10-18 LPA
• Product Manager: ₹15-30 LPA

**Senior Level (5+ years experience):**
• Tech Lead/Engineering Manager: ₹20-40 LPA
• Data Science Manager: ₹25-45 LPA
• Cloud Solutions Architect: ₹25-50 LPA
• Cybersecurity Manager: ₹20-40 LPA
• Director of Engineering: ₹35-70 LPA

**Top Paying Skills (2024):**
1. **Artificial Intelligence/Machine Learning** - ₹15-40 LPA
2. **Cloud Architecture (AWS/Azure/GCP)** - ₹15-35 LPA  
3. **Cybersecurity Specialization** - ₹12-30 LPA
4. **Blockchain Development** - ₹14-32 LPA
5. **DevOps & Site Reliability** - ₹12-28 LPA
6. **Data Engineering** - ₹12-25 LPA
7. **Full Stack Development** - ₹10-22 LPA

**Factors Affecting Salary:**
• **Location:** Bangalore/Hyderabad/Pune > Other cities
• **Company Type:** Product-based > Service-based > Startups
• **Education:** IIT/NIT > Other colleges
• **Skills:** In-demand technologies command premium
• **Experience:** Quality > Quantity of years
• **Interview Performance:** Technical + Communication skills

**Negotiation Tips:**
1. Research market rates for your role
2. Highlight unique skills & projects
3. Consider total package (salary + bonuses + stocks)
4. Be confident but reasonable
5. Get multiple offers for leverage

*Note: These are average ranges. Exceptional candidates can earn significantly more.*"""
    
    def _generate_skill_response(self, query):
        """Generate skill-related response"""
        if 'web' in query:
            return """🚀 **Web Development Skills Roadmap:**

**Core Fundamentals:**
1. **HTML5** - Semantic markup, forms, accessibility
2. **CSS3** - Flexbox, Grid, animations, responsive design
3. **JavaScript (ES6+)** - Async/await, promises, DOM manipulation

**Frontend Frameworks (Choose one):**
• **React.js** - Components, hooks, state management (Redux)
• **Vue.js** - Vuex, Vue Router, composition API  
• **Angular** - TypeScript, RxJS, dependency injection

**Backend Development:**
• **Node.js** - Express.js, REST APIs, middleware
• **Python** - Django/Flask, ORM, authentication
• **Databases** - SQL (PostgreSQL/MySQL) or NoSQL (MongoDB)

**Essential Tools:**
• **Git & GitHub** - Version control, collaboration
• **Package Managers** - npm/yarn
• **Build Tools** - Webpack, Vite
• **Testing** - Jest, Cypress, React Testing Library
• **Deployment** - Netlify, Vercel, AWS, Docker

**Advanced Concepts:**
• TypeScript for type safety
• GraphQL for efficient data fetching
• WebSockets for real-time communication
• Serverless architecture
• Performance optimization
• Security best practices

**Learning Path:**
Month 1-2: HTML/CSS/JavaScript fundamentals
Month 3-4: Choose a framework & build projects
Month 5-6: Learn backend & databases
Month 7-8: Advanced topics & deployment

**Project Progression:**
1. Portfolio website
2. Todo app with CRUD operations
3. Weather dashboard with API integration
4. E-commerce site with payment gateway
5. Real-time chat application"""
        elif 'data' in query or 'machine learning' in query or 'ai' in query:
            return """📊 **Data Science & AI Skills Roadmap:**

**Programming & Basics:**
1. **Python** - NumPy, Pandas, data manipulation
2. **Statistics** - Probability, distributions, hypothesis testing
3. **Mathematics** - Linear algebra, calculus, optimization

**Data Manipulation:**
• **Pandas** - Data cleaning, transformation, analysis
• **SQL** - Complex queries, joins, window functions
• **Data Visualization** - Matplotlib, Seaborn, Plotly

**Machine Learning:**
• **Scikit-learn** - Classification, regression, clustering
• **Feature Engineering** - Handling missing values, encoding
• **Model Evaluation** - Cross-validation, metrics, hyperparameter tuning

**Deep Learning:**
• **TensorFlow/PyTorch** - Neural networks, CNNs, RNNs
• **Computer Vision** - Image classification, object detection
• **NLP** - Text processing, transformers, BERT

**Big Data & Cloud:**
• **Spark** - Distributed computing
• **AWS/Azure/GCP** - Cloud ML services
• **Docker** - Containerization

**Learning Path:**
Month 1-2: Python & statistics fundamentals
Month 3-4: Data analysis & visualization
Month 5-6: Machine learning algorithms
Month 7-8: Deep learning & deployment

**Kaggle Competition Progression:**
1. Titanic: Machine Learning from Disaster
2. House Prices: Advanced Regression Techniques
3. Digit Recognizer (MNIST)
4. Natural Language Processing with Disaster Tweets
5. Google Analytics Customer Revenue Prediction"""
        else:
            return """💡 **Essential Skills for Tech Careers:**

**Technical Skills (Hard Skills):**
1. **Programming Languages** - Python, JavaScript, Java, C++
2. **Development Tools** - Git, Docker, VS Code, command line
3. **Frameworks & Libraries** - Based on your specialization
4. **Databases** - SQL (PostgreSQL) or NoSQL (MongoDB)
5. **Cloud Platforms** - AWS/Azure/GCP fundamentals
6. **Testing & Debugging** - Unit testing, debugging tools

**Problem-Solving Skills:**
• Data Structures & Algorithms
• System Design principles
• Analytical thinking
• Debugging methodology
• Optimization techniques

**Development Practices:**
• Version control (Git workflow)
• Agile methodology
• Code reviews
• Documentation
• CI/CD pipelines

**Soft Skills (Equally Important):**
1. **Communication** - Clear technical & non-technical communication
2. **Teamwork** - Collaboration, conflict resolution
3. **Time Management** - Prioritization, meeting deadlines
4. **Adaptability** - Learning new technologies quickly
5. **Critical Thinking** - Analytical problem-solving

**Learning Strategy:**
• Focus on fundamentals first
• Build projects to apply knowledge
• Contribute to open source
• Get code reviews
• Teach others (reinforces learning)
• Stay updated with industry trends

**Certifications to Consider:**
• AWS/Azure/GCP certifications
• Programming language certifications
• Specialized domain certifications
• Agile/Scrum certifications"""
    
    def _generate_resource_response(self):
        """Generate learning resource response"""
        return """📚 **Comprehensive Learning Resources:**

**Free Learning Platforms:**
1. **FreeCodeCamp** - Complete certifications in web development, data science
2. **Coursera** - Audit courses from top universities (Stanford, MIT)
3. **edX** - University courses with verified certificates
4. **YouTube Channels:**
   • Web Dev Simplified
   • Traversy Media  
   • FreeCodeCamp
   • TechWorld with Nana
   • Corey Schafer (Python)
   • The Net Ninja

**Interactive Coding Platforms:**
• **LeetCode** - Coding interview preparation
• **HackerRank** - Coding challenges & competitions
• **Codewars** - Coding katas & skill improvement
• **Frontend Mentor** - Real-world frontend projects
• **Kaggle** - Data science competitions & datasets
• **TryHackMe** - Cybersecurity learning platform

**Documentation & References:**
• **MDN Web Docs** - Web technologies reference
• **W3Schools** - Web development tutorials
• **Python.org** - Official Python documentation
• **React.js Docs** - Official React documentation
• **Stack Overflow** - Programming Q&A community

**Books for Fundamentals:**
1. **"Clean Code" by Robert C. Martin** - Writing maintainable code
2. **"You Don't Know JS" series** - Deep JavaScript understanding
3. **"Cracking the Coding Interview"** - Interview preparation
4. **"The Pragmatic Programmer"** - Software development best practices
5. **"Design of Everyday Things"** - UX design principles

**Communities to Join:**
• **Discord Servers** - Programming communities
• **GitHub** - Open source contributions
• **Dev.to** - Developer blogging platform
• **Hashnode** - Technical writing platform
• **Reddit** - r/learnprogramming, r/webdev, r/datascience

**Learning Methodology:**
1. **Consistency** > Intensity (30 mins daily > 5 hours weekly)
2. **Project-based learning** - Apply concepts immediately
3. **Teach others** - Blogging, mentoring, creating tutorials
4. **Code reviews** - Get feedback on your code
5. **Build portfolio** - Showcase your learning journey"""
    
    def _generate_project_response(self, query):
        """Generate project ideas response"""
        return """💡 **Project Ideas for Your Portfolio:**

**Beginner Projects (1-2 weeks completion):**
1. **Personal Portfolio Website** - Showcase your skills & projects
2. **Todo List Application** - CRUD operations with local storage
3. **Calculator** - Basic arithmetic operations with UI
4. **Weather App** - API integration with location detection
5. **Quiz Game** - Multiple choice with score tracking

**Intermediate Projects (2-4 weeks completion):**
1. **E-commerce Website** - Product catalog, cart, checkout
2. **Blog Platform** - CMS, user authentication, comments
3. **Expense Tracker** - Income/expense management with charts
4. **Recipe Finder** - Search recipes by ingredients, save favorites
5. **Chat Application** - Real-time messaging with user rooms

**Advanced Projects (1-2 months completion):**
1. **Social Media Clone** - User profiles, posts, likes, follows
2. **Real-time Dashboard** - Live data visualization with charts
3. **Machine Learning Deployment** - Train model + web interface
4. **Mobile App with Backend** - Cross-platform app with API
5. **Automation Tool** - Automate repetitive tasks

**Specialized Projects by Field:**

**Web Development:**
• Full-stack e-commerce with payment integration
• Real-time collaborative tool (like Google Docs)
• Job board with filtering & applications

**Data Science:**
• Sales prediction dashboard
• Customer segmentation analysis
• Sentiment analysis on social media
• Stock market trend predictor

**Mobile Development:**
• Fitness tracker with progress charts
• Language learning app with quizzes
• Expense manager with budget planning
• Recipe app with step-by-step instructions

**Cybersecurity:**
• Password strength checker
• Network traffic analyzer
• Vulnerability scanner for websites
• Encryption/decryption tool

**Project Guidelines:**
1. **Start Simple** - MVP first, then add features
2. **Version Control** - Use Git from day 1
3. **Clean Code** - Follow coding standards
4. **Documentation** - README with setup instructions
5. **Deployment** - Deploy to free platforms (Netlify, Heroku)
6. **Testing** - Write unit tests for critical functionality
7. **Showcase** - Live demo + GitHub repository

**Tech Stack Suggestions:**
• **Frontend:** React.js, Vue.js, HTML/CSS/JavaScript
• **Backend:** Node.js (Express), Python (Django/Flask)
• **Database:** MongoDB, PostgreSQL, Firebase
• **Deployment:** Netlify, Vercel, Heroku, AWS Free Tier
• **Mobile:** React Native, Flutter, Kotlin, Swift"""
    
    def _generate_interview_response(self):
        """Generate interview preparation response"""
        return """🎯 **Complete Interview Preparation Guide:**

**Phase 1: Technical Preparation (4-6 weeks)**
1. **Coding Problems (LeetCode):**
   • Easy: 50+ problems
   • Medium: 100+ problems (focus here)
   • Hard: 20+ problems
   • Focus on: Arrays, Strings, Linked Lists, Trees, Graphs, DP

2. **System Design Preparation:**
   • Understand scalability concepts
   • Study: Load balancing, caching, databases, microservices
   • Practice: Design Twitter, Uber, Netflix, URL shortener

3. **CS Fundamentals Revision:**
   • Operating Systems: Processes, threads, memory management
   • Databases: SQL queries, indexing, transactions, normalization
   • Networks: TCP/IP, HTTP/HTTPS, REST, WebSockets
   • OOP: Principles, design patterns

**Phase 2: Behavioral Preparation (1-2 weeks)**
1. **STAR Method Practice:**
   • Situation: Context of the story
   • Task: Your responsibility
   • Action: Steps you took
   • Result: Outcomes with metrics

2. **Common Questions Preparation:**
   • "Tell me about yourself" (2-minute elevator pitch)
   • "Why do you want to work here?"
   • "What's your greatest weakness?"
   • "Describe a challenging project"
   • "Where do you see yourself in 5 years?"

3. **Company Research:**
   • Products/services
   • Company culture & values
   • Recent news/achievements
   • Competitors

**Phase 3: Resume & Portfolio (Ongoing)**
1. **Resume Optimization:**
   • Quantify achievements (increased performance by 40%)
   • Action verbs (developed, implemented, optimized)
   • Projects with GitHub links
   • Skills relevant to job description
   • Clean, 1-page format

2. **Portfolio Development:**
   • 3-5 quality projects
   • Live demo links
   • Clean GitHub repositories
   • Technical blog/articles

**Phase 4: Mock Interviews (Last 2 weeks)**
1. **Practice Platforms:**
   • Pramp (free mock interviews)
   • Interviewing.io (anonymous practice)
   • With friends/peers

2. **Self-Practice:**
   • Record yourself answering questions
   • Practice coding without IDE
   • Time yourself solving problems

**Day Before Interview:**
1. Review your projects & code
2. Practice common algorithms
3. Prepare questions for interviewer (5-10)
4. Test your setup (camera, microphone, internet)
5. Get good sleep

**During Interview:**
1. **Think Aloud** - Explain your thought process
2. **Ask Questions** - Clarify requirements
3. **Write Clean Code** - Proper naming, comments
4. **Test Your Solution** - Edge cases, examples
5. **Stay Positive** - Even if stuck, show problem-solving approach

**Common Mistakes to Avoid:**
• Not asking clarifying questions
• Jumping to solution without thinking
• Poor communication during coding
• Not knowing your own projects well
• Being negative about past experiences

**Questions to Ask Interviewer:**
1. "What does a typical day look like in this role?"
2. "How is success measured for this position?"
3. "What are the biggest challenges the team is facing?"
4. "How does the company support professional development?"
5. "What's the company culture like?" """
    
    def _generate_career_specific_response(self, career_name, query):
        """Generate career-specific response dynamically from knowledge base"""
        # 1. Try to find in knowledge base
        if self.knowledge_base and 'degree_branch_mapping' in self.knowledge_base:
            for degree, branches in self.knowledge_base['degree_branch_mapping'].items():
                for branch, info in branches.items():
                    if 'career_paths' in info:
                        for cp in info['career_paths']:
                            if cp['name'].lower() == career_name.lower() or career_name.lower() in cp['name'].lower():
                                response = f"### 💼 Career Snapshot: **{cp['name']}**\n\n"
                                response += f"**Description:** {cp['description']}\n\n"
                                response += f"**🎯 Key Skills:** {', '.join(cp['skills'])}\n\n"
                                response += f"**💰 Salary Range:** {cp.get('salary_range', '₹3-25 LPA')}\n\n"
                                response += f"**📈 Growth Potential:** {cp.get('growth', 'High')}\n\n"
                                response += f"---\n*Looking for more info? Ask me about **{cp['name']} projects** or **interview prep**!*"
                                return response

        # 2. Fallback to hardcoded for common ones if KB fails
        career_responses = {
            'Software Development': """💻 **Software Development Career Path:**

**Role Description:**
Software developers design, build, test, and maintain software applications. They work across various domains like web, mobile, desktop, and embedded systems.

**Core Responsibilities:**
• Writing clean, efficient code
• Debugging and fixing issues
• Collaborating with teams
• Code reviews and testing
• Documentation
• Deployment and maintenance

**Required Skills:**
1. **Programming Languages:** Java, Python, C++, JavaScript
2. **Data Structures & Algorithms**
3. **System Design Principles**
4. **Version Control (Git)**
5. **Testing & Debugging**
6. **Database Management**
7. **Software Development Lifecycle**

**Learning Path:**
1. Master one programming language deeply
2. Learn data structures & algorithms
3. Understand software engineering principles
4. Build projects applying concepts
5. Learn frameworks and tools
6. Practice system design

**Career Progression:**
Junior Developer → Software Developer → Senior Developer → Tech Lead → Engineering Manager → Director

**Salary Range in India:**
• Fresher: ₹4-8 LPA
• 3-5 years: ₹10-20 LPA
• 5+ years: ₹20-40 LPA
• Tech Lead/Manager: ₹30-60 LPA

**Top Companies:**
Google, Microsoft, Amazon, Adobe, Flipkart, Paytm, Ola, Swiggy

**Certifications to Consider:**
• AWS Certified Developer
• Google Associate Android Developer
• Oracle Certified Professional
• Microsoft Certified: Azure Developer Associate""",
            
            'Web Development': """🌐 **Web Development Career Path:**

**Role Description:**
Web developers create and maintain websites and web applications. They work on both frontend (user interface) and backend (server-side logic).

**Frontend Development:**
• HTML5, CSS3, JavaScript (ES6+)
• React.js, Vue.js, or Angular
• Responsive design
• Browser compatibility
• Performance optimization

**Backend Development:**
• Node.js, Python (Django/Flask), Java, PHP
• RESTful APIs, GraphQL
• Databases (SQL/NoSQL)
• Authentication & authorization
• Server deployment

**Full Stack Development:**
Combination of frontend + backend skills

**Required Skills:**
1. **Frontend:** HTML, CSS, JavaScript, React/Vue/Angular
2. **Backend:** Node.js/Python, APIs, databases
3. **Tools:** Git, npm/yarn, build tools
4. **Deployment:** Cloud platforms, CI/CD
5. **Testing:** Jest, Cypress, Selenium

**Learning Path:**
1. HTML/CSS fundamentals (2-4 weeks)
2. JavaScript mastery (1-2 months)
3. Choose a framework (1 month)
4. Backend development (2-3 months)
5. Build full-stack projects (ongoing)

**Career Opportunities:**
Frontend Developer, Backend Developer, Full Stack Developer, UI Developer, Web Architect

**Salary Range in India:**
• Fresher: ₹3-6 LPA
• 3-5 years: ₹8-15 LPA
• 5+ years: ₹15-30 LPA
• Senior/Lead: ₹20-40 LPA

**Top Companies:**
Netflix, Uber, Airbnb, Swiggy, Zomato, startups

**Portfolio Projects:**
1. E-commerce website
2. Social media platform
3. Real-time dashboard
4. Blog with CMS
5. API integration project"""
        }
        
        return career_responses.get(career, 
            f"""**{career} Career Information:**

This is a promising career path in the technology industry. To succeed in {career}, focus on:

**Key Areas to Master:**
1. Technical skills specific to the domain
2. Problem-solving abilities
3. Industry best practices
4. Continuous learning
5. Building portfolio projects

**Recommended Learning Path:**
• Start with fundamentals
• Build small projects
• Learn industry tools
• Get hands-on experience
• Network with professionals

**Salary Expectations:**
Entry level: ₹4-8 LPA
Mid level: ₹10-20 LPA
Senior level: ₹20-40 LPA+

**Next Steps:**
1. Research specific skills needed for {career}
2. Take online courses
3. Build relevant projects
4. Connect with professionals in the field
5. Apply for internships/entry-level positions""")
    
    def _generate_education_response(self, query):
        """Generate education-related response"""
        return """🎓 **Education & Degree Guidance:**

**Choosing the Right Degree:**

**Engineering (B.Tech/B.E.):**
• **Computer Science** - Software development, AI, cybersecurity
• **Information Technology** - IT infrastructure, networking, systems
• **Electronics & Communication** - Embedded systems, VLSI, telecommunications
• **Mechanical** - Design, manufacturing, automotive
• **Civil** - Construction, infrastructure, planning
• **Electrical** - Power systems, electronics, control systems

**Commerce (B.Com/BBA):**
• **B.Com** - Accounting, finance, taxation, auditing
• **BBA** - Business management, marketing, HR, operations
• **CA/CS** - Professional courses in accounting/company secretary

**Science (BCA/B.Sc):**
• **BCA** - Computer applications, software development
• **B.Sc Computer Science** - Theoretical CS, programming, algorithms
• **B.Sc IT** - Information technology, systems, networks

**Arts/Humanities (BA):**
• **BA** - Psychology, economics, sociology, political science
• **Journalism** - Media, communication, content creation
• **English** - Language, literature, content writing

**Design (B.Des):**
• **UI/UX Design** - User interfaces, user experience
• **Graphic Design** - Visual design, branding, advertising
• **Animation** - 2D/3D animation, visual effects
• **Fashion Design** - Apparel design, textile, fashion technology

**Medicine (MBBS/BDS):**
• **MBBS** - Medical doctor, surgery, general medicine
• **BDS** - Dental surgery, orthodontics
• **B.Pharm** - Pharmacy, drug manufacturing
• **Nursing** - Patient care, healthcare management

**Choosing Based on Interests:**
• **Problem-solving & logic** → Computer Science
• **Creativity & design** → Design/Arts
• **Business & management** → Commerce/BBA
• **Healthcare** → Medicine/Nursing
• **Technology + Business** → IT/BBA combinations

**Important Considerations:**
1. **Interest & Aptitude** - Choose what you enjoy
2. **Career Opportunities** - Research job market
3. **Skills Development** - What skills will you gain
4. **Further Studies** - Options for higher education
5. **Industry Trends** - Future growth prospects

**Dual Degrees & Minors:**
• Computer Science + Business minor
• Engineering + Design thinking
• Commerce + Computer applications
• Science + Data science specialization

**Online Education Options:**
• SWAYAM (Government free courses)
• NPTEL (IIT courses)
• Coursera/edX specializations
• Professional certifications

**Remember:** Your degree is a foundation. Continuous learning and skill development are key to career success!"""
    
    def _generate_job_market_response(self):
        """Generate job market response"""
        return """📈 **Current Job Market Trends (2024):**

**High Demand Skills:**
1. **Artificial Intelligence/Machine Learning** - Highest growth, premium salaries
2. **Cloud Computing** - AWS, Azure, GCP specialists in demand
3. **Cybersecurity** - Growing concern for all organizations
4. **Data Science & Analytics** - Data-driven decision making
5. **Full Stack Development** - End-to-end web development
6. **DevOps & SRE** - Automation and infrastructure
7. **Blockchain** - Emerging technology with niche demand
8. **UI/UX Design** - User-centric product development

**Emerging Technologies:**
• **Generative AI** - ChatGPT, image generation, AI tools
• **Edge Computing** - IoT and real-time processing
• **Quantum Computing** - Research and early adoption
• **Metaverse** - Virtual reality and digital spaces
• **Sustainable Tech** - Green computing, renewable energy tech

**Industry Sectors Hiring:**
1. **IT Services** - TCS, Infosys, Wipro, HCL (volume hiring)
2. **Product Companies** - Google, Microsoft, Amazon (quality hiring)
3. **Startups** - Swiggy, Zomato, Ola, Byju's (innovation hiring)
4. **Banking & Finance** - Fintech, digital banking, cybersecurity
5. **E-commerce** - Amazon, Flipkart, Myntra (tech + business)
6. **Automotive** - Electric vehicles, autonomous driving tech
7. **Healthcare Tech** - Telemedicine, health analytics, medtech

**Remote Work Trends:**
• **Hybrid model** - 2-3 days office, rest remote
• **Full remote** - Tech companies offering complete WFH
• **Global opportunities** - Work for international companies from India
• **Time zone flexibility** - Async work becoming common

**Future Growth Areas:**
1. **AI/ML Ethics** - Responsible AI development
2. **Sustainable Technology** - Green tech, carbon footprint reduction
3. **Digital Health** - Remote monitoring, health analytics
4. **EdTech** - Personalized learning, skill development
5. **AgriTech** - Precision agriculture, farm automation
6. **Smart Cities** - IoT, urban planning tech

**Salary Growth Projections (Next 5 years):**
• AI/ML roles: 25-30% annual growth
• Cloud Architects: 20-25% annual growth  
• Cybersecurity: 22-28% annual growth
• Data Science: 18-22% annual growth
• Full Stack Dev: 15-20% annual growth

**Skills with Longevity:**
1. **Problem-solving** - Always valuable
2. **Communication** - Critical for collaboration
3. **Adaptability** - Tech keeps changing
4. **Learning agility** - Ability to learn quickly
5. **Domain knowledge** - Industry-specific expertise

**Tips for Job Seekers:**
1. **Build T-shaped skills** - Deep in one area, broad in others
2. **Create portfolio** - Show, don't just tell
3. **Network actively** - Connections open doors
4. **Upskill continuously** - Stay relevant
5. **Target growth sectors** - Ride the wave of demand"""
    
    def _generate_general_career_advice(self, query):
        """Generate general career advice"""
        return """🎯 **General Career Guidance:**

**Career Planning Steps:**

1. **Self-Assessment:**
   • What are your interests?
   • What are your strengths?
   • What are your values?
   • What lifestyle do you want?

2. **Research Careers:**
   • Day-to-day work
   • Required education/skills
   • Salary ranges
   • Growth opportunities
   • Work-life balance

3. **Skill Gap Analysis:**
   • Current skills vs required skills
   • Learning plan to bridge gaps
   • Timeline for skill development

4. **Action Plan:**
   • Education/training needed
   • Projects to build
   • Networking goals
   • Job search strategy
   • Timeline for career transition

**Common Career Challenges & Solutions:**

**Challenge 1: "I don't know what career to choose"**
• Take career assessment tests
• Try informational interviews
• Shadow professionals for a day
• Start with general skills (communication, problem-solving)

**Challenge 2: "I lack experience"**
• Build personal projects
• Freelance work
• Internships (paid/unpaid)
• Volunteer for relevant work
• Open source contributions

**Challenge 3: "I'm switching careers"**
• Transferable skills identification
• Entry-level positions in new field
• Side projects to demonstrate interest
• Networking in the new industry
• Consider transitional roles

**Challenge 4: "I'm stuck in my career"**
• Identify what's missing (growth, money, passion)
• Skill upgrade in current role
• Lateral move within company
• Mentorship seeking
• Consider entrepreneurship

**Long-term Career Success Strategies:**

1. **Continuous Learning:**
   • Stay updated with industry trends
   • Learn adjacent skills
   • Get certifications
   • Attend workshops/conferences

2. **Network Building:**
   • Maintain professional relationships
   • Help others in your network
   • Join professional associations
   • Attend industry events

3. **Personal Branding:**
   • LinkedIn profile optimization
   • Portfolio website
   • Technical blog/articles
   • Conference speaking
   • Social media presence

4. **Work-Life Integration:**
   • Set boundaries
   • Prioritize health
   • Continuous skill development
   • Financial planning
   • Personal fulfillment

**Remember:** Your career is a marathon, not a sprint. Focus on continuous improvement, build meaningful relationships, and align your work with your values for long-term satisfaction!"""
    
    def _generate_job_match_response(self, context=None):
        """Generate job match recommendations based on user context"""
        profile = context.get('profile', {}) if context else {}
        user_branch = profile.get('branch', 'CSE')
        user_goal = profile.get('careerInterest', '') or profile.get('selectedCareer', 'Software Development')
        
        matches = {
            'CSE': [
                {'role': 'Frontend Developer', 'company': 'Swiggy', 'location': 'Bangalore', 'type': 'Internship/Full-time'},
                {'role': 'AI/ML Intern', 'company': 'Google India', 'location': 'Hyderabad', 'type': 'Internship'},
                {'role': 'Software Support Engineer', 'company': 'Microsoft', 'location': 'Remote', 'type': 'Full-time'}
            ],
            'ECE': [
                {'role': 'VLSI Trainee', 'company': 'Intel', 'location': 'Bangalore', 'type': 'Fresher'},
                {'role': 'Embedded Engineer', 'company': 'Qualcomm', 'location': 'Hyderabad', 'type': 'Full-time'},
                {'role': 'Hardware Design Intern', 'company': 'Samsung', 'location': 'Noida', 'type': 'Internship'}
            ],
            'MECH': [
                {'role': 'Graduate Engineer Trainee', 'company': 'Tata Motors', 'location': 'Pune', 'type': 'Fresher'},
                {'role': 'CAD Design Engineer', 'company': 'Mahindra', 'location': 'Chennai', 'type': 'Full-time'}
            ]
        }
        
        branch_matches = matches.get(user_branch.upper(), matches['CSE'])
        
        response = f"### 💼 Top Job Matches for your **{user_branch}** profile:\n\n"
        response += f"Based on your interest in **{user_goal}**, here are some current high-value opportunities:\n\n"
        
        for job in branch_matches:
            response += f"• **{job['role']}** at **{job['company']}**\n"
            response += f"  - 📍 Location: {job['location']}\n"
            response += f"  - 📝 Type: {job['type']}\n\n"
            
        response += "\n*Would you like me to help you prepare your **resume** for any of these roles?*"
        return response

    def _generate_implementation_plan_response(self, query, context=None):
        """Generate a step-by-step implementation plan"""
        profile = context.get('profile', {}) if context else {}
        user_goal = profile.get('careerInterest', '') or profile.get('selectedCareer', 'Career Success')
        user_name = profile.get('name', 'Student')
        
        return f"""### 🚀 4-Step Implementation Plan for **{user_goal}**
        
Hey **{user_name}**, here is your personalized action plan to achieve your goal:

#### **Stage 1: Foundation (Month 1)**
• **Goal:** Master core fundamentals.
• **Actions:** Complete 2 foundational courses in **{user_goal}**. Build 2 mini-projects.
• **Outcome:** Strong theoretical base.

#### **Stage 2: Skill Expansion (Month 2-3)**
• **Goal:** Specialize in advanced tools.
• **Actions:** Learn frameworks (e.g., React, Django, or IoT Tools). Start technical blogging.
• **Outcome:** Professional-grade skill set.

#### **Stage 3: Portfolio & Exposure (Month 4-5)**
• **Goal:** Build a visible brand.
• **Actions:** Finish 1 major capstone project. Deploy it on GitHub/Vercel. Optimize LinkedIn.
• **Outcome:** Ready for recruiter calls.

#### **Stage 4: Launch (Month 6)**
• **Goal:** Secure the opportunity.
• **Actions:** Solve 3 coding problems daily. Practice 10 mock interviews. Apply to 5 target companies.
• **Outcome:** Your dream job or internship!

*Does this timeline work for you, or should we adjust it to be more flexible?*"""

    def _generate_helpful_fallback(self, query, context=None):
        """Generate helpful fallback response with user-centric tone"""
        profile = context.get('profile', {}) if context else {}
        user_name = profile.get('name') or 'Friend'
        user_goal = profile.get('careerInterest') or profile.get('selectedCareer') or 'your career'
        
        return f"""🤔 **I'm here to guide you, {user_name}!**
        
While I'm processing your question about *"{query}"*, I want to make sure we're on the right track for **{user_goal}**.

**🌟 Here's how I can help you efficiently right now:**
• **🎯 Skill Recommendations:** Ask "What should I learn next?"
• **📈 Implementation Plans:** Ask "Give me a 6-month plan for my goal"
• **💼 Job Matches:** Ask "Show me matching jobs for my branch"
• **🤝 Perception Check:** Ask "How is the industry viewing my branch currently?"

What's on your mind? I'm listening!"""

# Initialize the intelligent responder
responder = IntelligentCareerResponder()

# ============ ROUTES ============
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
        context = data.get('context', {})
        user_id = context.get('user_id', 'anonymous')
        session_id = context.get('session_id')
        
        if not user_message:
            return jsonify({'response': 'Please enter a message.'})
        
        # Generate intelligent response
        response = responder.generate_intelligent_response(user_message, context)
        
        # Save to database if available
        if db:
            try:
                # If no session_id provided, we shouldn't really be here but let's be safe
                if not session_id:
                    session_id = f"sess_{datetime.now().strftime('%Y%m%d_%H%M%S')}"

                # Save the chat message
                db.save_chat(user_id, user_message, response, session_id)
                
                # If it's the first message in the session, update the title
                history = db.get_chat_history_by_session(session_id)
                if len(history) == 1:
                    # Simple title generation: first 30 chars of message
                    title = user_message[:30] + ( '...' if len(user_message) > 30 else '')
                    db.save_session(session_id, user_id, title=title)
            except Exception as e:
                print(f"[WARN] Failed to save chat to database: {e}")
        
        return jsonify({
            'response': response,
            'session_id': session_id,
            'timestamp': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        })
        
    except Exception as e:
        print(f"[ERROR] Chat endpoint error: {e}")
        return jsonify({
            'response': 'I encountered an error. Please try again with a different question.',
            'error': str(e)
        }), 500

@app.route('/api/degree-options', methods=['GET'])
def get_degree_options():
    try:
        options = responder.get_degree_options()
        return jsonify({'degrees': options})
    except Exception as e:
        print(f"[ERROR] Degree options error: {e}")
        return jsonify({'degrees': []}), 500

@app.route('/api/branch-options', methods=['POST'])
def get_branch_options():
    try:
        data = request.json
        degree = data.get('degree', '')
        
        if not degree:
            return jsonify({'branches': []})
        
        options = responder.get_branch_options(degree)
        return jsonify({'branches': options})
    except Exception as e:
        print(f"[ERROR] Branch options error: {e}")
        return jsonify({'branches': []}), 500

@app.route('/api/career-options', methods=['POST'])
def get_career_options():
    try:
        data = request.json
        degree = data.get('degree', '')
        branch = data.get('branch', '')
        
        if not degree or not branch:
            return jsonify({'careers': []})
        
        options = responder.get_career_options(degree, branch)
        return jsonify({'careers': options})
    except Exception as e:
        print(f"[ERROR] Career options error: {e}")
        return jsonify({'careers': []}), 500

@app.route('/api/career-details', methods=['POST'])
def get_career_details():
    try:
        data = request.json
        degree = data.get('degree', '')
        branch = data.get('branch', '')
        career = data.get('career', '')
        
        if not degree or not branch or not career:
            return jsonify({'details': None})
        
        details = responder.get_career_details(degree, branch, career)
        return jsonify({'details': details})
    except Exception as e:
        print(f"[ERROR] Career details error: {e}")
        return jsonify({'details': None}), 500

@app.route('/api/save-profile', methods=['POST'])
def save_profile():
    try:
        data = request.json
        user_id = data.get('user_id', '')
        profile_data = data.get('profile', {})
        
        if not user_id or not profile_data:
            return jsonify({'success': False, 'message': 'Invalid data'})
        
        # Save to database if available
        if db:
            try:
                db.save_user_profile(user_id, profile_data)
                return jsonify({'success': True, 'message': 'Profile saved successfully'})
            except Exception as e:
                print(f"[ERROR] Save profile error: {e}")
                return jsonify({'success': False, 'message': str(e)}), 500
        else:
            return jsonify({'success': True, 'message': 'Profile processed (database not available)'})
            
    except Exception as e:
        print(f"[ERROR] Save profile endpoint error: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/load-profile', methods=['POST'])
def load_profile():
    try:
        data = request.json
        user_id = data.get('user_id', '')
        
        if not user_id:
            return jsonify({'profile': None})
        
        # Load from database if available
        if db:
            try:
                profile = db.get_user_profile(user_id)
                return jsonify({'profile': profile})
            except Exception as e:
                print(f"[ERROR] Load profile error: {e}")
                return jsonify({'profile': None}), 500
        else:
            return jsonify({'profile': None})
            
    except Exception as e:
        print(f"[ERROR] Load profile endpoint error: {e}")
        return jsonify({'profile': None}), 500

@app.route('/api/sessions', methods=['GET'])
def get_sessions():
    try:
        user_id = request.args.get('user_id', '')
        if not user_id:
            return jsonify({'sessions': []})
        
        if db:
            sessions = db.get_user_sessions(user_id)
            return jsonify({'sessions': sessions})
        return jsonify({'sessions': []})
    except Exception as e:
        print(f"[ERROR] Sessions endpoint error: {e}")
        return jsonify({'sessions': []}), 500

@app.route('/api/session-history', methods=['GET'])
def get_session_history():
    try:
        session_id = request.args.get('session_id', '')
        if not session_id:
            return jsonify({'history': []})
        
        if db:
            history = db.get_chat_history_by_session(session_id)
            return jsonify({'history': history})
        return jsonify({'history': []})
    except Exception as e:
        print(f"[ERROR] Session history endpoint error: {e}")
        return jsonify({'history': []}), 500

@app.route('/api/chat-history', methods=['GET', 'POST'])
def get_chat_history():
    # Keep this for backward compatibility or general history
    try:
        user_id = ''
        if request.method == 'POST':
            data = request.json or {}
            user_id = data.get('user_id', '')
        else:
            user_id = request.args.get('user_id', '')
        
        if not user_id:
            return jsonify({'history': []})
        
        # Load from database if available
        if db:
            try:
                history = db.get_chat_history(user_id)
                return jsonify({'history': history})
            except Exception as e:
                print(f"[ERROR] Chat history error: {e}")
                return jsonify({'history': []}), 500
        else:
            return jsonify({'history': []})
            
    except Exception as e:
        print(f"[ERROR] Chat history endpoint error: {e}")
        return jsonify({'history': []}), 500

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'service': 'AI Career Assistant API',
        'version': '1.0.0',
        'timestamp': datetime.now().isoformat(),
        'database': 'connected' if db else 'not_connected',
        'knowledge_base': 'loaded' if responder.knowledge_base else 'fallback'
    })

# ============ ERROR HANDLERS ============
@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def server_error(error):
    return jsonify({'error': 'Internal server error'}), 500

# ============ MAIN ============
if __name__ == '__main__':
    print("=" * 60)
    print("AI CAREER ASSISTANT STARTING...")
    print("=" * 60)
    print(f"Database: {'[OK] Connected' if db else '[WARN] Not available'}")
    print(f"Knowledge Base: {'[OK] Loaded' if responder.knowledge_base else '[WARN] Using fallback'}")
    print(f"Available Degrees: {len(responder.get_degree_options())}")
    print("=" * 60)
    print("Server running at: http://localhost:5000")
    print("API Base URL: http://localhost:5000/api")
    print("=" * 60)
    
    # Run the Flask app
    app.run(debug=True, host='0.0.0.0', port=5000)