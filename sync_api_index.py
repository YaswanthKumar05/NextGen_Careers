import os

def sync_api_index():
    server_path = r'c:\Users\saisr\Documents\GitHub\NextGen_Careers\backend\server.js'
    api_path = r'c:\Users\saisr\Documents\GitHub\NextGen_Careers\api\index.js'
    
    with open(server_path, 'r', encoding='utf-8') as f:
        server_content = f.read()
    
    with open(api_path, 'r', encoding='utf-8') as f:
        api_content = f.read()

    # Sync Models
    model_imports = [
        "const Certification = require('../backend/models/Certification');",
        "const Course = require('../backend/models/Course');"
    ]
    for mi in model_imports:
        if mi not in api_content:
            api_content = api_content.replace("const Comment = require('../backend/models/Comment');", "const Comment = require('../backend/models/Comment');\n" + mi)

    # Sync Certification Routes
    cert_routes = """
// --- CERTIFICATIONS API ---
app.get('/api/certifications', async (req, res) => {
    try {
        if (!req.session || !req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
        const certs = await Certification.find({ userId: req.session.userId }).sort({ createdAt: -1 });
        res.json(certs);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch certifications' });
    }
});

app.post('/api/certifications', async (req, res) => {
    try {
        if (!req.session || !req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
        const { name, data, type, size, date } = req.body;
        const newCert = new Certification({ userId: req.session.userId, name, data, type, size, date });
        await newCert.save();
        res.status(201).json({ success: true, certification: newCert });
    } catch (error) {
        res.status(500).json({ error: 'Failed to save certification' });
    }
});

app.delete('/api/certifications/:id', async (req, res) => {
    try {
        if (!req.session || !req.session.userId) return res.status(401).json({ error: 'Unauthorized' });
        const cert = await Certification.findOneAndDelete({ _id: req.params.id, userId: req.session.userId });
        if (!cert) return res.status(404).json({ error: 'Certification not found' });
        res.json({ success: true, message: 'Deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete certification' });
    }
});
"""
    if "/api/certifications" not in api_content:
        api_content = api_content.replace("// --- API ROUTES ---", "// --- API ROUTES ---" + cert_routes)

    # Sync Courses API
    # I'll just append the Courses API before the end or something
    courses_api = """
// --- COURSES API ---
app.get('/api/courses', async (req, res) => {
    try {
        const { branch, category, skillLevel, limit = 20 } = req.query;
        let query = {};
        const mapGoalToCategory = (goal, branch) => {
            const g = (goal || '').toLowerCase();
            const b = (branch || '').toUpperCase();
            if (b === 'CSE') {
                if (g.includes('data') || g.includes('ai') || g.includes('ml')) return 'AI/ML';
                if (g.includes('web') || g.includes('software') || g.includes('developer')) return 'Web Development';
                if (g.includes('cyber')) return 'Cybersecurity';
                return 'General';
            } else if (b === 'ECE' || b === 'EEE') return 'Electronics';
            else if (b === 'MECH') return g.includes('robotics') ? 'Robotics' : 'Mechanical';
            else if (b === 'CIVIL') return 'Civil';
            return goal;
        };
        if (branch) query.branch = { $regex: new RegExp(branch.trim(), 'i') };
        if (category) {
            const mappedCategory = mapGoalToCategory(category.trim(), branch || '');
            query.category = { $regex: new RegExp(mappedCategory, 'i') };
        }
        if (skillLevel) query.skillLevel = { $regex: new RegExp(`^${skillLevel.trim()}$`, 'i') };
        const courses = await Course.find(query).limit(parseInt(limit));
        res.json(courses);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch courses' });
    }
});
"""
    if "/api/courses" not in api_content:
        api_content = api_content.replace("// --- API ROUTES ---", "// --- API ROUTES ---" + courses_api)

    with open(api_path, 'w', encoding='utf-8', newline='') as f:
        f.write(api_content)
    print("Successfully synced api/index.js")

if __name__ == '__main__':
    sync_api_index()
