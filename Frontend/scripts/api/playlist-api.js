/**
 * Retrieves the current user's saved playlist.
 * @returns {Promise<Response>}
 */
function fetchPlaylist() {
    return requestBackend("/queue", {
        authenticated: true,
        credentials: "include"
    });
}

/**
 * Adds an item to the user's saved playlist.
 * @param {Object} item
 * @returns {Promise<Response>}
 */
function createPlaylistItem(item) {
    return requestBackend("/queue", {
        method: "POST",
        authenticated: true,
        body: item
    });
}

/**
 * Deletes a playlist item by its database ID.
 * @param {string} playlistId
 * @returns {Promise<Response>}
 */
function deletePlaylistItem(playlistId) {
    return requestBackend(`/queue/${encodeURIComponent(playlistId)}`, {
        method: "DELETE",
        authenticated: true
    });
}
