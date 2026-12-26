import express from "express";
import bcrypt from "bcrypt";
import { ok, fail } from "../utils/response.js";
import { validateRegister } from "../middleware/validation.js";

const router = express.Router();

function getDb(req) {
    const db = req.app.locals.db;
    if (!db) throw new Error("DB not available");
    return db;
}

/* Register a new user */
router.post("/", validateRegister, async (req, res) => {
    try {
        const db = getDb(req);
        const { name, password } = req.body;

        const existing = await db.collection("users").findOne({ name });
        if (existing) {
            return fail(res, 409, "User with name already exists");
        }

        const hash = await bcrypt.hash(password, 10);

        const result = await db.collection("users").insertOne({
            name,
            password: hash,
            createdAt: new Date(),
        });

        return ok(
            res,
            {
                message: "User created",
                user: { id: result.insertedId.toString(), name },
            },
            201
        );
    } catch (err) {
        if (err?.code === 11000) {
            return fail(res, 409, "User with name already exists");
        }

        console.error("Users request failed");
        return fail(res, 500, "Internal server error");
    }
});

export default router;
