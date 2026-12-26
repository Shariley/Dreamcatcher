import { fail } from "../utils/response.js";

function isStrongPassword(password) {
    return typeof password === "string"
        && password.length >= 8
        && Buffer.byteLength(password, "utf8") <= 72
        && /[A-Z]/.test(password)
        && /[a-z]/.test(password)
        && /[0-9]/.test(password);
}


/* Validate login credentials */
export function validateLogin(req, res, next) {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!name || !password) {
        return fail(res, 400, "Name and password are required");
    }

    if (name.length > 100 || Buffer.byteLength(password, "utf8") > 72) {
        return fail(res, 400, "Username or password is too long");
    }

    req.body.name = name;
    req.body.password = password;
    next();
}

/* Validate registration details */
export function validateRegister(req, res, next) {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!name || !password) {
        return fail(res, 400, "Name and password are required");
    }

    if (!isStrongPassword(password)) {
        return fail(
            res,
            400,
            "Password must contain at least 8 characters, at most 72 UTF-8 bytes, and include an uppercase letter, a lowercase letter and a number"
        );
    }

    if (name.length > 100 || Buffer.byteLength(password, "utf8") > 72) {
        return fail(res, 400, "Username or password is too long");
    }

    req.body.name = name;
    req.body.password = password;
    next();
}

/* Validate password changes */
export function validatePasswordChange(req, res, next) {
    const oldPassword = typeof req.body?.oldPassword === "string" ? req.body.oldPassword : "";
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!oldPassword || !newPassword) {
        return fail(res, 400, "Old and new passwords are required");
    }

    if (Buffer.byteLength(oldPassword, "utf8") > 72) {
        return fail(res, 400, "Old password is too long");
    }

    if (!isStrongPassword(newPassword)) {
        return fail(
            res,
            400,
            "New password must contain at least 8 characters, at most 72 UTF-8 bytes, and include an uppercase letter, a lowercase letter and a number"
        );
    }

    req.body.oldPassword = oldPassword;
    req.body.newPassword = newPassword;
    next();
}

/* Validate favorite entries */
export function validateFavoriteCreate(req, res, next) {
    const episodeId = typeof req.body?.episodeId === "string" ? req.body.episodeId.trim() : "";
    const podcastId = typeof req.body?.podcastId === "string" ? req.body.podcastId.trim() : null;
    const title = typeof req.body?.title === "string" ? req.body.title.trim() : null;

    if (!episodeId) {
        return fail(res, 400, "episodeId is required");
    }

    if (episodeId.length > 200) {
        return fail(res, 400, "episodeId is too long");
    }

    if (podcastId && podcastId.length > 200) {
        return fail(res, 400, "podcastId is too long");
    }

    if (title && title.length > 200) {
        return fail(res, 400, "title is too long");
    }

    req.body.episodeId = episodeId;
    req.body.podcastId = podcastId;
    req.body.title = title;
    next();
}

/* Validate queue entries */
export function validateQueueCreate(req, res, next) {
    const itemType = typeof req.body?.itemType === "string" ? req.body.itemType.trim() : "";
    const itemId = typeof req.body?.itemId === "string" ? req.body.itemId.trim() : "";
    const podcastId = typeof req.body?.podcastId === "string" ? req.body.podcastId.trim() : null;
    const title = typeof req.body?.title === "string" ? req.body.title.trim() : null;

    if (!itemType || !["episode", "podcast"].includes(itemType)) {
        return fail(res, 400, "itemType must be 'episode' or 'podcast'");
    }

    if (!itemId) {
        return fail(res, 400, "itemId is required");
    }

    if (itemId.length > 200 || (podcastId && podcastId.length > 200) || (title && title.length > 2000)) {
        return fail(res, 400, "Queue metadata is too long");
    }

    req.body.itemType = itemType;
    req.body.itemId = itemId;
    req.body.podcastId = podcastId && podcastId.length > 0 ? podcastId : null;
    req.body.title = title && title.length > 0 ? title : null;
    next();
}
