// @ts-nocheck
document.addEventListener("DOMContentLoaded", function() {
    function showFeedbackPopup() {
        let backdrop = document.getElementById("tscFeedbackSuccessModal");
        if (!backdrop) {
            backdrop = document.createElement("div");
            backdrop.id = "tscFeedbackSuccessModal";
            backdrop.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(5,13,26,0.75);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;";
            backdrop.innerHTML = `
                <div style="width:min(420px,94vw);background:linear-gradient(155deg,#071326 0%,#0d213d 65%,#072922 100%);color:#ffffff;border:1.5px solid rgba(230,199,110,0.45);border-top:4px solid #10b981;border-radius:18px;padding:26px 24px;text-align:center;box-shadow:0 24px 54px rgba(2,6,23,0.6);">
                    <div style="width:50px;height:50px;margin:0 auto 14px;border-radius:999px;background:rgba(16,185,129,0.18);border:1px solid rgba(52,211,153,0.55);color:#6ee7b7;font-size:1.5rem;font-weight:800;display:flex;align-items:center;justify-content:center;">✓</div>
                    <h3 style="margin:0 0 8px;font-size:1.25rem;font-weight:800;color:#ffffff;">Feedback succesfully submitted</h3>
                    <p style="margin:0 0 20px;font-size:0.9rem;color:#cbd5e1;line-height:1.5;">JazakAllah! Thank you for sharing your feedback with Toppers Study Corner.</p>
                    <button type="button" id="tscFbModalCloseBtn" style="padding:10px 26px;border:none;border-radius:10px;background:linear-gradient(135deg,#065f46 0%,#059669 100%);color:#ffffff;font-size:0.92rem;font-weight:800;cursor:pointer;box-shadow:0 8px 20px rgba(5,150,105,0.35);">OK</button>
                </div>
            `;
            document.body.appendChild(backdrop);

            backdrop.querySelector("#tscFbModalCloseBtn").addEventListener("click", function() {
                backdrop.style.display = "none";
            });
            backdrop.addEventListener("click", function(ev) {
                if (ev.target === backdrop) backdrop.style.display = "none";
            });
        } else {
            backdrop.style.display = "flex";
        }
    }

    // 1. STUDENT FEEDBACK FORM (index.html)
    const form = document.getElementById("studentFeedbackForm");
    if (form instanceof HTMLFormElement) {
        form.addEventListener("submit", async function(e) {
            e.preventDefault();

            const nameEl = document.getElementById("fbStudentName");
            const classEl = document.getElementById("fbStudentClass");
            const catEl = document.getElementById("fbCategory");
            const ratingEl = document.getElementById("fbRating");
            const msgEl = document.getElementById("fbMessage");
            const statusEl = document.getElementById("fbStatusMsg");
            const submitBtn = form.querySelector('button[type="submit"]');

            const studentName = nameEl instanceof HTMLInputElement ? nameEl.value.trim() : "";
            const studentClass = classEl instanceof HTMLSelectElement ? classEl.value : "";
            const category = catEl instanceof HTMLSelectElement ? catEl.value : "";
            const rating = ratingEl instanceof HTMLSelectElement ? Number(ratingEl.value) || 5 : 5;
            const message = msgEl instanceof HTMLTextAreaElement ? msgEl.value.trim() : "";

            if (!studentName || !message) {
                if (statusEl) {
                    statusEl.style.color = "#fbbf24";
                    statusEl.textContent = "Please enter your name and feedback message.";
                }
                return;
            }

            if (submitBtn instanceof HTMLButtonElement) {
                submitBtn.disabled = true;
                submitBtn.textContent = "Sending...";
            }

            const entry = {
                id: "local-" + Date.now(),
                student_name: studentName,
                student_class: studentClass,
                category: category,
                rating: rating,
                message: message,
                submitted_at: new Date().toISOString()
            };

            try {
                const existing = JSON.parse(localStorage.getItem("tsc_student_feedback") || "[]");
                if (Array.isArray(existing)) {
                    existing.unshift(entry);
                    localStorage.setItem("tsc_student_feedback", JSON.stringify(existing.slice(0, 100)));
                }
            } catch (_err) { }

            const sb = window.supabaseClient || window.db || window.supabase;
            if (sb && typeof sb.from === "function") {
                try {
                    const { id, ...dbEntry } = entry;
                    await sb.from("student_feedback").insert([dbEntry]);
                } catch (dbErr) {
                    console.error("Supabase feedback insert error:", dbErr);
                }
            }

            form.reset();
            if (submitBtn instanceof HTMLButtonElement) {
                submitBtn.disabled = false;
                submitBtn.textContent = "Submit Feedback";
            }
            if (statusEl) {
                statusEl.style.color = "#34d399";
                statusEl.textContent = "Feedback succesfully submitted";
            }

            showFeedbackPopup();
        });
    }

    // 2. ADMIN FEEDBACK PANEL (admin.html)
    const listEl = document.getElementById("adminFeedbackList");
    const filterEl = document.getElementById("adminFbFilter");
    const refreshBtn = document.getElementById("adminFbRefreshBtn");

    if (listEl) {
        async function loadAdminFeedback() {
            listEl.innerHTML = '<p class="tsc-admin-fb-empty">Loading student feedback...</p>';

            let rows = [];
            const sb = window.supabaseClient || window.db || window.supabase;

            if (sb && typeof sb.from === "function") {
                try {
                    const { data, error } = await sb
                        .from("student_feedback")
                        .select("*")
                        .order("submitted_at", { ascending: false });
                    if (error) {
                        console.error("Supabase feedback fetch error:", error);
                    } else if (Array.isArray(data)) {
                        rows = data;
                    }
                } catch (err) {
                    console.error("Feedback load exception:", err);
                }
            }

            if (rows.length === 0) {
                try {
                    const local = JSON.parse(localStorage.getItem("tsc_student_feedback") || "[]");
                    if (Array.isArray(local)) rows = local;
                } catch (_e) { }
            }

            const selectedTopic = filterEl ? filterEl.value : "all";
            if (selectedTopic && selectedTopic !== "all" && selectedTopic !== "All Topics") {
                rows = rows.filter(r => (r.category || "").toLowerCase() === selectedTopic.toLowerCase());
            }

            if (rows.length === 0) {
                listEl.innerHTML = '<p class="tsc-admin-fb-empty">No student feedback entries found yet.</p>';
                return;
            }

            listEl.innerHTML = rows.map(item => {
                const stars = "★".repeat(Math.max(1, Math.min(5, Number(item.rating) || 5)));
                const dateStr = item.submitted_at ? new Date(item.submitted_at).toLocaleString() : "";
                return `
                    <div class="tsc-admin-fb-item">
                        <div class="tsc-admin-fb-meta">
                            <div class="tsc-admin-fb-tags">
                                <strong>${item.student_name || "Student"}</strong>
                                ${item.student_class ? `<span class="tsc-admin-fb-badge">${item.student_class}</span>` : ""}
                                ${item.category ? `<span class="tsc-admin-fb-badge">${item.category}</span>` : ""}
                                <span class="tsc-admin-fb-stars">${stars}</span>
                            </div>
                            <span>${dateStr}</span>
                        </div>
                        <p class="tsc-admin-fb-msg">${item.message || ""}</p>
                    </div>
                `;
            }).join("");
        }

        if (refreshBtn) refreshBtn.addEventListener("click", loadAdminFeedback);
        if (filterEl) filterEl.addEventListener("change", loadAdminFeedback);
        loadAdminFeedback();
    }
});