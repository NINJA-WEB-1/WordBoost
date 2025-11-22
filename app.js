// ==========================
// Storage keys
// ==========================

const WORDS_KEY = 'svt_words_v1';
const QUIZ_HISTORY_KEY = 'svt_quiz_history_v1';

// ==========================
// In-memory state
// ==========================

let words = [];
let editingId = null;

let quizQuestions = [];
let currentQuestionIndex = 0;
let currentScore = 0;

// ==========================
// DOM elements
// ==========================

// Pages / navigation
const pages = document.querySelectorAll('.page');
const tabButtons = document.querySelectorAll('.tab-btn');

// Add word
const addWordForm = document.getElementById('add-word-form');
const wordInput = document.getElementById('word-input');
const meaningInput = document.getElementById('meaning-input');
const exampleInput = document.getElementById('example-input');
const levelInput = document.getElementById('level-input');
const resetFormBtn = document.getElementById('reset-form-btn');
const addWordMessage = document.getElementById('add-word-message');

const savedWordsList = document.getElementById('saved-words-list');
const savedWordsEmpty = document.getElementById('saved-words-empty');

// Review
const reviewList = document.getElementById('review-list');
const reviewEmpty = document.getElementById('review-empty');

// Quiz
const quizLengthInput = document.getElementById('quiz-length-input');
const startQuizBtn = document.getElementById('start-quiz-btn');
const endQuizBtn = document.getElementById('end-quiz-btn');
const nextQuestionBtn = document.getElementById('next-question-btn');
const quizHearWordBtn = document.getElementById('quiz-hear-word-btn');

const quizSetup = document.getElementById('quiz-setup');
const quizContainer = document.getElementById('quiz-container');

const quizSetupMessage = document.getElementById('quiz-setup-message');
const quizMessage = document.getElementById('quiz-message');

const quizWordText = document.getElementById('quiz-word-text');
const quizOptionsContainer = document.getElementById('quiz-options');
const quizProgressLabel = document.getElementById('quiz-progress-label');
const quizScoreLabel = document.getElementById('quiz-score-label');

// Dashboard
const statTotalWords = document.getElementById('stat-total-words');
const statDueToday = document.getElementById('stat-due-today');
const levelChart = document.getElementById('level-chart');

// Quiz history
const quizHistoryEmpty = document.getElementById('quiz-history-empty');
const quizHistoryWrapper = document.getElementById('quiz-history-wrapper');
const quizHistoryBody = document.getElementById('quiz-history-body');

const quizHistoryDetail = document.getElementById('quiz-history-detail');
const quizHistoryDetailMeta = document.getElementById('quiz-history-detail-meta');
const quizHistoryDetailList = document.getElementById('quiz-history-detail-list');

// ==========================
// Sound helpers (no click sound)
// ==========================

// Beep helper (used only for quiz correct/wrong and quiz validation)
function playBeep(frequency = 440, duration = 150, type = 'sine') {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.value = frequency;
    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      ctx.currentTime + duration / 1000
    );
    osc.stop(ctx.currentTime + duration / 1000);
  } catch (e) {
    // ignore if audio not supported
  }
}

// Only quiz sounds (no generic click sound)
function playCorrectSound() {
  playBeep(660, 180, 'sine');
}

function playWrongSound() {
  playBeep(220, 220, 'sawtooth');
}

// Text-to-speech for words
function speak(text) {
  if (!window.speechSynthesis) return;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-US';
  utter.rate = 0.95;
  utter.pitch = 1;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utter);
}

// ==========================
// Tabs / navigation
// ==========================

function showPage(pageId) {
  pages.forEach(page => {
    if (page.id === pageId) {
      page.classList.add('active');
    } else {
      page.classList.remove('active');
    }
  });

  tabButtons.forEach(btn => {
    const targetId = btn.getAttribute('data-page');
    if (targetId === pageId) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const targetId = btn.getAttribute('data-page');
    showPage(targetId);
  });
});

// ==========================
// Load / save
// ==========================

function loadWords() {
  const raw = localStorage.getItem(WORDS_KEY);
  if (!raw) {
    words = [];
    return;
  }
  try {
    words = JSON.parse(raw) || [];
  } catch {
    words = [];
  }
}

function saveWords() {
  localStorage.setItem(WORDS_KEY, JSON.stringify(words));
}

function loadQuizHistory() {
  const raw = localStorage.getItem(QUIZ_HISTORY_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) || [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveQuizHistory(history) {
  localStorage.setItem(QUIZ_HISTORY_KEY, JSON.stringify(history));
}

// ==========================
// Add word form
// ==========================

function resetForm() {
  addWordForm.reset();
  levelInput.value = '1';
  editingId = null;
  addWordMessage.textContent = '';
  addWordMessage.classList.remove('success', 'error');
}

resetFormBtn.addEventListener('click', () => {
  resetForm();
});

addWordForm.addEventListener('submit', e => {
  e.preventDefault();

  const word = wordInput.value.trim();
  const meaning = meaningInput.value.trim();
  const example = exampleInput.value.trim();
  const level = parseInt(levelInput.value || '1', 10);

  if (!word || !meaning) {
    addWordMessage.textContent = 'Word and meaning are required.';
    addWordMessage.classList.remove('success');
    addWordMessage.classList.add('error');
    return;
  }

  const now = Date.now();

  if (editingId !== null) {
    const idx = words.findIndex(w => w.id === editingId);
    if (idx !== -1) {
      words[idx].word = word;
      words[idx].meaning = meaning;
      words[idx].example = example;
      words[idx].level = isNaN(level) ? 1 : level;
      words[idx].updatedAt = now;
    }
    addWordMessage.textContent = 'Word updated successfully.';
  } else {
    const newWord = {
      id: now,
      word,
      meaning,
      example,
      level: isNaN(level) ? 1 : level,
      correct: 0,
      wrong: 0,
      createdAt: now,
      updatedAt: now,
      nextReviewAt: now
    };
    words.push(newWord);
    addWordMessage.textContent = 'Word added successfully.';
  }

  addWordMessage.classList.remove('error');
  addWordMessage.classList.add('success');

  saveWords();
  renderAll();
  resetForm();
});

// ==========================
// Saved words list
// ==========================

function renderSavedWords() {
  savedWordsList.innerHTML = '';

  if (!words.length) {
    savedWordsEmpty.style.display = 'block';
    return;
  }

  savedWordsEmpty.style.display = 'none';

  const sorted = [...words].sort((a, b) => b.createdAt - a.createdAt);

  sorted.forEach(w => {
    const row = document.createElement('div');
    row.className = 'saved-word-row';

    const main = document.createElement('div');
    main.className = 'saved-word-main';

    const wordText = document.createElement('div');
    wordText.className = 'saved-word-text';
    wordText.textContent = w.word;

    const meaningText = document.createElement('div');
    meaningText.className = 'saved-word-meaning';
    meaningText.textContent = w.meaning;

    const meta = document.createElement('div');
    meta.className = 'saved-word-meta';
    meta.textContent = `Level ${w.level || 1} • Correct: ${w.correct || 0} • Wrong: ${w.wrong || 0}`;

    main.appendChild(wordText);
    main.appendChild(meaningText);
    main.appendChild(meta);

    const actions = document.createElement('div');
    actions.className = 'saved-word-actions';

    const hearBtn = document.createElement('button');
    hearBtn.className = 'icon-btn primary';
    hearBtn.innerHTML = '🔊 Hear';
    hearBtn.addEventListener('click', () => {
      speak(w.word);
    });

    const editBtn = document.createElement('button');
    editBtn.className = 'icon-btn secondary';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => {
      editingId = w.id;
      wordInput.value = w.word;
      meaningInput.value = w.meaning;
      exampleInput.value = w.example || '';
      levelInput.value = w.level || 1;
      addWordMessage.textContent =
        'Editing existing word, make your changes then click Save.';
      addWordMessage.classList.remove('error');
      addWordMessage.classList.add('success');
      showPage('add-word-page');
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'icon-btn danger';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => {
      const ok = confirm(`Delete word "${w.word}"?`);
      if (!ok) return;
      words = words.filter(x => x.id !== w.id);
      saveWords();
      renderAll();
    });

    actions.appendChild(hearBtn);
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    row.appendChild(main);
    row.appendChild(actions);

    savedWordsList.appendChild(row);
  });
}

// ==========================
// Review (simple SRS)
// ==========================

function isDue(word) {
  if (!word.nextReviewAt) return true;
  return word.nextReviewAt <= Date.now();
}

function scheduleNextReview(word, correct) {
  let level = word.level || 1;
  if (correct) {
    level = Math.min(level + 1, 5);
  } else {
    level = Math.max(level - 1, 1);
  }
  word.level = level;

  const baseDays = [0, 1, 2, 4, 7, 14];
  const days = baseDays[level] || 1;
  const next = Date.now() + days * 24 * 60 * 60 * 1000;

  word.nextReviewAt = next;
  word.updatedAt = Date.now();
}

function renderReview() {
  reviewList.innerHTML = '';
  const dueWords = words.filter(isDue);

  if (!dueWords.length) {
    reviewEmpty.style.display = 'block';
    return;
  }

  reviewEmpty.style.display = 'none';

  dueWords.forEach(w => {
    const card = document.createElement('div');
    card.className = 'card review-card';

    const header = document.createElement('div');
    header.className = 'review-header';

    const wordSpan = document.createElement('div');
    wordSpan.className = 'review-word';
    wordSpan.textContent = w.word;

    const levelBadge = document.createElement('div');
    levelBadge.className = 'review-level';
    levelBadge.textContent = `Level ${w.level || 1}`;

    header.appendChild(wordSpan);
    header.appendChild(levelBadge);

    const meaningP = document.createElement('div');
    meaningP.className = 'review-meaning';
    meaningP.textContent = w.meaning;

    const exampleP = document.createElement('div');
    exampleP.className = 'review-example';
    exampleP.textContent = w.example || '';

    const actions = document.createElement('div');
    actions.className = 'review-actions';

    const hearBtn = document.createElement('button');
    hearBtn.className = 'btn small-btn secondary-btn';
    hearBtn.textContent = '🔊 Hear';
    hearBtn.addEventListener('click', () => {
      speak(w.word);
    });

    const correctBtn = document.createElement('button');
    correctBtn.className = 'btn small-btn primary-btn';
    correctBtn.textContent = 'I remembered';
    correctBtn.addEventListener('click', () => {
      w.correct = (w.correct || 0) + 1;
      scheduleNextReview(w, true);
      saveWords();
      renderAll();
    });

    const wrongBtn = document.createElement('button');
    wrongBtn.className = 'btn small-btn ghost-btn';
    wrongBtn.textContent = "I didn't remember";
    wrongBtn.addEventListener('click', () => {
      w.wrong = (w.wrong || 0) + 1;
      scheduleNextReview(w, false);
      saveWords();
      renderAll();
    });

    actions.appendChild(hearBtn);
    actions.appendChild(correctBtn);
    actions.appendChild(wrongBtn);

    card.appendChild(header);
    card.appendChild(meaningP);
    if (w.example) card.appendChild(exampleP);
    card.appendChild(actions);

    reviewList.appendChild(card);
  });
}

// ==========================
// Quiz + history
// ==========================

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildQuizQuestions(count) {
  const pool = [...words];
  if (pool.length < 3) return [];

  const chosen = shuffleArray(pool).slice(0, Math.min(count, pool.length));

  const questions = chosen.map(word => {
    const wrongOptions = shuffleArray(pool.filter(w => w.id !== word.id))
      .slice(0, 3)
      .map(w => w.meaning);

    const options = shuffleArray([word.meaning, ...wrongOptions]);

    return {
      word: word.word,
      correctMeaning: word.meaning,
      options,
      userAnswer: null,
      isCorrect: null
    };
  });

  return questions;
}

function startQuiz() {
  const length = parseInt(quizLengthInput.value || '5', 10);

  if (isNaN(length) || length < 3) {
    quizSetupMessage.textContent = 'Quiz length must be at least 3.';
    quizSetupMessage.classList.remove('success');
    quizSetupMessage.classList.add('error');
    playWrongSound();
    return;
  }

  if (words.length < 3) {
    quizSetupMessage.textContent =
      'You need at least 3 saved words to start a quiz.';
    quizSetupMessage.classList.remove('success');
    quizSetupMessage.classList.add('error');
    playWrongSound();
    return;
  }

  quizQuestions = buildQuizQuestions(length);
  if (!quizQuestions.length) {
    quizSetupMessage.textContent = 'Not enough variety of words for a quiz.';
    quizSetupMessage.classList.remove('success');
    quizSetupMessage.classList.add('error');
    playWrongSound();
    return;
  }

  quizSetupMessage.textContent = '';
  quizSetupMessage.classList.remove('success', 'error');

  currentQuestionIndex = 0;
  currentScore = 0;

  quizSetup.classList.add('hidden');
  quizContainer.classList.remove('hidden');

  nextQuestionBtn.disabled = true;
  quizMessage.textContent = '';
  quizMessage.classList.remove('quiz-message-correct', 'quiz-message-wrong');

  quizScoreLabel.textContent = 'Score: 0';

  renderCurrentQuestion();
}

function endQuiz(saveResult = true) {
  quizContainer.classList.add('hidden');
  quizSetup.classList.remove('hidden');

  if (saveResult && quizQuestions.length) {
    const total = quizQuestions.length;
    const score = currentScore;
    const accuracy = total ? Math.round((score / total) * 100) : 0;

    const history = loadQuizHistory();
    history.unshift({
      id: Date.now(),
      date: new Date().toISOString(),
      total,
      score,
      accuracy,
      // تخزين تفاصيل الأسئلة مع إجابات المستخدم
      questions: quizQuestions.map(q => ({
        word: q.word,
        correctMeaning: q.correctMeaning,
        options: q.options,
        userAnswer: q.userAnswer
      }))
    });

    saveQuizHistory(history);
    renderQuizHistory();
  }

  quizQuestions = [];
  quizMessage.textContent = '';
  quizMessage.classList.remove('quiz-message-correct', 'quiz-message-wrong');
}

function renderCurrentQuestion() {
  const q = quizQuestions[currentQuestionIndex];
  if (!q) return;

  quizWordText.textContent = q.word;
  quizOptionsContainer.innerHTML = '';

  quizProgressLabel.textContent = `Question ${currentQuestionIndex + 1} / ${quizQuestions.length}`;
  quizScoreLabel.textContent = `Score: ${currentScore}`;

  quizMessage.textContent = '';
  quizMessage.classList.remove('quiz-message-correct', 'quiz-message-wrong');

  q.options.forEach(opt => {
    const btn = document.createElement('button');
    btn.className = 'quiz-option-btn';
    btn.textContent = opt;
    btn.addEventListener('click', () => handleAnswer(q, btn));
    quizOptionsContainer.appendChild(btn);
  });

  nextQuestionBtn.disabled = true;
}

function handleAnswer(question, btn) {
  if (!question) return;

  const chosen = btn.textContent;
  const correct = chosen === question.correctMeaning;

  question.userAnswer = chosen;
  question.isCorrect = correct;

  const optionButtons = quizOptionsContainer.querySelectorAll('.quiz-option-btn');
  optionButtons.forEach(b => (b.disabled = true));
  optionButtons.forEach(b => {
    if (b.textContent === question.correctMeaning) {
      b.classList.add('correct');
    } else if (b === btn && !correct) {
      b.classList.add('wrong');
    }
  });

  if (correct) {
    currentScore += 1;
    quizMessage.textContent = 'Correct!';
    quizMessage.classList.remove('quiz-message-wrong');
    quizMessage.classList.add('quiz-message-correct');
    playCorrectSound();
  } else {
    quizMessage.textContent = 'Wrong, check the green answer.';
    quizMessage.classList.remove('quiz-message-correct');
    quizMessage.classList.add('quiz-message-wrong');
    playWrongSound();
  }

  quizScoreLabel.textContent = `Score: ${currentScore}`;
  nextQuestionBtn.disabled = false;
}

function goToNextQuestion() {
  if (currentQuestionIndex + 1 >= quizQuestions.length) {
    quizMessage.textContent = `Quiz finished! Final score: ${currentScore} / ${quizQuestions.length}.`;
    quizMessage.classList.remove('quiz-message-wrong');
    quizMessage.classList.add('quiz-message-correct');
    endQuiz(true);
    return;
  }

  currentQuestionIndex += 1;
  renderCurrentQuestion();
}

// Quiz buttons
startQuizBtn.addEventListener('click', startQuiz);

nextQuestionBtn.addEventListener('click', goToNextQuestion);

endQuizBtn.addEventListener('click', () => {
  endQuiz(false);
});

quizHearWordBtn.addEventListener('click', () => {
  const q = quizQuestions[currentQuestionIndex];
  if (!q) return;
  speak(q.word);
});

// ==========================
// Quiz history rendering + Show Answers
// ==========================

function renderQuizHistory() {
  const history = loadQuizHistory();
  quizHistoryBody.innerHTML = '';

  if (!history.length) {
    quizHistoryEmpty.classList.remove('hidden');
    quizHistoryWrapper.classList.add('hidden');
    quizHistoryDetail.classList.add('hidden');
    return;
  }

  quizHistoryEmpty.classList.add('hidden');
  quizHistoryWrapper.classList.remove('hidden');

  history.forEach((h, index) => {
    const tr = document.createElement('tr');

    const date = new Date(h.date);
    const dateStr = isNaN(date.getTime())
      ? h.date
      : date.toLocaleString();

    const indexTd = document.createElement('td');
    indexTd.textContent = index + 1;
    tr.appendChild(indexTd);

    const dateTd = document.createElement('td');
    dateTd.textContent = dateStr;
    tr.appendChild(dateTd);

    const totalTd = document.createElement('td');
    totalTd.textContent = h.total ?? '-';
    tr.appendChild(totalTd);

    const scoreTd = document.createElement('td');
    scoreTd.textContent = h.score ?? '-';
    tr.appendChild(scoreTd);

    const accTd = document.createElement('td');
    accTd.textContent =
      typeof h.accuracy === 'number' ? `${h.accuracy}%` : '-';
    tr.appendChild(accTd);

    const actionTd = document.createElement('td');
    const btn = document.createElement('button');
    btn.className = 'btn small-btn secondary-btn';
    btn.textContent = 'Show answers';
    btn.addEventListener('click', () => {
      showQuizAnswers(h);
    });
    actionTd.appendChild(btn);
    tr.appendChild(actionTd);

    quizHistoryBody.appendChild(tr);
  });
}

function showQuizAnswers(entry) {
  quizHistoryDetailList.innerHTML = '';

  const date = new Date(entry.date);
  const dateStr = isNaN(date.getTime())
    ? entry.date
    : date.toLocaleString();

  quizHistoryDetailMeta.textContent =
    `Date: ${dateStr} • Score: ${entry.score} / ${entry.total} • Accuracy: ${entry.accuracy}%`;

  const questions = Array.isArray(entry.questions) ? entry.questions : null;

  if (!questions || !questions.length) {
    const msg = document.createElement('div');
    msg.className = 'muted-text';
    msg.textContent =
      'Detailed answers are not available for this quiz (it was saved before the Show Answers feature).';
    quizHistoryDetailList.appendChild(msg);
    quizHistoryDetail.classList.remove('hidden');
    return;
  }

  questions.forEach((q, idx) => {
    const card = document.createElement('div');
    card.className = 'quiz-history-question';

    const header = document.createElement('div');
    header.className = 'quiz-history-question-header';
    header.textContent = `Q${idx + 1}: ${q.word}`;
    card.appendChild(header);

    const yourAnswer = document.createElement('div');
    yourAnswer.className = 'quiz-history-answer';

    const userAns = q.userAnswer;
    const correctMeaning = q.correctMeaning;

    if (!userAns) {
      yourAnswer.textContent = 'Your answer: (no answer selected)';
      yourAnswer.classList.add('wrong');
    } else if (userAns === correctMeaning) {
      yourAnswer.textContent = `Your answer: ${userAns}`;
      yourAnswer.classList.add('correct');
    } else {
      yourAnswer.textContent = `Your answer: ${userAns}`;
      yourAnswer.classList.add('wrong');
    }

    const correctText = document.createElement('div');
    correctText.className = 'quiz-history-correct-text';
    correctText.textContent = `Correct answer: ${correctMeaning}`;

    card.appendChild(yourAnswer);
    card.appendChild(correctText);

    quizHistoryDetailList.appendChild(card);
  });

  quizHistoryDetail.classList.remove('hidden');

  // تأكد أن المستخدم يرى التفاصيل بطول الصفحة
  showPage('quiz-history-page');
  quizHistoryDetail.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ==========================
// Dashboard
// ==========================

function renderDashboard() {
  const total = words.length;
  const due = words.filter(isDue).length;

  statTotalWords.textContent = total;
  statDueToday.textContent = due;

  levelChart.innerHTML = '';

  const levelCounts = {};
  for (let lvl = 1; lvl <= 5; lvl++) {
    levelCounts[lvl] = 0;
  }

  words.forEach(w => {
    const lvl = w.level || 1;
    if (!levelCounts[lvl]) levelCounts[lvl] = 0;
    levelCounts[lvl] += 1;
  });

  const maxCount = Math.max(1, ...Object.values(levelCounts));

  Object.keys(levelCounts).forEach(level => {
    const row = document.createElement('div');
    row.className = 'bar-row';

    const label = document.createElement('div');
    label.textContent = `L${level}`;

    const wrapper = document.createElement('div');
    wrapper.className = 'bar-wrapper';

    const bar = document.createElement('div');
    bar.className = 'bar';
    const count = levelCounts[level];
    const width = (count / maxCount) * 100;
    bar.style.width = `${width}%`;

    wrapper.appendChild(bar);

    const countDiv = document.createElement('div');
    countDiv.className = 'bar-count';
    countDiv.textContent = count;

    row.appendChild(label);
    row.appendChild(wrapper);
    row.appendChild(countDiv);

    levelChart.appendChild(row);
  });
}

// ==========================
// Render all
// ==========================

function renderAll() {
  renderSavedWords();
  renderReview();
  renderDashboard();
  renderQuizHistory();
}

// ==========================
// Init
// ==========================

function init() {
  loadWords();
  renderAll();
  showPage('add-word-page'); // <-- السطر الجديد
}

document.addEventListener('DOMContentLoaded', init);
