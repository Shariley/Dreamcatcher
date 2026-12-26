/**
 * Retrieves the current user's profile.
 * @returns {Promise<Response>}
 */
function fetchCurrentProfile() {
    return requestBackend("/profile/me", {
        authenticated: true
    });
}

/**
 * Updates the current user's password.
 * @param {string} oldPassword
 * @param {string} newPassword
 * @returns {Promise<Response>}
 */
function changeAccountPassword(oldPassword, newPassword) {
    return requestBackend("/profile/password", {
        method: "PUT",
        authenticated: true,
        body: {
            oldPassword,
            newPassword
        }
    });
}

/**
 * Deletes the current user's account.
 * @returns {Promise<Response>}
 */
function removeCurrentAccount() {
    return requestBackend("/profile/me", {
        method: "DELETE",
        authenticated: true
    });
}
