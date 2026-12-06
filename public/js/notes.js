let allNotes = [];
document.addEventListener("DOMContentLoaded", async function () {
  const searchInput = document.getElementById("searchInput");
  const sectionSelect = document.getElementById("sectionSelect");
  const classSelect = document.getElementById("classSelect");
  const saved = sessionStorage.getItem("quickSearch");
  if (saved) { searchInput.value = saved; sessionStorage.removeItem("quickSearch"); }

  searchInput.addEventListener("input", renderNotes);
  sectionSelect.addEventListener("change", renderNotes);
  classSelect.addEventListener("change", renderNotes);

  const { data } = await db.from("documents").select("*").in("section", ["matric", "fsc"]).eq("status", "approved").order("created_at", { ascending: false });
  allNotes = data || [];
  renderNotes();
});

function renderNotes() {
  const container = document.getElementById("notesGrid");
  const search = document.getElementById("searchInput").value.toLowerCase();
  const section = document.getElementById("sectionSelect").value;
  const classLevel = document.getElementById("classSelect").value;

  const filtered = allNotes.filter((doc) =>
    (section === "all" || doc.section === section) &&
    (classLevel === "all" || doc.class_level === classLevel) &&
    (doc.title.toLowerCase().includes(search) || doc.subject.toLowerCase().includes(search))
  );

  if (filtered.length === 0) {
    container.className = "empty-state";
    container.innerHTML = "No documents found matching your filter yet. Check back soon or upload your own notes!";
    return;
  }

  container.className = "notes-grid";
  container.innerHTML = filtered.map((doc) => `
    <article class="note-card">
      <div>
        <div class="note-badges">
          <span class="badge-section">${escapeHtml(doc.section)}</span>
          ${doc.class_level ? `<span class="badge-class">${escapeHtml(doc.class_level)}</span>` : ""}
          ${doc.board ? `<span class="badge-board">${escapeHtml(doc.board)}</span>` : ""}
        </div>
        <h3 class="note-card-title">${escapeHtml(doc.title)}</h3>
        <p class="note-card-meta">${escapeHtml(doc.subject)} • ${escapeHtml(doc.resource_type || "Notes")}</p>
        ${doc.description ? `<p class="note-card-desc">${escapeHtml(doc.description)}</p>` : ""}
      </div>
      <div class="note-card-footer">
        <span class="note-author">By ${escapeHtml(doc.contributor_name || "Admin")}</span>
        <a href="${getFilePublicUrl(doc.file_path)}" target="_blank" rel="noopener noreferrer" class="open-pdf-btn">Open PDF</a>
      </div>
    </article>
  `).join("");
}