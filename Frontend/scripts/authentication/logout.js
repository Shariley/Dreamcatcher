/**
 * Logs out the current user.
 * @param {string} [message]
 * @param {"info"|"success"|"error"} [type]
 */
function handleLogout(message = "Logout successful!", type = "success") {
    /* Clear authentication and cached account data */
    clearAuthSession();

    /* Clear the local playback queue */
    if (typeof window.resetPlaybackQueue === "function") {
        window.resetPlaybackQueue();
    }

    /* Restore the guest interface */
    updateAuthUI();
    updateFavoritesUI();
    updateFavoriteButton();
    updatePlaylistUISection();
    updatePlaylistButton();

    /* Return to the home page */
    showSection("home");
    window.history.replaceState({}, "", "/");

    /* Display the logout notification */
    showNotification(message, type);
}
