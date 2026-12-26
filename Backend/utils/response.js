export function ok(res, data = {}, status = 200) {
    return res.status(status).json(data);
}

export function fail(res, status = 500, message = "Internal server error") {
    return res.status(status).json({ error: message });
}
