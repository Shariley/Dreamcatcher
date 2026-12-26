/**
 * Handles the login form submission.
 * @param {Event} event
 */
async function handleLogin(event) {
    event.preventDefault();

    /* Get login form elements */
    const usernameInput = document.getElementById("username");
    const passwordInput = document.getElementById("password");
    const rememberMeCheckbox = document.getElementById("remember-me");

    if (
        !(usernameInput instanceof HTMLInputElement) ||
        !(passwordInput instanceof HTMLInputElement)
    ) {
        return;
    }

    /* Read form values */
    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    const rememberMe =
        rememberMeCheckbox instanceof HTMLInputElement &&
        rememberMeCheckbox.checked;

    /* Validate required fields */
    if (!username || !password) {
        showNotification("Username and password are required.", "error");
        return;
    }

    try {
        /* Submit the login request */
        const { response, data } = await loginUser(
            username,
            password,
            rememberMe
        );

        if (!response.ok) {
            showNotification(data?.error || "Login failed.", "error");
            return;
        }

        /* Validate the login response */
        if (
            typeof data?.token !== "string" ||
            !data.token ||
            typeof data?.user?.name !== "string"
        ) {
            showNotification("Invalid server response.", "error");
            return;
        }

        /* Store the authentication session */
        saveAuthSession(data.token, data.user, rememberMe);

        showNotification("Login successful!", "success");

        /* Update the authentication interface */
        updateAuthUI();

        /* Load the user's favorites */
        try {
            if (typeof window.loadFavoritesFromServer === "function") {
                window.loadFavoritesFromServer().catch(() => {
                    console.warn("Could not load favorites after login.");
                });
            }
        } catch {
            console.warn("Could not load favorites after login.");
        }

        /* Return to the home page */
        showSection("home");
        window.history.pushState({}, "", "/");
        handleNavigation();
    } catch {
        console.error("Login request failed.");

        showNotification(
            "Unable to complete login. Please try again.",
            "error"
        );
    }
}
