// @ts-nocheck
const STREAK_KEY = "tsc_study_streak_v1";
const BOOKMARKS_KEY = "tsc_saved_notes_v1";

function highlightActiveNavTab() {
    const currentFile = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    document.querySelectorAll(".main-nav a").forEach((link) => {
        const hrefFile = (link.getAttribute("href") || "").split("/").pop().toLowerCase();
        if (hrefFile && hrefFile === currentFile) {
            link.classList.add("active");
        }
    });
}

function getStreakState() {
    const today = new Date().toISOString().slice(0, 10);
    const yesterdayDate = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    let state = { count: 1, lastDate: today };
    try {
        const raw = JSON.parse(localStorage.getItem(STREAK_KEY) || "null");
        if (raw && raw.lastDate) {
            if (raw.lastDate === today) {
                state = raw;
            } else if (raw.lastDate === yesterdayDate) {
                state = { count: (raw.count || 1) + 1, lastDate: today };
            } else {
                state = { count: 1, lastDate: today };
            }
        }
    } catch (_e) { }
    localStorage.setItem(STREAK_KEY, JSON.stringify(state));
    return state;
}

function getSavedBookmarks() {
    try {
        return JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || "[]");
    } catch (_e) {
        return [];
    }
}

function setSavedBookmarks(list) {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(list));
    renderBookmarksDrawer();
    updateBookmarkButtons();
}

window.toggleNoteBookmark = function(filePath, title, subject) {
    const list = getSavedBookmarks();
    const idx = list.findIndex((item) => item.filePath === filePath);
    if (idx >= 0) {
        list.splice(idx, 1);
    } else {
        list.unshift({ filePath, title, subject });
    }
    setSavedBookmarks(list.slice(0, 12));
};

window.isNoteBookmarked = function(filePath) {
    return getSavedBookmarks().some((item) => item.filePath === filePath);
};

function updateBookmarkButtons() {
    const saved = new Set(getSavedBookmarks().map((i) => i.filePath));
    document.querySelectorAll(".bookmark-toggle-btn[data-path]").forEach((btn) => {
        const isSaved = saved.has(btn.getAttribute("data-path"));
        btn.classList.toggle("saved", isSaved);
        btn.textContent = isSaved ? "★ Saved" : "☆ Save";
    });
}

function renderBookmarksDrawer() {
    const drawer = document.getElementById("savedBookmarksDrawer");
    const listEl = document.getElementById("savedBookmarksList");
    if (!drawer || !listEl) return;

    const saved = getSavedBookmarks();
    if (saved.length === 0) {
        drawer.classList.add("hidden");
        return;
    }
    drawer.classList.remove("hidden");
    listEl.innerHTML = saved
        .map((item) => {
            const safePath = encodeURIComponent(item.filePath || "");
            const safeTitle = encodeURIComponent(item.title || "");
            const safeSubj = encodeURIComponent(item.subject || "");
            return `
      <span class="saved-chip">
        <strong>${escapeHtml(item.title)}</strong>
        <button type="button" onclick="openPdfInSite(decodeURIComponent('${safePath}'), decodeURIComponent('${safeTitle}'))">Read</button>
        <button type="button" style="color:#b91c1c;" onclick="toggleNoteBookmark(decodeURIComponent('${safePath}'), decodeURIComponent('${safeTitle}'), decodeURIComponent('${safeSubj}'))">✕</button>
      </span>
    `;
        })
        .join("");
}

window.openTscProModal = function() {
    alert(
        "Toppers Study Corner Pro & Global Sponsorship Ready (2026-27):\n\n" +
        "• Students: Ad-free reading, full topical past-paper packs & custom study plans.\n" +
        "• Creators/Sponsors: Plug your Google AdSense unit IDs or sponsor banners into the .ad-banner slots as traffic grows."
    );
};

document.addEventListener("DOMContentLoaded", function() {
    highlightActiveNavTab();

    const streak = getStreakState();
    const mainEl = document.querySelector("main");
    if (!mainEl) return;

    const barHtml = `
    <div id="tscStreakBanner" class="streak-bar" style="max-width:1180px;margin:20px auto 0;box-shadow:0 8px 24px rgba(15,23,42,0.14),0 0 18px rgba(16,185,129,0.18);">
      <div class="streak-stats">
        <span class="streak-pill">🔥 ${streak.count}-Day Study Streak</span>
        <span>Keep your daily study habit active on Toppers Study Corner • 2026-27</span>
      </div>
      <div style="display:flex;gap:10px;align-items:center;">
        <button type="button" class="pro-pill-btn" onclick="openTscProModal()">Toppers Study Corner Pro / Sponsors</button>
      </div>
    </div>
    <div id="savedBookmarksDrawer" class="saved-drawer section-block hidden" style="max-width:1180px;margin:14px auto 0;padding:16px;">
      <strong style="font-size:0.9rem;">★ Saved Study Bookmarks</strong>
      <div id="savedBookmarksList" class="saved-items-list"></div>
    </div>
  `;

    if (mainEl.firstElementChild && !document.getElementById("tscStreakBanner")) {
        mainEl.firstElementChild.insertAdjacentHTML("afterend", barHtml);
    }
    renderBookmarksDrawer();
    updateBookmarkButtons();
});