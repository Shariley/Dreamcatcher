/**
 * @typedef {Object} FavoriteEpisode
 * @property {string|number} id
 * @property {string|number} [episodeId]
 * @property {string|number|null} [podcast_id]
 * @property {string|number|null} [podcastId]
 * @property {string|null} [title]
 * @property {string} [audio]
 * @property {string} [audio_url]
 * @property {string} [enclosure]
 * @property {string} [url]
 * @property {string} [podcast_title]
 * @property {string} [_favoriteId]
 * @property {string} [_id]
 * @property {string} [createdAt]
 */
/**
 * @typedef {Object} FavoriteServerItem
 * @property {string|number} episodeId
 * @property {string|number|null} podcastId
 * @property {string|null} title
 * @property {string} _id
 * @property {string} [createdAt]
 */
/* Favorites cache key */
const FAVORITES_CACHE_KEY = "cachedFavorites";

/**
 * Reads favorites from the session cache.
 * @returns {FavoriteEpisode[]}
 */
function getFavorites() {
    try {
        const cached = sessionStorage.getItem(FAVORITES_CACHE_KEY);
        const items = cached ? JSON.parse(cached) : [];

        return Array.isArray(items)
            ? items.filter(item => item && (typeof item.id === "string" || typeof item.id === "number"))
            : [];
    } catch (error) {
        console.warn("Failed to parse cached favorites:", error);
        return [];
    }
}

/**
 * Checks whether an episode is saved as a favorite.
 * @param {FavoriteEpisode|string|number|null} [episode]
 * @returns {boolean}
 */
function isFavorite(episode) {
    const episodeId = typeof episode === "object"
        ? episode?.id
        : episode;

    if (episodeId === null || episodeId === undefined || episodeId === "") {
        return false;
    }

    return getFavorites().some(
        favorite => String(favorite.id) === String(episodeId)
    );
}

/* Refresh the favorites interface */
function forceRefreshFavorites() {
    updateFavoritesUI();
    updateFavoriteButton();
}

/**
 * Loads favorites from the server.
 * @returns {Promise<FavoriteEpisode[]>}
 */
async function loadFavoritesFromServer() {
    const requestToken = getAuthToken();

    if (!requestToken) {
        sessionStorage.removeItem(FAVORITES_CACHE_KEY);
        return [];
    }

    try {
        const response = await fetchFavorites();

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return [];
        }

        if (!response.ok) {
            throw new Error(`Failed to load favorites: ${response.status}`);
        }

        const data = await response.json();

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return [];
        }

        /** @type {FavoriteServerItem[]} */
        const favorites = Array.isArray(data.favorites) ? data.favorites : [];

        /* Normalize favorite items */
        const normalizedFavorites = favorites.map(favorite => ({
            id: favorite.episodeId,
            episodeId: favorite.episodeId,
            podcast_id: favorite.podcastId,
            podcastId: favorite.podcastId,
            title: favorite.title,
            _favoriteId: favorite._id,
            createdAt: favorite.createdAt
        }));

        /* Update the favorites cache */
        saveFavorites(normalizedFavorites);

        /* Update the favorites interface */
        updateFavoritesUI();
        updateFavoriteButton();

        return normalizedFavorites;
    } catch (error) {
        if (!isCurrentAuthSession(requestToken)) {
            return [];
        }

        console.error("Error loading favorites:", error);
        return [];
    }
}

/**
 * Updates the local favorites cache.
 * @param {FavoriteEpisode[]} favorites
 */
function saveFavorites(favorites) {
    sessionStorage.setItem(FAVORITES_CACHE_KEY, JSON.stringify(favorites));
}

/**
 * Adds an episode to the user's favorites.
 * @param {FavoriteEpisode} episode
 * @returns {Promise<boolean>}
 */
async function addFavorite(episode) {
    const requestToken = getAuthToken();

    if (!requestToken) {
        showNotification(
            "Please log in to save favorite podcasts.",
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

    /* Prepare favorite data */
    const favoriteData = {
        episodeId,
        podcastId,
        title: episode.title || "Unknown title"
    };

    try {
        const response = await createFavorite(favoriteData);

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return false;
        }

        if (response.status === 409) {
            showNotification(
                "This episode is already in your favorite list.",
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

        /* Create the cached favorite item */
        /** @type {FavoriteEpisode} */
        const newFavorite = {
            id: episodeId,
            podcast_id: podcastId,
            podcastId,
            title: favoriteData.title,
            audio: getFavoriteAudioUrl(episode),
            _favoriteId: data.favorite._id
        };

        /* Update the favorites cache */
        const currentFavorites = getFavorites();
        const updatedFavorites = [...currentFavorites, newFavorite];

        saveFavorites(updatedFavorites);

        showNotification("Favorite added successfully!", "success");

        return true;
    } catch (error) {
        if (!isCurrentAuthSession(requestToken)) {
            return false;
        }

        console.error("Error adding favorite:", error);
        showNotification("Error adding favorite.", "error");

        return false;
    }
}

/**
 * Removes an episode from the user's favorites.
 * @param {FavoriteEpisode|string|number|null} episode
 * @returns {Promise<boolean>}
 */
async function removeFavorite(episode) {
    const requestToken = getAuthToken();

    if (!requestToken) {
        showNotification(
            "Please log in to remove favorite podcasts.",
            "info"
        );

        return false;
    }

    /* Resolve the episode ID */
    const episodeId = String(
        (typeof episode === "object" ? episode?.id : episode) ?? ""
    ).trim();

    if (!episodeId) {
        showNotification("Episode was not found in favorites.", "error");
        return false;
    }

    /* Find the cached favorite */
    const currentFavorites = getFavorites();

    const foundFavorite = currentFavorites.find(
        favorite => String(favorite.id) === episodeId
    );

    if (!foundFavorite) {
        showNotification("Episode was not found in cache.", "error");
        return false;
    }

    const favoriteId = foundFavorite._favoriteId || foundFavorite._id;

    if (!favoriteId) {
        showNotification("Favorite episode was not found.", "error");
        return false;
    }

    try {
        const response = await deleteFavorite(favoriteId);

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return false;
        }

        if (response.status === 404) {
            showNotification(
                "Favorite was not found on server, removing from cache anyway.",
                "info"
            );
        } else if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        /* Remove the favorite from the cache */
        const updatedFavorites = getFavorites().filter(
            favorite => String(favorite.id) !== episodeId
        );

        saveFavorites(updatedFavorites);

        /* Update the favorites interface */
        updateFavoritesUI();
        updateFavoriteButton(episodeId);

        return true;
    } catch (error) {
        if (!isCurrentAuthSession(requestToken)) {
            return false;
        }

        console.error("Error removing favorite:", error);
        showNotification("Error removing favorite.", "error");

        return false;
    }
}

/**
 * Adds or removes an episode from favorites.
 * @param {FavoriteEpisode} episode
 */
async function toggleFavorite(episode) {
    const requestToken = getAuthToken();

    if (isFavorite(episode)) {
        await removeFavorite(episode);
    } else {
        const success = await addFavorite(episode);
        if (success && isCurrentAuthSession(requestToken)) {
            updateFavoritesUI();
            updateFavoriteButton(episode.id);
        }
    }
}

/**
 * Resolves an episode's available audio URL.
 * @param {PlaybackQueueEpisode} episode
 * @returns {string|undefined}
 */
function getFavoriteAudioUrl(episode) {
    return episode.audio || episode.audio_url || episode.enclosure || episode.url;
}

/**
 * Updates the player's favorite button.
 * @param {string|number|null} [episodeId]
 */
function updateFavoriteButton(episodeId) {
    const favoriteButton = document.getElementById("favorite-btn");

    if (!favoriteButton) {
        return;
    }

    /* Resolve the active episode */
    let currentEpisodeId = episodeId ?? null;

    if (currentEpisodeId === null) {
        currentEpisodeId = getSelectedQueueEpisode()?.id ?? currentEpisodes[currentEpisodeIndex]?.id ?? null;
    }

    /* Match the audio source when no episode is selected */
    if (currentEpisodeId === null) {
        const audio = document.getElementById("audio");

        if (audio instanceof HTMLAudioElement && audio.src) {
            const currentEpisode = getFavorites().find(
                episode => getFavoriteAudioUrl(episode) === audio.src
            );

            currentEpisodeId = currentEpisode?.id ?? null;
        }
    }

    /* Display the favorite state */
    const favorited = isFavorite(currentEpisodeId);

    favoriteButton.textContent = favorited ? "❤" : "♡";
    favoriteButton.classList.toggle("favorited", favorited);
}

/**
 * Plays a favorite using the current playback queue.
 * @param {FavoriteEpisode} selectedEpisode
 */
function playFavoriteEpisode(selectedEpisode) {
    return playSavedEpisodes(getFavorites(), selectedEpisode.id);
}

/* Render the saved favorites */
function updateFavoritesUI() {
    const favoritesList = document.getElementById("favorites-list");

    if (!favoritesList) {
        return;
    }

    const favorites = getFavorites();

    favoritesList.replaceChildren();

    if (favorites.length === 0) {
        const emptyMessage = document.createElement("p");
        emptyMessage.className = "no-favorites";
        emptyMessage.textContent = "NO FAVORITES YET.";
        favoritesList.appendChild(emptyMessage);
        return;
    }

    favorites.forEach(episode => {
        /* Create the favorite entry */
        const favoriteItem = document.createElement("div");
        favoriteItem.className = "favorite-episode";

        const title = document.createElement("h3");
        title.textContent = episode.title || "Unknown title";

        const playButton = document.createElement("button");
        playButton.type = "button";
        playButton.className = "play-btn";
        playButton.textContent = "▶";

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "remove-fav-btn";
        removeButton.dataset.id = String(episode.id);
        removeButton.textContent = "Remove";

        /* Connect the favorite controls */
        playButton.addEventListener("click", () => {
            playFavoriteEpisode(episode);
        });

        removeButton.addEventListener("click", async () => {
            await removeFavorite(episode);
        });

        favoriteItem.append(title, playButton, removeButton);
        favoritesList.appendChild(favoriteItem);
    });
}

/* Toggle the favorite state of the playing episode */
function handleFavoriteClick() {
    /** @type {PlaybackQueueEpisode|null|undefined} */
    let currentEpisode = window.currentPlayingEpisode ??
        getSelectedQueueEpisode() ??
        currentEpisodes[currentEpisodeIndex];

    /* Match the audio source as a fallback */
    if (!currentEpisode) {
        const audio = document.getElementById("audio");

        if (audio instanceof HTMLAudioElement && audio.src) {
            currentEpisode = getFavorites().find(
                episode => getFavoriteAudioUrl(episode) === audio.src
            );
        }
    }

    if (currentEpisode && currentEpisode.id !== undefined) {
        toggleFavorite({
            id: currentEpisode.id,
            title: currentEpisode.title,
            podcast_id: currentEpisode.podcast_id ?? currentEpisode.podcastId,
            audio: getFavoriteAudioUrl(currentEpisode)
        }).catch(console.error);
    }
}

/* Expose favorites functions */
window.updateFavoritesUI = updateFavoritesUI;
window.updateFavoriteButton = updateFavoriteButton;
window.loadFavoritesFromServer = loadFavoritesFromServer;
window.addFavorite = addFavorite;
window.removeFavorite = removeFavorite;
window.forceRefreshFavorites = forceRefreshFavorites;
