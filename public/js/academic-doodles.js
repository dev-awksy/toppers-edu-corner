// @ts-nocheck
(function () {
    const DOODLE_LAYER_CLASS = "tsc-bg-doodle-layer";
    const STYLE_ID = "tsc-bg-doodle-style";

    const GLYPHS = [
        '<path d="M4 19h16M7 16l3-6 4 4 3-8" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
        '<circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.3" fill="none"/>',
        '<path d="M8 9l-4 3 4 3M16 9l4 3-4 3M13 7l-2 10" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
        '<path d="M9 4h6v5l4 8a2 2 0 0 1-1.8 3H6.8A2 2 0 0 1 5 17l4-8V4z" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"/>',
        '<path d="M4 6h16M6 6v12h12V6M9 14l2-3 2 2 3-4" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
        '<path d="M12 4l9 4.5-9 4.5-9-4.5L12 4zM6 11v5c0 1.8 2.7 3 6 3s6-1.2 6-3v-5" stroke="currentColor" stroke-width="1.6" fill="none" stroke-linejoin="round"/>'
    ];

    function injectStyles() {
        if (document.getElementById(STYLE_ID)) return;
        const style = document.createElement("style");
        style.id = STYLE_ID;
        style.textContent = `
            .${DOODLE_LAYER_CLASS} {
                position: absolute;
                inset: 0;
                overflow: hidden;
                pointer-events: none;
                z-index: 0;
                user-select: none;
            }
            .tsc-doodle-item {
                position: absolute;
                color: currentColor;
                opacity: 0.08;
                transform-origin: center center;
            }
            .tsc-doodle-item svg {
                width: 100%;
                height: 100%;
                display: block;
            }
            [data-tsc-doodle-host="true"] > *:not(.${DOODLE_LAYER_CLASS}) {
                position: relative;
                z-index: 1;
            }
        `;
        document.head.appendChild(style);
    }

    function ensureHostPosition(el) {
        const computed = window.getComputedStyle(el);
        if (computed.position === "static") {
            el.style.position = "relative";
        }
        el.dataset.tscDoodleHost = "true";
    }

    function createSvgGlyph(index) {
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("aria-hidden", "true");
        svg.innerHTML = GLYPHS[index % GLYPHS.length];
        return svg;
    }

    function populateLayer(host, count, isChart) {
        if (host.querySelector(`:scope > .${DOODLE_LAYER_CLASS}`)) return;
        ensureHostPosition(host);

        const layer = document.createElement("div");
        layer.className = DOODLE_LAYER_CLASS;

        const slots = isChart
            ? [
                { top: "8%", left: "6%", size: 28, rot: -12, op: 0.09 },
                { top: "14%", right: "8%", size: 26, rot: 14, op: 0.08 },
                { bottom: "10%", left: "12%", size: 24, rot: 8, op: 0.08 },
                { bottom: "12%", right: "6%", size: 30, rot: -10, op: 0.09 }
            ]
            : [
                { top: "10%", left: "4%", size: 36, rot: -14, op: 0.08 },
                { top: "18%", right: "5%", size: 40, rot: 12, op: 0.08 },
                { bottom: "14%", left: "7%", size: 32, rot: 10, op: 0.07 },
                { bottom: "12%", right: "8%", size: 34, rot: -15, op: 0.07 },
                { top: "48%", left: "2.5%", size: 28, rot: -8, op: 0.06 },
                { top: "52%", right: "2.5%", size: 28, rot: 9, op: 0.06 }
            ];

        const activeSlots = slots.slice(0, Math.min(count, slots.length));
        activeSlots.forEach((slot, idx) => {
            const item = document.createElement("span");
            item.className = "tsc-doodle-item";
            item.style.width = `${slot.size}px`;
            item.style.height = `${slot.size}px`;
            item.style.opacity = String(slot.op);
            item.style.transform = `rotate(${slot.rot}deg)`;
            if (slot.top !== undefined) item.style.top = slot.top;
            if (slot.bottom !== undefined) item.style.bottom = slot.bottom;
            if (slot.left !== undefined) item.style.left = slot.left;
            if (slot.right !== undefined) item.style.right = slot.right;
            item.appendChild(createSvgGlyph(idx + (isChart ? 2 : 0)));
            layer.appendChild(item);
        });

        host.appendChild(layer);
    }

    function initDoodles() {
        injectStyles();

        const isMobile = window.innerWidth < 640;

        const sections = Array.from(
            document.querySelectorAll("section, .hero, main > div[class*='section']")
        ).filter((el) => {
            if (el.closest("header, nav, footer")) return false;
            const rect = el.getBoundingClientRect();
            return rect.height >= 120 && rect.width >= 200;
        });

        sections.forEach((sec) => {
            populateLayer(sec, isMobile ? 3 : 6, false);
        });

        const chartContainers = Array.from(
            document.querySelectorAll(
                "[class*='chart' i], [id*='chart' i], .recharts-wrapper, .chartjs-render-monitor, canvas"
            )
        ).map((el) => (el.tagName === "CANVAS" ? el.parentElement : el))
         .filter((el, idx, arr) => el && arr.indexOf(el) === idx && !el.closest("header, nav, footer"));

        chartContainers.forEach((box) => {
            const rect = box.getBoundingClientRect();
            if (rect.height >= 90 && rect.width >= 140) {
                populateLayer(box, isMobile ? 2 : 4, true);
            }
        });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initDoodles);
    } else {
        initDoodles();
    }
})();