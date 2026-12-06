// @ts-nocheck
let allMcqs = [];
let quizQuestions = [];
let currentIndex = 0;
let answers = [];
let timerEnabled = true;
let timeLeft = 0;
let timerInterval = null;

document.addEventListener("DOMContentLoaded", async function() {
    if (typeof db === "undefined") return;

    const { data } = await db
        .from("mcqs")
        .select("*")
        .order("created_at", { ascending: false });

    allMcqs = data || [];
    updateFilterDropdowns();

    ["quizSection", "quizClass"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener("change", function() {
                const subj = document.getElementById("quizSubject");
                const chap = document.getElementById("quizChapter");
                if (subj) subj.value = "all";
                if (chap) chap.value = "all";
                updateFilterDropdowns();
            });
        }
    });

    const subjEl = document.getElementById("quizSubject");
    if (subjEl) {
        subjEl.addEventListener("change", function() {
            const chap = document.getElementById("quizChapter");
            if (chap) chap.value = "all";
            updateFilterDropdowns();
        });
    }

    const chapEl = document.getElementById("quizChapter");
    if (chapEl) chapEl.addEventListener("change", updateMatchingCount);

    const startBtn = document.getElementById("startQuizBtn");
    if (startBtn) startBtn.addEventListener("click", startQuiz);

    const nextBtn = document.getElementById("nextQuestionBtn");
    if (nextBtn) nextBtn.addEventListener("click", nextQuestion);

    const retryBtn = document.getElementById("retryQuizBtn");
    if (retryBtn) retryBtn.addEventListener("click", startQuiz);

    const lobbyBtn = document.getElementById("backLobbyBtn");
    if (lobbyBtn) lobbyBtn.addEventListener("click", () => showStage("lobbyStage"));
});

function getMatchingMcqs() {
    const sec = document.getElementById("quizSection")?.value || "all";
    const cls = document.getElementById("quizClass")?.value || "all";
    const subj = document.getElementById("quizSubject")?.value || "all";
    const chap = document.getElementById("quizChapter")?.value || "all";

    return allMcqs.filter(
        (q) =>
            (sec === "all" || q.section === sec) &&
            (cls === "all" || q.class_level === cls) &&
            (subj === "all" || q.subject === subj) &&
            (chap === "all" || q.chapter === chap)
    );
}

function updateFilterDropdowns() {
    const sec = document.getElementById("quizSection")?.value || "all";
    const cls = document.getElementById("quizClass")?.value || "all";
    const subjSelect = document.getElementById("quizSubject");
    const chapSelect = document.getElementById("quizChapter");
    if (!subjSelect || !chapSelect) return;

    const curSubj = subjSelect.value;
    const curChap = chapSelect.value;

    const base = allMcqs.filter(
        (q) =>
            (sec === "all" || q.section === sec) &&
            (cls === "all" || q.class_level === cls)
    );
    const subjects = [...new Set(base.map((q) => q.subject).filter(Boolean))];
    subjSelect.innerHTML =
        `<option value="all">All Subjects (${subjects.length})</option>` +
        subjects
            .map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`)
            .join("");
    if (subjects.includes(curSubj)) subjSelect.value = curSubj;

    const bySubj = base.filter(
        (q) => subjSelect.value === "all" || q.subject === subjSelect.value
    );
    const chapters = [...new Set(bySubj.map((q) => q.chapter).filter(Boolean))];
    chapSelect.innerHTML =
        `<option value="all">All Chapters (${chapters.length})</option>` +
        chapters
            .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
            .join("");
    if (chapters.includes(curChap)) chapSelect.value = curChap;

    updateMatchingCount();
}

function updateMatchingCount() {
    const matches = getMatchingMcqs();
    const countText = document.getElementById("matchingCountText");
    const startBtn = document.getElementById("startQuizBtn");
    if (countText) {
        countText.textContent = `${matches.length} verified MCQ(s) available for this selection`;
    }
    if (startBtn) {
        startBtn.disabled = matches.length === 0;
    }
}

function showStage(id) {
    ["lobbyStage", "playingStage", "resultsStage"].forEach((s) => {
        const el = document.getElementById(s);
        if (el) el.classList.add("hidden");
    });
    const activeEl = document.getElementById(id);
    if (activeEl) activeEl.classList.remove("hidden");
}

function startQuiz() {
    const matches = getMatchingMcqs();
    if (matches.length === 0) return;

    const limit = Number(document.getElementById("quizLimit")?.value || 10);
    timerEnabled = Boolean(document.getElementById("timerCheckbox")?.checked);
    quizQuestions = [...matches].sort(() => Math.random() - 0.5).slice(0, limit);
    currentIndex = 0;
    answers = [];
    timeLeft = quizQuestions.length * 60;
    if (timerInterval) clearInterval(timerInterval);

    const badge = document.getElementById("timerBadge");
    if (badge) {
        if (timerEnabled) {
            badge.classList.remove("hidden");
            updateTimerDisplay();
            timerInterval = setInterval(() => {
                timeLeft--;
                updateTimerDisplay();
                if (timeLeft <= 0) {
                    clearInterval(timerInterval);
                    finishQuiz();
                }
            }, 1000);
        } else {
            badge.classList.add("hidden");
        }
    }

    showStage("playingStage");
    renderCurrentQuestion();
}

function updateTimerDisplay() {
    const mins = Math.floor(Math.max(0, timeLeft) / 60);
    const rem = Math.max(0, timeLeft) % 60;
    const badge = document.getElementById("timerBadge");
    if (badge) {
        badge.textContent = `Time: ${mins}:${rem < 10 ? "0" : ""}${rem}`;
    }
}

function renderCurrentQuestion() {
    const q = quizQuestions[currentIndex];
    if (!q) return;

    const correctCount = answers.filter((a) => a.isCorrect).length;
    document.getElementById("qMetaHeader").textContent = `${q.subject || ""} • ${q.class_level || ""}`;
    document.getElementById("qProgressTitle").textContent = `Question ${currentIndex + 1} of ${quizQuestions.length}`;
    document.getElementById("liveScoreBadge").textContent = `Score: ${correctCount}/${answers.length}`;
    document.getElementById("progressFill").style.width = `${((currentIndex + 1) / quizQuestions.length) * 100}%`;
    document.getElementById("qChapterLabel").textContent = q.chapter || "";
    document.getElementById("qStatement").textContent = q.question || "";
    document.getElementById("explanationBox").classList.add("hidden");

    const opts = [
        { key: "A", text: q.option_a },
        { key: "B", text: q.option_b },
        { key: "C", text: q.option_c },
        { key: "D", text: q.option_d }
    ];
    const list = document.getElementById("optionsList");
    list.innerHTML = opts
        .map(
            (o) =>
                `<button type="button" class="option-btn" data-key="${o.key}"><span class="option-key">${o.key}</span><span>${escapeHtml(o.text)}</span></button>`
        )
        .join("");
    list.querySelectorAll(".option-btn").forEach((btn) =>
        btn.addEventListener("click", () => selectAnswer(btn.getAttribute("data-key")))
    );
}

function selectAnswer(chosenKey) {
    const q = quizQuestions[currentIndex];
    const correctKey = String(q.correct_option || "A").trim().toUpperCase();
    const isCorrect = chosenKey === correctKey;
    answers.push({ mcq: q, chosen: chosenKey, isCorrect });

    document.querySelectorAll(".option-btn").forEach((btn) => {
        btn.disabled = true;
        const k = btn.getAttribute("data-key");
        if (k === correctKey) btn.classList.add("correct");
        else if (k === chosenKey) btn.classList.add("wrong");
    });

    document.getElementById("liveScoreBadge").textContent = `Score: ${answers.filter((a) => a.isCorrect).length}/${answers.length}`;
    document.getElementById("explanationHeading").textContent = isCorrect
        ? "Correct Answer!"
        : `Incorrect — Correct Option is ${correctKey}`;
    document.getElementById("explanationText").textContent =
        q.explanation || "Review this concept in your chapter notes.";
    document.getElementById("nextQuestionBtn").textContent =
        currentIndex + 1 < quizQuestions.length ? "Next Question →" : "View Final Score";
    document.getElementById("explanationBox").classList.remove("hidden");
}

function nextQuestion() {
    if (currentIndex + 1 < quizQuestions.length) {
        currentIndex++;
        renderCurrentQuestion();
    } else {
        finishQuiz();
    }
}

function finishQuiz() {
    if (timerInterval) clearInterval(timerInterval);

    while (answers.length < quizQuestions.length) {
        answers.push({
            mcq: quizQuestions[answers.length],
            chosen: "Unanswered",
            isCorrect: false
        });
    }

    const correctCount = answers.filter((a) => a.isCorrect).length;
    const total = quizQuestions.length || 1;
    document.getElementById("finalPercentage").textContent = `${Math.round((correctCount / total) * 100)}%`;
    document.getElementById("finalFraction").textContent = `${correctCount}/${quizQuestions.length}`;

    document.getElementById("reviewContainer").innerHTML = answers
        .map((item, idx) => {
            const correctKey = String(item.mcq.correct_option || "A").trim().toUpperCase();
            const correctText = item.mcq[`option_${correctKey.toLowerCase()}`] || "";
            return `<article class="review-card"><p><strong>${idx + 1}. ${escapeHtml(item.mcq.question)}</strong></p><p style="color:#047857;font-size:0.85rem;margin-top:6px;">Correct Answer: Option ${correctKey} (${escapeHtml(correctText)}) • Your Answer: ${escapeHtml(item.chosen)}</p>${item.mcq.explanation ? `<p style="color:#475569;font-size:0.85rem;margin-top:4px;">${escapeHtml(item.mcq.explanation)}</p>` : ""}</article>`;
        })
        .join("");

    showStage("resultsStage");
}