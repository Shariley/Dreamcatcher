/* *** Sections umschalten (Home/Ergebnisse/Details/Favoriten) und UI-Zustände pflegen *** */
function showSection(sectionId) {

    /* Update search result count visibility */
    document.body.classList.toggle(
        "view-search-results",
        sectionId === "results"
    );

    document.querySelectorAll(".section").forEach((section) => {
        section.classList.remove("active");
        section.style.display = "none";
    });

    // Favoriten: eigene Behandlung + UI aktualisieren
    if (sectionId === "favorites-section") {
        const favSection = document.getElementById("favorites-section");
        if (favSection) {
            favSection.style.display = "block";
            favSection.classList.add("active");
        }
        document.getElementById("podcast-list")?.style && (document.getElementById("podcast-list").style.display = "none");
        updateFavoritesUI?.();
        updateFavoriteButton?.();
        return;
    }

    // Ergebnisliste i. d. R. anzeigen, außer in den Details
    const list = document.getElementById("podcast-list");
    if (sectionId === "podcast-details-section") {
        if (list) list.style.display = "none";
    } else {
        if (list) list.style.display = "";
    }

    const target = document.getElementById(sectionId);
    if (target) {
        target.classList.add("active");
        target.style.display = "block";
    }

    // Hintergrund (GIF) nur auf Home
    document.body.classList.toggle("view-home", sectionId === "home");

    // Startseite: Suggestions laden (falls noch leer)
    if (sectionId === "home") {
        const grid = document.getElementById("home-suggestions-grid");
        if (grid && !grid.children.length && typeof loadSleepPicks === "function") {
            loadSleepPicks(); // aus sugg.js
        }
    }
}

/* *** aktive Section/Scrollzustand merken; (werden von podcast_seite.js genutzt) *** */

function __getActiveSection() {
    const el = document.querySelector(".section.active");
    return el?.id || (sessionStorage.getItem("lastSearchResults") ? "results" : "home");
}

function __rememberReturnPoint() {
    const origin = __getActiveSection();
    const y = window.scrollY || 0;
    sessionStorage.setItem("returnSection", origin);
    sessionStorage.setItem("returnScrollY", String(y));
}

// Geschützte Funktionen nur mit Token ausführen
function showFavorites() {
    const token = getAuthToken();
    if (!token) {
        showNotification("Please log in to see your favorites.", "info");
        showSection("login");
        return;
    }
    showSection("favorites-section");
    window.history.pushState({}, '', '/favorites');
    updateFavoritesUI?.();
}

function showProfilePage() {
    const token = getAuthToken();
    if (!token) {
        showNotification("Please log in to see your profile.", "info");
        showSection("login");
        return;
    }
    loadProfileData();
    showSection('profile-page');
    window.history.pushState({}, '', '/profile');
}

function showSettingsPage() {
    const token = getAuthToken();
    if (!token) {
        showNotification("Please log in to see your settings.", "info");
        showSection("login");
        return;
    }
    showSection('account-page');
    window.history.pushState({}, '', '/account-settings');
}

function showPlaylistPage() {
    const token = getAuthToken();
    if (!token) {
        showNotification("Please log in to see your playlist.", "info");
        showSection("login");
        window.history.pushState({}, '', '/login');
        return;
    }

    showSection("playlist-section");
    window.history.pushState({}, '', '/playlist');

    if (typeof window.updatePlaylistUISection === 'function') {
        window.updatePlaylistUISection();
    }
}

window.showPlaylistPage = showPlaylistPage;
