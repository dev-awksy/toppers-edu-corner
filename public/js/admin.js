// @ts-nocheck
let adminDocsCache = [];

function escapeJsArg(str) {
    return String(str || "")
        .replace(/\\/g, "\\\\")
        .replace(/'/g, "\\'")
        .replace(/"/g, "&quot;");
}

document.addEventListener("DOMContentLoaded", async function() {
    injectEditModal();

    if (typeof db === "undefined") return;

    const { data: { session } } = await db.auth.getSession();
    updateAuthUI(session);
    db.auth.onAuthStateChange((_event, newSession) => updateAuthUI(newSession));

    document.getElementById("adminLoginForm")?.addEventListener("submit", async function(e) {
        e.preventDefault();
        const errEl = document.getElementById("loginErrorText");
        if (errEl) errEl.classList.add("hidden");
        const { error } = await db.auth.signInWithPassword({
            email: document.getElementById("adminEmail")?.value || "",
            password: document.getElementById("adminPassword")?.value || ""
        });
        if (error && errEl) {
            errEl.textContent = error.message;
            errEl.classList.remove("hidden");
        }
    });

    document.getElementById("signOutBtn")?.addEventListener("click", () => db.auth.signOut());

    document.getElementById("tabDocsBtn")?.addEventListener("click", function() {
        this.classList.add("active");
        document.getElementById("tabMcqsBtn")?.classList.remove("active");
        document.getElementById("docsSection")?.classList.remove("hidden");
        document.getElementById("mcqsSection")?.classList.add("hidden");
    });

    document.getElementById("tabMcqsBtn")?.addEventListener("click", function() {
        this.classList.add("active");
        document.getElementById("tabDocsBtn")?.classList.remove("active");
        document.getElementById("mcqsSection")?.classList.remove("hidden");
        document.getElementById("docsSection")?.classList.add("hidden");
    });

    document.getElementById("refreshOrdersBtn")?.addEventListener("click", loadBookOrders);

    document.getElementById("adminDirectUploadForm")?.addEventListener("submit", async function(e) {
        e.preventDefault();
        const fileInput = document.getElementById("adminPdfFile");
        const file = fileInput && fileInput.files ? fileInput.files[0] : null;
        if (!file) return;

        const btn = document.getElementById("adminUploadBtn");
        if (btn) {
            btn.disabled = true;
            btn.textContent = "Publishing...";
        }

        try {
            const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
            const filePath = `approved/${Date.now()}-${cleanName}`;
            const bucket = window.TSC_PDF_BUCKET || "study-materials";
            const { error: upErr } = await db.storage.from(bucket).upload(filePath, file);
            if (upErr) throw upErr;

            let coverUrl = null;
            const coverInput = document.getElementById("adminCoverFile");
            const coverFile = coverInput && coverInput.files ? coverInput.files[0] : null;
            if (coverFile) {
                const cleanCover = coverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
                const coverPath = `covers/${Date.now()}-${cleanCover}`;
                const { error: covErr } = await db.storage.from(bucket).upload(coverPath, coverFile);
                if (!covErr) {
                    const { data: pubData } = db.storage.from(bucket).getPublicUrl(coverPath);
                    coverUrl = pubData?.publicUrl || coverPath;
                }
            }

            const selectedSection = document.getElementById("adminDocSection")?.value || "matric";
            const selectedClass = document.getElementById("adminDocClass")?.value || "9th";
            const selectedGenre = document.getElementById("adminDocGenre")?.value || "Notes";
            const isBook =
                selectedClass.toLowerCase() === "books" ||
                selectedSection.toLowerCase() === "books" ||
                selectedGenre !== "Notes";

            const { error: dbErr } = await db.from("documents").insert([
                {
                    section: selectedSection,
                    class_level: selectedClass,
                    board: document.getElementById("adminDocBoard")?.value || "FBISE",
                    resource_type: isBook ? "Book" : "Notes",
                    book_genre: selectedGenre,
                    cover_url: coverUrl,
                    subject: document.getElementById("adminDocSubject")?.value.trim() || "",
                    title: document.getElementById("adminDocTitle")?.value.trim() || "",
                    contributor_name: "Toppers Study Corner (Official)",
                    file_path: filePath,
                    status: "approved"
                }
            ]);
            if (dbErr) throw dbErr;
            e.target.reset();
            loadAdminDashboard();
        } catch (err) {
            alert(err.message);
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.textContent = "Upload & Publish";
            }
        }
    });

    document.getElementById("editDocForm")?.addEventListener("submit", async function(e) {
        e.preventDefault();
        const id = document.getElementById("editDocId")?.value;
        const saveBtn = document.getElementById("saveEditDocBtn");
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.textContent = "Saving...";
        }

        const editSection = document.getElementById("editDocSection")?.value || "matric";
        const editClass = document.getElementById("editDocClass")?.value || "9th";
        const editType = document.getElementById("editDocType")?.value || "Notes";
        const editGenre = document.getElementById("editDocGenre")?.value || "Notes";
        const finalType =
            editSection.toLowerCase() === "books" ||
                editClass.toLowerCase() === "books" ||
                editGenre !== "Notes"
                ? "Book"
                : editType;

        const payload = {
            title: document.getElementById("editDocTitle")?.value.trim() || "",
            description: document.getElementById("editDocDescription")?.value.trim() || "",
            subject: document.getElementById("editDocSubject")?.value.trim() || "",
            section: editSection,
            class_level: editClass,
            board: document.getElementById("editDocBoard")?.value || "FBISE",
            resource_type: finalType,
            book_genre: editGenre,
            contributor_name: document.getElementById("editDocContributor")?.value.trim() || "Admin"
        };

        try {
            const editCoverInput = document.getElementById("editDocCoverFile");
            const editCoverFile = editCoverInput && editCoverInput.files ? editCoverInput.files[0] : null;
            if (editCoverFile) {
                const bucket = window.TSC_PDF_BUCKET || "study-materials";
                const cleanCover = editCoverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
                const coverPath = `covers/${Date.now()}-${cleanCover}`;
                const { error: covErr } = await db.storage.from(bucket).upload(coverPath, editCoverFile);
                if (!covErr) {
                    const { data: pubData } = db.storage.from(bucket).getPublicUrl(coverPath);
                    payload.cover_url = pubData?.publicUrl || coverPath;
                }
            }

            const { error } = await db.from("documents").update(payload).eq("id", id);
            if (error) throw error;
            closeEditModal();
            loadAdminDashboard();
        } catch (err) {
            alert("Update failed: " + err.message);
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = "Save Changes";
            }
        }
    });

    document.getElementById("addMcqForm")?.addEventListener("submit", async function(e) {
        e.preventDefault();
        const { error } = await db.from("mcqs").insert([
            {
                section: document.getElementById("mcqSection")?.value || "matric",
                class_level: document.getElementById("mcqClass")?.value || "9th",
                board: "FBISE",
                subject: document.getElementById("mcqSubject")?.value.trim() || "",
                chapter: document.getElementById("mcqChapter")?.value.trim() || "",
                question: document.getElementById("mcqQuestion")?.value.trim() || "",
                option_a: document.getElementById("mcqOptA")?.value.trim() || "",
                option_b: document.getElementById("mcqOptB")?.value.trim() || "",
                option_c: document.getElementById("mcqOptC")?.value.trim() || "",
                option_d: document.getElementById("mcqOptD")?.value.trim() || "",
                correct_option: document.getElementById("mcqCorrect")?.value || "A",
                explanation: document.getElementById("mcqExplanation")?.value.trim() || ""
            }
        ]);
        if (error) {
            alert(error.message);
            return;
        }
        ["mcqQuestion", "mcqOptA", "mcqOptB", "mcqOptC", "mcqOptD", "mcqExplanation"].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.value = "";
        });
        loadAdminDashboard();
    });

    document.getElementById("bulkImportBtn")?.addEventListener("click", async function() {
        const input = document.getElementById("bulkJsonInput");
        const raw = input ? input.value.trim() : "";
        if (!raw) return;
        try {
            const parsed = JSON.parse(raw);
            if (!Array.isArray(parsed)) throw new Error("JSON must be an array [...] of MCQ objects.");
            const { error } = await db.from("mcqs").insert(parsed);
            if (error) throw error;
            if (input) input.value = "";
            loadAdminDashboard();
            alert(`Imported ${parsed.length} MCQs successfully!`);
        } catch (err) {
            alert("Bulk Import Error: " + err.message);
        }
    });
});

function injectEditModal() {
    if (document.getElementById("editDocModal")) return;
    const html = `
    <div id="editDocModal" class="edit-modal-backdrop hidden">
      <form id="editDocForm" class="edit-modal-card">
        <div class="edit-modal-header">
          <h3>Edit Document Details</h3>
          <button type="button" id="cancelEditDocBtn" class="edit-close-btn">✕</button>
        </div>
        <input type="hidden" id="editDocId" />
        <div>
          <label class="edit-label" for="editDocTitle">Document Title</label>
          <input type="text" id="editDocTitle" required class="admin-input" />
        </div>
        <div>
          <label class="edit-label" for="editDocDescription">Description</label>
          <textarea id="editDocDescription" rows="3" class="admin-input" placeholder="Short summary shown on the card..."></textarea>
        </div>
        <div class="edit-grid-2">
          <div>
            <label class="edit-label" for="editDocSubject">Subject / Course</label>
            <input type="text" id="editDocSubject" required class="admin-input" />
          </div>
          <div>
            <label class="edit-label" for="editDocContributor">Contributor / Author</label>
            <input type="text" id="editDocContributor" class="admin-input" />
          </div>
        </div>
        <div class="edit-grid-2">
          <div>
            <label class="edit-label" for="editDocSection">Section</label>
            <select id="editDocSection" class="admin-input">
              <option value="matric">matric</option>
              <option value="fsc">fsc</option>
              <option value="computer-course">computer-course</option>
              <option value="books">Books</option>
            </select>
          </div>
          <div>
            <label class="edit-label" for="editDocClass">Class / Level</label>
            <select id="editDocClass" class="admin-input">
              <option value="9th">9th</option>
              <option value="10th">10th</option>
              <option value="11th">11th</option>
              <option value="12th">12th</option>
              <option value="Beginner">Beginner</option>
              <option value="Books">Books</option>
              <option value="Intermediate">Intermediate</option>
            </select>
          </div>
        </div>
        <div class="edit-grid-2">
          <div>
            <label class="edit-label" for="editDocBoard">Board</label>
            <select id="editDocBoard" class="admin-input">
              <option value="FBISE">FBISE</option>
              <option value="Punjab Board">Punjab Board</option>
              <option value="Sindh Board">Sindh Board</option>
              <option value="KPK Board">KPK Board</option>
              <option value="General">General</option>
            </select>
          </div>
          <div>
            <label class="edit-label" for="editDocType">Material Type</label>
            <select id="editDocType" class="admin-input">
              <option value="Notes">Notes</option>
              <option value="Past Paper">Past Paper</option>
              <option value="Guess Paper">Guess Paper</option>
              <option value="Course Handout">Course Handout</option>
              <option value="Book">Book (Academic / Course Book)</option>
            </select>
          </div>
        </div>
        <div class="edit-grid-2">
          <div>
            <label class="edit-label" for="editDocGenre">Bookshelf Category</label>
            <select id="editDocGenre" class="admin-input">
              <option value="Notes">Study Notes</option>
              <option value="Academic Books">Academic Books</option>
              <option value="Computer Course Books">Computer Course Books</option>
              <option value="Comics">Comics</option>
              <option value="Motivational">Motivational</option>
              <option value="Novels">Novels</option>
            </select>
          </div>
          <div>
            <label class="edit-label" for="editDocCoverFile">Update Cover Photo (Optional)</label>
            <input type="file" id="editDocCoverFile" accept="image/*" class="admin-input" />
          </div>
        </div>
        <div class="edit-actions">
          <button type="button" id="cancelEditDocFooterBtn" class="edit-close-btn">Cancel</button>
          <button type="submit" id="saveEditDocBtn" class="btn-approve" style="padding:10px 18px;">Save Changes</button>
        </div>
      </form>
    </div>
  `;
    document.body.insertAdjacentHTML("beforeend", html);
    document.getElementById("cancelEditDocBtn")?.addEventListener("click", closeEditModal);
    document.getElementById("cancelEditDocFooterBtn")?.addEventListener("click", closeEditModal);
    document.getElementById("editDocModal")?.addEventListener("click", function(e) {
        if (e.target && e.target.id === "editDocModal") closeEditModal();
    });
}

function closeEditModal() {
    document.getElementById("editDocModal")?.classList.add("hidden");
}

window.openEditDocModal = function(id) {
    const doc = adminDocsCache.find((item) => String(item.id) === String(id));
    if (!doc) return;

    document.getElementById("editDocId").value = doc.id;
    document.getElementById("editDocTitle").value = doc.title || "";
    document.getElementById("editDocDescription").value = doc.description || "";
    document.getElementById("editDocSubject").value = doc.subject || "";
    document.getElementById("editDocContributor").value = doc.contributor_name || "";
    document.getElementById("editDocSection").value = doc.section || "matric";
    document.getElementById("editDocClass").value = doc.class_level || "9th";
    document.getElementById("editDocBoard").value = doc.board || "FBISE";
    document.getElementById("editDocType").value = doc.resource_type || "Notes";
    document.getElementById("editDocGenre").value = doc.book_genre || "Notes";

    document.getElementById("editDocModal")?.classList.remove("hidden");
};

function updateAuthUI(session) {
    const loginBox = document.getElementById("adminLoginForm");
    const dashboard = document.getElementById("adminDashboard");
    if (!session) {
        loginBox?.classList.remove("hidden");
        dashboard?.classList.add("hidden");
        return;
    }
    loginBox?.classList.add("hidden");
    dashboard?.classList.remove("hidden");
    const emailDisplay = document.getElementById("adminEmailDisplay");
    if (emailDisplay) emailDisplay.textContent = `Logged in as ${session.user.email}`;
    loadAdminDashboard();
}

async function loadBookOrders() {
    const listEl = document.getElementById("bookOrdersList");
    const headEl = document.getElementById("bookOrdersHeading");
    if (!listEl) return;

    let orders = [];
    try {
        const { data } = await db.from("book_orders").select("*").order("created_at", { ascending: false });
        if (Array.isArray(data)) orders = data;
    } catch (_e) { }

    if (orders.length === 0) {
        try {
            const local = JSON.parse(localStorage.getItem("tsc_book_orders_v1") || "[]");
            if (Array.isArray(local)) orders = local;
        } catch (_e) { }
    }

    if (headEl) headEl.textContent = `Book & Notes Orders (${orders.length})`;
    listEl.innerHTML = orders.length === 0
        ? '<p style="color:#64748b;">No book or notes orders received yet.</p>'
        : orders.map((ord) => `
            <div class="queue-item">
                <div>
                    <strong>${escapeHtml(ord.item_title)}</strong>
                    <span style="margin-left:8px;font-size:0.75rem;font-weight:800;padding:2px 8px;border-radius:999px;background:#fef3c7;color:#92400e;">${escapeHtml(ord.status || "Pending")}</span>
                    <p style="font-size:0.82rem;color:#334155;margin-top:4px;">
                        <strong>${escapeHtml(ord.customer_name)}</strong> • WhatsApp: <strong>${escapeHtml(ord.whatsapp_phone)}</strong> • City: ${escapeHtml(ord.city)} (${escapeHtml(ord.order_type || "Printed Hardcopy")})
                    </p>
                    <p style="font-size:0.8rem;color:#64748b;margin-top:2px;">Address: ${escapeHtml(ord.delivery_address)}</p>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    ${ord.id ? `
                        <button type="button" class="btn-approve" onclick="updateBookOrderStatus('${escapeJsArg(ord.id)}', 'Dispatched')">Mark Dispatched</button>
                        <button type="button" class="btn-dark" style="padding:8px 12px;font-size:0.8rem;" onclick="updateBookOrderStatus('${escapeJsArg(ord.id)}', 'Delivered')">Delivered</button>
                        <button type="button" class="btn-reject" onclick="deleteBookOrder('${escapeJsArg(ord.id)}')">Delete</button>
                    ` : ""}
                </div>
            </div>
        `).join("");
}

window.updateBookOrderStatus = async function(id, newStatus) {
    await db.from("book_orders").update({ status: newStatus }).eq("id", id);
    loadBookOrders();
};

window.deleteBookOrder = async function(id) {
    await db.from("book_orders").delete().eq("id", id);
    loadBookOrders();
};

async function loadAdminDashboard() {
    const { data: docs } = await db
        .from("documents")
        .select("*")
        .order("created_at", { ascending: false });
    adminDocsCache = docs || [];
    const pending = adminDocsCache.filter((d) => d.status === "pending");
    const approved = adminDocsCache.filter((d) => d.status === "approved");

    document.getElementById("pendingCountHeading").textContent = `Pending Student Submissions (${pending.length})`;
    document.getElementById("approvedCountHeading").textContent = `Published Documents (${approved.length})`;

    document.getElementById("pendingDocsList").innerHTML =
        pending.length === 0
            ? '<p style="color:#64748b;">No pending student uploads waiting for review.</p>'
            : pending
                .map(
                    (doc) => `
      <div class="queue-item">
        <div>
          <strong>${escapeHtml(doc.title)}</strong>
          <p style="font-size:0.8rem;color:#475569;">${escapeHtml(String(doc.section || "").toUpperCase())} • ${escapeHtml(doc.class_level)} • ${escapeHtml(doc.board)} • ${escapeHtml(doc.subject)} • ${escapeHtml(doc.book_genre || doc.resource_type || "Notes")} • By ${escapeHtml(doc.contributor_name)}</p>
          ${doc.description ? `<p style="font-size:0.8rem;color:#64748b;margin-top:2px;">${escapeHtml(doc.description)}</p>` : ""}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <a href="${getFilePublicUrl(doc.file_path)}" target="_blank" rel="noopener noreferrer" class="btn-dark" style="font-size:0.8rem;padding:8px 12px;">Inspect PDF</a>
          <button type="button" class="btn-edit" onclick="openEditDocModal('${escapeJsArg(doc.id)}')">Edit</button>
          <button type="button" class="btn-approve" onclick="approveDoc('${escapeJsArg(doc.id)}')">Approve &amp; Publish</button>
          <button type="button" class="btn-reject" onclick="deleteDoc('${escapeJsArg(doc.id)}', '${escapeJsArg(doc.file_path)}')">Reject</button>
        </div>
      </div>`
                )
                .join("");

    document.getElementById("approvedDocsList").innerHTML = approved
        .map(
            (doc) => `
    <div class="queue-item">
      <div>
        <strong>${escapeHtml(doc.title)}</strong> — ${escapeHtml(doc.subject)} (${escapeHtml(doc.book_genre || doc.section)})
        ${doc.description ? `<p style="font-size:0.8rem;color:#64748b;margin-top:2px;">${escapeHtml(doc.description)}</p>` : ""}
      </div>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn-edit" onclick="openEditDocModal('${escapeJsArg(doc.id)}')">Edit</button>
        <button type="button" class="btn-reject" onclick="deleteDoc('${escapeJsArg(doc.id)}', '${escapeJsArg(doc.file_path)}')">Delete</button>
      </div>
    </div>`
        )
        .join("");

    const { data: mcqData } = await db
        .from("mcqs")
        .select("*")
        .order("created_at", { ascending: false });
    const mcqs = mcqData || [];
    document.getElementById("mcqCountHeading").textContent = `Question Bank (${mcqs.length})`;
    document.getElementById("mcqBankList").innerHTML = mcqs
        .map(
            (q) => `
    <div class="queue-item">
      <div><small style="color:#047857;font-weight:700;">${escapeHtml(String(q.section || "").toUpperCase())} • ${escapeHtml(q.class_level)} • ${escapeHtml(q.subject)} • ${escapeHtml(q.chapter)}</small><p style="font-weight:700;">${escapeHtml(q.question)}</p></div>
      <button type="button" class="btn-reject" onclick="deleteMcq('${escapeJsArg(q.id)}')">Delete</button>
    </div>`
        )
        .join("");

    await loadBookOrders();
}

window.approveDoc = async function(id) {
    await db.from("documents").update({ status: "approved" }).eq("id", id);
    loadAdminDashboard();
};

window.deleteDoc = async function(id, filePath) {
    const bucket = window.TSC_PDF_BUCKET || "study-materials";
    const prefix = bucket + "/";
    const cleanPath = String(filePath || "").startsWith(prefix)
        ? String(filePath).slice(prefix.length)
        : String(filePath || "");

    if (cleanPath && !/^https?:\/\//i.test(cleanPath)) {
        await db.storage.from(bucket).remove([cleanPath]);
    }
    await db.from("documents").delete().eq("id", id);
    loadAdminDashboard();
};

window.deleteMcq = async function(id) {
    await db.from("mcqs").delete().eq("id", id);
    loadAdminDashboard();
};