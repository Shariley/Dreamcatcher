/* Load the current user profile */
async function loadProfileData() {
    /* Clear the previous profile details */
    const usernameSpan = document.getElementById("profile-username");
    const createdSpan = document.getElementById("profile-created");

    if (usernameSpan) {
        usernameSpan.textContent = "";
    }

    if (createdSpan) {
        createdSpan.textContent = "";
    }

    const requestToken = getAuthToken();

    if (!requestToken) {
        return;
    }

    try {
        const response = await fetchCurrentProfile();

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return;
        }

        if (!response.ok) {
            return;
        }

        const data = await response.json();

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return;
        }

        /* Update profile elements */
        if (usernameSpan && data.user) {
            usernameSpan.textContent = data.user.name;
        }

        if (createdSpan && data.user && data.user.createdAt) {
            const date = new Date(data.user.createdAt);

            createdSpan.textContent = date.toLocaleDateString("de-DE");
        }
    } catch {
        if (!isCurrentAuthSession(requestToken)) {
            return;
        }

        console.error("Error loading profile.");
    }
}
