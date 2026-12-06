// @ts-nocheck
let matricNotes = [];

document.addEventListener("DOMContentLoaded", async function() {
    const searchInput = document.getElementById("searchInput");
    const classSelect = document.getElementById("classSelect");
    const boardSelect = document.getElementById("boardSelect");

    const savedSearch = sessionStorage.getItem("quickSearch");
    if (savedSearch && searchInput instanceof HTMLInputElement) {
        searchInput.value = savedSearch;
        sessionStorage.removeItem("quickSearch");
    }

    if (searchInput) searchInput.addEventListener("input", renderMatric);
    if (classSelect) classSelect.addEventListener("change", renderMatric);
    if (boardSelect) boardSelect.addEventListener("change", renderMatric);

    if (typeof db === "undefined") return;

    const { data } = await db
        .from("documents")
        .select("*")
        .eq("section", "matric")
        .eq("status", "approved")
        .order("created_at", { ascending: false });

    matricNotes = (data || []).filter((doc) => !isBookDocForMatric(doc));
    renderMatric();
});

function isBookDocForMatric(doc) {
    const cat = String(doc.category || "").trim().toLowerCase();
    const rType = String(doc.resource_type || doc.material_type || doc.type || "").trim().toLowerCase();
    return (
        cat === "books" ||
        cat === "book" ||
        rType === "book" ||
        rType === "books"
    );
}

function renderMatric() {
    const container = document.getElementById("notesGrid");
    if (!container) return;

    const searchEl = document.getElementById("searchInput");
    const classEl = document.getElementById("classSelect");
    const boardEl = document.getElementById("boardSelect");

    const search = searchEl instanceof HTMLInputElement ? searchEl.value.toLowerCase().trim() : "";
    const classLevel = classEl instanceof HTMLSelectElement ? classEl.value : "all";
    const board = boardEl instanceof HTMLSelectElement ? boardEl.value : "all";

    const filtered = matricNotes.filter(
        (doc) =>
            (classLevel === "all" || doc.class_level === classLevel) &&
            (board === "all" || doc.board === board) &&
            (String(doc.title || "").toLowerCase().includes(search) ||
                String(doc.subject || "").toLowerCase().includes(search))
    );

    if (filtered.length === 0) {
        container.className = "empty-state";
        container.innerHTML =
            "No Matric (9th / 10th) documents found matching your filter yet. Upload your notes or check back soon!";
        return;
    }

    container.className = "notes-grid";
    container.innerHTML = filtered
        .map((doc) => {
            const safePath = encodeURIComponent(doc.file_path || "");
            const safeTitle = encodeURIComponent(doc.title || "");
            const safeSubj = encodeURIComponent(doc.subject || "");
            return `
      <article class="note-card">
        <div>
          <div class="note-badges">
            <span class="badge-section">Matric</span>
            ${doc.class_level ? `<span class="badge-class">${escapeHtml(doc.class_level)}</span>` : ""}
            ${doc.board ? `<span class="badge-board">${escapeHtml(doc.board)}</span>` : ""}
          </div>
          <h3 class="note-card-title">${escapeHtml(doc.title)}</h3>
          <p class="note-card-meta">${escapeHtml(doc.subject)} • ${escapeHtml(doc.resource_type || "Notes")}</p>
          ${doc.description ? `<p class="note-card-desc">${escapeHtml(doc.description)}</p>` : ""}
        </div>
        <div class="note-card-footer">
          <span class="note-author">By ${escapeHtml(doc.contributor_name || "Admin")}</span>
          <div class="card-btn-group">
            <button type="button" class="bookmark-toggle-btn" data-path="${escapeHtml(doc.file_path)}" onclick="toggleNoteBookmark(decodeURIComponent('${safePath}'), decodeURIComponent('${safeTitle}'), decodeURIComponent('${safeSubj}'))">☆ Save</button>
            <button type="button" class="open-pdf-btn" style="border:none;cursor:pointer;" onclick="openPdfInSite(decodeURIComponent('${safePath}'), decodeURIComponent('${safeTitle}'))">Read</button>
            <button type="button" class="download-wm-btn" onclick="downloadWatermarkedPdf(decodeURIComponent('${safePath}'), decodeURIComponent('${safeTitle}'), this)">Download PDF</button>
          </div>
        </div>
      </article>
    `;
        })
        .join("");

    if (typeof updateBookmarkButtons === "function") {
        updateBookmarkButtons();
    }
}