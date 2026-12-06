/** @typedef {{ label: string, m: number, f: number, t: number, testTotal: number }} MeritPreset */

/** @type {Record<string, MeritPreset>} */
const PRESETS = {
    nust: { label: "NUST NET (10% Matric, 15% FSc, 75% Test)", m: 10, f: 15, t: 75, testTotal: 200 },
    fast: { label: "FAST Computing (50% FSc, 50% Entry Test)", m: 0, f: 50, t: 50, testTotal: 100 },
    comsats: { label: "COMSATS Merit (50% FSc, 50% Entry Test)", m: 0, f: 50, t: 50, testTotal: 100 },
    uet: { label: "UET ECAT (17% Matric, 50% FSc, 33% ECAT)", m: 17, f: 50, t: 33, testTotal: 400 },
    mdcat: { label: "MDCAT Formula (10% Matric, 40% FSc, 50% MDCAT)", m: 10, f: 40, t: 50, testTotal: 200 }
};

/**
 * @param {string} id
 * @returns {HTMLInputElement | null}
 */
function getInputEl(id) {
    const el = document.getElementById(id);
    return el instanceof HTMLInputElement ? el : null;
}

/**
 * @param {string} id
 * @param {number} fallback
 * @returns {number}
 */
function getNumVal(id, fallback) {
    const inp = getInputEl(id);
    if (!inp) return fallback;
    const val = parseFloat(inp.value);
    return Number.isFinite(val) ? val : fallback;
}

/**
 * @param {string} id
 * @param {string | number} value
 */
function setInputVal(id, value) {
    const inp = getInputEl(id);
    if (inp) inp.value = String(value);
}

/**
 * @param {string} id
 * @param {string} text
 */
function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
}

/** @type {any} */
const winAny = window;
if (typeof winAny.openTscProModal !== "function") {
    winAny.openTscProModal = function () {
        winAny.location.assign("enroll.html");
    };
}

document.addEventListener("DOMContentLoaded", function () {
    const buttons = document.querySelectorAll(".preset-btn[data-preset]");
    buttons.forEach((btn) => {
        btn.addEventListener("click", function () {
            buttons.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            const key = btn.getAttribute("data-preset") || "";
            const p = PRESETS[key];
            if (!p) return;
            setInputVal("wMatric", p.m);
            setInputVal("wFsc", p.f);
            setInputVal("wTest", p.t);
            setInputVal("testTotal", p.testTotal);
            setText("formulaCaption", "Preset: " + p.label);
            computeAggregate();
        });
    });

    const form = document.getElementById("aggregateForm");
    if (form) {
        form.addEventListener("submit", function (e) {
            e.preventDefault();
            computeAggregate();
        });
    }

    document.querySelectorAll("#aggregateForm input").forEach((inp) => {
        inp.addEventListener("input", computeAggregate);
    });

    const proBtn = document.getElementById("previewProPassBtn");
    if (proBtn) {
        proBtn.addEventListener("click", function () {
            if (typeof winAny.openTscProModal === "function") {
                winAny.openTscProModal();
            } else {
                winAny.location.assign("enroll.html");
            }
        });
    }

    computeAggregate();
});

function computeAggregate() {
    const mObt = Math.max(0, getNumVal("matricObt", 0));
    const mTot = Math.max(1, getNumVal("matricTotal", 1));
    const fObt = Math.max(0, getNumVal("fscObt", 0));
    const fTot = Math.max(1, getNumVal("fscTotal", 1));
    const tObt = Math.max(0, getNumVal("testObt", 0));
    const tTot = Math.max(1, getNumVal("testTotal", 1));

    const wM = Math.max(0, getNumVal("wMatric", 0));
    const wF = Math.max(0, getNumVal("wFsc", 0));
    const wT = Math.max(0, getNumVal("wTest", 0));
    const sumW = wM + wF + wT;

    setText(
        "weightSummary",
        sumW === 100
            ? "Total Weight: 100% (Balanced)"
            : `Total Weight: ${sumW}% (Normalized automatically to 100%)`
    );

    const mPct = (mObt / mTot) * 100;
    const fPct = (fObt / fTot) * 100;
    const tPct = (tObt / tTot) * 100;

    setText(
        "livePctSummary",
        `Matric ${mPct.toFixed(2)}% • FSc ${fPct.toFixed(2)}% • Test ${tPct.toFixed(2)}%`
    );

    const norm = sumW > 0 ? 100 / sumW : 1;
    const agg =
        (mObt / mTot) * (wM * norm) +
        (fObt / fTot) * (wF * norm) +
        (tObt / tTot) * (wT * norm);

    setText("aggregateOutput", `${agg.toFixed(2)}%`);
    setText("shareMatric", `${((mPct * wM) / 100).toFixed(2)}%`);
    setText("shareFsc", `${((fPct * wF) / 100).toFixed(2)}%`);
    setText("shareTest", `${((tPct * wT) / 100).toFixed(2)}%`);

    let noteText =
        "Start with high-weightage chapters and daily SLO MCQ drills to build steady score momentum.";
    if (agg >= 80) {
        noteText =
            "Strong competitive aggregate! Focus on past-paper speed and full-length timed mock tests.";
    } else if (agg >= 68) {
        noteText =
            "Solid baseline. Boosting your entry test percentage by +8% can lift your aggregate noticeably.";
    }
    setText("guidanceNote", noteText);
}
const year = new Date().getFullYear();
document.querySelectorAll("footer p").forEach((p) => {
    if (p.textContent && p.textContent.includes("2026")) {
        p.textContent = p.textContent.replace(/\b2026\b/g, String(year));
    }
});
const heroBadge = document.querySelector(".calc-hero .hero-badge");
if (heroBadge && heroBadge.textContent && heroBadge.textContent.includes("2026")) {
    heroBadge.textContent = heroBadge.textContent.replace(/\b2026\b/g, String(year));
}