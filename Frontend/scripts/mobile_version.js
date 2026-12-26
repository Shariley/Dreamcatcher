/* *** Mobiles Menü (⋯): Drawer auf kleinen Screens *** */
(function initMobileMenu() {
    function run() {
        const header = document.querySelector(".hero-header");
        const search = header?.querySelector(".search");
        if (!header || !search) return;
        if (header.querySelector(".menu-toggle")) return; // schon initialisiert

        const left = header.querySelector(".left-actions") || null;
        const topRow = header.querySelector(".hero-top") || null;

        // Toggle-Button
        const toggle = document.createElement("button");
        toggle.className = "button menu-toggle";
        toggle.type = "button";
        toggle.textContent = "⋯";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-controls", "mobile-menu");

        const parent = search.parentNode || header;
        try { parent.insertBefore(toggle, search); } catch { header.prepend(toggle); }

        // Drawer-Container
        const drawer = document.createElement("div");
        drawer.id = "mobile-menu";
        drawer.hidden = true;
        drawer.setAttribute("tabindex", "-1");
        header.appendChild(drawer);

        // Original-Einbauorte merken
        const orig = {
            leftParent: left?.parentNode || null,
            leftNext: left?.nextSibling || null,
            topParent: topRow?.parentNode || null,
            topNext: topRow?.nextSibling || null
        };

        const mq = window.matchMedia("(max-width: 768px)");

        function intoDrawer() {
            if (left && left.parentNode !== drawer) drawer.appendChild(left);
            if (topRow && topRow.parentNode !== drawer) drawer.appendChild(topRow);
        }
        function backToHeader() {
            if (left && left.parentNode === drawer && orig.leftParent) {
                orig.leftParent.insertBefore(left, orig.leftNext);
            }
            if (topRow && topRow.parentNode === drawer && orig.topParent) {
                orig.topParent.insertBefore(topRow, orig.topNext);
            }
            closeDrawer();
        }
        function openDrawer() {
            drawer.hidden = false;
            header.classList.add("menu-open");
            toggle.setAttribute("aria-expanded", "true");
            window.updateHeaderOffset?.();
            requestAnimationFrame(() => {
                const first = drawer.querySelector("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
                (first || drawer).focus({ preventScroll: true });
            });
        }
        function closeDrawer() {
            drawer.hidden = true;
            header.classList.remove("menu-open");
            toggle.setAttribute("aria-expanded", "false");
            window.updateHeaderOffset?.();
        }

        function handleMQ(e) { e.matches ? intoDrawer() : backToHeader(); }
        mq.addEventListener("change", handleMQ);
        handleMQ(mq);

        toggle.addEventListener("click", () => (drawer.hidden ? openDrawer() : closeDrawer()));

        // Drawer schließen bei Außenklick / ESC
        document.addEventListener("click", (e) => { if (!header.contains(e.target)) closeDrawer(); });
        document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDrawer(); });
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", run, { once: true });
    } else {
        run();
    }
})();

/* *** Mobiler Drawer: Schließen bei Item-Klick/ESC *** */
(function initMobileMenuAutoclose() {
    const header = document.querySelector(".hero-header");
    const drawer = document.getElementById("mobile-menu");
    const toggleBtn = document.querySelector(".menu-toggle");
    if (!header || !drawer || !toggleBtn) return;

    const isOpen = () => header.classList.contains("menu-open");
    const openMenu = () => {
        header.classList.add("menu-open");
        toggleBtn.setAttribute("aria-expanded", "true");
        requestAnimationFrame(() => {
            const first = drawer.querySelector("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])");
            (first || drawer).focus({ preventScroll: true });
        });
    };
    const closeMenu = () => {
        header.classList.remove("menu-open");
        toggleBtn.setAttribute("aria-expanded", "false");
        setTimeout(() => { try { toggleBtn.focus(); } catch {} }, 0);
    };

    toggleBtn.addEventListener("click", () => (isOpen() ? closeMenu() : openMenu()));

    drawer.addEventListener("click", (e) => {
        const btnOrLink = e.target.closest("button, a");
        if (!btnOrLink) return;

        // Klick auf Dropdown-Trigger: Drawer offen lassen
        if (btnOrLink.closest(".dropdown") && !btnOrLink.closest(".dropdown-menu")) return;

        // Klick in einem Dropdown-Eintrag: Drawer schließen
        if (btnOrLink.closest(".dropdown-menu")) { closeMenu(); return; }

        // Sonstige Einträge: ebenfalls schließen
        closeMenu();
    });

    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });
})();

/* *** Mobiler Drawer: sicher nach Genre-Auswahl schließen *** */

(function enhanceMobileMenuGenreClose() {
    const header = document.querySelector(".hero-header");
    const drawer = document.getElementById("mobile-menu");
    const toggleBtn = document.querySelector(".menu-toggle");
    if (!header || !drawer || !toggleBtn) return;

    const isOpen = () => header.classList.contains("menu-open");
    const closeMenu = () => {
        header.classList.remove("menu-open");
        toggleBtn.setAttribute("aria-expanded", "false");
        setTimeout(() => { try { toggleBtn.focus(); } catch {} }, 0);
    };

    // 1: Ereignisse im Capture-Modus: Klick/Enter/Space in Dropdown-Menüs → schließen
    function maybeCloseFromEvent(e) {
        if (!isOpen()) return;
        const path = e.composedPath ? e.composedPath() : [];
        const inDropdownMenu =
            path.some((n) => n instanceof Element && n.closest && n.closest("#mobile-menu .dropdown-menu")) ||
            (e.target.closest && e.target.closest("#mobile-menu .dropdown-menu"));
        if (inDropdownMenu) setTimeout(closeMenu, 0);
    }

    document.addEventListener("click", maybeCloseFromEvent, true);
    document.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") maybeCloseFromEvent(e);
    }, true);

    // 2: Optionale globale Hooks (falls solche Funktionen existieren)
    ["setGenre", "applyGenre", "applyGenreFilter", "selectGenre"].forEach((name) => {
        const fn = window[name];
        if (typeof fn === "function") {
            window[name] = function (...args) {
                try { setTimeout(closeMenu, 0); } catch {}
                return fn.apply(this, args);
            };
        }
    });

    // 3: Optionales Custom-Event
    window.addEventListener("genre:selected", () => setTimeout(closeMenu, 0));
})();