/**
 * @typedef {Object} BackendRequestOptions
 * @property {"GET"|"POST"|"PUT"|"DELETE"} [method]
 * @property {boolean} [authenticated]
 * @property {Object} [body]
 * @property {RequestCredentials} [credentials]
 */

/**
 * Sends a request to the Dreamcatcher backend.
 * @param {string} endpoint
 * @param {BackendRequestOptions} [options]
 * @returns {Promise<Response>}
 */
async function requestBackend(endpoint, {
    method = "GET",
    authenticated = false,
    body,
    credentials = "same-origin"
} = {}) {
    /* Validate the endpoint */
    if (!endpoint.startsWith("/") || endpoint.startsWith("//")) {
        throw new Error("Invalid backend endpoint");
    }

    /* Configure request headers */
    const headers = new Headers({
        Accept: "application/json"
    });

    /* Capture the current session token */
    const requestToken = authenticated ? getAuthToken() : null;

    /* Attach the token to protected requests */
    if (authenticated) {
        if (!requestToken) {
            throw new Error("Authentication required");
        }

        headers.set("Authorization", `Bearer ${requestToken}`);
    }

    /* Configure the JSON request body */
    if (body !== undefined) {
        headers.set("Content-Type", "application/json");
    }

    /* Send the backend request */
    const response = await fetch(`${API_CONFIG.BACKEND_URL}${endpoint}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        credentials
    });

    /* Handle unauthorized sessions */
    if (
        authenticated &&
        response.status === 401 &&
        endpoint !== "/profile/password" &&
        isCurrentAuthSession(requestToken)
    ) {
        handleLogout(
            "Your session is no longer valid. Please log in again.",
            "info"
        );
    }

    return response;
}
