/**
 * Toggles the visibility of a password field.
 * @param {HTMLElement} button
 * @returns {boolean}
 */
function togglePasswordVisibility(button) {
    const targetId = button.getAttribute("data-target");

    if (!targetId) {
        return false;
    }

    const passwordInput = document.getElementById(targetId);

    if (!(passwordInput instanceof HTMLInputElement)) {
        return false;
    }

    /* Update the password visibility */
    const isHidden = passwordInput.type === "password";

    passwordInput.type = isHidden ? "text" : "password";

    /* Update the button appearance */
    button.textContent = isHidden ? "🔓" : "👁️";

    button.setAttribute(
        "aria-label",
        isHidden ? "Hide password" : "Show password"
    );

    return false;
}
