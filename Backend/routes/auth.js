import express from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { ok, fail } from "../utils/response.js";
import { validateLogin } from "../middleware/validation.js";

const router = express.Router();

/* Authenticate the user */
router.post("/login", validateLogin, async (req, res) => {
    try {
        const { name, password, rememberMe } = req.body;

        const db = req.app.locals.db;
        if (!db) {
            return fail(res, 500, "DB not available");
        }

        const user = await db.collection("users").findOne({ name });
        if (!user) {
            return fail(res, 401, "Invalid credentials");
        }

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) {
            return fail(res, 401, "Invalid credentials");
        }

        if (!process.env.SECRET_KEY) {
            return fail(res, 500, "Server configuration error");
        }

        const expiresIn = rememberMe === true ? "30d" : "1d";

        const token = jwt.sign(
            { userId: user._id.toString(), name: user.name },
            process.env.SECRET_KEY,
            { expiresIn, algorithm: "HS256" }
        );

        return ok(res, { token, user: { name: user.name } }, 200);
    } catch (err) {
        console.error("Auth request failed");
        return fail(res, 500, "Internal server error");
    }
});

export default router;
