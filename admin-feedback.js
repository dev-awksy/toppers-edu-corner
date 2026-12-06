/**
 * @typedef {{
 *   id?: string | number,
 *   student_name: string,
 *   student_class?: string,
 *   category?: string,
 *   rating?: number,
 *   message: string,
 *   submitted_at?: string
 * }} FeedbackItem
 */

document.addEventListener("DOMContentLoaded", function() {
    const listEl = document.getElementById("adminFeedbackList");
    if (!listEl) return;

    const filterEl = document.getElementById("adminFbFilter");
    const refreshBtn = document.getElementById("adminFbRefreshBtn");

    /** @returns {FeedbackItem[]} */
    function readLocalFeedback() {
        try {
            const raw = localStorage.getItem("tsc_student_feedback") || "[]";
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (_err) {
            return [];
        }
    }

    /** @param {FeedbackItem[]} items */
    function writeLocalFeedback(items) {
        try {
            localStorage.setItem("tsc_student_feedback", JSON.stringify(items));
        } catch (_err) {
            // Ignore storage errors
        }
    }

    /** @returns {Promise<FeedbackItem[]>} */
    async function loadAllFeedback() {
        const localItems = readLocalFeedback();
        /** @type {any} */
        const winObj = window;
        const sb = winObj.supabaseClient || winObj.db;

        /** @type {FeedbackItem[]} */
        let remoteItems = [];
        if (sb && typeof sb.from === "function") {
            try {
                const res = await sb
                    .from("student_feedback")
                    .select("*")
                    .order("submitted_at", { ascending: false })
                    .limit(100);
                if (res && Array.isArray(res.data)) {
                    remoteItems = res.data;
                }
            } catch (_dbErr) {
                // Fall back to localStorage entries
            }
        }

        const seen = new Set();
        /** @type {FeedbackItem[]} */
        const merged = [];
        [...remoteItems, ...localItems].forEach((entry) => {
            const key = `${entry.submitted_at || ""}|${entry.student_name || ""}|${entry.message || ""}`;
            if (!seen.has(key)) {
                seen.add(key);
                merged.push(entry);
            }
        });
        return merged;
    }

    async function renderFeedback() {
        const selectedTopic =
            filterEl instanceof HTMLSelectElement ? filterEl.value : "all";
        const items = await loadAllFeedback();
        const filtered =
            selectedTopic === "all"
                ? items
                : items.filter((item) => (item.category || "") === selectedTopic);

        listEl.innerHTML = "";
        if (filtered.length === 0) {
            const emptyP = document.createElement("p");
            emptyP.className = "tsc-admin-fb-empty";
            emptyP.textContent = "No student feedback entries found for this filter yet.";
            listEl.appendChild(emptyP);
            return;
        }

        filtered.forEach((item) => {
            const card = document.createElement("article");
            card.className = "tsc-admin-fb-item";

            const meta = document.createElement("div");
            meta.className = "tsc-admin-fb-meta";

            const tags = document.createElement("div");
            tags.className = "tsc-admin-fb-tags";

            const nameStrong = document.createElement("strong");
            nameStrong.style.color = "#0a192f";
            nameStrong.textContent = item.student_name || "Student";

            const classSpan = document.createElement("span");
            classSpan.textContent = item.student_class ? `(${item.student_class})` : "";

            const catBadge = document.createElement("span");
            catBadge.className = "tsc-admin-fb-badge";
            catBadge.textContent = item.category || "General Feedback";

            const starsSpan = document.createElement("span");
            starsSpan.className = "tsc-admin-fb-stars";
            const r = Math.min(5, Math.max(1, Number(item.rating) || 5));
            starsSpan.textContent = "★".repeat(r) + "☆".repeat(5 - r);

            tags.append(nameStrong, classSpan, catBadge, starsSpan);

            const dateSpan = document.createElement("span");
            if (item.submitted_at) {
                const d = new Date(item.submitted_at);
                dateSpan.textContent = Number.isNaN(d.getTime())
                    ? item.submitted_at
                    : d.toLocaleDateString("en-PK", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric"
                    });
            }

            meta.append(tags, dateSpan);

            const msgP = document.createElement("p");
            msgP.className = "tsc-admin-fb-msg";
            msgP.textContent = item.message || "";

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.className = "tsc-admin-fb-del";
            delBtn.textContent = "Remove";
            delBtn.addEventListener("click", async function() {
                const updatedLocal = readLocalFeedback().filter(
                    (entry) => !(entry.submitted_at === item.submitted_at && entry.message === item.message)
                );
                writeLocalFeedback(updatedLocal);

                /** @type {any} */
                const winObj = window;
                const sb = winObj.supabaseClient || winObj.db;
                if (sb && typeof sb.from === "function" && item.id !== undefined) {
                    try {
                        await sb.from("student_feedback").delete().eq("id", item.id);
                    } catch (_delErr) {
                        // Ignore remote delete error if offline
                    }
                }
                renderFeedback();
            });

            card.append(meta, msgP, delBtn);
            listEl.appendChild(card);
        });
    }

    if (filterEl) {
        filterEl.addEventListener("change", renderFeedback);
    }
    if (refreshBtn) {
        refreshBtn.addEventListener("click", renderFeedback);
    }

    renderFeedback();
});