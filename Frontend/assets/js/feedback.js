let currentFeedbackTarget = { id: '', type: '' };

const feedbackModalHTML = `
    <!-- Modal: Feedback -->
    <div id="feedback-modal" class="hidden fixed inset-0 z-[100] flex items-center justify-center modal-overlay p-4">
        <div class="bg-gray-900 border border-gray-700 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-fadeIn">
            <div class="p-6 border-b border-gray-800 flex justify-between items-center">
                <div>
                    <h3 class="text-xl font-bold text-white" id="modal-title">Feedback</h3>
                    <p class="text-xs text-gray-400 mt-1" id="modal-subtitle">Share your thoughts with the community</p>
                </div>
                <button onclick="closeFeedbackModal()" class="text-gray-500 hover:text-white">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                </button>
            </div>
            
            <div class="p-6 space-y-6">
                <!-- Stars -->
                <div class="star-rating" id="star-container">
                    <input type="radio" name="rating" id="star5" value="5"><label for="star5">★</label>
                    <input type="radio" name="rating" id="star4" value="4"><label for="star4">★</label>
                    <input type="radio" name="rating" id="star3" value="3"><label for="star3">★</label>
                    <input type="radio" name="rating" id="star2" value="2"><label for="star2">★</label>
                    <input type="radio" name="rating" id="star1" value="1"><label for="star1">★</label>
                </div>
                
                <textarea id="comment-text" placeholder="Write your review here..." class="w-full h-32 bg-gray-800 border border-gray-700 rounded-xl p-4 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"></textarea>
                
                <div id="comments-display" class="max-h-40 overflow-y-auto space-y-3 pt-4 border-t border-gray-800">
                    <p class="text-xs text-center text-gray-600">No community reviews yet.</p>
                </div>
            </div>
            
            <div class="p-6 border-t border-gray-800 flex gap-3">
                <button onclick="submitFeedback()" class="flex-1 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition shadow-lg shadow-indigo-500/20">Submit Review</button>
            </div>
        </div>
    </div>
`;

// Inject Modal HTML into the body
document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('feedback-modal')) {
        document.body.insertAdjacentHTML('beforeend', feedbackModalHTML);
    }
});

function showFeedbackModal(id, type) {
    currentFeedbackTarget = { id, type };
    // Ensure modal exists (if DOMContentLoaded already fired)
    if (!document.getElementById('feedback-modal')) {
        document.body.insertAdjacentHTML('beforeend', feedbackModalHTML);
    }
    
    document.getElementById('modal-title').textContent = `${type} Feedback`;
    document.getElementById('modal-subtitle').textContent = `Reviewing: ${id}`;
    document.getElementById('feedback-modal').classList.remove('hidden');
    document.getElementById('comment-text').value = '';
    
    // Reset stars
    document.querySelectorAll('input[name="rating"]').forEach(el => el.checked = false);
    
    loadFeedback();
}

async function loadFeedback() {
    try {
        const rRes = await fetch(`/api/ratings/${currentFeedbackTarget.type}/${encodeURIComponent(currentFeedbackTarget.id)}`);
        const rData = await rRes.json();
        if (rData.userRating > 0) {
            const starEl = document.getElementById(`star${rData.userRating}`);
            if (starEl) starEl.checked = true;
        }

        const cRes = await fetch(`/api/comments/${currentFeedbackTarget.type}/${encodeURIComponent(currentFeedbackTarget.id)}`);
        const comments = await cRes.json();
        const container = document.getElementById('comments-display');
        if (comments.length > 0) {
            container.innerHTML = comments.map(c => `
                <div class="p-3 bg-gray-800/50 rounded-lg border border-gray-700/50 mb-2">
                    <div class="flex justify-between items-center mb-1">
                        <p class="text-[10px] font-bold text-indigo-400">${c.userName}</p>
                        <p class="text-[8px] text-gray-500">${new Date(c.createdAt).toLocaleDateString()}</p>
                    </div>
                    <p class="text-[11px] text-gray-300">${c.text}</p>
                </div>
            `).join('');
        } else {
            container.innerHTML = '<p class="text-xs text-center text-gray-600">No community reviews yet.</p>';
        }
    } catch (e) { console.error('Load feedback error', e); }
}

async function submitFeedback() {
    const ratingEl = document.querySelector('input[name="rating"]:checked');
    const comment = document.getElementById('comment-text').value.trim();
    
    if (!ratingEl && !comment) return alert('Please provide a rating or a comment');

    try {
        if (ratingEl) {
            await fetch('/api/ratings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ targetId: currentFeedbackTarget.id, targetType: currentFeedbackTarget.type, rating: parseInt(ratingEl.value) })
            });
        }
        if (comment) {
            await fetch('/api/comments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ targetId: currentFeedbackTarget.id, targetType: currentFeedbackTarget.type, text: comment })
            });
        }
        alert('Thank you for your feedback!');
        closeFeedbackModal();
    } catch (e) { console.error('Submit error', e); }
}

function closeFeedbackModal() {
    const modal = document.getElementById('feedback-modal');
    if (modal) modal.classList.add('hidden');
}
