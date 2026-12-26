/* Authentication storage key */
const AUTH_SESSION_KEY = "dreamcatcher.auth";

/**
 * Reads authentication data from a browser storage.
 * @param {Storage} storage
 */
function readAuthSession(storage) {
    try {
        const raw = storage.getItem(AUTH_SESSION_KEY);

        if (!raw) {
            return null;
        }

        const session = JSON.parse(raw);

        if (
            typeof session?.token !== "string" ||
            !session.token ||
            typeof session?.user?.name !== "string"
        ) {
            return null;
        }

        return session;
    } catch {
        return null;
    }
}

/* Retrieve the active authentication session */
function getAuthSession() {
    return readAuthSession(sessionStorage) ||
        readAuthSession(localStorage);
}

/* Retrieve the current authentication token */
function getAuthToken() {
    return getAuthSession()?.token ?? null;
}

/* Retrieve the current authenticated user */
function getAuthUser() {
    return getAuthSession()?.user ?? null;
}

/* Clear cached account data */
function clearAccountCache() {
    sessionStorage.removeItem("cachedFavorites");
    sessionStorage.removeItem("cachedPlaylist");
}

/* Clear authentication data */
function clearAuthSession() {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(AUTH_SESSION_KEY);

    clearAccountCache();
}

/**
 * Stores a new authentication session.
 * @param {string} token
 * @param {{name: string}} user
 * @param {boolean} rememberMe
 */
function saveAuthSession(token, user, rememberMe) {
    clearAuthSession();

    const storage = rememberMe
        ? localStorage
        : sessionStorage;

    storage.setItem(
        AUTH_SESSION_KEY,
        JSON.stringify({
            token,
            user
        })
    );
}

/**
 * Checks whether a request belongs to the current session.
 * @param {string|null} requestToken
 * @returns {boolean}
 */
function isCurrentAuthSession(requestToken) {
    return Boolean(requestToken) && getAuthToken() === requestToken;
}
