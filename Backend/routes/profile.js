import express from "express";
import { ObjectId } from "mongodb";
import bcrypt from "bcrypt";
import { ok, fail } from "../utils/response.js";
import { validatePasswordChange } from "../middleware/validation.js";

const router = express.Router();

function getDb(req) {
    const db = req.app.locals.db;
    if (!db) throw new Error("DB not available");
    return db;
}

/* GET /api/v1/profile/me */
router.get("/me", async (req, res) => {
    try {
        const db = getDb(req);

        const userId = req.user?.userId;
        if (!userId || !ObjectId.isValid(String(userId))) {
            return fail(res, 401, "Invalid token payload");
        }

        const user = await db.collection("users").findOne(
            { _id: new ObjectId(String(userId)) },
            { projection: { name: 1, createdAt: 1 } }
        );

        if (!user) {
            return fail(res, 404, "User not found");
        }

        return ok(
            res,
            {
                message: "Profile loaded",
                user,
            },
            200
        );
    } catch (err) {
        console.error("Profile request failed");
        return fail(res, 500, "Internal server error");
    }
});

/* DELETE /api/v1/profile/me */
router.delete("/me", async (req, res) => {
    try {
        const db = req.app.locals.db;
        const userId = req.user.userId;

        if (!ObjectId.isValid(userId)) {
            return fail(res, 400, "Invalid user ID");
        }

        const userResult = await db.collection("users").deleteOne({
            _id: new ObjectId(userId)
        });

        if (userResult.deletedCount === 0) {
            return fail(res, 404, "User not found");
        }

        await db.collection("favorites").deleteMany({ userId: new ObjectId(userId) });
        await db.collection("queue").deleteMany({ userId: new ObjectId(userId) });

        return ok(res, { message: "Account deleted successfully" }, 200);
    } catch (err) {
        console.error("Profile request failed");
        return fail(res, 500, "Internal server error");
    }
});

/* PUT /api/v1/profile/password */
router.put("/password", validatePasswordChange, async (req, res) => {
    try {
        const db = req.app.locals.db;
        const userId = req.user.userId;
        const { oldPassword, newPassword } = req.body;

        const user = await db.collection("users").findOne({
            _id: new ObjectId(userId)
        });

        if (!user) {
            return fail(res, 404, "User not found");
        }

        const valid = await bcrypt.compare(oldPassword, user.password);
        if (!valid) {
            return fail(res, 401, "Old password is incorrect");
        }

        const hash = await bcrypt.hash(newPassword, 10);

        await db.collection("users").updateOne(
            { _id: new ObjectId(userId) },
            { $set: { password: hash } }
        );

        return ok(res, { message: "Password changed successfully" }, 200);
    } catch (err) {
        console.error("Profile request failed");
        return fail(res, 500, "Internal server error");
    }
});

export default router;
