// @ts-nocheck
document.addEventListener("DOMContentLoaded", function () {
    const form = document.getElementById("contributeUploadForm");
    if (!form) return;

    const typeButtons = document.querySelectorAll(".tsc-type-chip");
    const resourceTypeInput = document.getElementById("contribResourceType");
    const genreWrap = document.getElementById("contribGenreWrap");
    const genreSelect = document.getElementById("contribBookGenre");
    const sectionSelect = document.getElementById("contribSection");
    const classSelect = document.getElementById("contribClass");
    const boardSelect = document.getElementById("contribBoard");
    const subjectInput = document.getElementById("contribSubject");
    const titleInput = document.getElementById("contribTitle");
    const descInput = document.getElementById("contribDescription");
    const authorInput = document.getElementById("contribAuthor");

    const pdfDropzone = document.getElementById("pdfDropzone");
    const pdfFileInput = document.getElementById("contribPdfFile");
    const pdfSelectedBox = document.getElementById("pdfSelectedBox");
    const pdfFileNameEl = document.getElementById("pdfFileName");
    const pdfFileSizeEl = document.getElementById("pdfFileSize");
    const removePdfBtn = document.getElementById("removePdfBtn");

    const coverFileInput = document.getElementById("contribCoverFile");
    const coverPreviewBox = document.getElementById("coverPreviewBox");
    const coverPreviewThumb = document.getElementById("coverPreviewThumb");
    const coverFileNameEl = document.getElementById("coverFileName");
    const removeCoverBtn = document.getElementById("removeCoverBtn");

    const submitBtn = document.getElementById("contribSubmitBtn");
    const statusBanner = document.getElementById("contribStatusBanner");
    const successModal = document.getElementById("contribSuccessModal");
    const closeSuccessModalBtn = document.getElementById("closeContribSuccessBtn");
    const uploadAnotherBtn = document.getElementById("uploadAnotherBtn");

    // Live Preview elements
    const prevCoverWrap = document.getElementById("livePreviewCover");
    const prevBadge = document.getElementById("livePreviewBadge");
    const prevTitle = document.getElementById("livePreviewTitle");
    const prevMeta = document.getElementById("livePreviewMeta");
    const prevDesc = document.getElementById("livePreviewDesc");
    const prevAuthor = document.getElementById("livePreviewAuthor");

    let selectedPdfFile = null;
    let selectedCoverFile = null;
    let coverDataUrl = "";

    function getClient() {
        if (window.supabaseClient) return window.supabaseClient;
        if (typeof db !== "undefined" && db) return db;
        if (window.db) return window.db;
        return null;
    }

    function formatBytes(bytes) {
        if (!bytes) return "0 KB";
        const mb = bytes / (1024 * 1024);
        return mb >= 1 ? mb.toFixed(2) + " MB" : Math.max(1, Math.round(bytes / 1024)) + " KB";
    }

    function updateLivePreview() {
        const rType = resourceTypeInput?.value || "Notes";
        const genre = genreSelect?.value || "Notes";
        const secLabel = sectionSelect?.options[sectionSelect.selectedIndex]?.text || "Matric";
        const clsVal = classSelect?.value || "9th";
        const subjVal = subjectInput?.value.trim() || "Physics";
        const titleVal = titleInput?.value.trim() || "Chapter 1: Physical Quantities & Measurement Notes";
        const descVal = descInput?.value.trim() || "Clean, exam-focused PDF notes with solved numericals and short questions.";
        const authorVal = authorInput?.value.trim() || "Student Contributor";

        const displayTag = rType === "Book" ? genre : `${rType} •${subjVal}`;
        if (prevBadge) prevBadge.textContent = displayTag;
        if (prevTitle) prevTitle.textContent = titleVal;
        if (prevMeta) prevMeta.textContent = `${secLabel} •${clsVal} • ${boardSelect?.value \vert{}\vert{} "FBISE"}`; if (prevDesc) prevDesc.textContent = descVal; if (prevAuthor) prevAuthor.textContent = `By ${authorVal}`;

        if (prevCoverWrap) {
            if (coverDataUrl) {
                prevCoverWrap.innerHTML = `<img src="${coverDataUrl}" alt="Cover preview" style="width:100%;height:100%;object-fit:cover;display:block;" />`;
            } else {
                prevCoverWrap.innerHTML = `
                    <div style="text-align:center;padding:14px;color:#f8fafc;">
                        <span style="display:inline-block;font-size:0.68rem;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#e6c76e;border:1px solid rgba(230,199,110,0.4);padding:2px 9px;border-radius:999px;margin-bottom:6px;">${rType === "Book" ? genre : rType}</span>
                        <div style="font-size:0.9rem;font-weight:800;line-height:1.3;">${titleVal.slice(0, 48)}</div>
                    </div>
                `;
            }
        }
    }

    // Material Type Chips
    typeButtons.forEach((btn) => {
        btn.addEventListener("click", function () {
            typeButtons.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
            const chosen = btn.getAttribute("data-type") || "Notes";
            if (resourceTypeInput) resourceTypeInput.value = chosen;

            if (chosen === "Book") {
                if (genreWrap) genreWrap.style.display = "grid";
                if (genreSelect && genreSelect.value === "Notes") {
                    genreSelect.value = "Academic Books";
                }
                if (sectionSelect) sectionSelect.value = "books";
                if (classSelect) classSelect.value = "Books";
            } else {
                if (genreWrap) genreWrap.style.display = "none";
                if (genreSelect) genreSelect.value = "Notes";
                if (sectionSelect && sectionSelect.value === "books") {
                    sectionSelect.value = "matric";
                }
            }
            updateLivePreview();
        });
    });

    // Quick Subject Chips
    document.querySelectorAll(".tsc-subj-chip").forEach((chip) => {
        chip.addEventListener("click", function () {
            if (subjectInput) {
                subjectInput.value = chip.textContent.trim();
                updateLivePreview();
            }
        });
    });

    [genreSelect, sectionSelect, classSelect, boardSelect, subjectInput, titleInput, descInput, authorInput].forEach((el) => {
        el?.addEventListener("input", updateLivePreview);
        el?.addEventListener("change", updateLivePreview);
    });

    // PDF File Selection & Drag-and-Drop
    function handlePdfSelection(file) {
        if (!file) return;
        if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
            showBanner("Please select a valid PDF (.pdf) file.", "error");
            return;
        }
        selectedPdfFile = file;
        if (pdfFileNameEl) pdfFileNameEl.textContent = file.name;
        if (pdfFileSizeEl) pdfFileSizeEl.textContent = formatBytes(file.size);
        if (pdfSelectedBox) pdfSelectedBox.style.display = "flex";
        clearBanner();
    }

    pdfDropzone?.addEventListener("click", (e) => {
        if (e.target === removePdfBtn) return;
        pdfFileInput?.click();
    });

    pdfDropzone?.addEventListener("dragover", (e) => {
        e.preventDefault();
        pdfDropzone.classList.add("is-dragover");
    });

    pdfDropzone?.addEventListener("dragleave", () => {
        pdfDropzone.classList.remove("is-dragover");
    });

    pdfDropzone?.addEventListener("drop", (e) => {
        e.preventDefault();
        pdfDropzone.classList.remove("is-dragover");
        const file = e.dataTransfer?.files?.[0];
        if (file) handlePdfSelection(file);
    });

    pdfFileInput?.addEventListener("change", () => {
        const file = pdfFileInput.files?.[0];
        if (file) handlePdfSelection(file);
    });

    removePdfBtn?.addEventListener("click", (e) => {
        e.stopPropagation();
        selectedPdfFile = null;
        if (pdfFileInput) pdfFileInput.value = "";
        if (pdfSelectedBox) pdfSelectedBox.style.display = "none";
    });

    // Cover Photo Selection
    coverFileInput?.addEventListener("change", () => {
        const file = coverFileInput.files?.[0];
        if (!file) return;
        selectedCoverFile = file;
        const reader = new FileReader();
        reader.onload = () => {
            coverDataUrl = String(reader.result || "");
            if (coverPreviewThumb) coverPreviewThumb.src = coverDataUrl;
            if (coverFileNameEl) coverFileNameEl.textContent = file.name;
            if (coverPreviewBox) coverPreviewBox.style.display = "flex";
            updateLivePreview();
        };
        reader.readAsDataURL(file);
    });

    removeCoverBtn?.addEventListener("click", () => {
        selectedCoverFile = null;
        coverDataUrl = "";
        if (coverFileInput) coverFileInput.value = "";
        if (coverPreviewBox) coverPreviewBox.style.display = "none";
        updateLivePreview();
    });

    function showBanner(msg, type) {
        if (!statusBanner) return;
        statusBanner.textContent = msg;
        statusBanner.style.display = "block";
        statusBanner.style.background = type === "error" ? "#fef2f2" : "#ecfdf5";
        statusBanner.style.color = type === "error" ? "#b91c1c" : "#065f46";
        statusBanner.style.borderColor = type === "error" ? "#fecaca" : "#a7f3d0";
    }

    function clearBanner() {
        if (statusBanner) statusBanner.style.display = "none";
    }

    // Submit Upload to Supabase
    form.addEventListener("submit", async function (e) {
        e.preventDefault();
        clearBanner();

        const titleVal = titleInput?.value.trim() || "";
        const subjectVal = subjectInput?.value.trim() || "";
        const authorVal = authorInput?.value.trim() || "";
        const descVal = descInput?.value.trim() || "";
        const rTypeVal = resourceTypeInput?.value || "Notes";
        const genreVal = rTypeVal === "Book" ? (genreSelect?.value || "Academic Books") : "Notes";
        const sectionVal = sectionSelect?.value || "matric";
        const classVal = classSelect?.value || "9th";
        const boardVal = boardSelect?.value || "FBISE";

        if (!titleVal || !subjectVal || !authorVal) {
            showBanner("Please fill in the Title, Subject, and Your Name.", "error");
            return;
        }
        if (!selectedPdfFile) {
            showBanner("Please attach a PDF file to upload.", "error");
            return;
        }

        const client = getClient();
        if (!client) {
            showBanner("Database connection unavailable. Please refresh and try again.", "error");
            return;
        }

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = "Uploading PDF...";
        }

        try {
            const bucket = window.TSC_PDF_BUCKET || "study-materials";
            const cleanPdfName = selectedPdfFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
            const pdfStoragePath = `pending/${Date.now()}-${cleanPdfName}`;

            const { error: pdfErr } = await client.storage
                .from(bucket)
                .upload(pdfStoragePath, selectedPdfFile);

            if (pdfErr) throw pdfErr;

            let uploadedCoverUrl = null;
            if (selectedCoverFile) {
                if (submitBtn) submitBtn.textContent = "Uploading Cover...";
                const cleanCoverName = selectedCoverFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
                const coverStoragePath = `covers/${Date.now()}-${cleanCoverName}`;
                const { error: covErr } = await client.storage
                    .from(bucket)
                    .upload(coverStoragePath, selectedCoverFile);
                if (!covErr) {
                    const { data: pubData } = client.storage.from(bucket).getPublicUrl(coverStoragePath);
                    uploadedCoverUrl = pubData?.publicUrl || coverStoragePath;
                }
            }

            if (submitBtn) submitBtn.textContent = "Submitting for Review...";

            const basePayload = {
                section: sectionVal,
                class_level: classVal,
                board: boardVal,
                resource_type: rTypeVal,
                book_genre: genreVal,
                cover_url: uploadedCoverUrl,
                subject: subjectVal,
                title: titleVal,
                description: descVal,
                contributor_name: authorVal,
                file_path: pdfStoragePath,
                status: "pending"
            };

            let { error: dbErr } = await client.from("documents").insert([basePayload]);

            if (dbErr && /column|book_genre|cover_url/i.test(String(dbErr.message || ""))) {
                delete basePayload.book_genre;
                delete basePayload.cover_url;
                const retry = await client.from("documents").insert([basePayload]);
                dbErr = retry.error;
            }

            if (dbErr) throw dbErr;

            // Reset form and show success modal
            form.reset();
            selectedPdfFile = null;
            selectedCoverFile = null;
            coverDataUrl = "";
            if (pdfSelectedBox) pdfSelectedBox.style.display = "none";
            if (coverPreviewBox) coverPreviewBox.style.display = "none";
            if (genreWrap) genreWrap.style.display = "none";
            typeButtons.forEach((b, idx) => b.classList.toggle("active", idx === 0));
            if (resourceTypeInput) resourceTypeInput.value = "Notes";
            updateLivePreview();

            if (successModal) successModal.classList.add("open");
        } catch (err) {
            showBanner("Upload failed: " + (err?.message || "Please try again."), "error");
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = "Submit for Admin Approval";
            }
        }
    });

    closeSuccessModalBtn?.addEventListener("click", () => successModal?.classList.remove("open"));
    uploadAnotherBtn?.addEventListener("click", () => successModal?.classList.remove("open"));
    successModal?.addEventListener("click", (e) => {
        if (e.target === successModal) successModal.classList.remove("open");
    });

    updateLivePreview();
});