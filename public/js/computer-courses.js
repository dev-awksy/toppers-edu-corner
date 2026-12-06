// @ts-nocheck
(function() {
    const STORAGE_KEY = "tsc_enrolled_computer_courses_v1";

    const GENERAL_COURSES = [
        {
            id: "comp-fund",
            title: "Computer Fundamentals & Digital Productivity",
            level: "Beginner",
            duration: "4 Weeks",
            bookTitle: "Foundations of Computing & Everyday Workflows (Study Guide)",
            bookSummary:
                "Covers operating systems, file organization, keyboard/productivity workflows, spreadsheets, and structured digital note-taking.",
            chapters: [
                "1. Hardware, Operating Systems & File Architecture",
                "2. Spreadsheets, Formulas & Clean Data Tables",
                "3. Document Formatting & Research Organization"
            ]
        },
        {
            id: "cpp-basics",
            title: "Programming Fundamentals (C++ & Logic)",
            level: "Beginner",
            duration: "6 Weeks",
            bookTitle: "Structured Problem Solving & C++ Handbook",
            bookSummary:
                "Focuses on variables, control flow, loops, functions, arrays, and clean modular problem-solving habits.",
            chapters: [
                "1. Algorithms, Flowcharts & Input/Output",
                "2. Conditions, Loops & Pattern Logic",
                "3. Functions, Arrays & Debugging Practices"
            ]
        },
        {
            id: "web-foundations",
            title: "Web Development Foundations (HTML, CSS & JavaScript)",
            level: "Beginner–Intermediate",
            duration: "6 Weeks",
            bookTitle: "Modern Front-End Structure & Layout Manual",
            bookSummary:
                "Teaches semantic HTML structure, responsive CSS layouts, component styling, and interactive DOM scripting.",
            chapters: [
                "1. Semantic HTML & Accessible Page Structure",
                "2. Flexbox, Grid & Responsive Design Systems",
                "3. Interactive DOM Events & Client State"
            ]
        },
        {
            id: "dsa-core",
            title: "Data Structures & Problem Solving",
            level: "Intermediate",
            duration: "8 Weeks",
            bookTitle: "Core Data Structures & Complexity Notes",
            bookSummary:
                "Practical walkthrough of stacks, queues, linked lists, recursion, sorting, and time/space trade-offs.",
            chapters: [
                "1. Complexity Analysis & Recursion Basics",
                "2. Stacks, Queues & Linear Collections",
                "3. Searching, Sorting & Practice Drills"
            ]
        },
        {
            id: "sql-db",
            title: "Databases & SQL Essentials",
            level: "Beginner–Intermediate",
            duration: "5 Weeks",
            bookTitle: "Relational Modeling & SQL Query Workbook",
            bookSummary:
                "Covers tables, primary/foreign keys, normalization basics, joins, filtering, and aggregation queries.",
            chapters: [
                "1. Relational Tables, Keys & Schema Design",
                "2. SELECT, Filtering, Sorting & Joins",
                "3. Grouping, Aggregates & Data Integrity"
            ]
        },
        {
            id: "cyber-basics",
            title: "Introduction to Cybersecurity & Safe Computing",
            level: "All Levels",
            duration: "4 Weeks",
            bookTitle: "Digital Safety, Passwords & Network Hygiene Guide",
            bookSummary:
                "Practical guide to authentication security, phishing awareness, threat basics, and safe software habits.",
            chapters: [
                "1. Passwords, MFA & Account Protection",
                "2. Social Engineering, Phishing & Safe Browsing",
                "3. Networking Basics & System Hardening"
            ]
        }
    ];

    function getEnrolledIds() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (_err) {
            return [];
        }
    }

    function saveEnrolledId(courseId) {
        const current = new Set(getEnrolledIds());
        current.add(courseId);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(current)));
    }

    function findHostContainer() {
        return (
            document.getElementById("computerCoursesMount") ||
            document.querySelector("[data-computer-courses]") ||
            document.querySelector(".computer-courses-section") ||
            null
        );
    }

    let activeTab = "all"; // "all" | "book" | "enroll"
    let activeCourseId = GENERAL_COURSES[0].id;
    let modalMode = null; // "book" | "enroll" | null

    function ensureModal() {
        let backdrop = document.getElementById("tscCourseActionModal");
        if (backdrop) return backdrop;

        backdrop = document.createElement("div");
        backdrop.id = "tscCourseActionModal";
        backdrop.className = "tsc-course-modal-backdrop";
        backdrop.innerHTML = `
      <div class="tsc-course-modal" role="dialog" aria-modal="true" aria-labelledby="tscCourseModalTitle">
        <div class="tsc-modal-head">
          <div>
            <div id="tscCourseModalBadge" class="section-eyebrow" style="margin-bottom:6px;">Course Book</div>
            <h3 id="tscCourseModalTitle" style="margin:0;font-size:1.25rem;"></h3>
          </div>
          <button type="button" id="tscCourseModalClose" class="tsc-modal-close">Close</button>
        </div>
        <div id="tscCourseModalBody"></div>
      </div>
    `;
        document.body.appendChild(backdrop);

        backdrop.addEventListener("click", function(e) {
            if (e.target === backdrop) closeModal();
        });
        backdrop.querySelector("#tscCourseModalClose")?.addEventListener("click", closeModal);
        document.addEventListener("keydown", function(e) {
            if (e.key === "Escape" && modalMode) closeModal();
        });
        return backdrop;
    }

    function closeModal() {
        const backdrop = document.getElementById("tscCourseActionModal");
        if (backdrop) backdrop.classList.remove("open");
        modalMode = null;
    }

    function openBookModal(course) {
        modalMode = "book";
        activeCourseId = course.id;
        const backdrop = ensureModal();
        backdrop.querySelector("#tscCourseModalBadge").textContent = "Course Book & Study Guide";
        backdrop.querySelector("#tscCourseModalTitle").textContent = course.bookTitle;
        backdrop.querySelector("#tscCourseModalBody").innerHTML = `
      <p style="color:#334155;margin:0 0 10px;"><strong>Course:</strong> ${course.title} (${course.duration})</p>
      <p style="color:#475569;margin:0 0 12px;">${course.bookSummary}</p>
      <strong style="color:#0a192f;">Included Chapters:</strong>
      <ul class="tsc-syllabus-list">
        ${course.chapters.map((ch) => `<li>${ch}</li>`).join("")}
      </ul>
      <div style="display:flex;justify-content:flex-end;gap:10px;">
        <button type="button" id="tscModalSwitchToEnroll" class="tsc-btn-enroll" style="flex:0 0 auto;padding:10px 16px;">Enroll in This Course</button>
      </div>
    `;
        backdrop.classList.add("open");

        const switchBtn = backdrop.querySelector("#tscModalSwitchToEnroll");
        if (switchBtn) {
            switchBtn.addEventListener("click", function() {
                openEnrollModal(course);
            });
        }
    }

    function openEnrollModal(course) {
        modalMode = "enroll";
        activeCourseId = course.id;
        const enrolled = getEnrolledIds().includes(course.id);
        const backdrop = ensureModal();
        backdrop.querySelector("#tscCourseModalBadge").textContent = "Course Enrollment";
        backdrop.querySelector("#tscCourseModalTitle").textContent = "Enroll: " + course.title;
        backdrop.querySelector("#tscCourseModalBody").innerHTML = `
      <p style="color:#475569;margin:0 0 12px;">
        ${enrolled ? "You are already enrolled in this course. You can update your details or review the course book anytime." : "Complete the short enrollment form below to reserve your spot in this course."}
      </p>
      <form id="tscCourseEnrollForm" class="tsc-enroll-form">
        <label>
          Full Name
          <input type="text" name="studentName" required placeholder="Enter your full name" />
        </label>
        <label>
          Email Address
          <input type="email" name="studentEmail" required placeholder="name@example.com" />
        </label>
        <label>
          Study Pace
          <select name="pace">
            <option value="Self-Paced">Self-Paced (Flexible)</option>
            <option value="Weekend Track">Weekend Track</option>
            <option value="Evening Track">Evening Track</option>
          </select>
        </label>
        <div id="tscEnrollStatusMsg" style="font-size:0.86rem;font-weight:700;color:#065f46;"></div>
        <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:4px;">
          <button type="button" id="tscModalOpenBookInstead" class="tsc-btn-book" style="flex:0 0 auto;padding:10px 14px;">Read Course Book</button>
          <button type="submit" class="tsc-btn-enroll" style="flex:0 0 auto;padding:10px 18px;">
            ${enrolled ? "Update Enrollment" : "Confirm Enrollment"}
          </button>
        </div>
      </form>
    `;
        backdrop.classList.add("open");

        backdrop.querySelector("#tscModalOpenBookInstead")?.addEventListener("click", function() {
            openBookModal(course);
        });

        backdrop.querySelector("#tscCourseEnrollForm")?.addEventListener("submit", function(e) {
            e.preventDefault();
            saveEnrolledId(course.id);
            const statusEl = backdrop.querySelector("#tscEnrollStatusMsg");
            if (statusEl) {
                statusEl.textContent = "Enrolled in " + course.title + "! Your enrollment is saved.";
            }
            renderCatalog();
        });
    }

    function renderCatalog() {
        const mount = findHostContainer();
        if (!mount) return;

        const enrolledSet = new Set(getEnrolledIds());

        mount.innerHTML = `
      <div class="tsc-courses-shell">
        <div class="tsc-courses-top">
          <div>
            <span class="section-eyebrow">General Computer Courses • 2026-27</span>
            <h2 style="margin:8px 0 4px;">Foundational & Practical Computing</h2>
            <p style="margin:0;color:#475569;">Browse general computer courses, open the course book, or enroll directly.</p>
          </div>
          <div class="tsc-course-tabs" role="tablist" aria-label="Course Sections">
            <button type="button" class="tsc-tab-btn ${activeTab === "all" ? "is-active" : ""}" data-tab="all">All Courses (${GENERAL_COURSES.length})</button>
            <button type="button" class="tsc-tab-btn ${activeTab === "book" ? "is-active" : ""}" data-tab="book">Book</button>
            <button type="button" class="tsc-tab-btn ${activeTab === "enroll" ? "is-active" : ""}" data-tab="enroll">Enroll (${enrolledSet.size})</button>
          </div>
        </div>

        <div id="tscCoursesTabPanel" class="tsc-courses-grid"></div>
      </div>
    `;

        mount.querySelectorAll(".tsc-tab-btn").forEach((btn) => {
            btn.addEventListener("click", function() {
                activeTab = btn.getAttribute("data-tab") || "all";
                renderCatalog();
            });
        });

        const panel = mount.querySelector("#tscCoursesTabPanel");
        if (!panel) return;

        const coursesToShow =
            activeTab === "enroll"
                ? GENERAL_COURSES.filter((c) => enrolledSet.has(c.id))
                : GENERAL_COURSES;

        if (activeTab === "enroll" && coursesToShow.length === 0) {
            panel.innerHTML = `
        <div class="tsc-course-card" style="grid-column:1 / -1;">
          <h3 style="margin:0 0 6px;">No Enrolled Courses Yet</h3>
          <p style="margin:0 0 12px;color:#475569;">Pick any general computer course below and click <strong>Enroll</strong> to add it here.</p>
          <div class="tsc-courses-grid" style="margin-top:8px;">
            ${GENERAL_COURSES.map((c) => renderCourseCardHtml(c, false)).join("")}
          </div>
        </div>
      `;
        } else {
            panel.innerHTML = coursesToShow
                .map((c) => renderCourseCardHtml(c, enrolledSet.has(c.id)))
                .join("");
        }

        panel.querySelectorAll("[data-book-id]").forEach((btn) => {
            btn.addEventListener("click", function() {
                const course = GENERAL_COURSES.find((item) => item.id === btn.getAttribute("data-book-id"));
                if (course) openBookModal(course);
            });
        });

        panel.querySelectorAll("[data-enroll-id]").forEach((btn) => {
            btn.addEventListener("click", function() {
                const course = GENERAL_COURSES.find((item) => item.id === btn.getAttribute("data-enroll-id"));
                if (course) openEnrollModal(course);
            });
        });
    }

    function renderCourseCardHtml(course, isEnrolled) {
        return `
      <article class="tsc-course-card">
        <div>
          <div class="tsc-course-meta">
            <span>${course.level} • ${course.duration}</span>
            ${isEnrolled ? `<span class="tsc-enrolled-badge">Enrolled</span>` : ""}
          </div>
          <h3 style="margin:10px 0 8px;font-size:1.12rem;">${course.title}</h3>
          <p style="margin:0;color:#475569;font-size:0.92rem;">${course.bookSummary}</p>
        </div>
        <div class="tsc-course-actions">
          <button type="button" class="tsc-btn-book" data-book-id="${course.id}">Book</button>
          <button type="button" class="tsc-btn-enroll ${isEnrolled ? "is-enrolled" : ""}" data-enroll-id="${course.id}">
            ${isEnrolled ? "Enrolled ✓" : "Enroll"}
          </button>
        </div>
      </article>
    `;
    }

    document.addEventListener("DOMContentLoaded", function() {
        renderCatalog();
    });
})();