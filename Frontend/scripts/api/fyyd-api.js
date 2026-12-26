/**
 * Sends a request to the fyyd API.
 * @param {string} endpoint
 * @param {Record<string, string|number>} params
 * @param {number} [timeoutMs=0]
 * @returns {Promise<any>}
 */
async function requestFyyd(endpoint, params, timeoutMs = 0) {
    const url = new URL(`${API_CONFIG.FYYD_URL}${endpoint}`);

    /* Add query parameters */
    for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, String(value));
    }

    /* Configure the optional request timeout */
    const controller = new AbortController();
    const timeoutId = timeoutMs > 0
        ? setTimeout(() => controller.abort(), timeoutMs)
        : null;

    try {
        const response = await fetch(url, {
            signal: controller.signal
        });

        if (!response.ok) {
            throw new Error(`HTTP error: ${response.status}`);
        }

        return await response.json();
    } finally {
        if (timeoutId !== null) {
            clearTimeout(timeoutId);
        }
    }
}

/**
 * Searches for podcasts by title.
 * @param {string} title
 * @param {number} [timeoutMs=0]
 * @returns {Promise<any>}
 */
function fetchFyydByTitle(title, timeoutMs = 0) {
    return requestFyyd("/search/podcast/", { title }, timeoutMs);
}

/**
 * Retrieves all episodes returned for a podcast.
 * @param {string|number} podcastId
 * @returns {Promise<any>}
 */
function fetchFyydEpisodes(podcastId) {
    return requestFyyd("/podcast/episodes/", {
        podcast_id: podcastId
    });
}
