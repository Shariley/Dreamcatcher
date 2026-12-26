/**
 * Handles the registration form submission.
 * @param {Event} event
 */
async function handleRegister(event) {
    event.preventDefault();

    /* Get registration form elements */
    const usernameInput = document.getElementById("register-name");
    const passwordInput = document.getElementById("register-password");
    const passwordRepeatInput = document.getElementById("register-password-repeat");

    if (
        !(usernameInput instanceof HTMLInputElement) ||
        !(passwordInput instanceof HTMLInputElement) ||
        !(passwordRepeatInput instanceof HTMLInputElement)
    ) {
        showNotification("Form elements not found.", "error");
        return;
    }

    /* Read form values */
    const username = usernameInput.value.trim();
    const password = passwordInput.value;
    const passwordRepeat = passwordRepeatInput.value;

    /* Validate required fields */
    if (!username) {
        showNotification("Username is required.", "info");
        return;
    }

    if (!password) {
        showNotification("Password is required.", "info");
        return;
    }

    if (!passwordRepeat) {
        showNotification("Repeat your password.", "info");
        return;
    }

    /* Validate the password */
    const passwordValidation = validatePassword(password);

    if (!passwordValidation.isValid) {
        showNotification(passwordValidation.message, "info");
        return;
    }

    if (password !== passwordRepeat) {
        showNotification("Passwords do not match.", "error");
        return;
    }

    /* Disable the submit button */
    const submitButton = document.getElementById("register-submit");

    if (!(submitButton instanceof HTMLButtonElement)) {
        showNotification("Technical error. Please try again.", "error");
        return;
    }

    if (submitButton.disabled) {
        return;
    }

    const originalText = submitButton.textContent;

    submitButton.disabled = true;
    submitButton.textContent = "Registering...";

    try {
        /* Submit the registration request */
        const { response, data } = await registerUser(username, password);

        if (response.status === 404) {
            showNotification("Registration service is unavailable.", "error");
            return;
        }

        if (!data) {
            showNotification("Server error. Please try again.", "error");
            return;
        }

        if (!response.ok) {
            showNotification(data.error || "Registration failed.", "error");
            return;
        }

        /* Clear the registration form */
        usernameInput.value = "";
        passwordInput.value = "";
        passwordRepeatInput.value = "";

        showNotification(
            "Registration successful. Please log in.",
            "success"
        );

        /* Redirect to the login page */
        showSection("login");
        window.history.replaceState({}, "", "/login");
    } catch {
        console.error("Registration request failed.");

        showNotification(
            "Unable to complete registration. Please try again.",
            "error"
        );
    } finally {
        /* Restore the submit button */
        submitButton.textContent = originalText;
        submitButton.disabled = false;
    }
}
