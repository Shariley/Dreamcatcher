/**
 * Retrieves the current user's favorites.
 * @returns {Promise<Response>}
 */
function fetchFavorites() {
    return requestBackend("/favorites", {
        authenticated: true
    });
}

/**
 * Adds an episode to the user's favorites.
 * @param {Object} favorite
 * @returns {Promise<Response>}
 */
function createFavorite(favorite) {
    return requestBackend("/favorites", {
        method: "POST",
        authenticated: true,
        body: favorite
    });
}

/**
 * Deletes a favorite by its database ID.
 * @param {string} favoriteId
 * @returns {Promise<Response>}
 */
function deleteFavorite(favoriteId) {
    return requestBackend(`/favorites/${encodeURIComponent(favoriteId)}`, {
        method: "DELETE",
        authenticated: true
    });
}
