/* Session initialization state */
let sessionManagementInitialized = false;

/* Remove outdated authentication data */
function clearLegacyAuthData() {
    const localKeys = [
        "token",
        "user",
        "rememberMe"
    ];

    const sessionKeys = [
        "sessionOnly",
        "needsSessionCheck",
        "cleanupOnNextLoad",
        "browserSessionInitialized",
        "sessionToken",
        "tabInitialized"
    ];

    localKeys.forEach(key => localStorage.removeItem(key));
    sessionKeys.forEach(key => sessionStorage.removeItem(key));
}

/* Initialize session management */
function setupSessionManagement() {
    if (sessionManagementInitialized) {
        return;
    }

    sessionManagementInitialized = true;

    /* Clear outdated session data */
    clearLegacyAuthData();
    clearAccountCache();

    /* Synchronize persistent sessions across tabs */
    window.addEventListener("storage", event => {
        if (event.storageArea !== localStorage) {
            return;
        }

        if (event.key !== AUTH_SESSION_KEY && event.key !== null) {
            return;
        }

        /* Preserve independent tab sessions */
        if (readAuthSession(sessionStorage)) {
            return;
        }

        /* Refresh the interface after a session change */
        clearAccountCache();
        window.history.replaceState({}, "", "/");
        window.location.reload();
    });
}

/* Expose session management */
window.setupSessionManagement = setupSessionManagement;
