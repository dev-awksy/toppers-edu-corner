// @ts-nocheck
function isBookDocForCourses(doc) {
    const cat = String(doc.category || "").trim().toLowerCase();
    const rType = String(doc.resource_type || doc.material_type || doc.type || "").trim().toLowerCase();
    return (
        cat === "books" ||
        cat === "book" ||
        rType === "book" ||
        rType === "books"
    );
}

document.addEventListener("DOMContentLoaded", async function() {
    const container = document.getElementById("coursesGrid");
    if (!container || typeof db === "undefined") return;

    const { data } = await db
        .from("documents")
        .select("*")
        .eq("section", "computer-course")
        .eq("status", "approved")
        .order("created_at", { ascending: false });

    const courses = (data || []).filter((item) => !isBookDocForCourses(item));
    if (courses.length === 0) {
        container.innerHTML =
            '<div style="background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:40px;text-align:center;color:#64748b;">Course modules are being uploaded soon. Log into Admin to publish your first computer course handout!</div>';
        return;
    }

    container.className = "courses-grid";
    container.innerHTML = courses
        .map((item) => {
            const safePath = encodeURIComponent(item.file_path || "");
            const safeTitle = encodeURIComponent(item.title || "");
            const safeSubj = encodeURIComponent(item.subject || "");
            return `
    <article class="course-card">
      <div>
        <div><span class="course-tag">${escapeHtml(item.subject)}</span>${item.class_level ? `<span class="course-level">${escapeHtml(item.class_level)}</span>` : ""}</div>
        <h3 class="course-card-title">${escapeHtml(item.title)}</h3>
        ${item.description ? `<p class="course-card-desc">${escapeHtml(item.description)}</p>` : ""}
      </div>
      <div class="course-card-footer">
        <small style="color:#64748b;">By ${escapeHtml(item.contributor_name || "Admin")}</small>
        <div class="card-btn-group">
          <button type="button" class="bookmark-toggle-btn" data-path="${escapeHtml(item.file_path)}" onclick="toggleNoteBookmark(decodeURIComponent('${safePath}'), decodeURIComponent('${safeTitle}'), decodeURIComponent('${safeSubj}'))">☆ Save</button>
          <button type="button" class="course-btn" style="border:none;cursor:pointer;" onclick="openPdfInSite(decodeURIComponent('${safePath}'), decodeURIComponent('${safeTitle}'))">Read Handout</button>
          <button type="button" class="download-wm-btn" onclick="downloadWatermarkedPdf(decodeURIComponent('${safePath}'), decodeURIComponent('${safeTitle}'), this)">PDF ↓</button>
        </div>
      </div>
    </article>
  `;
        })
        .join("");

    if (typeof updateBookmarkButtons === "function") {
        updateBookmarkButtons();
    }
});