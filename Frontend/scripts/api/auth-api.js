/**
 * Sends an authentication request.
 * @param {string} endpoint
 * @param {Object} body
 */
async function requestAuth(endpoint, body) {
    const response = await requestBackend(endpoint, {
        method: "POST",
        body
    });

    const contentType = response.headers.get("content-type") || "";

    const data = contentType.includes("application/json")
        ? await response.json()
        : null;

    return { response, data };
}

/**
 * Registers a new user.
 * @param {string} name
 * @param {string} password
 */
function registerUser(name, password) {
    return requestAuth("/users", {
        name,
        password
    });
}

/**
 * Authenticates an existing user.
 * @param {string} name
 * @param {string} password
 * @param {boolean} rememberMe
 */
function loginUser(name, password, rememberMe) {
    return requestAuth("/auth/login", {
        name,
        password,
        rememberMe
    });
}
