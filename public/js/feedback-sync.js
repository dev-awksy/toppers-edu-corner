// @ts-nocheck
(function () {
    const LOCAL_FEEDBACK_KEY = "tsc_feedback_v1";
    const DELETED_FEEDBACK_KEY = "tsc_deleted_feedback_ids_v1";

    function getClient() {
        if (window.supabaseClient) return window.supabaseClient;
        if (typeof db !== "undefined" && db) return db;
        if (window.db) return window.db;
        return null;
    }

    function getJsonList(key) {
        try {
            const parsed = JSON.parse(localStorage.getItem(key) || "[]");
            return Array.isArray(parsed) ? parsed : [];
        } catch (_e) {
            return [];
        }
    }

    function makeFeedbackSignature(name, message) {
        return `${String(name || "").trim().toLowerCase()}|${String(message || "").trim().toLowerCase()}`;
    }

    function findOrCreateFeedbackHost() {
        let existing = document.querySelector(
            '#feedback, [id*="feedback" i], [class*="feedback" i], [id*="testimonial" i], [class*="testimonial" i]'
        );
        if (existing) {
            let listHost = existing.querySelector("#tscDynamicFeedbackGrid");
            if (!listHost) {
                listHost = document.createElement("div");
                listHost.id = "tscDynamicFeedbackGrid";
                listHost.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:18px;margin-top:18px;";
                existing.appendChild(listHost);
            }
            return listHost;
        }

        const section = document.createElement("section");
        section.id = "tscPublicFeedbackSection";
        section.style.cssText = "max-width:1180px;margin:44px auto 60px;padding:0 22px;";
        section.innerHTML = `
            <div style="background:#ffffff;border-radius:20px;border:1px solid rgba(15,23,42,0.10);border-top:4px solid #059669;padding:28px 26px;box-shadow:0 14px 34px rgba(10,25,47,0.06);">
                <div style="margin-bottom:18px;">
                    <span style="display:inline-block;font-size:0.74rem;font-weight:800;text-transform:uppercase;letter-spacing:0.09em;color:#064e3b;background:rgba(5,150,105,0.11);padding:4px 11px;border-radius:999px;">Student Voice • 2026-27</span>
                    <h2 style="margin:8px 0 4px;font-size:1.55rem;color:#0a192f;">Student Feedback</h2>
                    <p style="margin:0;color:#475569;font-size:0.92rem;">Verified feedback uploaded from Toppers Study Corner learners.</p>
                </div>
                <div id="tscDynamicFeedbackGrid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:18px;"></div>
            </div>
        `;

        const footer = document.querySelector("footer.site-footer, footer");
        if (footer && footer.parentElement) {
            footer.parentElement.insertBefore(section, footer);
        } else {
            document.body.appendChild(section);
        }
        return document.getElementById("tscDynamicFeedbackGrid");
    }

    async function renderPublicFeedback() {
        const grid = findOrCreateFeedbackHost();
        if (!grid) return;

        const deletedSet = new Set(getJsonList(DELETED_FEEDBACK_KEY).map(String));
        const merged = new Map();

        getJsonList(LOCAL_FEEDBACK_KEY).forEach((item) => {
            const sid = String(item.id || "");
            const sig = makeFeedbackSignature(item.name, item.message);
            if ((sid && deletedSet.has(sid)) || deletedSet.has(sig)) return;
            merged.set(sig, item);
        });

        const client = getClient();
        if (client) {
            try {
                const { data, error } = await client
                    .from("feedback")
                    .select("*")
                    .eq("status", "approved")
                    .order("created_at", { ascending: false });
                if (!error && Array.isArray(data)) {
                    data.forEach((row) => {
                        const sid = String(row.id || "");
                        const msg = row.message || "";
                        const nm = row.name || "Student";
                        const sig = makeFeedbackSignature(nm, msg);
                        if (!msg || (sid && deletedSet.has(sid)) || deletedSet.has(sig)) return;
                        merged.set(sig, {
                            id: row.id,
                            name: nm,
                            role: row.role || "Student",
                            rating: Number(row.rating) || 5,
                            message: msg
                        });
                    });
                }
            } catch (_e) {}
        }

        const list = Array.from(merged.values());
        if (list.length === 0) {
            grid.innerHTML = `<p style="margin:0;color:#64748b;font-size:0.9rem;">No featured feedback uploaded yet.</p>`;
            return;
        }

        grid.innerHTML = list.map((fb) => {
            const stars = "★".repeat(Math.min(5, Math.max(1, Number(fb.rating) || 5)));
            return `
                <article style="background:#f8fafc;border-radius:14px;border:1px solid rgba(15,23,42,0.09);border-left:4px solid #c59b27;padding:16px 18px;display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
                    <div>
                        <div style="color:#eab308;font-size:0.95rem;letter-spacing:1.5px;margin-bottom:6px;">${stars}</div>
                        <p style="margin:0;color:#1e293b;font-size:0.9rem;line-height:1.5;">"${fb.message}"</p>
                    </div>
                    <div style="padding-top:8px;border-top:1px solid rgba(15,23,42,0.08);">
                        <strong style="display:block;color:#0a192f;font-size:0.88rem;">${fb.name}</strong>
                        <span style="font-size:0.76rem;font-weight:700;color:#059669;">${fb.role || "Student"}</span>
                    </div>
                </article>
            `;
        }).join("");
    }

    document.addEventListener("DOMContentLoaded", renderPublicFeedback);
})();