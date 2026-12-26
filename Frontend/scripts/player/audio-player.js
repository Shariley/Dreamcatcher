/** @type {PlaybackQueueEpisode[]} */
let currentEpisodes = [];
/** @type {PlaybackQueueEpisode[]} */
let episodes = [];
let currentEpisodeIndex = 0;
let isPlaying = false;
let episodeRequestId = 0;
let playbackRequestId = 0;
window.currentPlayingEpisode = null;

/**
 * Loads the episodes of a podcast.
 * @param {string|number} podcastId
 * @returns {Promise<boolean>}
 */
async function getPodcastEpisode(podcastId) {
    const requestId = ++episodeRequestId;

    try {
        const response = await fetchFyydEpisodes(podcastId);

        /* Ignore superseded requests */
        if (requestId !== episodeRequestId) {
            return false;
        }

        const items = response?.data?.episodes;
        episodes = Array.isArray(items)
            ? items.map(item => ({
                ...item,
                podcast_id: item.podcast_id ?? item.podcastId ?? podcastId
            }))
            : [];

        if (episodes.length === 0) {
            showNotification("No episodes found.", "info");
            return false;
        }

        return true;
    } catch (error) {
        if (requestId !== episodeRequestId) {
            return false;
        }

        episodes = [];
        console.error("Error loading podcast episodes:", error);
        showNotification("Error loading episodes. Please try again later.", "error");
        return false;
    }
}

/**
 * Plays a selected episode of a podcast.
 * @param {string|number} podcastId
 * @param {number} [episodeIndex=0]
 * @returns {Promise<boolean>}
 */
async function playEpisode(podcastId, episodeIndex = 0) {
    if (!await getPodcastEpisode(podcastId)) {
        return false;
    }

    /* Use the first episode when the index is invalid */
    if (!Number.isInteger(episodeIndex) || episodeIndex < 0 || episodeIndex >= episodes.length) {
        episodeIndex = 0;
    }

    const episode = episodes[episodeIndex];
    const audioUrl = episode?.enclosure || episode?.audio_url || episode?.url || episode?.audio;

    if (!episode || !audioUrl) {
        showNotification("No playable episode found.", "info");
        return false;
    }

    /* Track the current episode selection */
    currentEpisodes = episodes;
    currentEpisodeIndex = episodeIndex;

    const title = episode.title || episode.episode_title || `Episode ${episodeIndex + 1}`;

    return playAudioDirectly(audioUrl, episode, title);
}

/**
 * Connects audio events to the player interface.
 * @param {HTMLAudioElement} audio
 */
function setupAudioEvents(audio) {
    /* Update the duration */
    audio.onloadedmetadata = () => {
        const duration = document.getElementById("duration");

        if (duration && Number.isFinite(audio.duration) && audio.duration > 0) {
            duration.textContent = formatTime(audio.duration);
        }
    };

    /* Update the playback progress */
    audio.ontimeupdate = () => {
        if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
            return;
        }

        const progressBar = document.getElementById("progress-bar");
        const currentTime = document.getElementById("current-time");

        if (progressBar instanceof HTMLInputElement) {
            progressBar.value = String((audio.currentTime / audio.duration) * 100);
        }

        if (currentTime) {
            currentTime.textContent = formatTime(audio.currentTime);
        }
    };

    /* Synchronize the play and pause state */
    audio.onplay = () => {
        isPlaying = !audio.paused;
        updatePlayPauseButton();
    };

    audio.onpause = () => {
        isPlaying = !audio.paused;
        updatePlayPauseButton();
    };

    /* Continue with the next episode */
    audio.onended = () => {
        if (!audio.ended) {
            return;
        }

        isPlaying = false;
        updatePlayPauseButton();
        playNextEpisode();
    };
}

/**
 * Returns the display title of an episode.
 * @param {PlaybackQueueEpisode|null} episode
 * @returns {string}
 */
function getAudioEpisodeTitle(episode) {
    if (!episode) {
        return "Unknown title";
    }

    if (episode.podcast_title && episode.title) {
        return `${episode.podcast_title} - ${episode.title}`;
    }

    return episode.title ||
        episode.episode_title ||
        (episode.podcast_title ? `${episode.podcast_title} - Episode` : "Episode");
}

/**
 * Loads an audio source and starts playback.
 * @param {string} audioUrl
 * @param {PlaybackQueueEpisode|null} [episode=null]
 * @param {string} [title]
 * @returns {Promise<boolean>}
 */
async function playAudioDirectly(audioUrl, episode = null, title) {
    const audio = document.getElementById("audio");
    const source = document.getElementById("audio-source");
    const player = document.getElementById("podcast-player");

    if (!(audio instanceof HTMLAudioElement) || !(source instanceof HTMLSourceElement) || !player || !audioUrl) {
        return false;
    }

    /* Invalidate older playback and episode requests */
    const requestId = ++playbackRequestId;
    episodeRequestId++;

    /* Configure the audio before starting playback */
    audio.pause();
    setupAudioEvents(audio);
    source.src = audioUrl;
    audio.load();

    /* Display the selected episode */
    window.currentPlayingEpisode = episode;
    setNowPlayingTitle(title || getAudioEpisodeTitle(episode));
    player.classList.remove("hidden");
    isPlaying = false;
    updatePlayPauseButton();
    updateFavoriteButton(episode?.id);

    try {
        await audio.play();

        /* Ignore interrupted playback requests */
        if (requestId !== playbackRequestId) {
            return false;
        }

        isPlaying = !audio.paused;
        updatePlayPauseButton();
        renderPlaybackQueue();
        updateFavoriteButton(episode?.id);

        return isPlaying;
    } catch (error) {
        if (requestId !== playbackRequestId) {
            return false;
        }

        isPlaying = !audio.paused;
        updatePlayPauseButton();

        /* Suppress expected interruptions */
        if (error instanceof DOMException && error.name === "AbortError") {
            return false;
        }

        console.error("Play error:", error);
        showNotification("Play error. Please try again.", "error");
        return false;
    }
}

/* Stop playback and hide the player */
function closePlayer() {
    /* Invalidate pending requests */
    playbackRequestId++;
    episodeRequestId++;

    const audio = document.getElementById("audio");

    if (audio instanceof HTMLAudioElement) {
        audio.pause();
    }

    document.getElementById("podcast-player")?.classList.add("hidden");
    isPlaying = false;
    window.currentPlayingEpisode = null;
    updatePlayPauseButton();
}

/* Expose audio player functions */
window.playEpisode = playEpisode;
window.playAudioDirectly = playAudioDirectly;
window.closePlayer = closePlayer;
