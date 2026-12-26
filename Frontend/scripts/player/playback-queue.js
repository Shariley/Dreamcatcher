/**
 * @typedef {Object} PlaybackQueueEpisode
 * @property {string|number} [id]
 * @property {string|number|null} [podcast_id]
 * @property {string|number|null} [podcastId]
 * @property {string|null} [title]
 * @property {string} [episode_title]
 * @property {string} [podcast_title]
 * @property {string} [audio_url]
 * @property {string} [enclosure]
 * @property {string} [url]
 * @property {string} [audio]
 */

/** @type {PlaybackQueueEpisode[]} */
let playbackQueue = [];
let currentQueueIndex = 0;

/**
 * Loads all episodes of a podcast into the playback queue.
 * @param {string|number} podcastId
 * @returns {Promise<boolean>}
 */
async function loadPodcastIntoQueue(podcastId) {
    if (!await getPodcastEpisode(podcastId)) {
        return false;
    }

    /* Replace the queue only after loading episodes */
    clearPlaybackQueue();

    /* Preserve the original queue order */
    for (let i = episodes.length - 1; i >= 0; i--) {
        addEpisodeToQueue(episodes[i], false);
    }

    /* Start the first episode returned by the API */
    await playQueuedEpisode(playbackQueue.length - 1);

    return true;
}

/**
 * Resolves the audio metadata for a saved episode.
 * @param {PlaybackQueueEpisode} episode
 * @returns {Promise<PlaybackQueueEpisode|null>}
 */
async function resolveQueuedEpisode(episode) {
    if (episode.audio_url || episode.enclosure || episode.url || episode.audio) {
        return episode;
    }

    const podcastId = episode.podcast_id ?? episode.podcastId;

    if (!podcastId || episode.id === undefined) {
        return null;
    }

    const response = await fetchFyydEpisodes(podcastId);
    const items = response?.data?.episodes;

    if (!Array.isArray(items)) {
        return null;
    }

    const match = items.find(item => String(item.id) === String(episode.id));

    if (!match) {
        return null;
    }

    return {
        ...episode,
        ...match,
        podcast_id: match.podcast_id ?? podcastId
    };
}

/**
 * Plays the episode at the specified queue position.
 * @param {number} index
 * @returns {Promise<boolean>}
 */
async function playQueuedEpisode(index) {
    if (!Number.isInteger(index) || index < 0 || index >= playbackQueue.length) {
        return false;
    }

    const requestId = ++episodeRequestId;
    const requestToken = getAuthToken();
    const queue = playbackQueue;
    currentQueueIndex = index;

    /* Resolve missing audio metadata only when needed */
    let episode;

    try {
        episode = await resolveQueuedEpisode(queue[index]);
    } catch (error) {
        if (requestId === episodeRequestId && queue === playbackQueue &&
            (!requestToken || isCurrentAuthSession(requestToken))) {
            console.error("Error loading saved episode:", error);
            showNotification("Unable to load episode. Please try again.", "error");
        }
        return false;
    }

    /* Ignore outdated requests and previous sessions */
    if (requestId !== episodeRequestId || queue !== playbackQueue ||
        (requestToken && !isCurrentAuthSession(requestToken))) {
        return false;
    }

    const audioUrl = episode?.audio_url || episode?.enclosure || episode?.url || episode?.audio;

    if (!episode || !audioUrl) {
        showNotification("Audio is no longer available for this episode.", "info");
        return false;
    }

    queue[index] = episode;
    currentEpisodes = queue;
    currentEpisodeIndex = index;

    renderPlaybackQueue();
    return playAudioDirectly(audioUrl, episode);
}

/**
 * Loads saved episodes into the queue and plays the selected item.
 * @param {PlaybackQueueEpisode[]} savedEpisodes
 * @param {string|number} episodeId
 * @returns {Promise<boolean>}
 */
async function playSavedEpisodes(savedEpisodes, episodeId) {
    if (!getAuthToken()) {
        showNotification("Please log in to play saved episodes.", "info");
        return false;
    }

    if (!savedEpisodes.some(episode => String(episode.id) === String(episodeId))) {
        showNotification("Saved episode was not found.", "info");
        return false;
    }

    /* Build the queue without starting playback prematurely */
    clearPlaybackQueue();

    savedEpisodes.forEach(episode => {
        addEpisodeToQueue({
            ...episode,
            podcast_id: episode.podcast_id ?? episode.podcastId
        }, false);
    });

    return playQueuedEpisode(findQueuedEpisodeIndex(episodeId));
}

/**
 * Adds an episode to the playback queue.
 * @param {PlaybackQueueEpisode} episode
 * @param {boolean} [autoPlay=true]
 * @returns {boolean}
 */
function addEpisodeToQueue(episode, autoPlay = true) {
    if (!episode) {
        return false;
    }

    /* Prevent duplicate episodes */
    const exists = playbackQueue.some(item => {
        if (item.id !== undefined && episode.id !== undefined) {
            return String(item.id) === String(episode.id);
        }

        return Boolean(
            (item.audio_url && episode.audio_url && item.audio_url === episode.audio_url) ||
            (item.title && item.title === episode.title && item.podcast_id === episode.podcast_id)
        );
    });

    if (exists) {
        return false;
    }

    playbackQueue.push(episode);

    /* Start playback only when requested */
    if (autoPlay && playbackQueue.length === 1) {
        document.getElementById("podcast-player")?.classList.remove("hidden");
        playQueuedEpisode(0);
    }

    renderPlaybackQueue();
    return true;
}

/* Clear the playback queue */
function clearPlaybackQueue() {
    episodeRequestId++;

    /* Release the previous queue from the active episode list */
    if (currentEpisodes === playbackQueue) {
        currentEpisodes = [];
        currentEpisodeIndex = 0;
    }

    playbackQueue = [];
    currentQueueIndex = 0;

    renderPlaybackQueue();
}

/* Play the next episode */
function playNextEpisode() {
    if (playbackQueue.length > 0) {
        currentQueueIndex = (currentQueueIndex + 1) % playbackQueue.length;
        playQueuedEpisode(currentQueueIndex);
    } else if (currentEpisodes.length > 0) {
        currentEpisodeIndex = (currentEpisodeIndex + 1) % currentEpisodes.length;
        playEpisode(currentEpisodes[currentEpisodeIndex].podcast_id, currentEpisodeIndex);
    }

    updateFavoriteButton();
}

/* Play the previous episode */
function playPreviousEpisode() {
    if (playbackQueue.length > 0) {
        currentQueueIndex = (currentQueueIndex - 1 + playbackQueue.length) % playbackQueue.length;
        playQueuedEpisode(currentQueueIndex);
    } else if (currentEpisodes.length > 0) {
        currentEpisodeIndex = (currentEpisodeIndex - 1 + currentEpisodes.length) % currentEpisodes.length;
        playEpisode(currentEpisodes[currentEpisodeIndex].podcast_id, currentEpisodeIndex);
    }

    updateFavoriteButton();
}

/* Render the playback queue */
function renderPlaybackQueue() {
    const countElement = document.getElementById("playlist-count");
    const itemsElement = document.getElementById("playlist-items");

    if (countElement) {
        countElement.textContent = String(playbackQueue.length);
    }

    if (!itemsElement) {
        return;
    }

    itemsElement.replaceChildren();

    playbackQueue.forEach((episode, index) => {
        /* Create the queue item */
        const item = document.createElement("button");
        const selected = index === currentQueueIndex;
        const displayTitle = episode.title || episode.episode_title || `Episode ${index + 1}`;

        item.type = "button";
        item.className = selected ? "playlist-item current" : "playlist-item";
        item.textContent = selected ? `▶ ${displayTitle}` : displayTitle;

        /* Mark the selected episode */
        if (selected) {
            item.setAttribute("aria-label", `Currently selected: ${displayTitle}. Play again`);
            item.setAttribute("aria-current", "true");
        } else {
            item.setAttribute("aria-label", `Play episode: ${displayTitle}`);
        }

        /* Use native button keyboard and click behavior */
        item.addEventListener("click", () => {
            playQueuedEpisode(index);
        });

        itemsElement.appendChild(item);
    });
}

/* Reset the local queue and close its sidebar */
function resetPlaybackQueue() {
    clearPlaybackQueue();

    const sidebar = document.getElementById("playlist-sidebar");
    sidebar?.classList.remove("open");
}

/**
 * Returns the episode selected in the playback queue.
 * @returns {PlaybackQueueEpisode|undefined}
 */
function getSelectedQueueEpisode() {
    return playbackQueue[currentQueueIndex];
}

/**
 * Finds an episode in the playback queue.
 * @param {string|number} episodeId
 * @returns {number}
 */
function findQueuedEpisodeIndex(episodeId) {
    return playbackQueue.findIndex(
        episode => String(episode.id) === String(episodeId)
    );
}

/* Expose playback queue functions */
window.loadPodcastIntoQueue = loadPodcastIntoQueue;
window.playQueuedEpisode = playQueuedEpisode;
window.playNextEpisode = playNextEpisode;
window.playPreviousEpisode = playPreviousEpisode;
window.addEpisodeToQueue = addEpisodeToQueue;
window.resetPlaybackQueue = resetPlaybackQueue;
window.renderPlaybackQueue = renderPlaybackQueue;
