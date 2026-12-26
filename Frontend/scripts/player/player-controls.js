/* Last non-zero volume */
let previousVolume = 0.2;

/* Toggle audio playback */
async function setupPlayPause() {
    const audio = document.getElementById("audio");

    if (!(audio instanceof HTMLAudioElement)) {
        return;
    }

    /* Invalidate pending playback changes */
    const requestId = ++playbackRequestId;

    try {
        if (audio.paused) {
            await audio.play();
        } else {
            audio.pause();
        }

        if (requestId !== playbackRequestId) {
            return;
        }

        isPlaying = !audio.paused;
        updatePlayPauseButton();
    } catch (error) {
        if (requestId !== playbackRequestId) {
            return;
        }

        isPlaying = !audio.paused;
        updatePlayPauseButton();

        /* Ignore expected interruptions */
        if (error instanceof DOMException && error.name === "AbortError") {
            return;
        }

        console.error("Play or pause failed:", error);
    }
}

/* Update the playback button */
function updatePlayPauseButton() {
    const button = document.getElementById("play-pause-btn");

    if (!button) {
        return;
    }

    button.textContent = isPlaying ? "⏸" : "▶";
    button.setAttribute("aria-label", isPlaying ? "Pause episode" : "Play episode");
}

/* Seek to the selected playback position */
function seekAudio() {
    const audio = document.getElementById("audio");
    const progressBar = document.getElementById("progress-bar");

    if (!(audio instanceof HTMLAudioElement) || !(progressBar instanceof HTMLInputElement)) {
        return;
    }

    if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
        return;
    }

    const position = Number(progressBar.value);

    if (!Number.isFinite(position)) {
        return;
    }

    const percentage = Math.min(100, Math.max(0, position));
    audio.currentTime = (percentage / 100) * audio.duration;
}

/**
 * Updates the mute button.
 * @param {HTMLAudioElement} audio
 */
function updateMuteButton(audio) {
    const button = document.getElementById("mute");

    if (!button) {
        return;
    }

    const muted = audio.volume === 0;
    button.textContent = muted ? "🔇" : "🔊";
    button.setAttribute("aria-label", muted ? "Unmute audio" : "Mute audio");
}

/* Set the volume from the slider */
function changeVolume() {
    const audio = document.getElementById("audio");
    const volumeControl = document.getElementById("volume-control");

    if (!(audio instanceof HTMLAudioElement) || !(volumeControl instanceof HTMLInputElement)) {
        return;
    }

    const value = Number(volumeControl.value);

    if (!Number.isFinite(value)) {
        return;
    }

    /* Keep the volume within the supported range */
    const volume = Math.min(1, Math.max(0, value));

    if (volume > 0) {
        previousVolume = volume;
    } else if (audio.volume > 0) {
        previousVolume = audio.volume;
    }

    audio.volume = volume;
    volumeControl.value = String(volume);
    updateMuteButton(audio);
}

/* Toggle mute and restore the previous volume */
function muteAudio() {
    const audio = document.getElementById("audio");
    const volumeControl = document.getElementById("volume-control");

    if (!(audio instanceof HTMLAudioElement) || !(volumeControl instanceof HTMLInputElement)) {
        return;
    }

    if (audio.volume > 0) {
        previousVolume = audio.volume;
        audio.volume = 0;
    } else {
        audio.volume = previousVolume;
    }

    volumeControl.value = String(audio.volume);
    updateMuteButton(audio);
}

let playerControlsInitialized = false;

/* Connect the player buttons */
function setupPlayerControls() {
    if (playerControlsInitialized) {
        return;
    }

    playerControlsInitialized = true;

    const previousButton = document.getElementById("prev-btn");
    const playButton = document.getElementById("play-pause-btn");
    const nextButton = document.getElementById("next-btn");
    const queueButton = document.querySelector(".playlist-toggle");
    const muteButton = document.getElementById("mute");
    const favoriteButton = document.getElementById("favorite-btn");

    /* Register playback and queue controls */
    previousButton?.addEventListener("click", playPreviousEpisode);
    playButton?.addEventListener("click", setupPlayPause);
    nextButton?.addEventListener("click", playNextEpisode);
    queueButton?.addEventListener("click", handlePlaylistToggle);
    muteButton?.addEventListener("click", muteAudio);

    if (favoriteButton) {
        favoriteButton.onclick = handleFavoriteClick;
    }

    /* Initialize the displayed controls */
    changeVolume();
    updatePlayPauseButton();
    updateFavoriteButton();
}

document.addEventListener("DOMContentLoaded", setupPlayerControls);

/* Expose controls used by HTML inputs */
window.seekAudio = seekAudio;
window.changeVolume = changeVolume;
window.muteAudio = muteAudio;
