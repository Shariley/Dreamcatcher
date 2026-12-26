import express from "express";
import { ObjectId } from "mongodb";
import { ok, fail } from "../utils/response.js";
import { validateQueueCreate } from "../middleware/validation.js";

const router = express.Router();

function getDb(req) {
    const db = req.app.locals.db;
    if (!db) throw new Error("DB not available");
    return db;
}

/* GET /api/v1/queue */
router.get("/", async (req, res) => {
    try {
        const db = getDb(req);
        const userId = req.user?.userId;

        if (!userId || !ObjectId.isValid(String(userId))) {
            return fail(res, 401, "Invalid token payload");
        }

        const queue = await db
            .collection("queue")
            .find(
                { userId: new ObjectId(String(userId)) },
                { projection: { userId: 0 } }
            )
            .sort({ createdAt: -1 })
            .toArray();

        return ok(res, { queue }, 200);
    } catch (err) {
        console.error("Queue request failed");
        return fail(res, 500, "Internal server error");
    }
});

/* POST /api/v1/queue */
router.post("/", validateQueueCreate, async (req, res) => {
    try {
        const db = getDb(req);
        const userId = req.user?.userId;

        if (!userId || !ObjectId.isValid(String(userId))) {
            return fail(res, 401, "Invalid token payload");
        }

        /* Use validated request data */
        const { itemType, itemId, podcastId, title } = req.body;

        const existing = await db.collection("queue").findOne({
            userId: new ObjectId(String(userId)),
            itemType,
            itemId,
        });

        if (existing) {
            return fail(res, 409, "Already in queue");
        }

        const doc = {
            userId: new ObjectId(String(userId)),
            itemType,
            itemId,
            podcastId: podcastId && podcastId.length > 0 ? podcastId : null,
            title: title && title.length > 0 ? title : null,
            createdAt: new Date(),
        };

        const result = await db.collection("queue").insertOne(doc);

        const { userId: _hidden, ...publicDoc } = doc;

        return ok(
            res,
            {
                message: "Added to queue",
                queueItem: { _id: result.insertedId, ...publicDoc },
            },
            201
        );
    } catch (err) {

        /* Handle duplicate database entries */
        if (err?.code === 11000) {
            return fail(res, 409, "Already in queue");
        }

        console.error("Queue request failed");
        return fail(res, 500, "Internal server error");
    }
});

/* DELETE /api/v1/queue/:id */
router.delete("/:id", async (req, res) => {
    try {
        const db = getDb(req);
        const userId = req.user?.userId;

        if (!userId || !ObjectId.isValid(String(userId))) {
            return fail(res, 401, "Invalid token payload");
        }

        const queueId = req.params.id;

        if (!ObjectId.isValid(queueId)) {
            return fail(res, 400, "Invalid queue id");
        }

        const result = await db.collection("queue").deleteOne({
            _id: new ObjectId(queueId),
            userId: new ObjectId(String(userId)),
        });

        if (result.deletedCount === 0) {
            return fail(res, 404, "Queue item not found");
        }

        return ok(res, { message: "Removed from queue" }, 200);
    } catch (err) {
        console.error("Queue request failed");
        return fail(res, 500, "Internal server error");
    }
});

export default router;
