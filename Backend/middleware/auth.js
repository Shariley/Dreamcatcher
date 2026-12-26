import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";
import { fail } from "../utils/response.js";

export async function authToken(req, res, next) {
    const header = req.headers.authorization;
    const parts = typeof header === "string" ? header.split(" ") : [];

    /* Validate the authorization header */
    if (parts.length !== 2 || parts[0] !== "Bearer" || !parts[1]) {
        return fail(res, 401, "Invalid or missing token");
    }

    /* Verify the token signature and user ID */
    let decoded;

    try {
        decoded = jwt.verify(parts[1], process.env.SECRET_KEY, {
            algorithms: ["HS256"]
        });

        if (!decoded || typeof decoded.userId !== "string" || !ObjectId.isValid(decoded.userId)) {
            return fail(res, 401, "Invalid token");
        }
    } catch {
        return fail(res, 401, "Invalid or expired token");
    }

    /* Reject sessions for deleted accounts */
    try {
        const user = await req.app.locals.db.collection("users").findOne(
            { _id: new ObjectId(decoded.userId) },
            { projection: { _id: 1 } }
        );

        if (!user) return fail(res, 401, "Invalid session");
    } catch {
        console.error("Session verification failed");
        return fail(res, 500, "Internal server error");
    }

    req.user = decoded;
    return next();
}
