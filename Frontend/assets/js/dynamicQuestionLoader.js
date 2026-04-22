/**
 * Dynamic Question Loader
 * Loads questions from API instead of hardcoded data
 */

class DynamicQuestionLoader {
    constructor(baseUrl = '/api') {
        this.baseUrl = baseUrl;
        this.currentPage = 1;
        this.questionsPerPage = 3;
        this.currentData = [];
        this.totalPages = 1;
    }

    /**
     * Fetch questions from API
     */
    async fetchQuestions(module, company = null, category = null, page = 1) {
        try {
            let url = `${this.baseUrl}/questions?module=${encodeURIComponent(module)}&page=${page}&limit=${this.questionsPerPage}`;

            if (company) url += `&company=${encodeURIComponent(company)}`;
            if (category) url += `&category=${encodeURIComponent(category)}`;

            console.log(`Fetching questions from: ${url}`);
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Failed to fetch questions: ${response.statusText}`);
            }

            const data = await response.json();
            console.log('API Response:', data);
            this.currentData = data.data || [];
            this.totalPages = parseInt(data.pages) || 1;
            this.currentPage = parseInt(page) || 1;

            return data;
        } catch (error) {
            console.error('Error fetching questions:', error);
            throw error;
        }
    }

    /**
     * Fetch single question by ID
     */
    async fetchQuestion(id) {
        try {
            const response = await fetch(`${this.baseUrl}/questions/${id}`);
            if (!response.ok) {
                throw new Error('Failed to fetch question');
            }
            return await response.json();
        } catch (error) {
            console.error('Error fetching question:', error);
            throw error;
        }
    }

    /**
     * Get current questions
     */
    getCurrentQuestions() {
        return this.currentData;
    }

    /**
     * Get pagination info
     */
    getPaginationInfo() {
        return {
            currentPage: this.currentPage,
            totalPages: this.totalPages,
            questionsPerPage: this.questionsPerPage
        };
    }

    /**
     * Generate HTML for pagination buttons
     */
    generatePaginationHTML() {
        let html = '';

        // Previous button
        if (this.currentPage > 1) {
            html += `<button onclick="goToPage(${this.currentPage - 1})" class="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 transition font-semibold">← Previous</button>`;
        }

        // Page numbers
        const maxPagesToShow = 5;
        let startPage = Math.max(1, this.currentPage - Math.floor(maxPagesToShow / 2));
        let endPage = Math.min(this.totalPages, startPage + maxPagesToShow - 1);

        if (endPage - startPage < maxPagesToShow - 1) {
            startPage = Math.max(1, endPage - maxPagesToShow + 1);
        }

        if (startPage > 1) {
            html += `<button onclick="goToPage(1)" class="px-4 py-2 bg-gray-800 text-gray-400 rounded-lg hover:bg-indigo-600 hover:text-white transition">1</button>`;
            if (startPage > 2) {
                html += `<span class="px-2 py-2 text-gray-500">...</span>`;
            }
        }

        for (let i = startPage; i <= endPage; i++) {
            if (i === this.currentPage) {
                html += `<button class="px-4 py-2 bg-indigo-600 text-white rounded-lg font-semibold">${i}</button>`;
            } else {
                html += `<button onclick="goToPage(${i})" class="px-4 py-2 bg-gray-800 text-gray-400 rounded-lg hover:bg-indigo-600 hover:text-white transition">${i}</button>`;
            }
        }

        if (endPage < this.totalPages) {
            if (endPage < this.totalPages - 1) {
                html += `<span class="px-2 py-2 text-gray-500">...</span>`;
            }
            html += `<button onclick="goToPage(${this.totalPages})" class="px-4 py-2 bg-gray-800 text-gray-400 rounded-lg hover:bg-indigo-600 hover:text-white transition">${this.totalPages}</button>`;
        }

        // Next button
        if (this.currentPage < this.totalPages) {
            html += `<button onclick="goToPage(${this.currentPage + 1})" class="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-500 transition font-semibold">Next →</button>`;
        }

        // Page info
        html += `<span class="px-4 py-2 text-gray-400 text-sm">Page ${this.currentPage} of ${this.totalPages}</span>`;

        return html;
    }

    /**
     * Generate HTML for question cards
     */
    generateQuestionsHTML(startIdx) {
        return this.currentData.map((question, index) => {
            const actualIdx = startIdx + index;
            return `
                <div class="question-card">
                    <div class="p-6">
                        <div class="flex items-start mb-6">
                            <span class="font-bold text-indigo-600 mr-3 text-lg">${actualIdx + 1}.</span>
                            <div class="text-lg font-medium leading-relaxed">${question.question}</div>
                        </div>
                        
                        <div class="ml-8 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2 mb-6">
                            ${question.options.map((opt, i) => `
                                <div class="option-item" onclick="selectOption(this)">
                                    <span class="option-prefix">${String.fromCharCode(65 + i)})</span>
                                    <span>${opt}</span>
                                </div>
                            `).join('')}
                        </div>

                        <div class="ml-8 flex space-x-4">
                            <button onclick="toggleAnswer(${actualIdx})" class="view-ans-btn">View Answer</button>
                            <button class="px-4 py-2 border border-gray-300 rounded-lg text-gray-500 text-sm font-semibold hover:bg-gray-50">Workspace</button>
                            <button class="px-4 py-2 border border-gray-300 rounded-lg text-gray-500 text-sm font-semibold hover:bg-gray-50">Report Error</button>
                        </div>
                    </div>

                    <div id="answer-${actualIdx}" class="answer-panel">
                        <div class="explanation-title">Answer & Explanation</div>
                        <div class="correct-answer">Correct Answer: ${question.answer}</div>
                        <div class="text-gray-700 text-sm leading-loose">
                            ${question.explanation}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }
}

// Export for use in modules or Node environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DynamicQuestionLoader;
}
