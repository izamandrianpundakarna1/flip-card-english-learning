(function () {
  'use strict';

  const READING_DURATION_MS = 5000;
  const FLIP_DURATION_MS = 640;
  const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

  const els = {
    scoreDisplay: document.getElementById('score-display'),
    progressSummary: document.getElementById('progress-summary'),
    progressPips: document.getElementById('progress-pips'),
    cardGrid: document.getElementById('card-grid'),
    boardError: document.getElementById('board-error'),
    boardErrorMessage: document.getElementById('board-error-message'),
    reloadDeckBtn: document.getElementById('reload-deck-btn'),
    endSessionBtn: document.getElementById('end-session-btn'),
    resetBoardBtn: document.getElementById('reset-board-btn'),
    cardModal: document.getElementById('card-modal'),
    cardModalBody: document.getElementById('card-modal-body'),
    resetModal: document.getElementById('reset-modal'),
    cancelResetBtn: document.getElementById('cancel-reset-btn'),
    confirmResetBtn: document.getElementById('confirm-reset-btn'),
    recapModal: document.getElementById('recap-modal'),
    recapModalBody: document.getElementById('recap-modal-body'),
    srAnnouncer: document.getElementById('sr-announcer')
  };

  let cardsData = [];
  let topicIcons = {};

  const state = {
    score: 0,
    cardStates: new Map(),
    questionQueues: new Map(),
    lastQuestionIds: new Map(),
    activeCardId: null,
    activePhase: null, // 'rule' | 'question' | 'feedback'
    timerHandle: null,
    flipTimeoutHandle: null,
    timerComplete: false,
    feedbackReadyAt: 0,
    lastTriggerEl: null
  };

  function announce(message) {
    if (!els.srAnnouncer) return;
    els.srAnnouncer.textContent = '';
    requestAnimationFrame(function () {
      els.srAnnouncer.textContent = message;
    });
  }

  function shuffleArray(items) {
    const arr = items.slice();
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const temp = arr[i];
      arr[i] = arr[j];
      arr[j] = temp;
    }
    return arr;
  }

  function pickNextQuestion(card) {
    if (!card || !Array.isArray(card.questions) || card.questions.length === 0) {
      throw new Error('Card "' + (card ? card.label : 'unknown') + '" is missing questions.');
    }

    let queue = state.questionQueues.get(card.id);
    if (!queue || queue.length === 0) {
      queue = shuffleArray(card.questions);
      const previousId = state.lastQuestionIds.get(card.id);
      if (queue.length > 1 && previousId && queue[queue.length - 1].id === previousId) {
        const swapIdx = Math.floor(Math.random() * (queue.length - 1));
        const temp = queue[queue.length - 1];
        queue[queue.length - 1] = queue[swapIdx];
        queue[swapIdx] = temp;
      }
      state.questionQueues.set(card.id, queue);
    }

    const chosen = queue.pop();
    state.lastQuestionIds.set(card.id, chosen.id);
    return chosen;
  }

  function showBoardError(message) {
    els.boardErrorMessage.textContent = message;
    els.boardError.hidden = false;
  }

  function hideBoardError() {
    els.boardError.hidden = true;
  }

  function initSessionState() {
    const data = window.CARD_CHALLENGE_DATA;
    if (!data || !Array.isArray(data.CARDS) || data.CARDS.length === 0) {
      throw new Error('Question bank data failed to load.');
    }

    cardsData = data.CARDS;
    topicIcons = data.TOPIC_ICONS || {};
    state.score = 0;
    state.cardStates.clear();

    cardsData.forEach(function (card) {
      state.cardStates.set(card.id, {
        question: pickNextQuestion(card),
        completed: false,
        isCorrect: null,
        selectedOption: null
      });
    });

    hideBoardError();
  }

  function createSvgStatusIcon(kind) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS(ns, 'path');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.2');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');

    if (kind === 'correct') {
      path.setAttribute('d', 'M3.2 8.4L6.4 11.6L12.8 4.8');
    } else {
      path.setAttribute('d', 'M4.2 4.2L11.8 11.8M11.8 4.2L4.2 11.8');
    }
    svg.appendChild(path);
    return svg;
  }

  function createCloseIconSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('viewBox', '0 0 20 20');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M5 5L15 15M15 5L5 15');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.2');
    path.setAttribute('stroke-linecap', 'round');
    svg.appendChild(path);
    return svg;
  }

  function createCloseButton(ariaLabel, onClick) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'icon-close-btn';
    btn.setAttribute('aria-label', ariaLabel);
    btn.appendChild(createCloseIconSvg());
    btn.addEventListener('click', onClick);
    return btn;
  }

  function renderStatusBadge(kind, labelText) {
    const badge = document.createElement('span');
    badge.className = 'status-badge ' + (
      kind === 'correct'
        ? 'status-badge-correct'
        : kind === 'incorrect'
          ? 'status-badge-incorrect'
          : 'status-badge-open'
    );
    if (kind === 'correct' || kind === 'incorrect') {
      badge.appendChild(createSvgStatusIcon(kind));
    }
    const textSpan = document.createElement('span');
    textSpan.textContent = labelText;
    badge.appendChild(textSpan);
    return badge;
  }

  function getCompletedCount() {
    let count = 0;
    state.cardStates.forEach(function (entry) {
      if (entry.completed) count += 1;
    });
    return count;
  }

  function renderHeaderAndProgress() {
    const total = cardsData.length || 5;
    const completed = getCompletedCount();
    els.scoreDisplay.textContent = state.score + '/' + total;
    els.progressSummary.textContent = completed + ' of ' + total + ' cards completed';

    els.progressPips.replaceChildren();
    cardsData.forEach(function (card) {
      const cardState = state.cardStates.get(card.id);
      const li = document.createElement('li');
      li.className = 'progress-pip';
      li.textContent = String(card.id);

      if (cardState && cardState.completed) {
        if (cardState.isCorrect) {
          li.classList.add('is-correct');
          li.setAttribute('aria-label', card.label + ': Completed, Correct');
        } else {
          li.classList.add('is-incorrect');
          li.setAttribute('aria-label', card.label + ': Completed, Incorrect');
        }
      } else {
        li.setAttribute('aria-label', card.label + ': Unopened');
      }
      els.progressPips.appendChild(li);
    });
  }

  function buildMysteryCard(card, cardState) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'deck-card';
    btn.dataset.cardId = String(card.id);

    const frame = document.createElement('div');
    frame.className = 'deck-card-inner-frame';

    const top = document.createElement('div');
    top.className = 'deck-card-top';

    const label = document.createElement('span');
    label.className = 'deck-card-label';
    label.textContent = card.label;

    const indexEl = document.createElement('span');
    indexEl.className = 'deck-card-index';
    indexEl.textContent = card.indexTag;

    top.append(label, indexEl);

    const center = document.createElement('div');
    center.className = 'deck-card-center';

    const iconWrap = document.createElement('span');
    iconWrap.className = 'deck-card-icon';
    iconWrap.setAttribute('aria-hidden', 'true');
    iconWrap.innerHTML = topicIcons[card.iconKey] || '';

    const topicWrap = document.createElement('div');
    topicWrap.className = 'deck-card-topic-wrap';

    const kicker = document.createElement('div');
    kicker.className = 'deck-card-kicker';

    const topicText = document.createElement('div');

    if (cardState.completed) {
      btn.disabled = true;
      btn.classList.add('is-completed', cardState.isCorrect ? 'is-correct' : 'is-incorrect');
      btn.setAttribute(
        'aria-label',
        card.label + ': ' + card.title + '. Completed, ' + (cardState.isCorrect ? 'Correct' : 'Incorrect') + '.'
      );
      kicker.textContent = 'Completed Topic';
      topicText.className = 'deck-card-completed-title';
      topicText.textContent = card.title;
    } else {
      btn.setAttribute(
        'aria-label',
        card.label + ', ' + card.hint + '. Tap to flip and read grammar rule.'
      );
      kicker.textContent = 'Topic Hint';
      topicText.className = 'deck-card-hint';
      topicText.textContent = card.hint;
    }

    topicWrap.append(kicker, topicText);
    center.append(iconWrap, topicWrap);

    const footer = document.createElement('div');
    footer.className = 'deck-card-footer';

    if (cardState.completed) {
      const badge = renderStatusBadge(
        cardState.isCorrect ? 'correct' : 'incorrect',
        cardState.isCorrect ? 'Completed • Correct' : 'Completed • Incorrect'
      );
      const lockNote = document.createElement('span');
      lockNote.className = 'lock-note';
      lockNote.textContent = 'Locked';
      footer.append(badge, lockNote);
    } else {
      const cta = document.createElement('span');
      cta.className = 'deck-card-cta';
      cta.textContent = 'Tap to Flip';

      const note = document.createElement('span');
      note.className = 'deck-card-rule-note';
      note.textContent = '5s rule + 1 quiz';
      footer.append(cta, note);
      btn.addEventListener('click', function () {
        openCardChallenge(card.id, btn);
      });
    }

    frame.append(top, center, footer);
    btn.appendChild(frame);
    return btn;
  }

  function renderBoard() {
    renderHeaderAndProgress();
    els.cardGrid.replaceChildren();

    cardsData.forEach(function (card) {
      const cardState = state.cardStates.get(card.id);
      els.cardGrid.appendChild(buildMysteryCard(card, cardState));
    });
  }

  function clearActiveTimer() {
    if (state.timerHandle !== null) {
      clearInterval(state.timerHandle);
      state.timerHandle = null;
    }
    if (state.flipTimeoutHandle !== null) {
      clearTimeout(state.flipTimeoutHandle);
      state.flipTimeoutHandle = null;
    }
  }

  function getCardById(cardId) {
    return cardsData.find(function (c) {
      return c.id === cardId;
    });
  }

  function restoreFocusAfterCardClose(completedCardId) {
    requestAnimationFrame(function () {
      const nextOpenCard = els.cardGrid.querySelector('.deck-card:not(:disabled)');
      if (
        state.lastTriggerEl &&
        document.body.contains(state.lastTriggerEl) &&
        !state.lastTriggerEl.disabled
      ) {
        state.lastTriggerEl.focus();
        return;
      }
      if (nextOpenCard) {
        nextOpenCard.focus();
        return;
      }
      if (completedCardId !== null) {
        els.endSessionBtn.focus();
      }
    });
  }

  function closeCardModal(restoreFocus) {
    clearActiveTimer();
    const closedCardId = state.activeCardId;
    state.activeCardId = null;
    state.activePhase = null;
    state.timerComplete = false;
    els.cardModalBody.replaceChildren();
    if (els.cardModal.open) {
      els.cardModal.close();
    }
    if (restoreFocus) {
      restoreFocusAfterCardClose(closedCardId);
    }
  }

  function renderSentenceWithBlank(sentence, replacementText) {
    const container = document.createElement('span');
    const parts = sentence.split('_______');

    parts.forEach(function (part, idx) {
      container.appendChild(document.createTextNode(part));
      if (idx < parts.length - 1) {
        const blank = document.createElement('span');
        blank.className = 'blank-slot';
        if (replacementText) {
          blank.textContent = replacementText;
        } else {
          blank.setAttribute('aria-label', 'blank');
          blank.textContent = '_______';
        }
        container.appendChild(blank);
      }
    });
    return container;
  }

  function openCardChallenge(cardId, triggerEl) {
    const card = getCardById(cardId);
    const cardState = state.cardStates.get(cardId);
    if (!card || !cardState || cardState.completed) return;

    clearActiveTimer();
    state.lastTriggerEl = triggerEl || document.activeElement;
    state.activeCardId = cardId;
    state.activePhase = 'rule';
    state.timerComplete = false;

    const scene = document.createElement('div');
    scene.className = 'flip-scene';

    const flipCard = document.createElement('div');
    flipCard.className = 'flip-card';

    const backFace = document.createElement('div');
    backFace.className = 'flip-face flip-face-back';
    backFace.setAttribute('aria-hidden', 'true');

    const backIcon = document.createElement('div');
    backIcon.className = 'deck-card-icon';
    backIcon.innerHTML = topicIcons[card.iconKey] || '';

    const backTitle = document.createElement('p');
    backTitle.className = 'flip-back-title';
    backTitle.textContent = card.label + ': ' + card.hint;

    backFace.append(backIcon, backTitle);

    const frontFace = document.createElement('section');
    frontFace.className = 'flip-face flip-face-front';

    const headerRow = document.createElement('div');
    headerRow.className = 'modal-header-row';

    const tagRow = document.createElement('div');
    tagRow.className = 'modal-tag-row';

    const cardChip = document.createElement('span');
    cardChip.className = 'card-step-chip';
    cardChip.textContent = card.label + ' of ' + cardsData.length;

    const phaseChip = document.createElement('span');
    phaseChip.className = 'phase-chip';
    phaseChip.textContent = 'Step 1: Grammar Rule';

    tagRow.append(cardChip, phaseChip);
    headerRow.append(tagRow);

    const title = document.createElement('h2');
    title.id = 'modal-heading';
    title.className = 'rule-title';
    title.tabIndex = -1;
    title.textContent = card.title;

    const ruleSection = document.createElement('div');
    ruleSection.className = 'rule-section';
    const ruleLabel = document.createElement('span');
    ruleLabel.className = 'rule-label';
    ruleLabel.textContent = 'Grammar Rule';
    const ruleBody = document.createElement('p');
    ruleBody.className = 'rule-body';
    ruleBody.textContent = card.rule;
    ruleSection.append(ruleLabel, ruleBody);

    const formulaSection = document.createElement('div');
    formulaSection.className = 'rule-section';
    const formulaLabel = document.createElement('span');
    formulaLabel.className = 'rule-label';
    formulaLabel.textContent = 'Formula';
    const formulaBox = document.createElement('div');
    formulaBox.className = 'formula-box';
    formulaBox.textContent = card.formula;
    formulaSection.append(formulaLabel, formulaBox);

    const signalsSection = document.createElement('div');
    signalsSection.className = 'rule-section';
    const signalsLabel = document.createElement('span');
    signalsLabel.className = 'rule-label';
    signalsLabel.textContent = 'Signal Words';
    const signalsList = document.createElement('div');
    signalsList.className = 'signals-list';
    card.signals.forEach(function (word) {
      const chip = document.createElement('span');
      chip.className = 'signal-chip';
      chip.textContent = word;
      signalsList.appendChild(chip);
    });
    signalsSection.append(signalsLabel, signalsList);

    const exampleSection = document.createElement('div');
    exampleSection.className = 'rule-section';
    const exampleLabel = document.createElement('span');
    exampleLabel.className = 'rule-label';
    exampleLabel.textContent = 'Example Sentence';
    const exampleBox = document.createElement('div');
    exampleBox.className = 'example-box';
    exampleBox.textContent = card.example;
    exampleSection.append(exampleLabel, exampleBox);

    const timerFooter = document.createElement('div');
    timerFooter.className = 'timer-footer';

    const timerHeader = document.createElement('div');
    timerHeader.className = 'timer-header';

    const timerLabel = document.createElement('span');
    timerLabel.className = 'timer-label';
    timerLabel.textContent = 'Reading Timer: 5s...';

    timerHeader.appendChild(timerLabel);

    const timerTrack = document.createElement('div');
    timerTrack.className = 'timer-track';
    timerTrack.setAttribute('role', 'progressbar');
    timerTrack.setAttribute('aria-label', '5-second grammar reading countdown');
    timerTrack.setAttribute('aria-valuemin', '0');
    timerTrack.setAttribute('aria-valuemax', '5');
    timerTrack.setAttribute('aria-valuenow', '0');

    const timerFill = document.createElement('div');
    timerFill.className = 'timer-fill';
    timerTrack.appendChild(timerFill);

    const continueBtn = document.createElement('button');
    continueBtn.type = 'button';
    continueBtn.className = 'btn btn-primary continue-btn';
    continueBtn.textContent = 'Continue (or press Enter)';
    continueBtn.disabled = true;
    continueBtn.setAttribute('aria-disabled', 'true');
    continueBtn.addEventListener('click', function () {
      if (!state.timerComplete) return;
      transitionToQuestionPhase(cardId);
    });

    timerFooter.append(timerHeader, timerTrack, continueBtn);
    frontFace.append(
      headerRow,
      title,
      ruleSection,
      formulaSection,
      signalsSection,
      exampleSection,
      timerFooter
    );

    flipCard.append(backFace, frontFace);
    scene.appendChild(flipCard);

    els.cardModalBody.replaceChildren(scene);
    els.cardModal.tabIndex = -1;
    els.cardModal.showModal();
    els.cardModal.focus();

    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        if (state.activePhase === 'rule') {
          flipCard.classList.add('is-flipped');
        }
      });
    });

    state.flipTimeoutHandle = setTimeout(function () {
      state.flipTimeoutHandle = null;
      if (state.activePhase === 'rule') {
        title.focus();
      }
    }, FLIP_DURATION_MS);

    const startedAt = performance.now();
    state.timerHandle = setInterval(function () {
      const elapsed = performance.now() - startedAt;
      const ratio = Math.min(1, elapsed / READING_DURATION_MS);
      const remainingSeconds = Math.max(0, Math.ceil((READING_DURATION_MS - elapsed) / 1000));

      timerFill.style.width = (ratio * 100).toFixed(1) + '%';
      timerTrack.setAttribute('aria-valuenow', (ratio * 5).toFixed(1));

      if (elapsed >= READING_DURATION_MS) {
        clearActiveTimer();
        state.timerComplete = true;
        timerLabel.textContent = 'Reading Timer: Ready to answer';
        timerFill.style.width = '100%';
        timerFill.classList.add('is-complete');
        timerTrack.setAttribute('aria-valuenow', '5');
        continueBtn.disabled = false;
        continueBtn.removeAttribute('aria-disabled');
        announce('Reading timer complete. Press Enter or select Continue to answer the question.');
      } else {
        timerLabel.textContent = 'Reading Timer: ' + remainingSeconds + 's...';
      }
    }, 50);
  }

  function transitionToQuestionPhase(cardId) {
    const card = getCardById(cardId);
    const cardState = state.cardStates.get(cardId);
    if (!card || !cardState) return;

    clearActiveTimer();
    state.activePhase = 'question';

    els.cardModalBody.replaceChildren();

    const panel = document.createElement('section');
    panel.className = 'modal-panel question-card';

    const headerRow = document.createElement('div');
    headerRow.className = 'modal-header-row';

    const tagRow = document.createElement('div');
    tagRow.className = 'modal-tag-row';

    const cardChip = document.createElement('span');
    cardChip.className = 'card-step-chip';
    cardChip.textContent = card.label + ' of ' + cardsData.length;

    const phaseChip = document.createElement('span');
    phaseChip.className = 'phase-chip';
    phaseChip.textContent = 'Step 2: Active Recall';

    tagRow.append(cardChip, phaseChip);
    headerRow.append(tagRow);

    const heading = document.createElement('h2');
    heading.id = 'modal-heading';
    heading.className = 'rule-title';
    heading.tabIndex = -1;
    heading.textContent = 'Complete the Sentence from Memory';

    const promptLabel = document.createElement('p');
    promptLabel.className = 'question-prompt-label';
    promptLabel.textContent = 'Choose the correct option (A, B, C, or D):';

    const sentenceBox = document.createElement('div');
    sentenceBox.className = 'question-sentence-box';
    sentenceBox.appendChild(renderSentenceWithBlank(cardState.question.sentence, null));

    const optionsGrid = document.createElement('div');
    optionsGrid.className = 'options-grid';

    cardState.question.options.forEach(function (optionText, index) {
      const optionBtn = document.createElement('button');
      optionBtn.type = 'button';
      optionBtn.className = 'option-btn';

      const letterSpan = document.createElement('span');
      letterSpan.className = 'option-letter';
      letterSpan.textContent = OPTION_LETTERS[index];

      const textSpan = document.createElement('span');
      textSpan.className = 'option-text';
      textSpan.textContent = optionText;

      optionBtn.append(letterSpan, textSpan);
      optionBtn.addEventListener('click', function () {
        submitAnswer(cardId, optionText);
      });

      optionsGrid.appendChild(optionBtn);
    });

    panel.append(headerRow, heading, promptLabel, sentenceBox, optionsGrid);
    els.cardModalBody.replaceChildren(panel);

    requestAnimationFrame(function () {
      heading.focus();
    });
  }

  function submitAnswer(cardId, selectedOption) {
    const card = getCardById(cardId);
    const cardState = state.cardStates.get(cardId);
    if (!card || !cardState || cardState.completed) return;

    const isCorrect = selectedOption === cardState.question.correct;
    cardState.completed = true;
    cardState.isCorrect = isCorrect;
    cardState.selectedOption = selectedOption;

    if (isCorrect) {
      state.score += 1;
    }

    renderBoard();
    showFeedbackPhase(card, cardState);
  }

  function showFeedbackPhase(card, cardState) {
    state.activePhase = 'feedback';
    state.feedbackReadyAt = performance.now() + 180;

    const panel = document.createElement('section');
    panel.className = 'modal-panel feedback-card';

    const emojiCircle = document.createElement('div');
    emojiCircle.className = 'feedback-emoji-circle ' + (cardState.isCorrect ? 'is-correct' : 'is-incorrect');
    emojiCircle.setAttribute('aria-hidden', 'true');
    emojiCircle.textContent = cardState.isCorrect ? '👍' : '😭';

    const heading = document.createElement('h2');
    heading.id = 'modal-heading';
    heading.className = 'feedback-heading ' + (cardState.isCorrect ? 'is-correct' : 'is-incorrect');
    heading.tabIndex = -1;
    heading.textContent = cardState.isCorrect ? 'Correct!' : 'Incorrect!';

    panel.append(emojiCircle, heading);

    if (cardState.isCorrect) {
      const scoreNote = document.createElement('p');
      scoreNote.className = 'feedback-score-note';
      scoreNote.textContent = '+1 Point • Score is now ' + state.score + '/' + cardsData.length;

      const sentencePreview = document.createElement('div');
      sentencePreview.className = 'feedback-answer-summary';
      const sentenceText = document.createElement('p');
      sentenceText.appendChild(renderSentenceWithBlank(cardState.question.sentence, cardState.question.correct));
      sentencePreview.appendChild(sentenceText);

      panel.append(scoreNote, sentencePreview);
    } else {
      const compareBox = document.createElement('div');
      compareBox.className = 'feedback-answer-summary';

      const yourRow = document.createElement('div');
      yourRow.className = 'answer-compare-row';
      const yourLabel = document.createElement('strong');
      yourLabel.textContent = 'Your answer:';
      const yourBadge = document.createElement('span');
      yourBadge.className = 'answer-badge-wrong';
      yourBadge.textContent = cardState.selectedOption;
      yourRow.append(yourLabel, yourBadge);

      const correctRow = document.createElement('div');
      correctRow.className = 'answer-compare-row';
      const correctLabel = document.createElement('strong');
      correctLabel.textContent = 'Correct answer:';
      const correctBadge = document.createElement('span');
      correctBadge.className = 'answer-badge-correct';
      correctBadge.textContent = cardState.question.correct;
      correctRow.append(correctLabel, correctBadge);

      compareBox.append(yourRow, correctRow);

      const whyBox = document.createElement('div');
      whyBox.className = 'why-box';

      const whyTitle = document.createElement('h3');
      whyTitle.className = 'why-box-title';
      whyTitle.textContent = 'Why this is correct:';

      const whyBody = document.createElement('p');
      whyBody.className = 'why-box-body';
      whyBody.textContent = cardState.question.explanation;

      whyBox.append(whyTitle, whyBody);
      panel.append(compareBox, whyBox);
    }

    const actions = document.createElement('div');
    actions.className = 'feedback-actions';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'btn btn-primary';
    backBtn.textContent = 'Back to Board';
    backBtn.addEventListener('click', function () {
      finishFeedbackStep();
    });

    actions.appendChild(backBtn);
    panel.appendChild(actions);

    els.cardModalBody.replaceChildren(panel);

    requestAnimationFrame(function () {
      backBtn.focus();
    });

    announce(
      cardState.isCorrect
        ? 'Correct! Plus 1 point. Score is now ' + state.score + ' out of ' + cardsData.length + '.'
        : 'Incorrect. The correct answer is ' + cardState.question.correct + '. ' + cardState.question.explanation
    );
  }

  function finishFeedbackStep() {
    const allCompleted = getCompletedCount() === cardsData.length;
    closeCardModal(!allCompleted);
    if (allCompleted) {
      openRecapModal(els.endSessionBtn);
    }
  }

  function getCongratulatoryMessage(score, completedCount, total) {
    if (completedCount === 0) {
      return 'No cards have been played yet. Open any mystery card on the board to test your Present Tense instincts.';
    }
    if (completedCount < total) {
      return 'Session ended early with ' + score + ' correct out of ' + completedCount + ' played cards. You can return to the board or review any missed rules below.';
    }
    if (score === total) {
      return 'Perfect 5/5! You mastered routines, Do/Does traps, -ing spelling, stative verbs, and habit-vs-now contrasts.';
    }
    if (score >= 4) {
      return 'Strong finish! You got almost every Present Tense contrast right. Check the missed card note below to lock in 5/5 next round.';
    }
    if (score >= 2) {
      return 'Solid effort! Review the missed grammar rules and signal words below before trying a fresh set of questions.';
    }
    return 'Good warm-up round! Study the missed rules below and reset the board for a fresh question set.';
  }

  function openRecapModal(triggerEl) {
    state.lastTriggerEl = triggerEl || document.activeElement;
    const total = cardsData.length;
    const completedCount = getCompletedCount();
    const incorrectCards = [];

    cardsData.forEach(function (card) {
      const cardState = state.cardStates.get(card.id);
      if (cardState && cardState.completed && !cardState.isCorrect) {
        incorrectCards.push({ card: card, cardState: cardState });
      }
    });

    els.recapModalBody.replaceChildren();

    const headerRow = document.createElement('div');
    headerRow.className = 'modal-header-row';

    const title = document.createElement('h2');
    title.id = 'recap-modal-title';
    title.tabIndex = -1;
    title.textContent = completedCount === total ? 'Final Session Recap' : 'Session Recap';

    const closeBtn = createCloseButton('Close session recap', function () {
      closeRecapModal();
    });

    headerRow.append(title, closeBtn);

    const hero = document.createElement('div');
    hero.className = 'recap-hero';

    const scoreRow = document.createElement('div');
    scoreRow.className = 'recap-score-row';

    const bigScore = document.createElement('div');
    bigScore.className = 'recap-big-score';
    bigScore.textContent = 'Score: ' + state.score + '/' + total;

    const statusLine = document.createElement('span');
    statusLine.className = 'recap-status-line';
    statusLine.textContent = completedCount + ' of ' + total + ' cards completed';

    scoreRow.append(bigScore, statusLine);

    const message = document.createElement('p');
    message.className = 'recap-message';
    message.textContent = getCongratulatoryMessage(state.score, completedCount, total);

    hero.append(scoreRow, message);

    const summaryList = document.createElement('ul');
    summaryList.className = 'recap-summary-grid';
    summaryList.setAttribute('aria-label', 'Card-by-card results');

    cardsData.forEach(function (card) {
      const cardState = state.cardStates.get(card.id);
      const li = document.createElement('li');
      li.className = 'recap-summary-item';

      const topicSpan = document.createElement('span');
      topicSpan.className = 'recap-item-topic';
      topicSpan.textContent = card.label + ': ' + card.hint;

      let badge;
      if (!cardState.completed) {
        badge = renderStatusBadge('open', 'Unopened');
      } else if (cardState.isCorrect) {
        badge = renderStatusBadge('correct', 'Completed • Correct');
      } else {
        badge = renderStatusBadge('incorrect', 'Completed • Incorrect');
      }

      li.append(topicSpan, badge);
      summaryList.appendChild(li);
    });

    const reviewSection = document.createElement('section');
    reviewSection.className = 'review-section';
    reviewSection.setAttribute('aria-labelledby', 'grammar-review-heading');

    const reviewHeading = document.createElement('h3');
    reviewHeading.id = 'grammar-review-heading';
    reviewHeading.textContent = 'Grammar Review';
    reviewSection.appendChild(reviewHeading);

    if (completedCount === 0) {
      const emptyBox = document.createElement('p');
      emptyBox.className = 'review-empty-box is-unplayed';
      emptyBox.textContent = 'No cards have been played yet. Return to the board and pick an unopened card to begin.';
      reviewSection.appendChild(emptyBox);
    } else if (incorrectCards.length === 0) {
      const perfectBox = document.createElement('p');
      perfectBox.className = 'review-empty-box';
      perfectBox.textContent = 'No incorrect answers to review. Every completed card was answered accurately.';
      reviewSection.appendChild(perfectBox);
    } else {
      const reviewList = document.createElement('div');
      reviewList.className = 'review-list';

      incorrectCards.forEach(function (item) {
        const reviewCard = document.createElement('article');
        reviewCard.className = 'review-card';

        const rHeader = document.createElement('div');
        rHeader.className = 'review-card-header';

        const rTitle = document.createElement('h4');
        rTitle.className = 'review-card-title';
        rTitle.textContent = item.card.label + ': ' + item.card.title;

        const rBadge = renderStatusBadge('incorrect', 'Missed');
        rHeader.append(rTitle, rBadge);

        const rRule = document.createElement('p');
        rRule.className = 'review-rule';
        rRule.textContent = item.card.rule;

        const rFormula = document.createElement('div');
        rFormula.className = 'review-formula';
        rFormula.textContent = 'Formula: ' + item.card.formula;

        const rQuestion = document.createElement('p');
        rQuestion.className = 'review-question';
        rQuestion.textContent = 'Question: "' + item.cardState.question.sentence + '"';

        const rCorrect = document.createElement('div');
        rCorrect.className = 'answer-compare-row';
        const cLabel = document.createElement('strong');
        cLabel.textContent = 'Correct Answer:';
        const cBadge = document.createElement('span');
        cBadge.className = 'answer-badge-correct';
        cBadge.textContent = item.cardState.question.correct;
        rCorrect.append(cLabel, cBadge);

        const rWhy = document.createElement('div');
        rWhy.className = 'why-box';
        const rWhyTitle = document.createElement('strong');
        rWhyTitle.className = 'why-box-title';
        rWhyTitle.textContent = 'Why this is correct:';
        const rWhyBody = document.createElement('p');
        rWhyBody.className = 'why-box-body';
        rWhyBody.textContent = item.cardState.question.explanation;
        rWhy.append(rWhyTitle, rWhyBody);

        reviewCard.append(rHeader, rRule, rFormula, rQuestion, rCorrect, rWhy);
        reviewList.appendChild(reviewCard);
      });

      reviewSection.appendChild(reviewList);
    }

    const actions = document.createElement('div');
    actions.className = 'recap-actions';

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'btn btn-outline';
    backBtn.textContent = completedCount === total ? 'View Board' : 'Resume Board';
    backBtn.addEventListener('click', function () {
      closeRecapModal();
    });

    const playAgainBtn = document.createElement('button');
    playAgainBtn.type = 'button';
    playAgainBtn.className = 'btn btn-primary';
    playAgainBtn.textContent = 'Play Again / Reset Board';
    playAgainBtn.addEventListener('click', function () {
      closeRecapModal(true);
      resetBoardSession();
    });

    actions.append(backBtn, playAgainBtn);

    const scrollBody = document.createElement('div');
    scrollBody.className = 'recap-scroll-body';
    scrollBody.append(hero, summaryList, reviewSection);

    els.recapModalBody.append(headerRow, scrollBody, actions);
    els.recapModal.showModal();

    requestAnimationFrame(function () {
      title.focus();
    });
  }

  function closeRecapModal(skipFocusRestore) {
    if (els.recapModal.open) {
      els.recapModal.close();
    }
    if (!skipFocusRestore && state.lastTriggerEl && document.body.contains(state.lastTriggerEl)) {
      const targetEl = state.lastTriggerEl;
      requestAnimationFrame(function () {
        targetEl.focus();
      });
    }
  }

  function openResetConfirmModal(triggerEl) {
    state.lastTriggerEl = triggerEl || document.activeElement;
    els.resetModal.showModal();
    requestAnimationFrame(function () {
      els.cancelResetBtn.focus();
    });
  }

  function closeResetConfirmModal() {
    if (els.resetModal.open) {
      els.resetModal.close();
    }
    if (state.lastTriggerEl && document.body.contains(state.lastTriggerEl)) {
      const targetEl = state.lastTriggerEl;
      requestAnimationFrame(function () {
        targetEl.focus();
      });
    }
  }

  function resetBoardSession() {
    try {
      clearActiveTimer();
      initSessionState();
      renderBoard();
      announce('Board reset. Score is 0 out of ' + cardsData.length + '. All 5 cards are unlocked with fresh questions.');
      requestAnimationFrame(function () {
        const firstCard = els.cardGrid.querySelector('.deck-card');
        if (firstCard) {
          firstCard.focus();
        }
      });
    } catch (err) {
      showBoardError(err && err.message ? err.message : 'Unable to reset the game board.');
    }
  }

  function bindGlobalEvents() {
    els.endSessionBtn.addEventListener('click', function () {
      openRecapModal(els.endSessionBtn);
    });

    els.resetBoardBtn.addEventListener('click', function () {
      openResetConfirmModal(els.resetBoardBtn);
    });

    els.cancelResetBtn.addEventListener('click', closeResetConfirmModal);

    els.resetModal.querySelectorAll('[data-close-reset]').forEach(function (btn) {
      btn.addEventListener('click', closeResetConfirmModal);
    });

    els.confirmResetBtn.addEventListener('click', function () {
      if (els.resetModal.open) {
        els.resetModal.close();
      }
      resetBoardSession();
    });

    els.reloadDeckBtn.addEventListener('click', resetBoardSession);

    els.cardModal.addEventListener('keydown', function (event) {
      if (event.key !== 'Enter' || event.repeat) return;
      if (event.target && event.target.closest('.icon-close-btn')) return;

      if (state.activePhase === 'rule') {
        if (!state.timerComplete) {
          event.preventDefault();
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        transitionToQuestionPhase(state.activeCardId);
      } else if (state.activePhase === 'feedback') {
        if (performance.now() < state.feedbackReadyAt) {
          event.preventDefault();
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        finishFeedbackStep();
      }
    });

    els.cardModal.addEventListener('cancel', function (event) {
      event.preventDefault();
      if (state.activePhase === 'feedback') {
        finishFeedbackStep();
      } else {
        announce('Complete this card before returning to the board.');
      }
    });

    els.resetModal.addEventListener('cancel', function (event) {
      event.preventDefault();
      closeResetConfirmModal();
    });

    els.recapModal.addEventListener('cancel', function (event) {
      event.preventDefault();
      closeRecapModal();
    });

    els.resetModal.addEventListener('click', function (event) {
      if (event.target === els.resetModal) {
        closeResetConfirmModal();
      }
    });

    els.recapModal.addEventListener('click', function (event) {
      if (event.target === els.recapModal) {
        closeRecapModal();
      }
    });
  }

  function bootstrap() {
    try {
      initSessionState();
      bindGlobalEvents();
      renderBoard();
    } catch (err) {
      showBoardError(err && err.message ? err.message : 'Unable to initialize the card deck.');
    }
  }

  bootstrap();
})();