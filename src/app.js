class App {
  constructor() {
    this.state = {
      activeView: 'dashboard',
      mistakes: [],
      currentMistakeIdx: 0,
      vocabCards: [],
      currentVocabIdx: 0,
      grammarNotes: [],
      toeicQuestions: [],
      currentToeicIdx: 0,
      vocabMode: 'card'
    };

    this.init();
  }

  init() {
    // Nav elements
    document.getElementById('nav-dashboard').addEventListener('click', () => this.switchView('dashboard'));
    document.getElementById('nav-mistakes').addEventListener('click', () => this.switchView('mistakes'));
    document.getElementById('nav-vocab').addEventListener('click', () => this.switchView('vocab'));
    document.getElementById('nav-grammar').addEventListener('click', () => this.switchView('grammar'));
    document.getElementById('nav-chat').addEventListener('click', () => this.switchView('chat'));
    document.getElementById('nav-toeic').addEventListener('click', () => this.switchView('toeic'));

    // Bind TOEIC practice nav buttons
    const btnNextToeic = document.getElementById('btn-next-toeic');
    if (btnNextToeic) {
      btnNextToeic.addEventListener('click', () => this.nextToeicQuestion());
    }
    const btnPrevToeic = document.getElementById('btn-prev-toeic');
    if (btnPrevToeic) {
      btnPrevToeic.addEventListener('click', () => this.prevToeicQuestion());
    }

    // Bind API Key input
    const apiKeyInput = document.getElementById('api-key-input');
    if (apiKeyInput) {
      apiKeyInput.value = localStorage.getItem('gemini-api-key') || '';
      apiKeyInput.addEventListener('input', (e) => {
        localStorage.setItem('gemini-api-key', e.target.value.trim());
      });
    }

    // Bind Chat send
    const btnSendChat = document.getElementById('btn-send-chat');
    if (btnSendChat) {
      btnSendChat.addEventListener('click', () => this.sendChatMessage());
    }
    const chatInput = document.getElementById('chat-user-input');
    if (chatInput) {
      chatInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') this.sendChatMessage();
      });
    }

    // Mistake practice elements
    document.getElementById('btn-submit-mistake').addEventListener('click', () => this.checkMistakeAnswer());
    document.getElementById('btn-next-mistake').addEventListener('click', () => this.nextMistake());
    document.getElementById('btn-show-screenshot').addEventListener('click', () => this.showScreenshot());
    document.getElementById('btn-close-modal').addEventListener('click', () => this.closeModal());
    document.getElementById('image-modal').addEventListener('click', (e) => {
      if (e.target === document.getElementById('image-modal')) this.closeModal();
    });

    // Handle enter key in mistake input
    document.getElementById('mistake-input').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        const nextBtn = document.getElementById('btn-next-mistake');
        if (nextBtn.style.display === 'none') {
          this.checkMistakeAnswer();
        } else {
          this.nextMistake();
        }
      }
    });

    // Flashcard element click to flip
    const vocabCard = document.getElementById('vocab-card');
    vocabCard.addEventListener('click', (e) => {
      // Don't flip when clicking rating buttons (handled by parent visibility anyway)
      vocabCard.classList.toggle('flipped');

      const controls = document.getElementById('vocab-controls');
      if (vocabCard.classList.contains('flipped')) {
        controls.style.visibility = 'visible';
      } else {
        controls.style.visibility = 'hidden';
      }
    });

    // Load initial stats
    this.fetchStats();

    // Grammar search input
    const searchInput = document.getElementById('grammar-search');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => this.filterGrammar(e.target.value));
    }

    // TOEIC crawler and filters binding
    const sessionInput = document.getElementById('crawler-sessionid');
    const csrfInput = document.getElementById('crawler-csrftoken');
    const testIdInput = document.getElementById('crawler-testid');

    const defaultSession = 'pjvjig5xaifx5a48f7z3zwiavbcllhwk';
    const defaultCsrf = 'wpIQdzir8Bnf91eUjBw7f1LADg8aq2FMJa6Vd67JgmUlsCmG1mj9Or501beMciMq';

    if (sessionInput) {
      sessionInput.value = localStorage.getItem('study4-sessionid') || defaultSession;
      if (!localStorage.getItem('study4-sessionid')) {
        localStorage.setItem('study4-sessionid', defaultSession);
      }
    }
    if (csrfInput) {
      csrfInput.value = localStorage.getItem('study4-csrftoken') || defaultCsrf;
      if (!localStorage.getItem('study4-csrftoken')) {
        localStorage.setItem('study4-csrftoken', defaultCsrf);
      }
    }
    if (testIdInput) {
      testIdInput.value = localStorage.getItem('study4-testid') || '';
    }

    if (sessionInput) sessionInput.addEventListener('input', (e) => localStorage.setItem('study4-sessionid', e.target.value.trim()));
    if (csrfInput) csrfInput.addEventListener('input', (e) => localStorage.setItem('study4-csrftoken', e.target.value.trim()));
    if (testIdInput) testIdInput.addEventListener('input', (e) => localStorage.setItem('study4-testid', e.target.value.trim()));

    const btnStartCrawl = document.getElementById('btn-start-crawl');
    if (btnStartCrawl) {
      btnStartCrawl.addEventListener('click', () => this.startToeicCrawl());
    }

    const filterSource = document.getElementById('toeic-filter-source');
    if (filterSource) {
      filterSource.addEventListener('change', () => this.applyToeicFilters());
    }

    const filterCategory = document.getElementById('toeic-filter-category');
    if (filterCategory) {
      filterCategory.addEventListener('change', () => this.applyToeicFilters());
    }

    const filterStatus = document.getElementById('toeic-filter-status');
    if (filterStatus) {
      filterStatus.addEventListener('change', () => this.applyToeicFilters());
    }

    const btnResetProgress = document.getElementById('btn-reset-toeic-progress');
    if (btnResetProgress) {
      btnResetProgress.addEventListener('click', () => this.resetToeicProgress());
    }

    // Bind theme toggle button
    const themeToggleBtn = document.getElementById('theme-toggle-btn');
    if (themeToggleBtn) {
      themeToggleBtn.addEventListener('click', () => this.toggleTheme());
      this.updateThemeToggleIcon();
    }

    // Bind crawler toggle button
    const crawlerToggleBtn = document.getElementById('crawler-toggle-btn');
    if (crawlerToggleBtn) {
      crawlerToggleBtn.addEventListener('click', () => {
        const crawlerCard = document.getElementById('toeic-crawler-card');
        if (crawlerCard) {
          const isHidden = crawlerCard.style.display === 'none';
          crawlerCard.style.display = isHidden ? 'block' : 'none';
          if (isHidden) {
            crawlerToggleBtn.style.color = 'var(--accent-emerald)';
          } else {
            crawlerToggleBtn.style.color = 'var(--text-muted)';
          }
        }
      });
    }

    // Bind vocab mode buttons
    const btnNextVocabQuiz = document.getElementById('btn-next-vocab-quiz');
    if (btnNextVocabQuiz) {
      btnNextVocabQuiz.addEventListener('click', () => this.nextVocabQuiz());
    }
    const btnSubmitVocabWrite = document.getElementById('btn-submit-vocab-write');
    if (btnSubmitVocabWrite) {
      btnSubmitVocabWrite.addEventListener('click', () => this.submitVocabWrite());
    }
    const btnNextVocabWrite = document.getElementById('btn-next-vocab-write');
    if (btnNextVocabWrite) {
      btnNextVocabWrite.addEventListener('click', () => this.nextVocabWrite());
    }
    const vocabWriteInput = document.getElementById('vocab-write-input');
    if (vocabWriteInput) {
      vocabWriteInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          const nextBtn = document.getElementById('btn-next-vocab-write');
          if (nextBtn.style.display === 'none') {
            this.submitVocabWrite();
          } else {
            this.nextVocabWrite();
          }
        }
      });
    }

    // Bind global keyboard shortcuts for vocab review
    window.addEventListener('keydown', (e) => {
      if (this.state.activeView !== 'vocab') return;
      if (this.state.vocabMode !== 'card') return;
      
      const cards = this.state.vocabCards || [];
      if (cards.length === 0) return;
      
      const vocabCard = document.getElementById('vocab-card');
      const controls = document.getElementById('vocab-controls');
      
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (vocabCard) {
          vocabCard.classList.toggle('flipped');
          if (vocabCard.classList.contains('flipped')) {
            controls.style.visibility = 'visible';
          } else {
            controls.style.visibility = 'hidden';
          }
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.prevVocabCard();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.nextVocabCard();
      } else if (e.key === '1') {
        e.preventDefault();
        this.rateVocab('hard');
      } else if (e.key === '2' || e.key === 'ArrowDown') {
        e.preventDefault();
        this.rateVocab('good');
      } else if (e.key === '3') {
        e.preventDefault();
        this.rateVocab('easy');
      }
    });

    // Determine initial view from URL hash, default to dashboard
    const initialView = window.location.hash.replace('#', '') || 'dashboard';
    this.switchView(initialView);

    // Listen to hash changes for browser navigation
    window.addEventListener('hashchange', () => {
      const viewName = window.location.hash.replace('#', '') || 'dashboard';
      if (this.state.activeView !== viewName) {
        this.switchView(viewName);
      }
    });
  }

  // Toggle Theme
  toggleTheme() {
    const isLight = document.documentElement.classList.toggle('light-mode');
    localStorage.setItem('theme', isLight ? 'light' : 'dark');
    this.updateThemeToggleIcon();
  }

  updateThemeToggleIcon() {
    const btn = document.getElementById('theme-toggle-btn');
    if (!btn) return;
    const icon = btn.querySelector('i');
    if (!icon) return;
    
    if (document.documentElement.classList.contains('light-mode')) {
      icon.className = 'fa-solid fa-sun';
      btn.style.color = 'var(--accent-yellow)';
    } else {
      icon.className = 'fa-solid fa-moon';
      btn.style.color = 'var(--text-secondary)';
    }
  }

  // Switch between views
  switchView(viewName) {
    const validViews = ['dashboard', 'mistakes', 'vocab', 'grammar', 'chat', 'toeic'];
    if (!validViews.includes(viewName)) {
      viewName = 'dashboard';
    }

    this.state.activeView = viewName;
    if (window.location.hash !== '#' + viewName) {
      window.location.hash = viewName;
    }

    // Toggle active classes in sidebar
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.classList.remove('active');
    });
    const navBtn = document.getElementById(`nav-${viewName}`);
    if (navBtn) navBtn.classList.add('active');

    // Toggle view sections
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.remove('active-section');
    });
    const sectionEl = document.getElementById(`section-${viewName}`);
    if (sectionEl) sectionEl.classList.add('active-section');

    // Update title
    const titles = {
      dashboard: 'Tổng quan',
      mistakes: 'Luyện tập câu sai',
      vocab: 'Từ vựng phản xạ (Flashcards)',
      grammar: 'Cấu trúc ngữ pháp',
      chat: 'Gia sư tiếng Anh AI',
      toeic: 'Luyện đề TOEIC Part 5'
    };
    const pageTitleEl = document.getElementById('page-title');
    if (pageTitleEl) pageTitleEl.innerText = titles[viewName];

    // Trigger view-specific loads
    if (viewName === 'dashboard') {
      this.fetchStats();
    } else if (viewName === 'mistakes') {
      this.loadMistakes();
    } else if (viewName === 'vocab') {
      this.loadVocab();
    } else if (viewName === 'grammar') {
      this.loadGrammar();
    } else if (viewName === 'chat') {
      this.scrollToChatBottom();
    } else if (viewName === 'toeic') {
      this.loadToeicQuestions();
    }
  }

  // Fetch stats for dashboard
  async fetchStats() {
    try {
      const res = await fetch('/api/stats');
      const data = await res.json();
      
      // Calculate remaining mistakes based on localStorage
      const mistakesRes = await fetch('/api/mistakes');
      const allMistakes = await mistakesRes.json();
      const remainingMistakes = allMistakes.filter(m => localStorage.getItem(`mastered-mistake-${m.id}`) !== 'true').length;

      // Calculate remaining vocab cards
      const vocabRes = await fetch('/api/vocab');
      const allVocab = await vocabRes.json();
      const remainingVocab = allVocab.filter(card => localStorage.getItem(`sr-vocab-${card.id}`) !== 'easy').length;
      
      document.getElementById('stat-mistakes').innerText = remainingMistakes;
      document.getElementById('stat-vocab').innerText = remainingVocab;
      document.getElementById('stat-grammar').innerText = data.totalGrammar;
    } catch (err) {
      console.error('Lỗi khi lấy thông số thống kê:', err);
    }
  }

  // MISTAKES PRACTICE WORKFLOW
  async loadMistakes() {
    try {
      const res = await fetch('/api/mistakes');
      const allMistakes = await res.json();
      
      // Filter out mastered mistakes
      this.state.mistakes = allMistakes.filter(m => localStorage.getItem(`mastered-mistake-${m.id}`) !== 'true');
      this.state.currentMistakeIdx = 0;
      
      this.renderMistake();
    } catch (err) {
      console.error('Lỗi khi tải danh sách câu sai:', err);
    }
  }

  renderMistake() {
    const mistakes = this.state.mistakes;
    if (mistakes.length === 0) {
      document.getElementById('mistake-wrong-text').innerHTML = 'Tuyệt vời! Bạn không có lỗi sai nào trong Sổ sửa lỗi.';
      document.getElementById('mistake-input').style.display = 'none';
      document.getElementById('btn-submit-mistake').style.display = 'none';
      document.getElementById('mistake-progress').innerText = '';
      return;
    }

    const current = mistakes[this.state.currentMistakeIdx];

    // Reset view
    document.getElementById('mistake-input').style.display = 'block';
    document.getElementById('mistake-input').value = '';
    document.getElementById('mistake-input').disabled = false;
    document.getElementById('btn-submit-mistake').style.display = 'block';
    document.getElementById('btn-next-mistake').style.display = 'none';
    document.getElementById('mistake-feedback').style.display = 'none';

    // Populate data
    document.getElementById('mistake-topic').innerText = current.title;
    document.getElementById('mistake-progress').innerText = `Câu ${this.state.currentMistakeIdx + 1} / ${mistakes.length}`;
    document.getElementById('mistake-wrong-text').innerText = current.wrong;

    // Show screenshot button if image is present
    const screenshotBtn = document.getElementById('btn-show-screenshot');
    if (current.image) {
      screenshotBtn.style.display = 'flex';
    } else {
      screenshotBtn.style.display = 'none';
    }

    document.getElementById('mistake-input').focus();
  }

  checkMistakeAnswer() {
    const current = this.state.mistakes[this.state.currentMistakeIdx];
    const userAnswer = document.getElementById('mistake-input').value.trim();

    if (!userAnswer) return;

    // Standardize sentences for comparison
    const cleanSentence = (str) => {
      return str.toLowerCase()
        .replace(/[\.\?!,]/g, '') // remove punctuation
        .replace(/\s+/g, ' ')      // normalize spaces
        .replace(/\*\*|__/g, '')   // remove bold markdown
        .trim();
    };

    const isCorrect = cleanSentence(userAnswer) === cleanSentence(current.correct);
    
    document.getElementById('mistake-input').disabled = true;
    document.getElementById('btn-submit-mistake').style.display = 'none';
    document.getElementById('btn-next-mistake').style.display = 'block';

    const feedbackPanel = document.getElementById('mistake-feedback');
    const feedbackHeader = feedbackPanel.querySelector('.feedback-header');
    const feedbackIcon = document.getElementById('feedback-icon');
    const feedbackTitle = document.getElementById('feedback-title');
    const comparisonView = document.getElementById('feedback-comparison');
    const explanationBox = document.getElementById('feedback-explanation');

    feedbackPanel.style.display = 'block';

    if (isCorrect) {
      // Mark as mastered in localStorage
      localStorage.setItem(`mastered-mistake-${current.id}`, 'true');

      feedbackHeader.className = 'feedback-header success';
      feedbackIcon.className = 'fa-solid fa-circle-check';
      feedbackTitle.innerText = 'Chính xác!';
      comparisonView.innerHTML = `Câu đúng: <span class="diff-correct">${this.formatBold(current.correct)}</span>`;
    } else {
      feedbackHeader.className = 'feedback-header error';
      feedbackIcon.className = 'fa-solid fa-circle-xmark';
      feedbackTitle.innerText = 'Chưa chính xác!';
      comparisonView.innerHTML = this.renderDiff(userAnswer, current.correct);
    }

    explanationBox.innerHTML = `
      <strong>Nguyên nhân sai:</strong> ${current.explanation || 'Không có giải thích cụ thể.'}
      ${current.link ? `<br><br><i class="fa-solid fa-link" style="color: var(--accent-emerald); font-size: 13px; margin-right: 4px;"></i> <strong>Liên kết ôn tập:</strong> <code>[[${current.link}]]</code>` : ''}
    `;
  }

  nextMistake() {
    const current = this.state.mistakes[this.state.currentMistakeIdx];
    
    if (current && localStorage.getItem(`mastered-mistake-${current.id}`) === 'true') {
      // Remove corrected mistake from the active session queue
      this.state.mistakes.splice(this.state.currentMistakeIdx, 1);
      
      // Keep index in range
      if (this.state.currentMistakeIdx >= this.state.mistakes.length) {
        this.state.currentMistakeIdx = 0;
      }
    } else {
      // If not correct/mastered, just go to the next one
      this.state.currentMistakeIdx++;
      if (this.state.currentMistakeIdx >= this.state.mistakes.length) {
        this.state.currentMistakeIdx = 0;
      }
    }
    
    this.renderMistake();
  }

  // Generate visual diff highlighting mistakes
  renderDiff(user, correct) {
    // Word-by-word simple comparison
    const userWords = user.replace(/[\.\?!,]/g, '').split(/\s+/);
    const correctWords = correct.replace(/[\.\?!,]/g, '').split(/\s+/);

    let html = '<div><strong>Gợi ý sửa đổi:</strong><br>';

    // Just a basic zip diff for visual highlighting
    const maxLen = Math.max(userWords.length, correctWords.length);
    for (let i = 0; i < maxLen; i++) {
      const uWord = userWords[i] || '';
      const cWord = correctWords[i] || '';

      if (uWord.toLowerCase() === cWord.toLowerCase().replace(/\*\*|__/g, '')) {
        html += cWord + ' ';
      } else {
        if (uWord) {
          html += `<span class="diff-wrong">${uWord}</span> `;
        }
        if (cWord) {
          html += `<span class="diff-correct">${cWord}</span> `;
        }
      }
    }
    html += '</div>';
    return html;
  }

  formatBold(text) {
    return text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  }

  showScreenshot() {
    const current = this.state.mistakes[this.state.currentMistakeIdx];
    if (current && current.image) {
      const imgModal = document.getElementById('image-modal');
      const modalImg = document.getElementById('modal-img');
      modalImg.src = `/api/images/${current.image}`;
      imgModal.style.display = 'flex';
    }
  }

  closeModal() {
    document.getElementById('image-modal').style.display = 'none';
  }


  // VOCABULARY FLASHCARDS WORKFLOW
  async loadVocab() {
    try {
      const res = await fetch('/api/vocab');
      const allCards = await res.json();

      // Filter out 'easy' cards from localStorage if desired
      this.state.vocabCards = allCards.filter(card => {
        const rating = localStorage.getItem(`sr-vocab-${card.id}`);
        return rating !== 'easy'; // Keep only cards that are not rated 'easy'
      });

      if (this.state.vocabCards.length === 0 && allCards.length > 0) {
        // If all are marked easy, let's reset and allow review of all
        this.state.vocabCards = allCards;
      }

      this.state.currentVocabIdx = 0;
      this.renderActiveVocabMode();
    } catch (err) {
      console.error('Lỗi khi tải từ vựng:', err);
    }
  }

  renderVocabCard() {
    const cards = this.state.vocabCards;
    const cardEl = document.getElementById('vocab-card');
    const controls = document.getElementById('vocab-controls');

    cardEl.classList.remove('flipped');
    controls.style.visibility = 'hidden';

    if (cards.length === 0) {
      document.getElementById('vocab-question').innerText = 'Không có thẻ từ vựng nào cần ôn tập!';
      document.getElementById('vocab-answer').innerText = 'Chúc mừng!';
      document.getElementById('vocab-card-progress').innerText = '';
      return;
    }

    const current = cards[this.state.currentVocabIdx];

    // Front card
    document.getElementById('vocab-cat').innerText = `${current.category} • [[${current.sourceFile.replace('.md', '')}]]`;
    document.getElementById('vocab-question').innerText = current.question;

    // Back card
    document.getElementById('vocab-back-cat').innerText = current.topic;
    document.getElementById('vocab-answer').innerText = current.answer;

    document.getElementById('vocab-card-progress').innerText = `Thẻ ${this.state.currentVocabIdx + 1} / ${cards.length}`;
  }

  prevVocabCard() {
    const cards = this.state.vocabCards || [];
    if (cards.length === 0) return;
    this.state.currentVocabIdx--;
    if (this.state.currentVocabIdx < 0) {
      this.state.currentVocabIdx = cards.length - 1;
    }
    this.renderActiveVocabMode();
  }

  nextVocabCard() {
    const cards = this.state.vocabCards || [];
    if (cards.length === 0) return;
    this.state.currentVocabIdx++;
    if (this.state.currentVocabIdx >= cards.length) {
      this.state.currentVocabIdx = 0;
    }
    this.renderActiveVocabMode();
  }

  rateVocab(rating) {
    const cards = this.state.vocabCards;
    if (cards.length === 0) return;

    const current = cards[this.state.currentVocabIdx];

    // Save learning state in localStorage
    localStorage.setItem(`sr-vocab-${current.id}`, rating);

    // If rated hard, push to the end of current review queue so we see it again
    if (rating === 'hard') {
      cards.push(current);
    }

    // Go to next card
    setTimeout(() => {
      this.state.currentVocabIdx++;
      if (this.state.currentVocabIdx >= cards.length) {
        // Finished the queue, reload to filter out newly marked 'easy' cards
        this.loadVocab();
      } else {
        this.renderActiveVocabMode();
      }
    }, 200); // Small timeout to allow flip back transition
  }

  // Switch between Flashcard, Quiz, and Written test modes
  switchVocabMode(mode) {
    this.state.vocabMode = mode;
    
    // Toggle active class on tab buttons
    const tabCard = document.getElementById('vocab-tab-card');
    const tabQuiz = document.getElementById('vocab-tab-quiz');
    const tabWrite = document.getElementById('vocab-tab-write');

    if (tabCard) tabCard.classList.toggle('active', mode === 'card');
    if (tabQuiz) tabQuiz.classList.toggle('active', mode === 'quiz');
    if (tabWrite) tabWrite.classList.toggle('active', mode === 'write');
    
    // Toggle display of containers
    const viewCard = document.getElementById('vocab-card-view');
    const viewQuiz = document.getElementById('vocab-quiz-view');
    const viewWrite = document.getElementById('vocab-write-view');

    if (viewCard) viewCard.style.display = mode === 'card' ? 'block' : 'none';
    if (viewQuiz) viewQuiz.style.display = mode === 'quiz' ? 'block' : 'none';
    if (viewWrite) viewWrite.style.display = mode === 'write' ? 'block' : 'none';
    
    // Re-render current card under the active mode
    this.renderActiveVocabMode();
  }

  renderActiveVocabMode() {
    const mode = this.state.vocabMode;
    if (mode === 'card') {
      this.renderVocabCard();
    } else if (mode === 'quiz') {
      this.renderVocabQuiz();
    } else if (mode === 'write') {
      this.renderVocabWrite();
    }
  }

  // Quiz Mode rendering & logic
  renderVocabQuiz() {
    const cards = this.state.vocabCards || [];
    const idx = this.state.currentVocabIdx;
    const quizQuestion = document.getElementById('vocab-quiz-question');
    const quizOptions = document.getElementById('vocab-quiz-options');
    const quizProgress = document.getElementById('vocab-quiz-progress');
    const nextBtn = document.getElementById('btn-next-vocab-quiz');

    if (!quizQuestion || !quizOptions || !quizProgress || !nextBtn) return;

    nextBtn.style.display = 'none';
    quizOptions.innerHTML = '';

    if (cards.length === 0) {
      quizQuestion.innerText = 'Không có từ vựng nào cần ôn tập!';
      quizProgress.innerText = '';
      return;
    }

    const current = cards[idx];
    const quizCat = document.getElementById('vocab-quiz-cat');
    if (quizCat) quizCat.innerText = `${current.category} • [[${current.sourceFile.replace('.md', '')}]]`;
    quizQuestion.innerText = current.question; // Vietnamese/Definition
    quizProgress.innerText = `Câu ${idx + 1} / ${cards.length}`;

    // Generate options
    const options = this.generateVocabQuizOptions(current.answer, cards);
    options.forEach(opt => {
      const optBtn = document.createElement('button');
      optBtn.className = 'option-btn';
      optBtn.innerText = opt;
      optBtn.addEventListener('click', () => this.checkVocabQuiz(optBtn, opt, current.answer));
      quizOptions.appendChild(optBtn);
    });
  }

  generateVocabQuizOptions(correctAnswer, cards) {
    const options = [correctAnswer];
    const otherAnswers = [...new Set(cards.map(c => c.answer))].filter(ans => ans !== correctAnswer);
    
    // Pick 3 random distractors
    const shuffledOthers = otherAnswers.sort(() => 0.5 - Math.random());
    for (let i = 0; i < Math.min(3, shuffledOthers.length); i++) {
      options.push(shuffledOthers[i]);
    }
    
    while (options.length < 4) {
      options.push('...');
    }
    
    return options.sort(() => 0.5 - Math.random());
  }

  checkVocabQuiz(selectedBtn, selectedText, correctOption) {
    const optionsContainer = document.getElementById('vocab-quiz-options');
    const buttons = optionsContainer.querySelectorAll('.option-btn');
    buttons.forEach(btn => btn.disabled = true);

    const isCorrect = selectedText.trim() === correctOption.trim();
    const nextBtn = document.getElementById('btn-next-vocab-quiz');
    if (nextBtn) nextBtn.style.display = 'block';

    if (isCorrect) {
      selectedBtn.classList.add('correct');
      // Mark as easy (or rate as easy automatically)
      const current = this.state.vocabCards[this.state.currentVocabIdx];
      localStorage.setItem(`sr-vocab-${current.id}`, 'easy');
    } else {
      selectedBtn.classList.add('wrong');
      buttons.forEach(btn => {
        if (btn.innerText.trim() === correctOption.trim()) {
          btn.classList.add('correct');
        }
      });
      // Mark as hard
      const current = this.state.vocabCards[this.state.currentVocabIdx];
      localStorage.setItem(`sr-vocab-${current.id}`, 'hard');
      // Push to the end to review again
      this.state.vocabCards.push(current);
    }
  }

  nextVocabQuiz() {
    this.state.currentVocabIdx++;
    if (this.state.currentVocabIdx >= this.state.vocabCards.length) {
      this.loadVocab();
    } else {
      this.renderVocabQuiz();
    }
  }

  // Written Test Mode rendering & logic
  renderVocabWrite() {
    const cards = this.state.vocabCards || [];
    const idx = this.state.currentVocabIdx;
    const writeQuestion = document.getElementById('vocab-write-question');
    const writeInput = document.getElementById('vocab-write-input');
    const writeProgress = document.getElementById('vocab-write-progress');
    const submitBtn = document.getElementById('btn-submit-vocab-write');
    const nextBtn = document.getElementById('btn-next-vocab-write');
    const feedbackPanel = document.getElementById('vocab-write-feedback');

    if (!writeQuestion || !writeInput || !writeProgress || !submitBtn || !nextBtn || !feedbackPanel) return;

    submitBtn.style.display = 'block';
    nextBtn.style.display = 'none';
    feedbackPanel.style.display = 'none';
    writeInput.value = '';
    writeInput.disabled = false;

    if (cards.length === 0) {
      writeQuestion.innerText = 'Không có từ vựng nào cần ôn tập!';
      writeProgress.innerText = '';
      writeInput.style.display = 'none';
      submitBtn.style.display = 'none';
      return;
    }

    writeInput.style.display = 'block';
    const current = cards[idx];
    const writeCat = document.getElementById('vocab-write-cat');
    if (writeCat) writeCat.innerText = `${current.category} • [[${current.sourceFile.replace('.md', '')}]]`;
    writeQuestion.innerText = current.question; // Vietnamese/Definition
    writeProgress.innerText = `Câu ${idx + 1} / ${cards.length}`;

    setTimeout(() => writeInput.focus(), 50);
  }

  submitVocabWrite() {
    const cards = this.state.vocabCards;
    if (cards.length === 0) return;

    const current = cards[this.state.currentVocabIdx];
    const writeInput = document.getElementById('vocab-write-input');
    const userAnswer = writeInput.value.trim().toLowerCase();
    const correctAnswer = current.answer.trim().toLowerCase();

    if (!userAnswer) return;

    writeInput.disabled = true;
    document.getElementById('btn-submit-vocab-write').style.display = 'none';
    document.getElementById('btn-next-vocab-write').style.display = 'block';

    const feedbackPanel = document.getElementById('vocab-write-feedback');
    const feedbackHeader = document.getElementById('vocab-write-feedback-header');
    const feedbackIcon = document.getElementById('vocab-write-feedback-icon');
    const feedbackTitle = document.getElementById('vocab-write-feedback-title');
    const comparisonView = document.getElementById('vocab-write-comparison');

    feedbackPanel.style.display = 'block';

    const isCorrect = userAnswer === correctAnswer;

    if (isCorrect) {
      feedbackHeader.className = 'feedback-header success';
      feedbackIcon.className = 'fa-solid fa-circle-check';
      feedbackTitle.innerText = 'Chính xác!';
      comparisonView.innerHTML = `Từ đúng: <span class="diff-correct">${current.answer}</span>`;
      localStorage.setItem(`sr-vocab-${current.id}`, 'easy');
    } else {
      feedbackHeader.className = 'feedback-header error';
      feedbackIcon.className = 'fa-solid fa-circle-xmark';
      feedbackTitle.innerText = 'Chưa chính xác!';
      comparisonView.innerHTML = `Bạn gõ: <span class="diff-wrong">${writeInput.value}</span><br>Đáp án đúng: <span class="diff-correct">${current.answer}</span>`;
      localStorage.setItem(`sr-vocab-${current.id}`, 'hard');
      // Push to the end to review again
      cards.push(current);
    }
  }

  nextVocabWrite() {
    this.state.currentVocabIdx++;
    if (this.state.currentVocabIdx >= this.state.vocabCards.length) {
      this.loadVocab();
    } else {
      this.renderVocabWrite();
    }
  }


  // GRAMMAR REVIEW WORKFLOW
  async loadGrammar() {
    try {
      const res = await fetch('/api/grammar');
      this.state.grammarNotes = await res.json();
      this.filterGrammar('');
    } catch (err) {
      console.error('Lỗi khi tải ngữ pháp:', err);
    }
  }

  filterGrammar(query) {
    const q = query.toLowerCase().trim();
    const filtered = this.state.grammarNotes.filter(note => 
      note.title.toLowerCase().includes(q) || 
      note.formula.toLowerCase().includes(q) || 
      note.traps.toLowerCase().includes(q)
    );
    this.renderGrammarMenu(filtered);
  }

  renderGrammarMenu(filtered) {
    const menuEl = document.getElementById('grammar-menu-list');
    menuEl.innerHTML = '';
    
    if (filtered.length === 0) {
      menuEl.innerHTML = '<div style="font-size: 13px; color: var(--text-muted); padding: 12px; text-align: center;">Không tìm thấy chủ điểm phù hợp</div>';
      return;
    }
    
    filtered.forEach(note => {
      const btn = document.createElement('button');
      btn.className = 'grammar-menu-item';
      btn.id = `g-menu-${note.id}`;
      btn.innerHTML = `
        <span>${note.title}</span>
        <i class="fa-solid fa-chevron-right" style="font-size: 10px;"></i>
      `;
      btn.addEventListener('click', () => this.showGrammarDetail(note));
      menuEl.appendChild(btn);
    });
    
    // Auto-select first item if list is not empty
    if (filtered.length > 0) {
      // If we don't have an active selection showing in search, choose the first match
      this.showGrammarDetail(filtered[0]);
    } else {
      document.getElementById('grammar-viewer-empty').style.display = 'flex';
      document.getElementById('grammar-viewer-content').style.display = 'none';
    }
  }

  showGrammarDetail(note) {
    this.state.activeGrammarNote = note;
    
    // Highlight menu button
    document.querySelectorAll('.grammar-menu-item').forEach(btn => {
      btn.classList.remove('active');
    });
    const activeBtn = document.getElementById(`g-menu-${note.id}`);
    if (activeBtn) activeBtn.classList.add('active');
    
    // Show content, hide empty
    document.getElementById('grammar-viewer-empty').style.display = 'none';
    document.getElementById('grammar-viewer-content').style.display = 'block';
    
    // Fill title
    document.getElementById('viewer-title').innerText = note.title;
    
    // Switch to default Formula tab
    this.switchGrammarTab('formula');
  }

  switchGrammarTab(tabName) {
    // Toggle active class on tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    const activeTab = document.getElementById(`tab-btn-${tabName}`);
    if (activeTab) activeTab.classList.add('active');
    
    // Toggle tab contents
    document.querySelectorAll('.tab-content').forEach(content => {
      content.style.display = 'none';
    });
    
    const contentEl = document.getElementById(`tab-content-${tabName}`);
    if (contentEl) {
      contentEl.style.display = 'block';
      
      const note = this.state.activeGrammarNote;
      if (!note) return;
      
      if (tabName === 'formula') {
        contentEl.innerHTML = this.parseFormulaSections(note.formula);
      } else if (tabName === 'traps') {
        contentEl.innerHTML = this.parseTrapCallouts(note.traps);
      } else if (tabName === 'practice') {
        contentEl.innerHTML = this.renderPracticeCards(note.cards);
      }
    }
  }

  parseFormulaSections(formulaText) {
    if (!formulaText) return '<div class="glass padding-24">Không có công thức ghi nhận.</div>';
    
    const sections = formulaText.split(/\n### |^### /g);
    let html = '';
    
    for (const section of sections) {
      if (!section.trim()) continue;
      
      const lines = section.split('\n');
      const heading = lines[0].trim();
      const bodyLines = lines.slice(1);
      
      // If it doesn't look like a header-based section (e.g. just raw text)
      if (!heading || !section.includes('###')) {
        // Just format it as raw text
        html += `<div class="formula-section-card">${this.simpleMarkdownParse(section)}</div>`;
        continue;
      }
      
      let formulas = [];
      let examples = [];
      let otherText = [];
      
      for (const line of bodyLines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('>')) {
          formulas.push(trimmed.replace(/^>\s*`?|`?\s*$/g, '').trim());
        } else if (trimmed.startsWith('*') || trimmed.startsWith('-')) {
          examples.push(this.simpleMarkdownParse(trimmed.replace(/^[\*\-]\s*/, '')));
        } else if (trimmed) {
          otherText.push(this.simpleMarkdownParse(trimmed));
        }
      }
      
      html += `
        <div class="formula-section-card">
          <h3>${heading}</h3>
          ${formulas.length > 0 ? formulas.map(f => `<div class="formula-syntax-box">${f}</div>`).join('') : ''}
          ${otherText.length > 0 ? `<div style="margin-bottom: 12px; font-size: 14px;">${otherText.join('<br>')}</div>` : ''}
          ${examples.length > 0 ? `
            <div class="formula-examples-box">
              <span class="label" style="font-size: 11px;">Ví dụ / Lưu ý:</span>
              <ul>
                ${examples.map(e => `<li>${e}</li>`).join('')}
              </ul>
            </div>
          ` : ''}
        </div>
      `;
    }
    
    return html;
  }

  parseTrapCallouts(trapsText) {
    if (!trapsText) return '<div class="glass padding-24">Không có bẫy đặc biệt nào được lưu ý cho cấu trúc này.</div>';
    
    const traps = trapsText.split(/\n-\s+\*\*|^\-\s+\*\*/g);
    let html = '';
    
    for (const trap of traps) {
      if (!trap.trim()) continue;
      
      const lines = trap.split('\n');
      const titleLine = lines[0].trim();
      const body = lines.slice(1).join('\n').trim();
      
      const title = titleLine.replace(/\*\*\s*:?$/, '').replace(/:$/, '').trim();
      
      if (!title) {
        html += `<div class="trap-callout"><div class="trap-callout-content">${this.simpleMarkdownParse(trap)}</div></div>`;
        continue;
      }
      
      html += `
        <div class="trap-callout">
          <h4><i class="fa-solid fa-triangle-exclamation"></i> ${title}</h4>
          <div class="trap-callout-content">
            ${this.simpleMarkdownParse(body)}
          </div>
        </div>
      `;
    }
    
    return html;
  }

  renderPracticeCards(cards) {
    if (!cards || cards.length === 0) {
      return '<div class="viewer-empty"><i class="fa-solid fa-face-smile"></i><p>Chưa có thẻ phản xạ ôn tập cho chủ điểm này.</p></div>';
    }
    
    let html = '<div class="grammar-practice-grid">';
    cards.forEach((card, index) => {
      html += `
        <div class="grammar-mini-card" onclick="this.querySelector('.grammar-mini-card-inner').classList.toggle('flipped')">
          <div class="grammar-mini-card-inner">
            <div class="mini-card-face mini-card-front">
              <span class="mini-card-instruction">Câu hỏi</span>
              <p style="margin: auto 0; font-size: 14px; line-height: 1.4;">${card.question}</p>
              <span class="mini-card-instruction">Click để lật</span>
            </div>
            <div class="mini-card-face mini-card-back">
              <span class="mini-card-instruction" style="color: var(--accent-blue);">Đáp án</span>
              <p style="margin: auto 0; font-size: 15px; line-height: 1.4;">${card.answer}</p>
              <span class="mini-card-instruction" style="color: var(--accent-blue);">Lật lại</span>
            </div>
          </div>
        </div>
      `;
    });
    html += '</div>';
    return html;
  }

  // Simple parser to format markdown styles to html
  simpleMarkdownParse(text) {
    if (!text) return '';
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/^>\s+`([^`]+)`/gm, '<blockquote><code>$1</code></blockquote>')
      .replace(/^>\s+(.+)/gm, '<blockquote>$1</blockquote>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      // Lists
      .replace(/^\s*[\*\-]\s+(.+)/gm, '<li>$1</li>')
      // Wrap list items in ul
      .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
      // Fix adjacent uls
      .replace(/<\/ul>\s*<ul>/g, '')
      .replace(/\n/g, '<br>');
  }

  // AI CHAT TUTOR LOGIC
  async sendChatMessage() {
    const inputEl = document.getElementById('chat-user-input');
    const message = inputEl.value.trim();
    if (!message) return;

    const apiKey = localStorage.getItem('gemini-api-key');
    const container = document.getElementById('chat-messages-container');

    // Append User message
    const userBubble = document.createElement('div');
    userBubble.className = 'chat-bubble user';
    userBubble.innerText = message;
    container.appendChild(userBubble);

    inputEl.value = '';
    this.scrollToChatBottom();

    if (!apiKey) {
      const systemBubble = document.createElement('div');
      systemBubble.className = 'chat-bubble system';
      systemBubble.innerHTML = '<i class="fa-solid fa-key"></i> Vui lòng nhập <strong>Gemini API Key</strong> của bạn vào ô khóa vàng trên thanh công cụ để trò chuyện với Gia sư!';
      container.appendChild(systemBubble);
      this.scrollToChatBottom();
      return;
    }

    // Append Bot typing indicator
    const typingBubble = document.createElement('div');
    typingBubble.className = 'chat-bubble bot typing';
    typingBubble.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Gia sư đang phân tích...';
    container.appendChild(typingBubble);
    this.scrollToChatBottom();

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey
        },
        body: JSON.stringify({ message })
      });

      const data = await res.json();
      container.removeChild(typingBubble);

      if (data.error) {
        const errorBubble = document.createElement('div');
        errorBubble.className = 'chat-bubble bot';
        errorBubble.style.borderColor = 'var(--accent-red)';
        errorBubble.innerText = `Lỗi: ${data.error}`;
        container.appendChild(errorBubble);
      } else {
        const replyBubble = document.createElement('div');
        replyBubble.className = 'chat-bubble bot';
        replyBubble.innerHTML = this.simpleMarkdownParse(data.reply);
        container.appendChild(replyBubble);
        
        // If it was a mistake or vocab, show a brief system notice that it was saved
        if (data.type === 'mistake') {
          const saveBubble = document.createElement('div');
          saveBubble.className = 'chat-bubble system';
          saveBubble.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Đã tự động cập nhật lỗi sai mới vào Obsidian Vault: <code>03_MISTAKE_LOG/MyEnglishLab_Errors.md</code>!';
          container.appendChild(saveBubble);
        } else if (data.type === 'vocab') {
          const saveBubble = document.createElement('div');
          saveBubble.className = 'chat-bubble system';
          saveBubble.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Đã tự động cập nhật từ vựng mới vào Obsidian Vault: <code>02_VOCAB_&_PHRASAL_VERBS/</code>!';
          container.appendChild(saveBubble);
        }
      }
      this.scrollToChatBottom();
    } catch (err) {
      container.removeChild(typingBubble);
      const errorBubble = document.createElement('div');
      errorBubble.className = 'chat-bubble bot';
      errorBubble.style.borderColor = 'var(--accent-red)';
      errorBubble.innerText = 'Lỗi kết nối đến server API cục bộ.';
      container.appendChild(errorBubble);
      this.scrollToChatBottom();
    }
  }

  scrollToChatBottom() {
    const container = document.getElementById('chat-messages-container');
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }

  // TOEIC PRACTICE WORKFLOW
  async loadToeicQuestions() {
    try {
      const res = await fetch('/api/toeic-questions');
      this.state.toeicQuestions = await res.json();
      this.state.filteredQueue = [...this.state.toeicQuestions];
      this.state.currentFilteredIdx = 0;
      
      this.populateFilters();
      this.applyToeicFilters();
    } catch (err) {
      console.error('Lỗi khi tải câu hỏi TOEIC:', err);
    }
  }

  populateFilters() {
    const sourceSelect = document.getElementById('toeic-filter-source');
    const categorySelect = document.getElementById('toeic-filter-category');

    if (!sourceSelect || !categorySelect) return;

    // Save current selection to restore
    const selectedSource = sourceSelect.value;
    const selectedCategory = categorySelect.value;

    // Get unique sources and categories
    const sources = [...new Set(this.state.toeicQuestions.map(q => q.source))].filter(Boolean).sort();
    const categories = [...new Set(this.state.toeicQuestions.map(q => q.category))].filter(Boolean).sort();

    // Reset selects
    sourceSelect.innerHTML = '<option value="all">Tất cả đề thi</option>';
    categorySelect.innerHTML = '<option value="all">Tất cả chủ điểm</option>';

    // Fill sources
    sources.forEach(src => {
      const opt = document.createElement('option');
      opt.value = src;
      opt.innerText = src;
      sourceSelect.appendChild(opt);
    });

    // Fill categories
    categories.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.innerText = cat;
      categorySelect.appendChild(opt);
    });

    // Restore selection if still exists
    if (sources.includes(selectedSource)) sourceSelect.value = selectedSource;
    if (categories.includes(selectedCategory)) categorySelect.value = selectedCategory;
  }

  applyToeicFilters() {
    const sourceFilter = document.getElementById('toeic-filter-source')?.value || 'all';
    const categoryFilter = document.getElementById('toeic-filter-category')?.value || 'all';
    const statusFilter = document.getElementById('toeic-filter-status')?.value || 'all';

    this.state.filteredQueue = this.state.toeicQuestions.filter(q => {
      // 1. Filter by source
      if (sourceFilter !== 'all' && q.source !== sourceFilter) return false;

      // 2. Filter by category
      if (categoryFilter !== 'all' && q.category !== categoryFilter) return false;

      // 3. Filter by status
      const status = localStorage.getItem(`toeic-q-status-${q.id}`);
      if (statusFilter === 'unanswered' && status) return false;
      if (statusFilter === 'incorrect' && status !== 'incorrect') return false;
      if (statusFilter === 'mastered' && status !== 'mastered') return false;

      return true;
    });

    this.state.currentFilteredIdx = 0;
    this.renderToeicQuestion();
  }

  renderToeicQuestion() {
    const questions = this.state.filteredQueue;
    const idx = this.state.currentFilteredIdx;

    this.renderToeicNavGrid();

    // Scroll to top of question body
    const bodyEl = document.querySelector('.toeic-viewer-body');
    if (bodyEl) {
      bodyEl.scrollTop = 0;
    }

    const feedbackPanel = document.getElementById('toeic-feedback');
    const optionsContainer = document.getElementById('toeic-options-container');
    const progressBar = document.getElementById('toeic-progress-bar');

    if (feedbackPanel) feedbackPanel.style.display = 'none';
    if (optionsContainer) optionsContainer.innerHTML = '';

    if (questions.length === 0) {
      document.getElementById('toeic-question-text').innerText = 'Không có câu hỏi luyện thi TOEIC nào khớp với bộ lọc!';
      document.getElementById('toeic-progress').innerText = '0 / 0';
      if (progressBar) progressBar.style.width = '0%';
      document.getElementById('toeic-correct-count').innerHTML = '<i class="fa-solid fa-circle-check" style="color: var(--accent-green);"></i> Đúng: 0';
      document.getElementById('toeic-incorrect-count').innerHTML = '<i class="fa-solid fa-circle-xmark" style="color: var(--accent-red);"></i> Sai: 0';
      document.getElementById('toeic-source-label').innerText = 'Nguồn: --';
      return;
    }

    const current = questions[idx];

    // Populate metadata
    document.getElementById('toeic-category').innerText = current.category || 'Ngữ pháp';
    document.getElementById('toeic-progress').innerText = `Câu ${idx + 1} / ${questions.length}`;
    document.getElementById('toeic-question-text').innerText = current.question;
    document.getElementById('toeic-source-label').innerHTML = `<i class="fa-solid fa-database"></i> Nguồn: ${current.source || '--'}`;

    // Update Progress Bar
    if (progressBar) {
      const progressPercent = ((idx + 1) / questions.length) * 100;
      progressBar.style.width = `${progressPercent}%`;
    }

    // Calculate subset stats (for this filtered queue)
    let correctCount = 0;
    let incorrectCount = 0;
    questions.forEach(q => {
      const status = localStorage.getItem(`toeic-q-status-${q.id}`);
      if (status === 'mastered') correctCount++;
      else if (status === 'incorrect') incorrectCount++;
    });

    document.getElementById('toeic-correct-count').innerHTML = `<i class="fa-solid fa-circle-check" style="color: var(--accent-green);"></i> Đúng: ${correctCount}`;
    document.getElementById('toeic-incorrect-count').innerHTML = `<i class="fa-solid fa-circle-xmark" style="color: var(--accent-red);"></i> Sai: ${incorrectCount}`;

    // Render option buttons
    current.options.forEach(opt => {
      const optBtn = document.createElement('button');
      optBtn.className = 'option-btn';
      optBtn.innerText = opt;
      
      // Check if user has answered this previously to show state
      const savedStatus = localStorage.getItem(`toeic-q-status-${current.id}`);
      if (savedStatus) {
        optBtn.disabled = true;
        if (opt.trim() === current.answer.trim()) {
          optBtn.classList.add('correct');
        }
      }

      optBtn.addEventListener('click', () => this.checkToeicOption(optBtn, opt, current.answer, current.explanation, current.id));
      optionsContainer.appendChild(optBtn);
    });

    // If already answered, show solution details directly
    const savedStatus = localStorage.getItem(`toeic-q-status-${current.id}`);
    if (savedStatus) {
      feedbackPanel.style.display = 'block';

      const feedbackHeader = document.getElementById('toeic-feedback-header');
      const feedbackIcon = document.getElementById('toeic-feedback-icon');
      const feedbackTitle = document.getElementById('toeic-feedback-title');
      const explanationEl = document.getElementById('toeic-explanation');

      if (savedStatus === 'mastered') {
        feedbackHeader.className = 'feedback-header success';
        feedbackIcon.className = 'fa-solid fa-circle-check';
        feedbackTitle.innerText = 'Bạn đã làm đúng câu này!';
      } else {
        feedbackHeader.className = 'feedback-header error';
        feedbackIcon.className = 'fa-solid fa-circle-xmark';
        feedbackTitle.innerText = 'Bạn làm sai câu này!';
      }
      explanationEl.innerHTML = current.explanation || 'Không có giải thích cụ thể.';
    }
  }

  renderToeicNavGrid() {
    const questions = this.state.filteredQueue || [];
    const idx = this.state.currentFilteredIdx;
    const navGrid = document.getElementById('toeic-nav-grid');
    const navCard = document.getElementById('toeic-questions-list-card');
    
    if (!navGrid) return;
    
    navGrid.innerHTML = '';
    if (questions.length > 0) {
      if (navCard) navCard.style.display = 'block';
      
      questions.forEach((q, qIdx) => {
        const btn = document.createElement('button');
        btn.className = 'toeic-nav-num-btn';
        btn.innerText = qIdx + 1;
        
        // Status class
        const status = localStorage.getItem(`toeic-q-status-${q.id}`);
        if (status === 'mastered') {
          btn.classList.add('correct');
        } else if (status === 'incorrect') {
          btn.classList.add('wrong');
        }
        
        // Active class
        if (qIdx === idx) {
          btn.classList.add('active');
        }
        
        btn.addEventListener('click', () => {
          this.state.currentFilteredIdx = qIdx;
          this.renderToeicQuestion();
        });
        
        navGrid.appendChild(btn);
      });
    } else {
      if (navCard) navCard.style.display = 'none';
    }
  }

  checkToeicOption(selectedBtn, selectedText, correctOption, explanationText, questionId) {
    const optionsContainer = document.getElementById('toeic-options-container');
    const buttons = optionsContainer.querySelectorAll('.option-btn');
    
    buttons.forEach(btn => btn.disabled = true);

    const isCorrect = selectedText.trim() === correctOption.trim();
    
    const feedbackPanel = document.getElementById('toeic-feedback');
    const feedbackHeader = document.getElementById('toeic-feedback-header');
    const feedbackIcon = document.getElementById('toeic-feedback-icon');
    const feedbackTitle = document.getElementById('toeic-feedback-title');
    const explanationEl = document.getElementById('toeic-explanation');
    feedbackPanel.style.display = 'block';

    if (isCorrect) {
      selectedBtn.classList.add('correct');
      feedbackHeader.className = 'feedback-header success';
      feedbackIcon.className = 'fa-solid fa-circle-check';
      feedbackTitle.innerText = 'Chính xác!';
      localStorage.setItem(`toeic-q-status-${questionId}`, 'mastered');
    } else {
      selectedBtn.classList.add('wrong');
      buttons.forEach(btn => {
        if (btn.innerText.trim() === correctOption.trim()) {
          btn.classList.add('correct');
        }
      });

      feedbackHeader.className = 'feedback-header error';
      feedbackIcon.className = 'fa-solid fa-circle-xmark';
      feedbackTitle.innerText = 'Chưa chính xác!';
      localStorage.setItem(`toeic-q-status-${questionId}`, 'incorrect');

      // Auto-sync mistake to Obsidian
      const currentQuestion = this.state.filteredQueue[this.state.currentFilteredIdx];
      if (currentQuestion) {
        const cleanWrongWord = selectedText.replace(/^[A-D][\.\)\s]+/, '').trim();
        const cleanCorrectWord = correctOption.replace(/^[A-D][\.\)\s]+/, '').trim();

        // Standardize sentence formatting
        const blankRegex = /_{3,}|_\s+_\s+_\s+_/g;
        let wrongSentence = currentQuestion.question;
        let correctSentence = currentQuestion.question;

        if (blankRegex.test(currentQuestion.question)) {
          wrongSentence = currentQuestion.question.replace(blankRegex, `[${cleanWrongWord}]`);
          correctSentence = currentQuestion.question.replace(blankRegex, `[${cleanCorrectWord}]`);
        } else {
          wrongSentence += ` (Chọn sai: ${cleanWrongWord})`;
          correctSentence += ` (Sửa đúng: ${cleanCorrectWord})`;
        }

        fetch('/api/toeic/save-mistake', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            source: currentQuestion.source || 'Đề thi TOEIC',
            questionId: currentQuestion.id,
            wrong: wrongSentence,
            correct: correctSentence,
            explanation: explanationText || 'Không có giải thích cụ thể.',
            category: currentQuestion.category || 'Ngữ pháp khác'
          })
        })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            console.log('[Obsidian Sync] TOEIC mistake saved.');
            const syncBadge = document.createElement('span');
            syncBadge.style.marginLeft = '12px';
            syncBadge.style.fontSize = '12px';
            syncBadge.style.fontWeight = '500';
            syncBadge.style.color = 'var(--accent-green)';
            syncBadge.style.display = 'inline-flex';
            syncBadge.style.alignItems = 'center';
            syncBadge.style.gap = '4px';
            syncBadge.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> Đã đồng bộ sang Obsidian';
            feedbackTitle.appendChild(syncBadge);
          }
        })
        .catch(err => console.error('[Obsidian Sync] Failed to sync:', err));
      }
    }

    explanationEl.innerHTML = explanationText || 'Không có giải thích cụ thể.';

    // Recalculate subset stats counts
    let correctCount = 0;
    let incorrectCount = 0;
    this.state.filteredQueue.forEach(q => {
      const status = localStorage.getItem(`toeic-q-status-${q.id}`);
      if (status === 'mastered') correctCount++;
      else if (status === 'incorrect') incorrectCount++;
    });
    document.getElementById('toeic-correct-count').innerHTML = `<i class="fa-solid fa-circle-check" style="color: var(--accent-green);"></i> Đúng: ${correctCount}`;
    document.getElementById('toeic-incorrect-count').innerHTML = `<i class="fa-solid fa-circle-xmark" style="color: var(--accent-red);"></i> Sai: ${incorrectCount}`;
    
    this.renderToeicNavGrid();
  }

  nextToeicQuestion() {
    this.state.currentFilteredIdx++;
    if (this.state.currentFilteredIdx >= this.state.filteredQueue.length) {
      this.state.currentFilteredIdx = 0;
    }
    this.renderToeicQuestion();
  }

  prevToeicQuestion() {
    this.state.currentFilteredIdx--;
    if (this.state.currentFilteredIdx < 0) {
      this.state.currentFilteredIdx = this.state.filteredQueue.length - 1;
    }
    this.renderToeicQuestion();
  }

  async startToeicCrawl() {
    const sessionid = document.getElementById('crawler-sessionid')?.value.trim();
    const csrftoken = document.getElementById('crawler-csrftoken')?.value.trim();
    const testId = document.getElementById('crawler-testid')?.value.trim();

    if (!sessionid || !csrftoken || !testId) {
      alert('Vui lòng điền đầy đủ thông tin: Cookies (sessionid, csrftoken) và Đường dẫn đề thi hoặc Mã đề.');
      return;
    }

    const btnStart = document.getElementById('btn-start-crawl');
    const statusContainer = document.getElementById('crawl-status');
    const statusMsg = statusContainer?.querySelector('.status-msg');

    if (btnStart) btnStart.disabled = true;
    if (statusContainer) statusContainer.style.display = 'flex';
    if (statusMsg) statusMsg.innerText = 'Đang kết nối Study4 và cào đề thi...';

    try {
      const response = await fetch('/api/crawl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sessionid, csrftoken, testId })
      });

      const data = await response.json();

      if (response.ok && data.success) {
        if (statusMsg) statusMsg.innerText = 'Cập nhật cơ sở dữ liệu thành công!';
        alert(`Kết quả cào dữ liệu:\n- ${data.summary || `Đã thêm ${data.addedCount} câu hỏi mới.`}\n\nChi tiết:\n${data.logs}`);
        
        // Reload TOEIC database and refresh options
        await this.loadToeicQuestions();
      } else {
        throw new Error(data.error || 'Cào dữ liệu thất bại.');
      }
    } catch (err) {
      console.error(err);
      alert(`Đã xảy ra lỗi khi cào đề:\n${err.message}`);
    } finally {
      if (btnStart) btnStart.disabled = false;
      if (statusContainer) statusContainer.style.display = 'none';
    }
  }

  resetToeicProgress() {
    const sourceFilter = document.getElementById('toeic-filter-source')?.value || 'all';
    
    if (sourceFilter === 'all') {
      const confirmAll = confirm('Bạn có chắc chắn muốn xóa tiến độ làm bài của TẤT CẢ các đề thi không?');
      if (!confirmAll) return;

      this.state.toeicQuestions.forEach(q => {
        localStorage.removeItem(`toeic-q-status-${q.id}`);
      });
      alert('Đã reset toàn bộ tiến độ làm bài TOEIC!');
    } else {
      const confirmSource = confirm(`Bạn có chắc chắn muốn reset tiến độ làm bài của đề thi: "${sourceFilter}" không?`);
      if (!confirmSource) return;

      this.state.toeicQuestions.forEach(q => {
        if (q.source === sourceFilter) {
          localStorage.removeItem(`toeic-q-status-${q.id}`);
        }
      });
      alert(`Đã reset tiến độ đề thi: "${sourceFilter}"!`);
    }

    this.applyToeicFilters();
  }
}

// Instantiate globally to be accessed by inline handlers
window.app = new App();
export default window.app;
