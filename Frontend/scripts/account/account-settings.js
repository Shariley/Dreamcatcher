/**
 * Handles the password change form submission.
 * @param {Event} event
 */
async function handlePasswordChange(event) {
    event.preventDefault();

    /* Get password form elements */
    const currentPasswordInput = document.getElementById("current-password");
    const newPasswordInput = document.getElementById("new-password");
    const confirmPasswordInput = document.getElementById("confirm-new-password");

    if (
        !(currentPasswordInput instanceof HTMLInputElement) ||
        !(newPasswordInput instanceof HTMLInputElement) ||
        !(confirmPasswordInput instanceof HTMLInputElement)
    ) {
        showNotification("Please fill in the fields to continue.", "info");
        return;
    }

    /* Read form values */
    const currentPassword = currentPasswordInput.value;
    const newPassword = newPasswordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    /* Validate required fields */
    if (!currentPassword || !newPassword || !confirmPassword) {
        showNotification("Please fill in all the fields to continue.", "info");
        return;
    }

    /* Validate the new password */
    if (newPassword !== confirmPassword) {
        showNotification("New passwords do not match.", "error");
        return;
    }

    const validation = validatePassword(newPassword);

    if (!validation.isValid) {
        showNotification(validation.message, "error");
        return;
    }

    /* Check authentication */
    const requestToken = getAuthToken();

    if (!requestToken) {
        showNotification("You are not logged in.", "info");
        return;
    }

    try {
        /* Submit the password change request */
        const response = await changeAccountPassword(
            currentPassword,
            newPassword
        );

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return;
        }

        if (!response.ok) {
            const data = await response.json();

            /* Ignore responses from previous sessions */
            if (!isCurrentAuthSession(requestToken)) {
                return;
            }

            showNotification(
                data.error || "Failed to change password.",
                "error"
            );

            return;
        }

        /* Clear password fields */
        currentPasswordInput.value = "";
        newPasswordInput.value = "";
        confirmPasswordInput.value = "";

        showNotification("Password changed successfully.", "success");

        /* Return to the profile page */
        showProfilePage();
    } catch {
        if (!isCurrentAuthSession(requestToken)) {
            return;
        }

        console.error("Password change request failed.");

        showNotification(
            "Something went wrong. Please try again.",
            "error"
        );
    }
}

/* Delete the current user account */
async function deleteAccount() {
    const confirmed = confirm(
        "Are you sure? Your account, favorites and playlist will be deleted."
    );

    if (!confirmed) {
        return;
    }

    /* Check authentication */
    const requestToken = getAuthToken();

    if (!requestToken) {
        showNotification("You are not logged in.", "error");
        return;
    }

    try {
        /* Submit the account deletion request */
        const response = await removeCurrentAccount();

        /* Ignore responses from previous sessions */
        if (!isCurrentAuthSession(requestToken)) {
            return;
        }

        if (!response.ok) {
            const data = await response.json();

            /* Ignore responses from previous sessions */
            if (!isCurrentAuthSession(requestToken)) {
                return;
            }

            showNotification(
                data.error || "Failed to delete account.",
                "error"
            );

            return;
        }

        showNotification("Account deleted.", "success");

        /* Clear the authenticated session */
        handleLogout();
    } catch {
        if (!isCurrentAuthSession(requestToken)) {
            return;
        }

        console.error("Account deletion request failed.");

        showNotification(
            "Network error. Please try again.",
            "error"
        );
    }
}
