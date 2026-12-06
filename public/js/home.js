// @ts-nocheck
function escapeJsString(str) {
    return String(str || "")
        .replace(/\\/g, "\\\\")
        .replace(/'/g, "\\'")
        .replace(/"/g, "&quot;");
}

document.addEventListener("DOMContentLoaded", async function() {
    const form = document.getElementById("quickSearchForm");
    const input = document.getElementById("quickSearchInput");
    if (form) {
        form.addEventListener("submit", function(e) {
            e.preventDefault();
            const q = input instanceof HTMLInputElement ? input.value.trim() : "";
            sessionStorage.setItem("quickSearch", q);

            const lower = q.toLowerCase();
            if (/\b(9th|10th|matric)\b/.test(lower)) {
                window.location.href = "matric.html";
            } else if (/\b(c\+\+|python|web|sql|cyber|office|course)\b/.test(lower)) {
                window.location.href = "courses.html";
            } else if (/\b(book|books|textbook)\b/.test(lower)) {
                window.location.href = "books.html";
            } else {
                window.location.href = "fsc.html";
            }
        });
    }

    const grid = document.getElementById("recentUploadsGrid");
    if (!grid || typeof db === "undefined") return;

    const { data, error } = await db
        .from("documents")
        .select("*")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(6);

    if (error) {
        grid.innerHTML =
            '<p style="color:#64748b;font-size:0.85rem;grid-column:1/-1;text-align:center;padding:20px;">Unable to load recent documents right now.</p>';
        return;
    }

    const docs = data || [];
    if (docs.length === 0) {
        grid.innerHTML =
            '<p style="color:#64748b;font-size:0.85rem;grid-column:1/-1;text-align:center;padding:20px;">No approved documents yet. Upload your first note from Admin!</p>';
        return;
    }

    grid.innerHTML = docs
        .map(
            (doc) => `
    <article class="doc-preview-card">
      <div>
        <div class="doc-sheet-mock">
          <span class="sheet-tag">${escapeHtml(doc.class_level || doc.section)}</span>
          <div class="sheet-lines">
            <span></span>
            <span></span>
            <span></span>
          </div>
        </div>
        <h4 class="doc-preview-title" title="${escapeHtml(doc.title)}">${escapeHtml(doc.title)}</h4>
        <p class="doc-preview-sub">${escapeHtml(doc.subject)} • ${escapeHtml(doc.board || "FBISE")}</p>
      </div>
      <div class="doc-preview-actions">
        <button type="button" class="mini-read-btn" onclick="openPdfInSite('${escapeJsString(doc.file_path)}', '${escapeJsString(doc.title)}')">Read</button>
        <button type="button" class="mini-dl-btn" onclick="downloadWatermarkedPdf('${escapeJsString(doc.file_path)}', '${escapeJsString(doc.title)}', this)">PDF ↓</button>
      </div>
    </article>
  `
        )
        .join("");
});