// @ts-nocheck
let __tscCurrentDoc = { filePath: "", title: "Document Viewer" };
let __tscZoomFactor = 1.0;

function updateZoomLabels() {
    const pct = Math.round(__tscZoomFactor * 100) + "%";
    document.querySelectorAll(".zoom-pct-label").forEach((el) => {
        el.textContent = pct;
    });
}

function getZoomControlsHtml() {
    return `
    <div class="zoom-controls-group" role="group" aria-label="PDF Zoom Controls">
      <button type="button" class="zoom-step-btn" onclick="tscZoomPdf(-0.10)" title="Zoom out" aria-label="Zoom out">-</button>
      <span class="zoom-pct-label" onclick="tscResetZoom()" title="Click to reset zoom to 100%">100%</span>
      <button type="button" class="zoom-step-btn" onclick="tscZoomPdf(0.10)" title="Zoom in" aria-label="Zoom in">+</button>
    </div>
  `;
}

function ensurePdfReaderModal() {
    let modal = document.getElementById("tscPdfReaderModal");
    if (modal) return modal;

    modal = document.createElement("div");
    modal.id = "tscPdfReaderModal";
    modal.className = "pdf-modal-backdrop hidden";
    modal.innerHTML = `
    <div class="pdf-modal-box" role="dialog" aria-modal="true" aria-labelledby="tscPdfReaderTitle">
      <div class="pdf-modal-header">
        <h3 id="tscPdfReaderTitle" class="pdf-modal-title">Document Viewer</h3>
        <div class="pdf-modal-actions">
          ${getZoomControlsHtml()}
          <button type="button" class="fullscreen-page-btn" onclick="openDocumentInSeparatePage()" title="Open full screen in a separate page">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3">
              <path d="M15 3h6v6" />
              <path d="M9 21H3v-6" />
              <path d="M21 3l-7 7" />
              <path d="M3 21l7-7" />
            </svg>
            <span>Full Page</span>
          </button>
          <button type="button" class="download-wm-btn" onclick="downloadWatermarkedPdf()">Download PDF</button>
          <button type="button" class="pdf-close-btn" onclick="closePdfReaderModal()">Close X</button>
        </div>
      </div>
      <div id="tscPdfReaderPages" class="pdf-pages-scroll-host"></div>
    </div>
  `;
    document.body.appendChild(modal);
    updateZoomLabels();

    modal.addEventListener("click", function(e) {
        if (e.target === modal) closePdfReaderModal();
    });
    return modal;
}

async function findWorkingPdfUrl(filePath) {
    if (!filePath) return "";
    const raw = String(filePath).trim();
    if (/^https?:\/\//i.test(raw) || raw.startsWith("data:") || raw.startsWith("blob:")) {
        return raw;
    }

    const cleanPath = raw.replace(/^\/+/, "");
    const configuredBucket =
        window.TSC_STORAGE_BUCKET ||
        window.TSC_PDF_BUCKET ||
        window.SUPABASE_BUCKET ||
        "study-materials";

    const candidates = [];
    if (typeof db !== "undefined" && db && db.storage) {
        const pathInBucket = cleanPath.startsWith(configuredBucket + "/")
            ? cleanPath.slice(configuredBucket.length + 1)
            : cleanPath;
        const pub = db.storage.from(configuredBucket).getPublicUrl(pathInBucket);
        if (pub && pub.data && pub.data.publicUrl) {
            candidates.push(pub.data.publicUrl);
        }
    }

    candidates.push(cleanPath.startsWith("/") ? cleanPath : "/" + cleanPath);

    for (const url of candidates) {
        try {
            const res = await fetch(url, { method: "HEAD" });
            if (res.ok) return url;
        } catch (_err) { }
    }

    return candidates[0] || "";
}

function drawGreenDiagonalWatermarkOnPage(ctx, width, height) {
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate((-32 * Math.PI) / 180);

    const bandLength = Math.hypot(width, height) * 1.18;
    const bandHeight = Math.max(88, Math.min(136, Math.round(height * 0.082)));

    const grad = ctx.createLinearGradient(-bandLength / 2, 0, bandLength / 2, 0);
    grad.addColorStop(0, "rgba(16, 185, 129, 0.07)");
    grad.addColorStop(0.25, "rgba(16, 185, 129, 0.14)");
    grad.addColorStop(0.5, "rgba(5, 150, 105, 0.17)");
    grad.addColorStop(0.75, "rgba(16, 185, 129, 0.14)");
    grad.addColorStop(1, "rgba(16, 185, 129, 0.07)");

    ctx.fillStyle = grad;
    ctx.fillRect(-bandLength / 2, -bandHeight / 2, bandLength, bandHeight);

    ctx.strokeStyle = "rgba(4, 120, 87, 0.46)";
    ctx.lineWidth = Math.max(2, Math.round(width * 0.0024));
    ctx.strokeRect(-bandLength / 2, -bandHeight / 2, bandLength, bandHeight);

    const innerInset = Math.max(6, Math.round(bandHeight * 0.09));
    ctx.strokeStyle = "rgba(16, 185, 129, 0.34)";
    ctx.lineWidth = Math.max(1, Math.round(width * 0.0012));
    ctx.beginPath();
    ctx.moveTo(-bandLength / 2, -bandHeight / 2 + innerInset);
    ctx.lineTo(bandLength / 2, -bandHeight / 2 + innerInset);
    ctx.moveTo(-bandLength / 2, bandHeight / 2 - innerInset);
    ctx.lineTo(bandLength / 2, bandHeight / 2 - innerInset);
    ctx.stroke();

    const watermarkLine = "TOPPERS STUDY CORNER  •  VERIFIED STUDY MATERIAL";
    const targetWidth = bandLength * 0.86;
    let fontSize = Math.max(24, Math.min(52, Math.round(bandHeight * 0.36)));
    ctx.font = `900 ${fontSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;

    const measured = ctx.measureText(watermarkLine).width;
    if (measured > 0) {
        fontSize = Math.max(20, Math.min(54, Math.floor(fontSize * (targetWidth / measured))));
        ctx.font = `900 ${fontSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
    }

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.strokeStyle = "rgba(4, 120, 87, 0.20)";
    ctx.lineWidth = Math.max(1.2, Math.round(fontSize * 0.04));
    ctx.strokeText(watermarkLine, 0, 0);

    ctx.fillStyle = "rgba(4, 120, 87, 0.33)";
    ctx.fillText(watermarkLine, 0, 0);

    ctx.restore();
}

async function loadPdfjsLib() {
    if (window.pdfjsLib) return window.pdfjsLib;
    await new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
    });
    if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc =
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
    }
    return window.pdfjsLib;
}

window.renderWatermarkedPdfIntoContainer = async function(filePath, containerEl) {
    if (!containerEl) return;
    containerEl.innerHTML = `<div class="pdf-status-msg">Loading document pages...</div>`;
    const url = await findWorkingPdfUrl(filePath);
    if (!url) {
        containerEl.innerHTML = `<div class="pdf-status-msg">Could not locate PDF file.</div>`;
        return;
    }

    try {
        const pdfjsLib = await loadPdfjsLib();
        const loadingTask = pdfjsLib.getDocument(url);
        const pdfDoc = await loadingTask.promise;
        containerEl.innerHTML = "";

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
            const page = await pdfDoc.getPage(pageNum);
            const unscaledViewport = page.getViewport({ scale: 1 });
            const baseTargetWidth = Math.min(900, Math.max(320, (containerEl.clientWidth || 820) - 44));
            const cssWidth = Math.round(baseTargetWidth * __tscZoomFactor);
            const baseScale = cssWidth / unscaledViewport.width;
            const dpr = Math.max(window.devicePixelRatio || 1, 2.5);
            const renderScale = Math.min(baseScale * dpr, 4.0);
            const displayViewport = page.getViewport({ scale: baseScale });
            const renderViewport = page.getViewport({ scale: renderScale });

            const pageCard = document.createElement("div");
            pageCard.className = "pdf-page-sheet";
            pageCard.style.width = Math.round(displayViewport.width) + "px";

            const canvas = document.createElement("canvas");
            canvas.width = Math.round(renderViewport.width);
            canvas.height = Math.round(renderViewport.height);
            canvas.style.width = Math.round(displayViewport.width) + "px";
            canvas.style.height = Math.round(displayViewport.height) + "px";
            canvas.className = "pdf-page-canvas";

            const ctx = canvas.getContext("2d");
            if (ctx) {
                await page.render({ canvasContext: ctx, viewport: renderViewport }).promise;
                drawGreenDiagonalWatermarkOnPage(ctx, canvas.width, canvas.height);
            }

            pageCard.appendChild(canvas);
            containerEl.appendChild(pageCard);
        }
    } catch (_err) {
        const safeUrl = typeof escapeHtml === "function" ? escapeHtml(url) : url;
        containerEl.innerHTML = `<iframe src="${safeUrl}" class="pdf-reader-frame" title="PDF Viewer"></iframe>`;
    }
};

window.tscZoomPdf = async function(delta) {
    const nextZoom = Math.min(1.75, Math.max(0.75, Number((__tscZoomFactor + delta).toFixed(2))));
    if (nextZoom === __tscZoomFactor) return;
    __tscZoomFactor = nextZoom;
    updateZoomLabels();

    const modalPages = document.getElementById("tscPdfReaderPages");
    const modal = document.getElementById("tscPdfReaderModal");
    if (modalPages && modal && !modal.classList.contains("hidden") && __tscCurrentDoc.filePath) {
        await renderWatermarkedPdfIntoContainer(__tscCurrentDoc.filePath, modalPages);
    }

    const fullPages = document.getElementById("fullpageDocPages");
    if (fullPages && __tscCurrentDoc.filePath) {
        await renderWatermarkedPdfIntoContainer(__tscCurrentDoc.filePath, fullPages);
    }
};

window.openPdfInSite = async function(filePath, title) {
    __tscCurrentDoc = {
        filePath: filePath || "",
        title: title || "Document Viewer"
    };
    __tscZoomFactor = 1.0;
    updateZoomLabels();

    const modal = ensurePdfReaderModal();
    const titleEl = document.getElementById("tscPdfReaderTitle");
    const pagesHost = document.getElementById("tscPdfReaderPages");

    if (titleEl) titleEl.textContent = title || "Document Viewer";
    modal.classList.remove("hidden");
    modal.style.display = "flex";

    await renderWatermarkedPdfIntoContainer(filePath, pagesHost);
};

window.openDocumentInSeparatePage = function(customPath, customTitle) {
    const targetPath = customPath || __tscCurrentDoc.filePath || "";
    const targetTitle = customTitle || __tscCurrentDoc.title || "Document Viewer";
    const params = new URLSearchParams({
        file: targetPath,
        title: targetTitle
    });
    window.open("reader.html?" + params.toString(), "_blank", "noopener,noreferrer");
};

window.closePdfReaderModal = function() {
    const modal = document.getElementById("tscPdfReaderModal");
    const pagesHost = document.getElementById("tscPdfReaderPages");
    if (pagesHost) pagesHost.innerHTML = "";
    if (modal) {
        modal.classList.add("hidden");
        modal.style.display = "none";
    }
};

function showDownloadRestrictedWarning() {
    let toast = document.getElementById("downloadRestrictedWarning");
    if (!toast) {
        toast = document.createElement("div");
        toast.id = "downloadRestrictedWarning";
        toast.className = "download-restricted-toast";
        document.body.appendChild(toast);
    }
    toast.innerHTML =
        "<strong>Download Restricted</strong>PDF downloads are currently restricted on Toppers Study Corner. You can read notes online in the viewer.";
    toast.classList.remove("hidden");
    toast.style.display = "block";
    clearTimeout(window.__tscRestrictTimer);
    window.__tscRestrictTimer = setTimeout(() => {
        toast.classList.add("hidden");
        toast.style.display = "none";
    }, 4500);
}

window.downloadWatermarkedPdf = async function() {
    showDownloadRestrictedWarning();
    return false;
};

window.tscResetZoom = async function() {
    if (__tscZoomFactor === 1.0) return;
    __tscZoomFactor = 1.0;
    updateZoomLabels();
    const modalPages = document.getElementById("tscPdfReaderPages");
    const modal = document.getElementById("tscPdfReaderModal");
    if (modalPages && modal && !modal.classList.contains("hidden") && __tscCurrentDoc.filePath) {
        await renderWatermarkedPdfIntoContainer(__tscCurrentDoc.filePath, modalPages);
    }
    const fullPages = document.getElementById("fullpageDocPages");
    if (fullPages && __tscCurrentDoc.filePath) {
        await renderWatermarkedPdfIntoContainer(__tscCurrentDoc.filePath, fullPages);
    }
};