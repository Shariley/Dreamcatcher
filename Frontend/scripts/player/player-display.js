/* Mobile queue breakpoint */
const MOBILE_QUEUE_MAX_WIDTH = 725;
let playerDisplayInitialized = false;
let titleRenderRevision = 0;

/* Synchronize the queue sidebar and toggle button */
function syncPlaybackQueueDisplay() {
    const sidebar = document.getElementById("playlist-sidebar");
    const group = document.querySelector(".playlist-group");
    const toggle = group?.querySelector(".playlist-toggle") || document.querySelector(".playlist-toggle");
    const counter = group?.querySelector(".playlist-indicator") || document.querySelector(".playlist-indicator");

    if (!sidebar) {
        return;
    }

    /* Reflect the open state */
    const isOpen = sidebar.classList.contains("open");
    toggle?.setAttribute("aria-expanded", String(isOpen));

    /* Hide queue controls when the mobile sidebar is open */
    const hideControls = window.innerWidth <= MOBILE_QUEUE_MAX_WIDTH && isOpen;

    if (group instanceof HTMLElement) {
        group.style.display = hideControls ? "none" : "flex";
    } else {
        if (toggle instanceof HTMLElement) {
            toggle.style.display = hideControls ? "none" : "inline-block";
        }

        if (counter instanceof HTMLElement) {
            counter.style.display = hideControls ? "none" : "";
        }
    }
}

/* Toggle the playback queue sidebar */
function togglePlaylist() {
    const sidebar = document.getElementById("playlist-sidebar");

    if (!sidebar) {
        return;
    }

    sidebar.classList.toggle("open");
    syncPlaybackQueueDisplay();
}

/* Close the playback queue sidebar */
function closePlaylist() {
    const sidebar = document.getElementById("playlist-sidebar");

    if (!sidebar) {
        return;
    }

    sidebar.classList.remove("open");
    syncPlaybackQueueDisplay();
}

/**
 * Handles the queue toggle for the current user.
 * @param {Event} event
 */
function handlePlaylistToggle(event) {
    if (!getAuthToken()) {
        event.preventDefault();
        event.stopPropagation();

        showNotification("Please log in to view your playlist.", "info");
        showSection("login");
        window.history.pushState({}, "", "/login");

        return;
    }

    togglePlaylist();
}

/**
 * Displays the selected episode title.
 * @param {string} [text=""]
 */
function setNowPlayingTitle(text = "") {
    const titleElement = document.getElementById("nowPlaying");

    if (!titleElement) {
        return;
    }

    const title = String(text || "");
    const revision = ++titleRenderRevision;

    /* Reset the title before measuring its width */
    titleElement.dataset.full = title;
    titleElement.classList.remove("is-marquee");
    titleElement.textContent = title;

    requestAnimationFrame(() => {
        /* Ignore measurements of older titles */
        if (revision !== titleRenderRevision) {
            return;
        }

        if (titleElement.scrollWidth <= titleElement.clientWidth + 1) {
            return;
        }

        /* Create two title tracks for continuous scrolling */
        const titleInner = document.createElement("span");
        titleInner.className = "title-inner";

        const titleTrack = document.createElement("span");
        titleTrack.className = "title-track";
        titleTrack.textContent = title;

        const duplicateTrack = document.createElement("span");
        duplicateTrack.className = "title-track";
        duplicateTrack.textContent = title;
        duplicateTrack.setAttribute("aria-hidden", "true");

        titleInner.append(titleTrack, duplicateTrack);
        titleElement.replaceChildren(titleInner);
        titleElement.classList.add("is-marquee");
    });
}

/* Recalculate the display when the window changes size */
function updatePlayerDisplay() {
    const titleElement = document.getElementById("nowPlaying");

    if (titleElement) {
        setNowPlayingTitle(titleElement.dataset.full ?? titleElement.textContent ?? "");
    }

    syncPlaybackQueueDisplay();
}

/* Initialize the player display */
function setupPlayerDisplay() {
    if (playerDisplayInitialized) {
        return;
    }

    playerDisplayInitialized = true;

    const sidebar = document.getElementById("playlist-sidebar");

    /* Track external sidebar changes, including logout */
    if (sidebar) {
        const observer = new MutationObserver(syncPlaybackQueueDisplay);
        observer.observe(sidebar, {
            attributes: true,
            attributeFilter: ["class"]
        });
    }

    window.addEventListener("resize", updatePlayerDisplay);
    updatePlayerDisplay();
}

document.addEventListener("DOMContentLoaded", setupPlayerDisplay);

/* Expose the sidebar control used by HTML */
window.closePlaylist = closePlaylist;
