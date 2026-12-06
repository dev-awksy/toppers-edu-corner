// @ts-nocheck
(function () {
    const LOCAL_FEEDBACK_KEY = "tsc_feedback_v1";
    const DELETED_FEEDBACK_KEY = "tsc_deleted_feedback_ids_v1";
    const DELETED_DOCS_KEY = "tsc_deleted_doc_ids_v1";

    const SHELF_CATEGORIES = [
        { value: "Notes", label: "Study Notes (Matric / FSc / Course)" },
        { value: "Academic Books", label: "Bookshelf: Academic Books" },
        { value: "Computer Course Books", label: "Bookshelf: Tech & Course Books" },
        { value: "Comics", label: "Bookshelf: Comics" },
        { value: "Motivational", label: "Bookshelf: Motivational" },
        { value: "Novels", label: "Bookshelf: Novels" }
    ];

    const docsById = new Map();
    const docsByTitle = new Map();
    const recordsByTable = new Map();
    const pendingOverrides = new Map();
    let lastInteractedDocId = null;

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

    function setJsonList(key, list) {
        try {
            localStorage.setItem(key, JSON.stringify(list));
        } catch (_e) {}
    }

    function makeFeedbackSignature(name, message) {
        return `${String(name || "").trim().toLowerCase()}|${String(message || "").trim().toLowerCase()}`;
    }

    function isFeedbackPublished(id, name, message) {
        const list = getJsonList(LOCAL_FEEDBACK_KEY);
        const sig = makeFeedbackSignature(name, message);
        return list.some(
            (item) =>
                (id && String(item.id) === String(id)) ||
                makeFeedbackSignature(item.name, item.message) === sig
        );
    }

    function isFeedbackDeleted(id, name, message) {
        const deleted = new Set(getJsonList(DELETED_FEEDBACK_KEY).map(String));
        const sig = makeFeedbackSignature(name, message);
        return (id && deleted.has(String(id))) || deleted.has(sig);
    }

    function resolvePublicUrl(rawPath) {
        if (!rawPath) return "";
        if (/^https?:\/\//i.test(rawPath) || rawPath.startsWith("data:")) return rawPath;
        const client = getClient();
        const bucket = window.TSC_PDF_BUCKET || "study-materials";
        const clean = rawPath.startsWith(bucket + "/") ? rawPath.slice(bucket.length + 1) : rawPath;
        if (client && client.storage) {
            const { data } = client.storage.from(bucket).getPublicUrl(clean);
            return data?.publicUrl || "";
        }
        return rawPath;
    }

    function inferShelfCategory(row) {
        if (row.book_genre && String(row.book_genre).trim()) {
            return String(row.book_genre).trim();
        }
        const sec = String(row.section || "").toLowerCase();
        const rType = String(row.resource_type || "").toLowerCase();
        const text = `${sec} ${rType} ${row.title || ""} ${row.subject || ""}`.toLowerCase();
        if (/comic|manga/.test(text)) return "Comics";
        if (/motivat|self[- ]?help|habits|mindset/.test(text)) return "Motivational";
        if (/novel|fiction/.test(text)) return "Novels";
        if (rType === "book" || sec === "books") {
            return sec === "computer-course" ? "Computer Course Books" : "Academic Books";
        }
        return "Notes";
    }

    function cacheTableRows(tableName, rows) {
        if (!Array.isArray(rows)) return;
        if (!recordsByTable.has(tableName)) {
            recordsByTable.set(tableName, new Map());
        }
        const tableMap = recordsByTable.get(tableName);

        rows.forEach((row) => {
            if (!row || typeof row !== "object") return;
            if (row.id !== undefined && row.id !== null) {
                tableMap.set(String(row.id), row);
            }
            if (tableName === "documents") {
                if (row.id !== undefined && row.id !== null) {
                    docsById.set(String(row.id), row);
                }
                if (row.title) {
                    docsByTitle.set(String(row.title).trim().toLowerCase(), row);
                }
            }
        });
        scheduleEnhancement();
    }

    function findRecordForCard(card, excludeTables) {
        const excluded = new Set(excludeTables || []);
        const rawId =
            card.getAttribute("data-id") ||
            card.getAttribute("data-doc-id") ||
            card.id?.replace(/^(doc|row|item|feedback|inquiry|order)-/, "");

        if (rawId) {
            for (const [tableName, tableMap] of recordsByTable.entries()) {
                if (excluded.has(tableName)) continue;
                if (tableMap.has(String(rawId))) {
                    return { tableName, row: tableMap.get(String(rawId)) };
                }
            }
        }

        const actionNodes = card.querySelectorAll("[data-id], [onclick]");
        for (const node of actionNodes) {
            const dId = node.getAttribute("data-id");
            if (dId) {
                for (const [tableName, tableMap] of recordsByTable.entries()) {
                    if (excluded.has(tableName)) continue;
                    if (tableMap.has(String(dId))) {
                        return { tableName, row: tableMap.get(String(dId)) };
                    }
                }
            }
            const onclickStr = node.getAttribute("onclick") || "";
            const match = onclickStr.match(/['"]([0-9a-f-]{6,36}|\d+)['"]/i);
            if (match) {
                const extractedId = String(match[1]);
                for (const [tableName, tableMap] of recordsByTable.entries()) {
                    if (excluded.has(tableName)) continue;
                    if (tableMap.has(extractedId)) {
                        return { tableName, row: tableMap.get(extractedId) };
                    }
                }
            }
        }

        const cardText = (card.textContent || "").trim().toLowerCase();
        if (cardText) {
            for (const [tableName, tableMap] of recordsByTable.entries()) {
                if (excluded.has(tableName)) continue;
                for (const row of tableMap.values()) {
                    const candidates = [
                        row.title,
                        row.message,
                        row.feedback,
                        row.comment,
                        row.suggestion,
                        row.content,
                        row.text
                    ]
                        .filter((v) => typeof v === "string" && v.trim().length >= 3)
                        .map((v) => v.trim().toLowerCase());

                    if (candidates.some((c) => cardText.includes(c))) {
                        return { tableName, row };
                    }
                }
            }
        }

        return null;
    }

    function extractFeedbackDetailsFromCard(card, matched) {
        const row = matched?.row || null;
        const nameEl = card.querySelector("strong, h4, h3, .student-name, .user-name");
        const paragraphs = Array.from(card.querySelectorAll("p, .feedback-text, .feedback-message, .comment-text"));
        const badges = Array.from(card.querySelectorAll("span, .badge, .pill, .tag"))
            .map((s) => s.textContent.trim())
            .filter((t) => t && !t.includes("★") && !/\d{1,2}\/\d{1,2}\/\d{2,4}/.test(t) && t !== nameEl?.textContent?.trim());

        const starsMatch = (card.textContent || "").match(/★+/);
        const ratingCount = row?.rating ? Number(row.rating) : starsMatch ? Math.min(5, starsMatch[0].length) : 5;

        const extractedName = (
            row?.name ||
            row?.student_name ||
            row?.author ||
            nameEl?.textContent ||
            "Student"
        ).trim();

        const extractedMessage = (
            row?.message ||
            row?.feedback ||
            row?.comment ||
            row?.suggestion ||
            row?.content ||
            paragraphs[paragraphs.length - 1]?.textContent ||
            ""
        ).trim();

        const extractedRole = (
            row?.role ||
            [row?.class_level || row?.grade, row?.topic || row?.category].filter(Boolean).join(" • ") ||
            badges.slice(0, 2).join(" • ") ||
            "Student • Toppers Study Corner"
        ).trim();

        return {
            id: row?.id !== undefined && row?.id !== null ? String(row.id) : "",
            tableName: matched?.tableName || "",
            rawRow: row,
            name: extractedName,
            role: extractedRole,
            rating: ratingCount,
            message: extractedMessage
        };
    }

    // Attach ONE "Upload to Site" and "Delete" bar per user feedback card
    function enhanceUserFeedbackSection() {
        const headings = Array.from(document.querySelectorAll("h1, h2, h3, h4"));
        const fbHeading = headings.find((h) =>
            /student feedback|topic requests/i.test(h.textContent || "")
        );
        if (!fbHeading) return;

        const section = fbHeading.closest("section, .card, .admin-card, div[class*='card'], div[class*='section']") || fbHeading.parentElement?.parentElement;
        if (!section) return;

        const candidates = Array.from(section.querySelectorAll("div, article, li")).filter((el) => {
            if (el === section) return false;
            if (el.closest("[data-tsc-fb-enhanced='1']") || el.querySelector("[data-tsc-fb-enhanced='1']")) return false;
            if (el.closest(".tsc-fb-card-actions")) return false;

            // Must contain both a <p> message body AND stars or timestamp
            const hasParagraph = el.querySelector("p") !== null;
            if (!hasParagraph) return false;

            const txt = (el.textContent || "").trim();
            const hasStarOrDate = /★/.test(txt) || /\d{1,2}\/\d{1,2}\/\d{2,4}/.test(txt);
            if (!hasStarOrDate) return false;

            // Must not be a wrapper holding multiple feedback cards
            const childWithParaAndStar = Array.from(el.querySelectorAll("div, article, li")).find((child) => {
                const cTxt = (child.textContent || "").trim();
                return child.querySelector("p") !== null && (/★/.test(cTxt) || /\d{1,2}\/\d{1,2}\/\d{2,4}/.test(cTxt));
            });
            return !childWithParaAndStar;
        });

        candidates.forEach((card) => {
            if (card.closest("[data-tsc-fb-enhanced='1']") || card.querySelector(".tsc-fb-card-actions")) return;
            card.setAttribute("data-tsc-fb-enhanced", "1");

            const matched = findRecordForCard(card, ["documents", "book_orders"]);
            const info = extractFeedbackDetailsFromCard(card, matched);

            if (isFeedbackDeleted(info.id, info.name, info.message)) {
                card.style.display = "none";
                return;
            }

            const alreadyUploaded = isFeedbackPublished(info.id, info.name, info.message);

            const actionBar = document.createElement("div");
            actionBar.className = "tsc-fb-card-actions";
            actionBar.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid rgba(15,23,42,0.08);";

            const uploadBtn = document.createElement("button");
            uploadBtn.type = "button";
            uploadBtn.textContent = alreadyUploaded ? "Uploaded to Site ✓" : "Upload to Site";
            uploadBtn.style.cssText = alreadyUploaded
                ? "padding:6px 13px;border-radius:8px;border:1.5px solid #059669;background:#ecfdf5;color:#065f46;font-size:0.78rem;font-weight:800;cursor:pointer;"
                : "padding:6px 13px;border-radius:8px;border:none;background:linear-gradient(135deg,#065f46,#059669);color:#ffffff;font-size:0.78rem;font-weight:800;cursor:pointer;box-shadow:0 3px 10px rgba(5,150,105,0.24);";

            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.textContent = "Delete";
            deleteBtn.style.cssText = "padding:6px 13px;border-radius:8px;border:none;background:#dc2626;color:#ffffff;font-size:0.78rem;font-weight:700;cursor:pointer;box-shadow:0 3px 10px rgba(220,38,38,0.22);";

            uploadBtn.addEventListener("click", async function (ev) {
                ev.preventDefault();
                ev.stopPropagation();

                uploadBtn.disabled = true;
                uploadBtn.textContent = "Uploading...";

                const sig = makeFeedbackSignature(info.name, info.message);
                const deletedClean = getJsonList(DELETED_FEEDBACK_KEY).filter(
                    (x) => String(x) !== info.id && String(x) !== sig
                );
                setJsonList(DELETED_FEEDBACK_KEY, deletedClean);

                const existingLocal = getJsonList(LOCAL_FEEDBACK_KEY).filter(
                    (item) =>
                        !(info.id && String(item.id) === info.id) &&
                        makeFeedbackSignature(item.name, item.message) !== sig
                );

                const publishedEntry = {
                    id: info.id || "fb-" + Date.now(),
                    name: info.name,
                    role: info.role,
                    rating: info.rating,
                    message: info.message,
                    status: "approved",
                    created_at: new Date().toISOString()
                };
                existingLocal.unshift(publishedEntry);
                setJsonList(LOCAL_FEEDBACK_KEY, existingLocal);

                const client = getClient();
                if (client && info.id && info.tableName) {
                    try {
                        await client
                            .from(info.tableName)
                            .update({ status: "approved" })
                            .eq("id", info.id);
                    } catch (_e) {}
                }

                uploadBtn.disabled = false;
                uploadBtn.textContent = "Uploaded to Site ✓";
                uploadBtn.style.background = "#ecfdf5";
                uploadBtn.style.color = "#065f46";
                uploadBtn.style.border = "1.5px solid #059669";
                uploadBtn.style.boxShadow = "none";
            });

            deleteBtn.addEventListener("click", async function (ev) {
                ev.preventDefault();
                ev.stopPropagation();

                if (!window.confirm(`Delete feedback from "${info.name}" permanently?`)) return;

                deleteBtn.disabled = true;
                deleteBtn.textContent = "Deleting...";

                const sig = makeFeedbackSignature(info.name, info.message);
                const delList = getJsonList(DELETED_FEEDBACK_KEY);
                if (info.id && !delList.includes(info.id)) delList.push(info.id);
                if (!delList.includes(sig)) delList.push(sig);
                setJsonList(DELETED_FEEDBACK_KEY, delList);

                const updatedLocal = getJsonList(LOCAL_FEEDBACK_KEY).filter(
                    (item) =>
                        !(info.id && String(item.id) === info.id) &&
                        makeFeedbackSignature(item.name, item.message) !== sig
                );
                setJsonList(LOCAL_FEEDBACK_KEY, updatedLocal);

                const client = getClient();
                if (client) {
                    if (info.id && info.tableName) {
                        await client.from(info.tableName).delete().eq("id", info.id).catch(() => {});
                        recordsByTable.get(info.tableName)?.delete(info.id);
                    } else {
                        for (const tbl of ["student_feedback", "feedback", "topic_requests", "reviews", "inquiries"]) {
                            if (info.id) {
                                await client.from(tbl).delete().eq("id", info.id).catch(() => {});
                            } else if (info.name && info.message) {
                                await client.from(tbl).delete().eq("name", info.name).eq("message", info.message).catch(() => {});
                            }
                        }
                    }
                }

                card.style.transition = "opacity 0.2s ease, transform 0.2s ease";
                card.style.opacity = "0";
                card.style.transform = "scale(0.98)";
                setTimeout(() => card.remove(), 200);
            });

            actionBar.appendChild(uploadBtn);
            actionBar.appendChild(deleteBtn);
            card.appendChild(actionBar);
        });
    }

    async function deleteRecordByTable(tableName, row, cardEl, triggerBtn) {
        const label = row?.title || row?.item_title || row?.customer_name || "this item";
        if (!window.confirm(`Delete "${label}" permanently?`)) return;

        if (triggerBtn) {
            triggerBtn.disabled = true;
            triggerBtn.textContent = "Deleting...";
        }

        const client = getClient();
        const bucket = window.TSC_PDF_BUCKET || "study-materials";

        try {
            if (client && row && row.id !== undefined && row.id !== null) {
                const { error } = await client.from(tableName).delete().eq("id", row.id);
                if (error) throw error;

                if (tableName === "documents" && client.storage) {
                    const filesToRemove = [];
                    if (row.file_path && !/^https?:\/\//i.test(row.file_path)) {
                        filesToRemove.push(row.file_path.replace(new RegExp("^" + bucket + "/"), ""));
                    }
                    if (row.cover_url && typeof row.cover_url === "string") {
                        const marker = `/object/public/${bucket}/`;
                        const idx = row.cover_url.indexOf(marker);
                        if (idx !== -1) {
                            filesToRemove.push(decodeURIComponent(row.cover_url.slice(idx + marker.length)));
                        } else if (!/^https?:\/\//i.test(row.cover_url) && !row.cover_url.startsWith("data:")) {
                            filesToRemove.push(row.cover_url.replace(new RegExp("^" + bucket + "/"), ""));
                        }
                    }
                    if (filesToRemove.length > 0) {
                        await client.storage.from(bucket).remove(filesToRemove).catch(() => {});
                    }
                }

                const strId = String(row.id);
                recordsByTable.get(tableName)?.delete(strId);
                if (tableName === "documents") {
                    docsById.delete(strId);
                    const delDocs = getJsonList(DELETED_DOCS_KEY);
                    if (!delDocs.includes(strId)) {
                        delDocs.push(strId);
                        setJsonList(DELETED_DOCS_KEY, delDocs);
                    }
                }
            }

            if (cardEl) {
                cardEl.style.transition = "opacity 0.2s ease, transform 0.2s ease";
                cardEl.style.opacity = "0";
                cardEl.style.transform = "scale(0.98)";
                setTimeout(() => cardEl.remove(), 200);
            }
        } catch (err) {
            alert("Could not delete: " + (err?.message || "Please try again."));
            if (triggerBtn) {
                triggerBtn.disabled = false;
                triggerBtn.textContent = "Delete";
            }
        }
    }

    function ensureLightboxModal() {
        let modal = document.getElementById("tscAdminCoverLightbox");
        if (modal) return modal;

        modal = document.createElement("div");
        modal.id = "tscAdminCoverLightbox";
        modal.style.cssText = "position:fixed;inset:0;z-index:10000;background:rgba(5,13,26,0.85);backdrop-filter:blur(5px);display:none;align-items:center;justify-content:center;padding:20px;";
        modal.innerHTML = `
            <div style="position:relative;max-width:440px;width:95%;background:#0a192f;border:1.5px solid rgba(230,199,110,0.5);border-radius:18px;padding:16px;text-align:center;box-shadow:0 24px 60px rgba(0,0,0,0.65);">
                <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;color:#fff;">
                    <strong id="tscLightboxTitle" style="font-size:0.95rem;text-align:left;">Cover Preview</strong>
                    <button type="button" id="tscCloseLightboxBtn" style="border:none;background:#ef4444;color:#fff;border-radius:8px;padding:5px 11px;font-weight:700;cursor:pointer;">Close</button>
                </div>
                <img id="tscLightboxImg" alt="Full cover preview" style="max-height:70vh;width:auto;max-width:100%;border-radius:12px;border:1px solid rgba(255,255,255,0.15);" />
            </div>
        `;
        document.body.appendChild(modal);

        const close = () => { modal.style.display = "none"; };
        modal.querySelector("#tscCloseLightboxBtn").addEventListener("click", close);
        modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
        return modal;
    }

    window.openAdminCoverZoom = function (imgUrl, titleText) {
        const modal = ensureLightboxModal();
        const img = modal.querySelector("#tscLightboxImg");
        const title = modal.querySelector("#tscLightboxTitle");
        if (img) img.src = imgUrl;
        if (title) title.textContent = titleText || "Cover Preview";
        modal.style.display = "flex";
    };

    async function uploadAdminReplacementCover(file, docId) {
        const client = getClient();
        const bucket = window.TSC_PDF_BUCKET || "study-materials";
        let finalUrl = "";

        if (client && client.storage) {
            try {
                const safeName = String(file.name || "cover.jpg").replace(/[^a-zA-Z0-9._-]/g, "_");
                const path = `covers/${Date.now()}-${safeName}`;
                const res = await client.storage.from(bucket).upload(path, file, { upsert: true });
                if (!res.error) {
                    finalUrl = resolvePublicUrl(path);
                }
            } catch (_e) {}
        }

        if (!finalUrl) {
            finalUrl = await new Promise((resolve) => {
                const r = new FileReader();
                r.onload = () => resolve(String(r.result || ""));
                r.onerror = () => resolve("");
                r.readAsDataURL(file);
            });
        }

        if (docId && finalUrl) {
            const existing = pendingOverrides.get(String(docId)) || {};
            existing.cover_url = finalUrl;
            pendingOverrides.set(String(docId), existing);
            lastInteractedDocId = String(docId);

            const cached = docsById.get(String(docId));
            if (cached) cached.cover_url = finalUrl;
        }
        return finalUrl;
    }

    function enhancePendingCards() {
        const buttons = Array.from(document.querySelectorAll("button"));
        const approveButtons = buttons.filter((b) => /\bapprove\b/i.test(b.textContent || ""));

        approveButtons.forEach((approveBtn) => {
            const card = approveBtn.closest(
                "article, .submission-card, .pending-card, .doc-card, .admin-card, .card, tr, div[style*='border']"
            );
            if (!card) return;

            const matched = findRecordForCard(card, ["book_orders"]);
            const doc = matched?.tableName === "documents" ? matched.row : null;
            const docId = doc && doc.id !== undefined ? String(doc.id) : "";

            const hasDelete = Array.from(card.querySelectorAll("button")).some((b) => /\bdelete\b/i.test(b.textContent || ""));
            if (!hasDelete && doc) {
                const delBtn = document.createElement("button");
                delBtn.type = "button";
                delBtn.textContent = "Delete";
                delBtn.style.cssText = "padding:7px 13px;border-radius:8px;border:none;background:#dc2626;color:#ffffff;font-size:0.8rem;font-weight:700;cursor:pointer;box-shadow:0 3px 10px rgba(220,38,38,0.22);";
                delBtn.addEventListener("click", (ev) => {
                    ev.preventDefault();
                    ev.stopPropagation();
                    deleteRecordByTable("documents", doc, card, delBtn);
                });
                (approveBtn.parentElement || card).appendChild(delBtn);
            }

            if (card.querySelector(".tsc-admin-meta-panel")) return;

            const docTitle = doc?.title || card.querySelector("h3, h4, strong")?.textContent?.trim() || "Submission";
            const currentGenre = doc ? inferShelfCategory(doc) : "Notes";
            const coverUrl = doc ? resolvePublicUrl(doc.cover_url) : "";
            const filePath = doc?.file_path || doc?.file_url || "";

            if (docId) {
                approveBtn.addEventListener("click", function () {
                    lastInteractedDocId = docId;
                }, true);
            }

            const panel = document.createElement("div");
            panel.className = "tsc-admin-meta-panel";
            panel.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin:12px 0;padding:12px 14px;border-radius:12px;background:#f8fafc;border:1.5px solid rgba(6,78,59,0.22);";

            const optionsHtml = SHELF_CATEGORIES.map(
                (c) => `<option value="${c.value}" ${c.value.toLowerCase() === currentGenre.toLowerCase() ? "selected" : ""}>${c.label}</option>`
            ).join("");

            const coverPreviewHtml = coverUrl
                ? `<div class="tsc-admin-cover-box" title="Click to enlarge cover" style="position:relative;width:68px;height:90px;border-radius:9px;overflow:hidden;border:1.5px solid rgba(197,155,39,0.65);cursor:zoom-in;flex-shrink:0;background:#0a192f;">
                       <img src="${coverUrl}" alt="Cover preview" style="width:100%;height:100%;object-fit:cover;display:block;" />
                       <span style="position:absolute;bottom:0;left:0;right:0;background:rgba(5,13,26,0.78);color:#e6c76e;font-size:0.62rem;font-weight:800;text-align:center;padding:2px 0;">ZOOM</span>
                   </div>`
                : `<div class="tsc-admin-cover-box" style="width:68px;height:90px;border-radius:9px;border:1.5px dashed rgba(15,23,42,0.25);background:linear-gradient(145deg,#071326,#0d213d);color:#cbd5e1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:6px;font-size:0.66rem;font-weight:700;flex-shrink:0;">
                       <span>No Cover</span>
                       <span style="color:#e6c76e;font-size:0.6rem;margin-top:2px;">Optional</span>
                   </div>`;

            panel.innerHTML = `
                ${coverPreviewHtml}
                <div style="flex:1;min-width:210px;display:grid;gap:7px;">
                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
                        <span class="tsc-shelf-pill" style="display:inline-block;font-size:0.72rem;font-weight:800;text-transform:uppercase;letter-spacing:0.06em;color:#064e3b;background:rgba(5,150,105,0.12);border:1px solid rgba(5,150,105,0.28);padding:3px 10px;border-radius:999px;">
                            Shelf: ${currentGenre}
                        </span>
                        ${coverUrl ? `<span style="font-size:0.72rem;font-weight:700;color:#b45309;background:#fef3c7;padding:3px 9px;border-radius:999px;">Cover Attached</span>` : ""}
                    </div>

                    <label style="display:grid;gap:4px;font-size:0.78rem;font-weight:800;color:#0a192f;">
                        Assign / Verify Bookshelf Before Approval:
                        <select class="tsc-admin-genre-select" style="padding:7px 10px;border-radius:9px;border:1.5px solid rgba(15,23,42,0.18);background:#ffffff;color:#0a192f;font-size:0.84rem;font-weight:700;">
                            ${optionsHtml}
                        </select>
                    </label>

                    <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:2px;">
                        <label style="display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:8px;background:#ffffff;border:1px solid rgba(15,23,42,0.18);font-size:0.75rem;font-weight:700;color:#0a192f;cursor:pointer;">
                            <span>${coverUrl ? "Replace Cover" : "+ Attach Cover"}</span>
                            <input type="file" accept="image/*" class="tsc-admin-cover-upload" hidden />
                        </label>
                        ${filePath ? `<button type="button" class="tsc-admin-preview-pdf-btn" style="padding:5px 11px;border-radius:8px;border:none;background:#0a192f;color:#e6c76e;font-size:0.75rem;font-weight:700;cursor:pointer;">Inspect PDF</button>` : ""}
                    </div>
                </div>
            `;

            const actionRow = approveBtn.parentElement;
            if (actionRow && actionRow.parentElement && card.contains(actionRow.parentElement) && actionRow !== card) {
                actionRow.parentElement.insertBefore(panel, actionRow);
            } else {
                card.insertBefore(panel, approveBtn);
            }

            const coverBox = panel.querySelector(".tsc-admin-cover-box");
            if (coverUrl && coverBox) {
                coverBox.addEventListener("click", () => window.openAdminCoverZoom(coverUrl, docTitle));
            }

            const genreSelect = panel.querySelector(".tsc-admin-genre-select");
            const shelfPill = panel.querySelector(".tsc-shelf-pill");
            genreSelect?.addEventListener("change", function () {
                const chosen = genreSelect.value;
                if (shelfPill) shelfPill.textContent = `Shelf: ${chosen}`;
                if (docId) {
                    const existing = pendingOverrides.get(docId) || {};
                    existing.book_genre = chosen;
                    if (chosen !== "Notes") {
                        existing.resource_type = "Book";
                        existing.section = chosen === "Computer Course Books" ? "computer-course" : "books";
                    } else {
                        existing.resource_type = "Notes";
                    }
                    pendingOverrides.set(docId, existing);
                    lastInteractedDocId = docId;
                }
            });

            const coverInput = panel.querySelector(".tsc-admin-cover-upload");
            coverInput?.addEventListener("change", async function () {
                const file = coverInput.files?.[0];
                if (!file) return;
                const newUrl = await uploadAdminReplacementCover(file, docId);
                if (newUrl && coverBox) {
                    coverBox.style.cursor = "zoom-in";
                    coverBox.style.border = "1.5px solid rgba(197,155,39,0.65)";
                    coverBox.innerHTML = `
                        <img src="${newUrl}" alt="Cover preview" style="width:100%;height:100%;object-fit:cover;display:block;" />
                        <span style="position:absolute;bottom:0;left:0;right:0;background:rgba(5,13,26,0.78);color:#e6c76e;font-size:0.62rem;font-weight:800;text-align:center;padding:2px 0;">ZOOM</span>
                    `;
                    coverBox.onclick = () => window.openAdminCoverZoom(newUrl, docTitle);
                }
            });

            const pdfBtn = panel.querySelector(".tsc-admin-preview-pdf-btn");
            pdfBtn?.addEventListener("click", function () {
                if (typeof window.openPdfInSite === "function") {
                    window.openPdfInSite(filePath, docTitle);
                } else {
                    const url = resolvePublicUrl(filePath);
                    if (url) window.open(url, "_blank", "noopener");
                }
            });
        });
    }

    function attachDeleteToUploadsAndOrders() {
        const candidateCards = Array.from(document.querySelectorAll("article, .approved-card, .doc-card, .order-card, .admin-card, .card, tbody tr"));
        candidateCards.forEach((card) => {
            if (card.closest("[data-tsc-fb-enhanced='1']")) return;
            const hasDelete = Array.from(card.querySelectorAll("button")).some((b) => /\bdelete\b/i.test(b.textContent || ""));
            if (hasDelete) return;

            const matched = findRecordForCard(card, []);
            if (!matched || !matched.row) return;
            if (matched.tableName !== "documents" && matched.tableName !== "book_orders") return;

            const delBtn = document.createElement("button");
            delBtn.type = "button";
            delBtn.textContent = "Delete";
            delBtn.style.cssText = "padding:7px 13px;border-radius:8px;border:none;background:#dc2626;color:#ffffff;font-size:0.8rem;font-weight:700;cursor:pointer;";
            delBtn.addEventListener("click", (ev) => {
                ev.preventDefault();
                ev.stopPropagation();
                deleteRecordByTable(matched.tableName, matched.row, card, delBtn);
            });

            const existingBtnRow = card.querySelector("button")?.parentElement;
            if (existingBtnRow && card.contains(existingBtnRow) && existingBtnRow !== card) {
                existingBtnRow.appendChild(delBtn);
            } else {
                const footer = document.createElement("div");
                footer.style.cssText = "display:flex;justify-content:flex-end;gap:8px;margin-top:10px;";
                footer.appendChild(delBtn);
                card.appendChild(footer);
            }
        });
    }

    let enhanceTimers = [];
    function scheduleEnhancement() {
        enhanceTimers.forEach((t) => clearTimeout(t));
        enhanceTimers = [
            setTimeout(() => { enhancePendingCards(); enhanceUserFeedbackSection(); attachDeleteToUploadsAndOrders(); }, 60),
            setTimeout(() => { enhancePendingCards(); enhanceUserFeedbackSection(); attachDeleteToUploadsAndOrders(); }, 300),
            setTimeout(() => { enhancePendingCards(); enhanceUserFeedbackSection(); attachDeleteToUploadsAndOrders(); }, 850)
        ];
    }

    function patchSupabaseTables() {
        const client = getClient();
        if (!client || client.__tscAdminPatched) return Boolean(client);
        client.__tscAdminPatched = true;

        const origFrom = client.from.bind(client);
        client.from = function (table) {
            const builder = origFrom(table);
            if (!builder) return builder;

            let trackedUpdatePayload = null;
            let trackedEqId = null;

            function wrapChain(targetObj) {
                return new Proxy(targetObj, {
                    get(target, prop) {
                        if (prop === "update" && table === "documents") {
                            return function (values, options) {
                                trackedUpdatePayload = Object.assign({}, values);
                                const next = target.update(trackedUpdatePayload, options);
                                return wrapChain(next);
                            };
                        }
                        if (prop === "eq") {
                            return function (col, val) {
                                if (col === "id" && val !== undefined && val !== null) {
                                    trackedEqId = String(val);
                                }
                                const next = target.eq(col, val);
                                return wrapChain(next);
                            };
                        }
                        if (prop === "then") {
                            return function (onFulfilled, onRejected) {
                                const targetId = trackedEqId || lastInteractedDocId;
                                const override = table === "documents" && targetId ? pendingOverrides.get(String(targetId)) : null;

                                if (table === "documents" && trackedUpdatePayload && override) {
                                    const merged = Object.assign({}, trackedUpdatePayload, override);
                                    return target.update(merged).eq("id", targetId).then(async (res) => {
                                        if (res && res.error && /column|book_genre|cover_url/i.test(String(res.error.message || ""))) {
                                            const fallback = Object.assign({}, merged);
                                            delete fallback.book_genre;
                                            delete fallback.cover_url;
                                            const retryRes = await target.update(fallback).eq("id", targetId);
                                            return onFulfilled ? onFulfilled(retryRes) : retryRes;
                                        }
                                        pendingOverrides.delete(String(targetId));
                                        return onFulfilled ? onFulfilled(res) : res;
                                    }, onRejected);
                                }

                                return target.then((res) => {
                                    if (res && Array.isArray(res.data)) {
                                        cacheTableRows(table, res.data);
                                    }
                                    return onFulfilled ? onFulfilled(res) : res;
                                }, onRejected);
                            };
                        }

                        const origVal = target[prop];
                        if (typeof origVal === "function") {
                            return function (...args) {
                                const res = origVal.apply(target, args);
                                if (res && (typeof res === "object" || typeof res === "function")) {
                                    return wrapChain(res);
                                }
                                return res;
                            };
                        }
                        return origVal;
                    }
                });
            }

            return wrapChain(builder);
        };

        return true;
    }

    patchSupabaseTables();

    document.addEventListener("DOMContentLoaded", function () {
        patchSupabaseTables();
        scheduleEnhancement();

        const observer = new MutationObserver(function () {
            enhancePendingCards();
            enhanceUserFeedbackSection();
            attachDeleteToUploadsAndOrders();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    });
})();