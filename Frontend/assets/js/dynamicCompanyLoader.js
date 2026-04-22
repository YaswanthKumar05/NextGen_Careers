/**
 * Dynamic Company Loader
 * Loads companies from API instead of hardcoded data
 */

class DynamicCompanyLoader {
    constructor(baseUrl = '/api') {
        this.baseUrl = baseUrl;
        this.companies = [];
        this.currentBranch = 'CSE';
        this.currentCategory = 'it';
    }

    /**
     * Fetch companies by category and branch
     */
    async fetchCompanies(category = 'it', branch = null, tier = null) {
        try {
            let url = `${this.baseUrl}/companies?category=${encodeURIComponent(category)}&limit=100`;

            if (branch) url += `&branch=${encodeURIComponent(branch)}`;
            if (tier) url += `&tier=${encodeURIComponent(tier)}`;

            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Failed to fetch companies: ${response.statusText}`);
            }

            const data = await response.json();
            this.companies = data.data || [];
            this.currentCategory = category;

            return this.companies;
        } catch (error) {
            console.error('Error fetching companies:', error);
            throw error;
        }
    }

    /**
     * Get companies by category
     */
    getCompaniesByCategory(category) {
        return this.companies.filter(c => c.category === category);
    }

    /**
     * Get companies by tier
     */
    getCompaniesByTier(tier) {
        return this.companies.filter(c => c.tier === tier);
    }

    /**
     * Get companies by branch
     */
    getCompaniesByBranch(branch) {
        return this.companies.filter(c => c.branch.includes(branch));
    }

    /**
     * Generate HTML for company cards
     */
    generateCompanyCardsHTML(category = 'it') {
        const companies = this.getCompaniesByCategory(category);

        return companies.map(company => `
            <div class="content-card p-6 rounded-2xl cursor-pointer group" onclick="navigateToCompany('${company.name}', '${category}')">
                <div class="flex justify-between items-start mb-4">
                    <div class="w-12 h-12 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center font-bold text-lg group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
                        ${company.name.charAt(0)}
                    </div>
                    <span class="px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest ${company.tier === 'High' ? 'bg-red-900/30 text-red-400 border border-red-800/50' : 'bg-green-900/30 text-green-400 border border-green-800/50'
            }">${company.tier} Tier</span>
                </div>
                <h3 class="text-lg font-bold text-white mb-1 group-hover:text-indigo-300 transition-colors">${company.name}</h3>
                <p class="text-sm text-gray-500 mb-4">${company.type}</p>
                
                <div class="flex flex-wrap gap-2">
                    ${company.recruitmentPattern.slice(0, 2).map(p => `<span class="text-[10px] bg-gray-800 text-gray-400 px-2 py-0.5 rounded border border-gray-700">${p}</span>`).join('')}
                    ${company.recruitmentPattern.length > 2 ? `<span class="text-[10px] text-gray-600">+${company.recruitmentPattern.length - 2} more</span>` : ''}
                </div>
                
                <div class="mt-6 flex items-center justify-between">
                    <div class="flex items-center text-indigo-400 text-xs font-bold group-hover:translate-x-1 transition-transform">
                        START PRACTICE <svg class="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
                    </div>
                    <button onclick="event.stopPropagation(); showFeedbackModal('${company.name}', 'Placement')" class="px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 text-[10px] font-bold rounded-lg border border-indigo-500/30 transition">
                        Feedback
                    </button>
                </div>
            </div>
        `).join('');
    }

    /**
     * Generate modal content for company details
     */
    generateCompanyModalHTML(companyName) {
        const company = this.companies.find(c => c.name === companyName);
        if (!company) return '';

        const patternHTML = company.recruitmentPattern.map((p, i) => `
            <div class="p-4 bg-indigo-900/20 border border-indigo-800/40 rounded-xl relative">
                <span class="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-indigo-600 text-[10px] flex items-center justify-center font-bold">R${i + 1}</span>
                <p class="text-white font-medium text-sm mt-1">${p}</p>
            </div>
        `).join('');

        return `
            <div class="p-8">
                <section class="mb-10">
                    <h4 class="text-lg font-bold text-indigo-400 mb-4 flex items-center">
                        <span class="mr-2">📋</span> Recruitment Pattern
                    </h4>
                    <div id="recruitment-pattern" class="grid grid-cols-1 md:grid-cols-3 gap-4">
                        ${patternHTML}
                    </div>
                </section>

                <section>
                    <h4 class="text-lg font-bold text-indigo-400 mb-4 flex items-center">
                        <span class="mr-2">💼</span> Company Details
                    </h4>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div class="p-4 bg-gray-800/50 rounded-xl">
                            <p class="text-gray-400 text-sm">CTC / Package</p>
                            <p class="text-white font-bold text-lg">${company.ctc}</p>
                        </div>
                        <div class="p-4 bg-gray-800/50 rounded-xl">
                            <p class="text-gray-400 text-sm">Company Type</p>
                            <p class="text-white font-bold text-lg">${company.type}</p>
                        </div>
                    </div>
                </section>
            </div>
        `;
    }

    /**
     * Fetch questions for a company and module
     */
    async fetchQuestionsForCompany(company, module) {
        try {
            const response = await fetch(`${this.baseUrl}/questions?company=${encodeURIComponent(company)}&module=${encodeURIComponent(module)}&limit=50`);
            if (!response.ok) {
                throw new Error('Failed to fetch company questions');
            }
            return await response.json();
        } catch (error) {
            console.error('Error fetching company questions:', error);
            throw error;
        }
    }
}

// Export for use in modules or Node environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DynamicCompanyLoader;
}
