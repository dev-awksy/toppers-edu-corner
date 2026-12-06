// @ts-nocheck
(function() {
    const PAGE = (window.location.pathname.split("/").pop() || "index.html").toLowerCase();
    if (PAGE === "reader.html") return;

    function addHeroCornerDoodles() {
        const hero = document.querySelector(
            "section.hero, section.hero-section, section.page-hero, section.calculator-hero"
        );
        if (!(hero instanceof HTMLElement) || hero.dataset.tscHeroDone === "1") return;
        hero.dataset.tscHeroDone = "1";

        Array.from(hero.children).forEach((child) => {
            if (child instanceof HTMLElement && !child.style.zIndex) {
                child.style.position = child.style.position || "relative";
                child.style.zIndex = "1";
            }
        });

        const wrap = document.createElement("div");
        wrap.setAttribute("aria-hidden", "true");
        wrap.style.cssText = "position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0;";
        wrap.innerHTML = `
      <svg width="100%" height="100%" viewBox="0 0 1440 400" preserveAspectRatio="xMidYMid slice" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="115" cy="95" r="46" stroke="#34D399" stroke-opacity="0.24" stroke-width="1.6" stroke-dasharray="5 5"/>
        <polygon points="95,112 115,76 135,112" stroke="#E6C76E" stroke-opacity="0.34" stroke-width="1.6"/>
        <path d="M1315 74L1322 90L1338 97L1322 104L1315 120L1308 104L1292 97L1308 90L1315 74Z" stroke="#E6C76E" stroke-opacity="0.38" stroke-width="1.6"/>
        <ellipse cx="1280" cy="275" rx="64" ry="20" transform="rotate(-26 1280 275)" stroke="#6EE7B7" stroke-opacity="0.22" stroke-width="1.5"/>
        <ellipse cx="1280" cy="275" rx="64" ry="20" transform="rotate(26 1280 275)" stroke="#E6C76E" stroke-opacity="0.22" stroke-width="1.5"/>
        <circle cx="1280" cy="275" r="4.5" fill="#34D399" fill-opacity="0.45"/>
        <text x="175" y="165" fill="#E6C76E" fill-opacity="0.24" font-family="Georgia, serif" font-size="20" font-style="italic">∑ f(x)</text>
        <text x="1180" y="155" fill="#6EE7B7" fill-opacity="0.24" font-family="monospace" font-size="18">&lt;/&gt;</text>
      </svg>
    `;
        hero.insertBefore(wrap, hero.firstChild);
    }

    let variantIndex = 0;

    function tagCards() {
        const selectors = [
            ".card",
            ".subject-card",
            ".resource-card",
            ".note-card",
            ".material-card",
            ".feature-card",
            ".upload-card",
            ".recent-card",
            ".grid > div",
            ".cards-grid > div"
        ];
        const nodes = document.querySelectorAll(selectors.join(", "));
        nodes.forEach((el) => {
            if (!(el instanceof HTMLElement) || el.dataset.tscTagged === "1") return;
            if (el.closest("header, nav, footer, .hero, .hero-section, .page-hero, .calculator-hero")) return;
            if (el.offsetHeight < 95 || el.offsetWidth < 160) return;
            if (el.className && /aggregate|result|summary|dark|streak/i.test(el.className)) return;

            el.dataset.tscTagged = "1";
            el.classList.add("tsc-doodle-card", "tsc-doodle-v" + (variantIndex % 4));
            variantIndex++;
        });
    }

    document.addEventListener("DOMContentLoaded", function() {
        addHeroCornerDoodles();
        tagCards();

        if (typeof MutationObserver !== "undefined" && document.body) {
            const observer = new MutationObserver(function() {
                tagCards();
            });
            observer.observe(document.body, { childList: true, subtree: true });
        }
    });
})();