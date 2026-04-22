# Frontend Integration Guide - Making Pages Dynamic

## Overview
This guide provides step-by-step instructions for integrating the new dynamic loaders into existing HTML pages.

## Pages to Update

### 1. practice-questions.html
**Current State:** Uses hardcoded questionData object
**Target State:** Uses DynamicQuestionLoader to fetch from /api/questions
**Status:** 🔄 Pending Integration

**Changes Required:**
1. Remove: Lines with `const questionData = { ... }` (hardcoded data)
2. Add: `<script src="/assets/js/dynamicQuestionLoader.js"></script>`
3. Replace: Question rendering logic with loader methods
4. Replace: Page navigation with API pagination calls

**Integration Steps:**
```html
<!-- Add before closing body tag -->
<script src="/assets/js/dynamicQuestionLoader.js"></script>
<script>
    const loader = new DynamicQuestionLoader('/api');
    let currentModule = '';
    let currentCompany = '';
    let currentCategory = '';
    let currentPage = 1;
    
    // Get module/company/category from URL or user selection
    async function loadModule(module, company = 'all', category = 'it') {
        currentModule = module;
        currentCompany = company;
        currentCategory = category;
        currentPage = 1;
        
        try {
            const data = await loader.fetchQuestions(module, company, category, currentPage);
            
            // Generate and display questions
            const questionsHTML = loader.generateQuestionsHTML(0);
            document.getElementById('questions-container').innerHTML = questionsHTML;
            
            // Generate pagination
            const paginationHTML = loader.generatePaginationHTML(currentPage);
            document.getElementById('pagination').innerHTML = paginationHTML;
            
            // Attach event listeners
            attachEventListeners();
        } catch (error) {
            console.error('Error loading questions:', error);
            alert('Failed to load questions. Please try again.');
        }
    }
    
    async function goToPage(pageNum) {
        currentPage = pageNum;
        await loadModule(currentModule, currentCompany, currentCategory);
    }
    
    function attachEventListeners() {
        // Expand/collapse answer panels
        document.querySelectorAll('.answer-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const panel = this.nextElementSibling;
                panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
            });
        });
    }
    
    // Load default module on page load
    document.addEventListener('DOMContentLoaded', () => {
        loadModule('Arithmetic Ability');
    });
</script>
```

### 2. placementprep.html
**Current State:** Uses hardcoded companiesData object
**Target State:** Uses DynamicCompanyLoader to fetch from /api/companies
**Status:** 🔄 Pending Integration

**Changes Required:**
1. Remove: `const companiesData = { ... }` hardcoded data
2. Add: `<script src="/assets/js/dynamicCompanyLoader.js"></script>`
3. Replace: Company rendering with loader methods
4. Replace: Filtering logic with API calls

**Integration Steps:**
```html
<!-- Add before closing body tag -->
<script src="/assets/js/dynamicCompanyLoader.js"></script>
<script>
    const companyLoader = new DynamicCompanyLoader('/api');
    let selectedCategory = 'it';
    let selectedBranch = 'CSE';
    let selectedTier = '';
    
    async function loadCompanies() {
        try {
            const companies = await companyLoader.fetchCompanies(
                selectedCategory,
                selectedBranch,
                selectedTier
            );
            
            // Generate company cards
            const cardsHTML = companyLoader.generateCompanyCardsHTML(selectedCategory);
            document.getElementById('companies-container').innerHTML = cardsHTML;
            
            // Attach event listeners for modals
            attachCompanyListeners();
        } catch (error) {
            console.error('Error loading companies:', error);
            alert('Failed to load companies. Please try again.');
        }
    }
    
    async function openCompany(companyName) {
        try {
            const modalHTML = await companyLoader.generateCompanyModalHTML(companyName);
            document.getElementById('company-modal').innerHTML = modalHTML;
            document.getElementById('company-modal').style.display = 'block';
        } catch (error) {
            console.error('Error loading company details:', error);
        }
    }
    
    function filterByCategory(category) {
        selectedCategory = category;
        loadCompanies();
    }
    
    function filterByBranch(branch) {
        selectedBranch = branch;
        loadCompanies();
    }
    
    function attachCompanyListeners() {
        document.querySelectorAll('.company-card').forEach(card => {
            card.addEventListener('click', function() {
                const companyName = this.querySelector('.company-name').textContent;
                openCompany(companyName);
            });
        });
    }
    
    // Load on page load
    document.addEventListener('DOMContentLoaded', () => {
        loadCompanies();
    });
</script>
```

### 3. company-modules.html
**Current State:** May be using hardcoded data
**Target State:** Dynamic data from /api/companies/:id and /api/questions?company=X
**Status:** 🔄 Needs Review & Update

**Integration Approach:**
```html
<script src="/assets/js/dynamicCompanyLoader.js"></script>
<script src="/assets/js/dynamicQuestionLoader.js"></script>
<script>
    const companyLoader = new DynamicCompanyLoader('/api');
    const questionLoader = new DynamicQuestionLoader('/api');
    
    async function loadCompanyModules(companyName) {
        try {
            // Get company details
            const company = await companyLoader.fetchCompanyByName(companyName);
            
            // Display company info
            renderCompanyInfo(company);
            
            // Get available modules/questions for this company
            const modules = ['Arithmetic', 'Technical', 'HR', 'Verbal'];
            for (const module of modules) {
                const questions = await questionLoader.fetchQuestions(
                    module,
                    companyName,
                    'all',
                    1
                );
                renderModuleCard(module, questions.length);
            }
        } catch (error) {
            console.error('Error loading company modules:', error);
        }
    }
    
    function renderCompanyInfo(company) {
        const html = `
            <h2>${company.name}</h2>
            <p>Tier: ${company.tier}</p>
            <p>Category: ${company.category}</p>
        `;
        document.getElementById('company-info').innerHTML = html;
    }
    
    function renderModuleCard(module, questionCount) {
        const html = `
            <div class="module-card" onclick="viewModule('${module}')">
                <h3>${module}</h3>
                <p>${questionCount} Questions</p>
            </div>
        `;
        document.getElementById('modules-container').innerHTML += html;
    }
</script>
```

## Pages Already Updated

### ✅ feedback.html
- Already integrated with API endpoints
- Fetches real ratings and comments
- Allows authenticated users to post feedback

### ✅ ai_chat/index.html
- AI chatbot context can be enhanced with user profile data
- Currently working, may need dynamic context enhancement

## Testing the Integrations

### Test 1: Load Questions Dynamically
```javascript
// Open browser console and run:
const loader = new DynamicQuestionLoader('/api');
loader.fetchQuestions('Arithmetic', 'Google', 'it', 1)
    .then(data => console.log('Questions loaded:', data))
    .catch(err => console.error('Error:', err));
```

### Test 2: Load Companies Dynamically
```javascript
const companyLoader = new DynamicCompanyLoader('/api');
companyLoader.fetchCompanies('it', 'CSE', 'High')
    .then(data => console.log('Companies loaded:', data))
    .catch(err => console.error('Error:', err));
```

### Test 3: Check Pagination
```javascript
// Check if pagination HTML is generated correctly
const loader = new DynamicQuestionLoader('/api');
loader.fetchQuestions('Arithmetic', 'all', 'it', 2)
    .then(() => {
        const paginationHTML = loader.generatePaginationHTML(2);
        console.log('Pagination HTML:', paginationHTML);
    });
```

## Error Handling

Each page update should include error handling:

```javascript
try {
    const data = await loader.fetchQuestions(...);
    // Display data
} catch (error) {
    if (error.response?.status === 404) {
        showError('No questions found for this module');
    } else if (error.response?.status === 500) {
        showError('Server error. Please try again later.');
    } else {
        showError('Failed to load questions: ' + error.message);
    }
}
```

## Configuration

### API Base URL
```javascript
// If API is on different domain:
const loader = new DynamicQuestionLoader('https://api.example.com');
```

### Pagination Settings
To customize items per page, modify DynamicQuestionLoader:
```javascript
class DynamicQuestionLoader {
    constructor(apiBase = '/api') {
        this.apiBase = apiBase;
        this.itemsPerPage = 5; // Change this value
    }
}
```

## Performance Considerations

1. **Caching:** Store fetched data in-memory to avoid repeated API calls
2. **Debouncing:** Debounce filter changes to reduce API calls
3. **Lazy Loading:** Load questions/companies on-demand rather than all at once

Example with caching:
```javascript
class CachedQuestionLoader extends DynamicQuestionLoader {
    constructor(apiBase = '/api') {
        super(apiBase);
        this.cache = new Map();
    }
    
    async fetchQuestions(module, company, category, page) {
        const cacheKey = `${module}-${company}-${category}-${page}`;
        
        if (this.cache.has(cacheKey)) {
            return this.cache.get(cacheKey);
        }
        
        const data = await super.fetchQuestions(module, company, category, page);
        this.cache.set(cacheKey, data);
        return data;
    }
}
```

## Rollback Plan

If integration breaks, revert to static data:

1. Keep backup of original HTML files
2. Removed DynamicLoader script tag
3. Uncomment hardcoded questionData and companiesData
4. All original functionality will work again

