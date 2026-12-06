// @ts-nocheck
(function () {
    function injectMobileStyles() {
        if (document.getElementById("tscMobilePolishStyles")) return;
        const style = document.createElement("style");
        style.id = "tscMobilePolishStyles";
        style.textContent = `
            html, body {
                max-width: 100%;
                overflow-x: hidden;
                -webkit-text-size-adjust: 100%;
                -webkit-tap-highlight-color: transparent;
            }

            .tsc-mobile-menu-btn {
                display: none;
                align-items: center;
                gap: 6px;
                padding: 8px 13px;
                border-radius: 10px;
                border: 1.5px solid rgba(230, 199, 110, 0.55);
                background: rgba(255, 255, 255, 0.08);
                color: #ffffff;
                font-size: 0.86rem;
                font-weight: 800;
                cursor: pointer;
                min-height: 40px;
                flex-shrink: 0;
            }

            @media (max-width: 920px) {
                .site-header {
                    position: sticky;
                    top: 0;
                    z-index: 950;
                }
                .site-header .header-inner {
                    display: flex !important;
                    flex-wrap: wrap !important;
                    align-items: center !important;
                    justify-content: space-between !important;
                    gap: 10px !important;
                    padding: 10px 14px !important;
                }
                .brand-logo {
                    max-width: calc(100% - 105px);
                }
                .brand-name {
                    font-size: 1rem !important;
                    line-height: 1.2 !important;
                }
                .brand-tagline {
                    font-size: 0.66rem !important;
                }
                .tsc-mobile-menu-btn {
                    display: inline-flex;
                }
                .site-header .main-nav {
                    display: none !important;
                    width: 100%;
                    grid-template-columns: 1fr 1fr;
                    gap: 8px;
                    padding: 12px 0 4px;
                    border-top: 1px solid rgba(255, 255, 255, 0.14);
                    margin-top: 4px;
                }
                .site-header .main-nav.tsc-nav-open {
                    display: grid !important;
                }
                .site-header .main-nav a {
                    display: flex !important;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                    min-height: 42px;
                    padding: 8px 10px !important;
                    border-radius: 10px;
                    background: rgba(255, 255, 255, 0.06);
                    font-size: 0.85rem !important;
                }
                .site-header .main-nav a.nav-upload-btn {
                    grid-column: span 2;
                    background: linear-gradient(135deg, #065f46, #059669) !important;
                    color: #ffffff !important;
                }
            }

            @media (max-width: 768px) {
                input, select, textarea {
                    font-size: 16px !important;
                }
                button, .btn, .tsc-type-chip, .tsc-subj-chip, [role="button"] {
                    min-height: 42px;
                }
                .tsc-subj-chip {
                    padding: 7px 13px !important;
                    font-size: 0.82rem !important;
                }
                iframe {
                    max-width: 100% !important;
                    height: 74dvh !important;
                }
                table {
                    display: block;
                    width: 100%;
                    overflow-x: auto;
                    -webkit-overflow-scrolling: touch;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function setupMobileNavDrawer() {
        const headerInner = document.querySelector(".site-header .header-inner");
        const mainNav = document.querySelector(".site-header .main-nav");
        if (!headerInner || !mainNav) return;
        if (headerInner.querySelector(".tsc-mobile-menu-btn")) return;

        const toggleBtn = document.createElement("button");
        toggleBtn.type = "button";
        toggleBtn.className = "tsc-mobile-menu-btn";
        toggleBtn.setAttribute("aria-expanded", "false");
        toggleBtn.setAttribute("aria-label", "Toggle navigation menu");
        toggleBtn.innerHTML = `<span style="font-size:1.05rem;line-height:1;">☰</span><span>Menu</span>`;

        headerInner.insertBefore(toggleBtn, mainNav);

        toggleBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            const isOpen = mainNav.classList.toggle("tsc-nav-open");
            toggleBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
            toggleBtn.innerHTML = isOpen
                ? `<span style="font-size:1.05rem;line-height:1;">✕</span><span>Close</span>`
                : `<span style="font-size:1.05rem;line-height:1;">☰</span><span>Menu</span>`;
        });

        document.addEventListener("click", function (e) {
            if (!headerInner.contains(e.target) && mainNav.classList.contains("tsc-nav-open")) {
                mainNav.classList.remove("tsc-nav-open");
                toggleBtn.setAttribute("aria-expanded", "false");
                toggleBtn.innerHTML = `<span style="font-size:1.05rem;line-height:1;">☰</span><span>Menu</span>`;
            }
        });
    }

    injectMobileStyles();
    document.addEventListener("DOMContentLoaded", function () {
        injectMobileStyles();
        setupMobileNavDrawer();
    });
})();