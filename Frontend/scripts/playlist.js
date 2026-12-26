let userPlaylist = [];

/* Load the saved playlist from the server */
async function loadPlaylistFromServer() {
    const requestToken = getAuthToken();

    if (!requestToken) {
        sessionStorage.removeItem("cachedPlaylist");
        return [];
    }

    try {
        const response = await fetchPlaylist();

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return [];
        }

        if (!response.ok) {
            throw new Error(`Failed to load playlist: ${response.status}`);
        }

        const data = await response.json();

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return [];
        }
        const playlist = Array.isArray(data.queue) ? data.queue : [];

        /* Normalize playlist items */
        const normalizedPlaylist = playlist.map(item => ({
            id: item.itemId,
            episodeId: item.itemId,
            podcastId: item.podcastId,
            title: item.title,
            itemType: item.itemType,
            _playlistId: item._id,
            createdAt: item.createdAt
        }));

        /* Update the playlist cache */
        sessionStorage.setItem(
            "cachedPlaylist",
            JSON.stringify(normalizedPlaylist)
        );

        userPlaylist = normalizedPlaylist;

        /* Update the playlist interface */
        renderPlaybackQueue();
        updatePlaylistUISection();

        return normalizedPlaylist;
    } catch (error) {
        if (!isCurrentAuthSession(requestToken)) {
            return [];
        }

        console.error("Error loading playlist:", error);

        showNotification(
            "Could not load playlist. Server may be unavailable.",
            "error"
        );

        return [];
    }
}

/* Read the saved playlist cache */
function getPlaylist() {
    const cached = sessionStorage.getItem('cachedPlaylist');
    if (cached) {
        try {
            const items = JSON.parse(cached);
            return Array.isArray(items) ? items.filter(item => item && item.id != null) : [];
        } catch (e) {
            console.warn("Failed to parse cached playlist", e);
        }
    }
    return [];
}

/* Check whether an episode is saved */
function isInPlaylist(episode) {
    const episodeId = typeof episode === 'object' ? episode?.id : episode;
    if (!episodeId) return false;

    const playlist = getPlaylist();
    return playlist.some(item => String(item.id) === String(episodeId));
}

/**
 * Adds an episode to the user's saved playlist.
 * @param {Object} episode
 * @returns {Promise<boolean>}
 */
async function addToPlaylist(episode) {
    const requestToken = getAuthToken();

    if (!requestToken) {
        showNotification(
            "Please log in to add episodes to playlist.",
            "info"
        );

        return false;
    }

    /* Normalize episode identifiers */
    const episodeId = String(episode?.id ?? "").trim();

    const podcastId = String(
        episode?.podcast_id ?? episode?.podcastId ?? ""
    ).trim();

    if (!episodeId || !podcastId) {
        showNotification("Episode was not found.", "error");
        return false;
    }

    /* Prepare playlist data */
    const playlistData = {
        itemType: "episode",
        itemId: episodeId,
        podcastId,
        title: episode.title || "Unknown title"
    };

    try {
        const response = await createPlaylistItem(playlistData);

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return false;
        }

        if (response.status === 409) {
            showNotification(
                "This episode is already in your playlist.",
                "info"
            );

            return false;
        }

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return false;
        }

        /* Create the cached playlist item */
        const newPlaylistItem = {
            id: episodeId,
            episodeId,
            podcastId,
            title: playlistData.title,
            _playlistId: data.queueItem._id
        };

        /* Update the playlist cache */
        const currentPlaylist = getPlaylist();
        const updatedPlaylist = [...currentPlaylist, newPlaylistItem];

        sessionStorage.setItem(
            "cachedPlaylist",
            JSON.stringify(updatedPlaylist)
        );

        userPlaylist = updatedPlaylist;

        /* Update the playlist interface */
        renderPlaybackQueue();
        updatePlaylistButton(episodeId);
        updatePlaylistUISection();

        showNotification(
            "Episode added to playlist successfully!",
            "success"
        );

        return true;
    } catch (error) {
        if (!isCurrentAuthSession(requestToken)) {
            return false;
        }

        console.error("Error adding to playlist:", error);
        showNotification("Error adding to playlist.", "error");

        return false;
    }
}

/**
 * Removes an episode from the user's saved playlist.
 * @param {Object|string|number} episode
 * @returns {Promise<boolean>}
 */
async function removeFromPlaylist(episode) {
    const requestToken = getAuthToken();

    if (!requestToken) {
        showNotification(
            "Please log in to remove episodes from playlist.",
            "info"
        );

        return false;
    }

    /* Resolve the episode ID */
    const episodeId = String(
        (typeof episode === "object" ? episode?.id : episode) ?? ""
    ).trim();

    if (!episodeId) {
        showNotification("Episode was not found.", "error");
        return false;
    }

    /* Find the cached playlist item */
    const currentPlaylist = getPlaylist();

    const foundItem = currentPlaylist.find(
        item => String(item.id) === episodeId
    );

    if (!foundItem) {
        showNotification("Episode was not found in playlist.", "error");
        return false;
    }

    const playlistId = foundItem._playlistId || foundItem._id;

    if (!playlistId) {
        showNotification("Episode from playlist was not found.", "error");
        return false;
    }

    try {
        const response = await deletePlaylistItem(playlistId);

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return false;
        }

        if (response.status === 404) {
            showNotification(
                "Episode was not found on server, removing from cache anyway.",
                "info"
            );
        } else if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        /* Remove the episode from the cache */
        const updatedPlaylist = getPlaylist().filter(
            item => String(item.id) !== episodeId
        );

        sessionStorage.setItem(
            "cachedPlaylist",
            JSON.stringify(updatedPlaylist)
        );

        userPlaylist = updatedPlaylist;

        /* Update the playlist interface */
        renderPlaybackQueue();
        updatePlaylistButton(episodeId);
        updatePlaylistUISection();

        showNotification(
            "Episode removed from playlist successfully.",
            "success"
        );

        return true;
    } catch (error) {
        if (!isCurrentAuthSession(requestToken)) {
            return false;
        }

        console.error("Error removing from playlist:", error);
        showNotification("Error removing from playlist.", "error");

        return false;
    }
}

async function togglePlaylistItem(episode) {
    const requestToken = getAuthToken();

    if (isInPlaylist(episode)) {
        await removeFromPlaylist(episode);
    } else {
        const success = await addToPlaylist(episode);
        if (success && isCurrentAuthSession(requestToken)) {
            renderPlaybackQueue();
            updatePlaylistButton(episode.id);
        }
    }
}

/* Update the playlist button */
function updatePlaylistButton(episodeId) {
    const playlistBtn = document.getElementById("playlist-btn");
    if (!playlistBtn) return;

    let currentEpisodeId = null;

    if (episodeId) {
        currentEpisodeId = episodeId;
    }

    if (currentEpisodeId && isInPlaylist(currentEpisodeId)) {
        playlistBtn.textContent = "✓ IN PLAYLIST";
        playlistBtn.classList.add("in-playlist");
    } else {
        playlistBtn.textContent = "+ ADD TO PLAYLIST";
        playlistBtn.classList.remove("in-playlist");
    }
}

/* Render the saved playlist */
function updatePlaylistUISection() {
    const token = getAuthToken();
    const playlistContainer = document.getElementById("playlist-section-list");

    if (!playlistContainer) return;

    if (!token) {
        playlistContainer.innerHTML = '<p class="no-playlist">PLEASE LOG IN TO SEE YOUR PLAYLIST.</p>';
        return;
    }

    const playlist = getPlaylist();
    playlistContainer.innerHTML = "";

    if (playlist.length === 0) {
        playlistContainer.innerHTML = '<p class="no-playlist">YOUR PLAYLIST IS EMPTY.</p>';
        return;
    }

    playlist.forEach((episode, index) => {
        /* Create the playlist entry */
        const item = document.createElement("div");
        item.className = "playlist-episode";

        const info = document.createElement("div");
        info.className = "playlist-episode-info";

        const number = document.createElement("span");
        number.className = "playlist-index";
        number.textContent = `${index + 1}.`;

        const title = document.createElement("span");
        title.className = "playlist-title";
        title.textContent = episode.title || "Unknown episode";

        const actions = document.createElement("div");
        actions.className = "playlist-episode-actions";

        const playButton = document.createElement("button");
        playButton.type = "button";
        playButton.className = "playlist-play-btn";
        playButton.dataset.index = String(index);
        playButton.title = "Play";
        playButton.textContent = "▶";

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "playlist-remove-btn";
        removeButton.dataset.id = String(episode.id);
        removeButton.title = "Remove";
        removeButton.textContent = "✕";

        /* Connect the playlist controls */
        playButton.addEventListener("click", () => {
            playSavedEpisodes(getPlaylist(), episode.id);
        });

        removeButton.addEventListener("click", async () => {
            await removeFromPlaylist(episode);
        });

        info.append(number, title);
        actions.append(playButton, removeButton);
        item.append(info, actions);
        playlistContainer.appendChild(item);
    });
}

function createPlaylistSection() {
    if (document.getElementById("playlist-section")) return;

    const main = document.getElementById("main");
    if (!main) return;

    const playlistSection = document.createElement("section");
    playlistSection.id = "playlist-section";
    playlistSection.className = "section";
    const token = getAuthToken();
    const initialContent = token ? '' : '<p class="no-playlist">PLEASE LOG IN TO SEE YOUR PLAYLIST.</p>';

    playlistSection.innerHTML = `
        <h2>YOUR PLAYLIST</h2>
        <div class="playlist-container">
            <button class="button" id="playlist-clear-btn" title="Clear playlist">CLEAR ALL</button>
            <div id="playlist-section-list" class="playlist-list">${initialContent}</div>
        </div>
    `;

    main.appendChild(playlistSection);

    /* Clear saved playlist items */
    document.getElementById("playlist-clear-btn")?.addEventListener("click", async () => {
        const token = getAuthToken();
        if (!token) {
            showNotification("You should be logged in to clear your playlist", "info");
            showSection("login");
            return;
        }

        if (!confirm("Clear your entire playlist?")) return;

        const playlist = getPlaylist();
        for (const item of playlist) {
            /* Stop clearing items after a session change */
            if (!isCurrentAuthSession(token)) {
                return;
            }

            await removeFromPlaylist(item);
        }
    });
}

/* Initialize the saved playlist */
document.addEventListener("DOMContentLoaded", () => {
    createPlaylistSection();

    /* Load the playlist for authenticated users */
    const token = getAuthToken();
    if (token) {
        setTimeout(() => {
            loadPlaylistFromServer();
        }, 100);
    }

    /* Add the playlist navigation button */
    const leftActions = document.querySelector(".left-actions");
    if (leftActions) {
        const playlistNavBtn = document.createElement("button");
        playlistNavBtn.type = "button";
        playlistNavBtn.className = "button";
        playlistNavBtn.setAttribute("data-action", "playlist");
        playlistNavBtn.textContent = "PLAYLIST";

        playlistNavBtn.addEventListener("click", () => {
            const token = getAuthToken();
            if (!token) {
                showNotification("Please log in to see your playlist.", "info");
                showSection("login");
                window.history.pushState({}, '', '/login');
                return;
            }
            showPlaylistPage();
        });

        const favoritesBtn = document.querySelector('[data-action="favorites"]');
        if (favoritesBtn) {
            favoritesBtn.insertAdjacentElement('afterend', playlistNavBtn);
        } else {
            leftActions.appendChild(playlistNavBtn);
        }
    }

    /* Synchronize the navigation with authentication */
    const originalUpdateAuthUI = window.updateAuthUI;
    window.updateAuthUI = function() {
        if (originalUpdateAuthUI) originalUpdateAuthUI();

        const token = getAuthToken();
        const playlistNavBtn = document.querySelector('[data-action="playlist"]');
        const playlistSection = document.getElementById("playlist-section");

        if (playlistNavBtn) {
            playlistNavBtn.style.display = token ? "inline-block" : "none";
        }

        if (token) {
            loadPlaylistFromServer().catch((err) => {});
            if (playlistSection && playlistSection.classList.contains('active')) {
                updatePlaylistUISection();
            }
        } else {
            userPlaylist = [];
            if (playlistSection && playlistSection.classList.contains('active')) {
                const playlistContainer = document.getElementById("playlist-section-list");
                if (playlistContainer) {
                    playlistContainer.innerHTML = '<p class="no-playlist">PLEASE LOG IN TO SEE YOUR PLAYLIST.</p>';
                }
            }
        }
    };
    setTimeout(initPlaylistOnLoad, 200);
});

function initPlaylistOnLoad() {
    const token = getAuthToken();
    const path = window.location.pathname;

    if (token && path === '/playlist') {

        loadPlaylistFromServer().then(() => {
            /* Keep navigation within the current session */
            if (!isCurrentAuthSession(token) || window.location.pathname !== path) {
                return;
            }

            showSection("playlist-section");
            updatePlaylistUISection();
        }).catch(err => {
            if (isCurrentAuthSession(token)) {
                console.error("Error loading playlist on page load:", err);
            }
        });
    }
}


window.loadPlaylistFromServer = loadPlaylistFromServer;
window.getPlaylist = getPlaylist;
window.isInPlaylist = isInPlaylist;
window.addToPlaylist = addToPlaylist;
window.removeFromPlaylist = removeFromPlaylist;
window.togglePlaylistItem = togglePlaylistItem;
window.updatePlaylistButton = updatePlaylistButton;
window.updatePlaylistUISection = updatePlaylistUISection;
