// @ts-check
"use strict";

/* Notification timing */
const NOTIFICATION_DURATION = 3000;
const NOTIFICATION_EXIT_DURATION = 300;

/**
 * Display a temporary notification.
 * @param {string} message
 * @param {"info"|"success"|"error"} [type="info"]
 */
function showNotification(message, type = "info") {
    const container = document.getElementById("notification-container");

    if (!container) {
        console.error("Notification container not found.");
        return;
    }

    /* Create the notification */
    const notification = document.createElement("div");

    const notificationType =
        type === "success" || type === "error" ? type : "info";

    notification.classList.add(
        "notification",
        `notification--${notificationType}`
    );

    notification.textContent = message;
    container.appendChild(notification);

    /* Remove expired notifications */
    setTimeout(() => {
        notification.classList.add("notification--leaving");

        setTimeout(() => {
            notification.remove();
        }, NOTIFICATION_EXIT_DURATION);
    }, NOTIFICATION_DURATION);
}

/* Expose the notification function */
window.showNotification = showNotification;
