import express from "express";
import { ObjectId } from "mongodb";
import { ok, fail } from "../utils/response.js";
import { validateFavoriteCreate } from "../middleware/validation.js";

const router = express.Router();

function getDb(req) {
    const db = req.app.locals.db;
    if (!db) throw new Error("DB not available");
    return db;
}

/* GET /api/v1/favorites */
router.get("/", async (req, res) => {
    try {
        const db = getDb(req);
        const userId = req.user?.userId;

        if (!userId || !ObjectId.isValid(String(userId))) {
            return fail(res, 401, "Invalid token payload");
        }

        const favorites = await db
            .collection("favorites")
            .find(
                { userId: new ObjectId(String(userId)) },
                { projection: { userId: 0 } }
            )
            .sort({ createdAt: -1 })
            .toArray();

        return ok(res, { favorites }, 200);
    } catch (err) {
        console.error("Favorites request failed");
        return fail(res, 500, "Internal server error");
    }
});

/* POST /api/v1/favorites */
router.post("/", validateFavoriteCreate, async (req, res) => {
    try {
        const db = getDb(req);
        const userId = req.user?.userId;

        if (!userId || !ObjectId.isValid(String(userId))) {
            return fail(res, 401, "Invalid token payload");
        }

        /* Use validated request data */
        const { episodeId, podcastId, title } = req.body;

        /* Check for an existing favorite */
        const existing = await db.collection("favorites").findOne({
            userId: new ObjectId(String(userId)),
            episodeId: String(episodeId),
        });

        if (existing) {
            return fail(res, 409, "Episode already in favorites");
        }

        const doc = {
            userId: new ObjectId(String(userId)),
            episodeId: String(episodeId),
            podcastId: podcastId ? String(podcastId) : null,
            title: title || null,
            createdAt: new Date(),
        };

        const result = await db.collection("favorites").insertOne(doc);

        const { userId: _hidden, ...publicDoc } = doc;

        return ok(
            res,
            {
                message: "Favorite added",
                favorite: { _id: result.insertedId, ...publicDoc },
            },
            201
        );
    } catch (err) {
        /* Handle duplicate database entries */
        if (err?.code === 11000) {
            return fail(res, 409, "Already in favorites");
        }

        console.error("Favorites request failed");
        return fail(res, 500, "Internal server error");
    }
});

/* DELETE /api/v1/favorites/:id */
router.delete("/:id", async (req, res) => {
    try {
        const db = getDb(req);
        const userId = req.user?.userId;

        if (!userId || !ObjectId.isValid(String(userId))) {
            return fail(res, 401, "Invalid token payload");
        }

        const favId = req.params.id;

        if (!ObjectId.isValid(favId)) {
            return fail(res, 400, "Invalid favorite id");
        }

        const result = await db.collection("favorites").deleteOne({
            _id: new ObjectId(favId),
            userId: new ObjectId(String(userId)),
        });

        if (result.deletedCount === 0) {
            return fail(res, 404, "Favorite not found");
        }

        return ok(res, { message: "Favorite deleted" }, 200);
    } catch (err) {
        console.error("Favorites request failed");
        return fail(res, 500, "Internal server error");
    }
});

export default router;
