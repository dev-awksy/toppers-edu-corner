// @ts-nocheck
(function () {
    const LOCAL_ORDERS_KEY = "tsc_book_orders_v1";

    function getClient() {
        if (window.supabaseClient) return window.supabaseClient;
        if (typeof db !== "undefined" && db) return db;
        if (window.db) return window.db;
        return null;
    }

    function ensureGlobalOrderModal() {
        let backdrop = document.getElementById("tscGlobalOrderModal");
        if (backdrop) return backdrop;

        backdrop = document.createElement("div");
        backdrop.id = "tscGlobalOrderModal";
        backdrop.style.cssText = "position:fixed;inset:0;z-index:9998;background:rgba(5,13,26,0.75);backdrop-filter:blur(4px);display:none;align-items:center;justify-content:center;padding:16px;";
        backdrop.innerHTML = `
            <div style="width:min(500px,96vw);max-height:92vh;overflow-y:auto;background:#ffffff;border-radius:18px;border:1.5px solid rgba(197,155,39,0.55);border-top:4px solid #c59b27;padding:24px;box-shadow:0 24px 60px rgba(5,13,26,0.5);color:#0a192f;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;">
                    <div>
                        <span style="display:inline-block;font-size:0.72rem;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:#064e3b;background:rgba(5,150,105,0.12);padding:3px 10px;border-radius:999px;">Printed Hardcopy / Bound Notes</span>
                        <h3 style="margin:6px 0 0;font-size:1.25rem;font-weight:800;color:#0a192f;">Get a Book / Order Print</h3>
                    </div>
                    <button type="button" id="tscCloseGlobalOrderBtn" style="border:none;background:#ef4444;color:#fff;border-radius:8px;padding:6px 12px;font-weight:700;cursor:pointer;">Close</button>
                </div>
                <form id="tscGlobalOrderForm" style="display:grid;gap:11px;">
                    <input type="hidden" id="tscOrdDocId" />
                    <input type="hidden" id="tscOrdCategory" />
                    <label style="display:grid;gap:4px;font-size:0.83rem;font-weight:700;color:#0a192f;">
                        Selected Book or Notes
                        <input type="text" id="tscOrdTitle" required style="padding:10px 12px;border-radius:10px;border:1.5px solid rgba(15,23,42,0.18);background:#f8fafc;font-weight:700;color:#0a192f;" />
                    </label>
                    <label style="display:grid;gap:4px;font-size:0.83rem;font-weight:700;color:#0a192f;">
                        Print Format
                        <select id="tscOrdFormat" style="padding:10px 12px;border-radius:10px;border:1.5px solid rgba(15,23,42,0.18);background:#ffffff;color:#0a192f;">
                            <option value="Printed Hardcopy Book">Printed Hardcopy Book</option>
                            <option value="Spiral-Bound Printed Notes">Spiral-Bound Printed Notes</option>
                            <option value="Complete Chapter Bundle Print">Complete Chapter Bundle Print</option>
                        </select>
                    </label>
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                        <label style="display:grid;gap:4px;font-size:0.83rem;font-weight:700;color:#0a192f;">
                            Your Full Name
                            <input type="text" id="tscOrdName" required placeholder="e.g. Ayesha / Hamza" style="padding:10px 12px;border-radius:10px;border:1.5px solid rgba(15,23,42,0.18);" />
                        </label>
                        <label style="display:grid;gap:4px;font-size:0.83rem;font-weight:700;color:#0a192f;">
                            WhatsApp Number
                            <input type="text" id="tscOrdPhone" required placeholder="e.g. 0300-1234567" style="padding:10px 12px;border-radius:10px;border:1.5px solid rgba(15,23,42,0.18);" />
                        </label>
                    </div>
                    <label style="display:grid;gap:4px;font-size:0.83rem;font-weight:700;color:#0a192f;">
                        City
                        <input type="text" id="tscOrdCity" required placeholder="e.g. Rawalpindi / Islamabad / Lahore" style="padding:10px 12px;border-radius:10px;border:1.5px solid rgba(15,23,42,0.18);" />
                    </label>
                    <label style="display:grid;gap:4px;font-size:0.83rem;font-weight:700;color:#0a192f;">
                        Complete Delivery Address
                        <textarea id="tscOrdAddress" rows="2" required placeholder="House/Street, Sector/Area, Landmark..." style="padding:10px 12px;border-radius:10px;border:1.5px solid rgba(15,23,42,0.18);font-family:inherit;"></textarea>
                    </label>
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:4px;">
                        <span id="tscOrdStatus" style="font-size:0.83rem;font-weight:700;color:#059669;"></span>
                        <button type="submit" id="tscOrdSubmitBtn" style="background:linear-gradient(135deg,#c59b27 0%,#eab308 100%);color:#050d1a;border:none;border-radius:10px;padding:10px 20px;font-size:0.9rem;font-weight:800;cursor:pointer;box-shadow:0 6px 16px rgba(197,155,39,0.3);">Place Order</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(backdrop);

        const close = () => { backdrop.style.display = "none"; };
        backdrop.querySelector("#tscCloseGlobalOrderBtn").addEventListener("click", close);
        backdrop.addEventListener("click", (e) => { if (e.target === backdrop) close(); });

        backdrop.querySelector("#tscGlobalOrderForm").addEventListener("submit", async function (e) {
            e.preventDefault();
            const btn = document.getElementById("tscOrdSubmitBtn");
            const statusEl = document.getElementById("tscOrdStatus");
            if (btn) { btn.disabled = true; btn.textContent = "Placing Order..."; }

            const orderRecord = {
                doc_id: document.getElementById("tscOrdDocId").value || "",
                item_title: document.getElementById("tscOrdTitle").value.trim(),
                item_category: document.getElementById("tscOrdCategory").value || "Study Material",
                order_type: document.getElementById("tscOrdFormat").value,
                customer_name: document.getElementById("tscOrdName").value.trim(),
                whatsapp_phone: document.getElementById("tscOrdPhone").value.trim(),
                city: document.getElementById("tscOrdCity").value.trim(),
                delivery_address: document.getElementById("tscOrdAddress").value.trim(),
                status: "Pending",
                created_at: new Date().toISOString()
            };

            try {
                const existing = JSON.parse(localStorage.getItem(LOCAL_ORDERS_KEY) || "[]");
                if (Array.isArray(existing)) {
                    existing.unshift(orderRecord);
                    localStorage.setItem(LOCAL_ORDERS_KEY, JSON.stringify(existing));
                }
            } catch (_e) {}

            const client = getClient();
            if (client) {
                try {
                    await client.from("book_orders").insert([orderRecord]);
                } catch (err) {
                    console.error("Order insert error:", err);
                }
            }

            if (btn) { btn.disabled = false; btn.textContent = "Place Order"; }
            if (statusEl) statusEl.textContent = "Order placed! We will contact you on WhatsApp.";
            setTimeout(() => {
                e.target.reset();
                close();
            }, 1300);
        });

        return backdrop;
    }

    window.openGetBookModal = function (title, category, docId) {
        const modal = ensureGlobalOrderModal();
        const titleInput = document.getElementById("tscOrdTitle");
        const catInput = document.getElementById("tscOrdCategory");
        const idInput = document.getElementById("tscOrdDocId");
        const statusEl = document.getElementById("tscOrdStatus");
        const formatSelect = document.getElementById("tscOrdFormat");

        if (titleInput) titleInput.value = title || "";
        if (catInput) catInput.value = category || "Notes / Book";
        if (idInput) idInput.value = docId || "";
        if (statusEl) statusEl.textContent = "";
        if (formatSelect && /note/i.test(category || "")) {
            formatSelect.value = "Spiral-Bound Printed Notes";
        }
        modal.style.display = "flex";
    };

    function injectButtonsIntoUploadedCards() {
        const readBtns = document.querySelectorAll('button[onclick*="openPdfInSite"], a[onclick*="openPdfInSite"]');
        readBtns.forEach((btn) => {
            const parent = btn.parentElement;
            if (!parent || parent.querySelector(".tsc-auto-get-book-btn")) return;

            const card = btn.closest("article, .doc-card, .resource-card, .material-card, .upload-card, .study-card, .course-card, .book-item-card, div[class*='card']");
            if (!card || card.classList.contains("book-item-card") || card.classList.contains("order-item-card")) return;

            const heading = card.querySelector("h3, h4, strong");
            const badge = card.querySelector("[class*='badge'], [class*='tag'], [class*='pill'], small");
            const itemTitle = heading ? heading.textContent.trim() : "Uploaded Study Material";
            const itemCat = badge ? badge.textContent.trim() : "Study Notes";

            const orderBtn = document.createElement("button");
            orderBtn.type = "button";
            orderBtn.className = "tsc-auto-get-book-btn";
            orderBtn.textContent = "Get a Book";
            orderBtn.style.cssText = "background:linear-gradient(135deg,#c59b27 0%,#eab308 100%);color:#050d1a;border:none;border-radius:8px;padding:7px 12px;font-size:0.78rem;font-weight:800;cursor:pointer;margin-left:6px;box-shadow:0 3px 10px rgba(197,155,39,0.28);";
            orderBtn.addEventListener("click", function (ev) {
                ev.preventDefault();
                ev.stopPropagation();
                window.openGetBookModal(itemTitle, itemCat, "");
            });

            parent.appendChild(orderBtn);
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        ensureGlobalOrderModal();
        injectButtonsIntoUploadedCards();

        const observer = new MutationObserver(function () {
            injectButtonsIntoUploadedCards();
        });
        observer.observe(document.body, { childList: true, subtree: true });
    });
})();