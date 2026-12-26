// @ts-check

"use strict";

/**
 * @typedef {Object} PodcastEpisode
 * @property {string|number} [id]
 * @property {string} [title]
 * @property {string|number} [podcast_id]
 * @property {string|number} [podcastId]
 */

/**
 * @typedef {Object} PodcastInfo
 * @property {string|number} [id]
 * @property {string|number} [podcast_id]
 * @property {string} [title]
 * @property {string} [podcast_title]
 * @property {string} [description]
 * @property {string} [podcast_description]
 * @property {PodcastEpisode[]} [episodes]
 * @property {PodcastEpisode[]} [data]
 */

/**
 * @typedef {Object} PodcastDetailsResponse
 * @property {PodcastInfo} data
 */

/**
 * Load and display podcast details.
 * @param {string|number} podcastId
 */
async function showPodcastDetails(podcastId) {
    try {

        /* Save navigation state */
        const activeSection = document.querySelector(".section.active");
        const fromId = activeSection
            ? activeSection.id
            : (sessionStorage.getItem("lastSearchResults") ? "results" : "home");
        sessionStorage.setItem("returnSection", fromId);
        sessionStorage.setItem("returnScrollY", String(window.scrollY || window.pageYOffset || 0));

        /* Update browser history */
        try {
            const y = parseInt(sessionStorage.getItem("returnScrollY") || "0", 10);
            history.pushState({view: "details", origin: fromId, scrollY: y}, "", "#details-" + podcastId);
        } catch {
            // Continue if browser history cannot be updated.
        }

        /* Show details section */
        const listEl = document.getElementById("podcast-list");
        if (listEl) listEl.style.display = "none";
        showSection("podcast-details-section");

        /* Create back button */
        const detailsSection = document.getElementById("podcast-details-section");
        if (detailsSection && !detailsSection.querySelector(".back-btn")) {
            const backBtn = document.createElement("button");
            backBtn.type = "button";
            backBtn.className = "button back-btn";
            backBtn.textContent = "← Back to list";
            backBtn.addEventListener("click", () => {
                if (typeof backToList === "function") backToList();
                else if (window.backToList) window.backToList();
            });
            detailsSection.insertBefore(backBtn, detailsSection.firstChild);
        }

        /* Reset scroll position */
        window.scrollTo({top: 0, behavior: "auto"});

        /* Fetch and render details */
        const detailsContainer = document.getElementById("podcast-details");

        if (!detailsContainer) {
            console.error("Details container not found");
            showNotification("Error loading podcast details", "error");
            return;
        }

        const details = await loadPodcastDetails(podcastId);
        displayPodcastDetails(details);

    } catch (error) {
        console.error("Error loading podcast details:", error);
        showNotification("Error loading podcast details", "error");
    }
}

/* Back navigation */
(function () {
    function goBackSmart() {
        const st = history.state;
        if (st && st.view === "details") {
            history.back();
            return;
        }
        sessionStorage.setItem("returnOnLoad", "1");
        location.href = "index.html#return";
    }

    /* Handle back actions */
    document.addEventListener("click", (e) => {
        if (!(e.target instanceof Element)) return;

        const el = e.target.closest(
            '[data-action="back-to-list"], #back-to-list'
        );

        if (!el) return;

        e.preventDefault();
        goBackSmart();
    });
})();

/**
 * Render podcast information and episodes.
 * @param {PodcastDetailsResponse|PodcastInfo} details
 */
function displayPodcastDetails(details) {
    const detailsContainer = document.getElementById("podcast-details");
    if (!detailsContainer) {
        console.error("Details container not found");
        return;
    }

    /* Reset details container */
    detailsContainer.className = "details-card";
    detailsContainer.innerHTML = "";

    /* Normalize API response */
    /** @type {PodcastInfo} */
    const podcastInfo = "data" in details &&
    details.data &&
    !Array.isArray(details.data)
        ? details.data
        : /** @type {PodcastInfo} */ (details);

    /* Render podcast title */
    const titleElement = document.createElement("h2");
    titleElement.textContent = podcastInfo.title || podcastInfo.podcast_title || "Unknown title";
    detailsContainer.appendChild(titleElement);

    /* Render podcast description */
    const description = podcastInfo.description || podcastInfo.podcast_description;

    if (description) {
        const descriptionElement = document.createElement("p");

        descriptionElement.textContent = description;
        descriptionElement.classList.add("podcast-description");

        detailsContainer.appendChild(descriptionElement);
    }

    /* Render episode list */
    const episodes = podcastInfo.episodes || podcastInfo.data;
    if (Array.isArray(episodes) && episodes.length > 0) {
        const episodesTitle = document.createElement("h3");
        episodesTitle.textContent = "Episoden:";
        detailsContainer.appendChild(episodesTitle);

        const episodesList = document.createElement("ul");
        episodesList.className = "episode-list";

        episodes.forEach((episode, index) => {
            const episodeItem = document.createElement("li");
            episodeItem.className = "episode-item";

            /* Create episode layout */
            const episodeContainer = document.createElement("div");
            episodeContainer.style.display = "flex";
            episodeContainer.style.justifyContent = "space-between";
            episodeContainer.style.alignItems = "center";
            episodeContainer.style.width = "100%";

            /* Create playback button */
            const episodeLink = document.createElement("button");

            episodeLink.type = "button";
            episodeLink.className = "episode-link";
            episodeLink.textContent = episode.title || "Unknown episode.";

            episodeLink.setAttribute(
                "aria-label",
                `Play episode: ${episode.title || "Unknown episode"}`
            );

            episodeLink.style.flexGrow = "1";
            episodeLink.style.marginRight = "10px";

            /* Handle episode playback */
            episodeLink.addEventListener("click", async (e) => {
                e.preventDefault();
                e.stopPropagation();
                const podcastId = podcastInfo.id || podcastInfo.podcast_id;
                if (!podcastId) {
                    console.error("Podcast ID not available.");
                    showNotification("Podcast ID not available.", "error");
                    return;
                }
                try {
                    await playEpisode?.(podcastId, index);
                } catch (err) {
                    console.error(err);
                    showNotification("Play error, please try again.", "error");
                }
            });

            /* Create episode actions menu */
            const episodeActionsTrigger = document.createElement("div");
            episodeActionsTrigger.textContent = "⋮";
            episodeActionsTrigger.title = "More";
            episodeActionsTrigger.className = "episode-actions-trigger";
            episodeActionsTrigger.style.position = "relative";

            const episodeActionsMenu = document.createElement("div");
            episodeActionsMenu.className = "episode-actions-menu";
            episodeActionsMenu.style.display = "none";

            /* Define available actions */
            const options = [
                {
                    text: "Add to playlist",
                    action: () => {
                        const token = getAuthToken();

                        /* Check authentication */
                        if (!token) {
                            showNotification("You should be logged in, to add episodes.", "info");
                            showSection("login");
                            window.history.pushState({}, "", "/login");
                            return;
                        }

                        const selectedEpisode = {
                            ...episode,
                            podcast_id: episode.podcast_id ?? episode.podcastId ??
                                podcastInfo.id ?? podcastInfo.podcast_id
                        };

                        if (typeof window.addEpisodeToQueue === "function") {
                            window.addEpisodeToQueue(selectedEpisode);
                        }

                        if (typeof window.togglePlaylistItem === 'function') {
                            window.togglePlaylistItem(selectedEpisode);
                        }
                    }
                }
            ];

            /* Render menu items */
            options.forEach((option) => {
                const optionElement = document.createElement("div");
                optionElement.textContent = option.text;
                optionElement.addEventListener("click", (e) => {
                    e.stopPropagation();
                    option.action();
                    episodeActionsMenu.style.display = "none";
                });
                episodeActionsMenu.appendChild(optionElement);
            });

            /* Toggle episode menu */
            episodeActionsTrigger.addEventListener("click", (e) => {
                e.stopPropagation();

                document.querySelectorAll(".episode-actions-menu").forEach((menu) => {
                    if (menu instanceof HTMLElement && menu !== episodeActionsMenu) {
                        menu.style.display = "none";
                    }
                });

                const willShow = episodeActionsMenu.style.display === "none";
                episodeActionsMenu.style.display = willShow ? "block" : "none";
            });

            /* Close menu on outside click */
            document.addEventListener("click", (e) => {
                if (!(e.target instanceof Node)) return;

                if (
                    !episodeActionsTrigger.contains(e.target) &&
                    !episodeActionsMenu.contains(e.target)
                ) {
                    episodeActionsMenu.style.display = "none";
                }
            });

            /* Assemble episode item */
            episodeActionsTrigger.appendChild(episodeActionsMenu);
            episodeContainer.appendChild(episodeLink);
            episodeContainer.appendChild(episodeActionsTrigger);
            episodeItem.appendChild(episodeContainer);
            episodesList.appendChild(episodeItem);
        });

        detailsContainer.appendChild(episodesList);
    } else {
        const noEpisodes = document.createElement("p");
        noEpisodes.textContent = "No episodes available.";
        detailsContainer.appendChild(noEpisodes);
    }
}

/**
 * Loads and stores podcast details.
 * @param {string|number} podcastId
 * @returns {Promise<PodcastDetailsResponse|PodcastInfo>}
 */
async function loadPodcastDetails(podcastId) {
    const data = await fetchFyydEpisodes(podcastId);

    sessionStorage.setItem(
        "podcastDetails",
        JSON.stringify(data)
    );

    return data;
}

/* Restore previous view */
function backToList() {
    const origin = sessionStorage.getItem("returnSection") || "home";
    const scrollY = parseInt(sessionStorage.getItem("returnScrollY") || "0", 10);
    showSection(origin);
    requestAnimationFrame(() => {
        window.scrollTo({top: isNaN(scrollY) ? 0 : scrollY, left: 0, behavior: "auto"});
    });
}

/* Expose global functions */
window.showPodcastDetails = showPodcastDetails;
window.backToList = backToList;
