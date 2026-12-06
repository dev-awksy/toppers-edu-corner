// @ts-nocheck
document.addEventListener("DOMContentLoaded", function() {
    const params = new URLSearchParams(window.location.search);
    const fileParam = params.get("file") || "";
    const titleParam = params.get("title") || "Document Viewer";

    if (typeof __tscCurrentDoc !== "undefined") {
        __tscCurrentDoc = { filePath: fileParam, title: titleParam };
    }

    const titleEl = document.getElementById("fullpageDocTitle");
    if (titleEl) titleEl.textContent = titleParam;
    document.title = titleParam + " | Toppers Study Corner";

    document.getElementById("readerZoomOutBtn")?.addEventListener("click", function() {
        if (typeof tscZoomPdf === "function") tscZoomPdf(-0.15);
    });

    document.getElementById("readerZoomInBtn")?.addEventListener("click", function() {
        if (typeof tscZoomPdf === "function") tscZoomPdf(0.15);
    });

    document.getElementById("readerDownloadBtn")?.addEventListener("click", function() {
        if (typeof downloadWatermarkedPdf === "function") downloadWatermarkedPdf();
    });

    document.getElementById("readerCloseTabBtn")?.addEventListener("click", function() {
        window.close();
    });

    const pagesHost = document.getElementById("fullpageDocPages");
    if (fileParam && pagesHost && typeof renderWatermarkedPdfIntoContainer === "function") {
        renderWatermarkedPdfIntoContainer(fileParam, pagesHost);
    }
});