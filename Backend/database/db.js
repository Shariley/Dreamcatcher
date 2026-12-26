import { MongoClient } from "mongodb";
import { podcastSchema, userSchema } from "./schemas.js";

const uri = process.env.MONGODB_URI || "mongodb://mongo:27017";
const client = new MongoClient(uri);
const dbName = "dreamcatcherDB";

let db = null;

async function ensureCollection(database, name, schema) {
    const exists = await database.listCollections({ name }).hasNext();

    if (!exists) {
        await database.createCollection(name, {
            validator: { $jsonSchema: schema }
        });
    } else {
        await database.command({
            collMod: name,
            validator: { $jsonSchema: schema }
        });
    }
}

async function ensureIndexes(database) {
    /* Remove obsolete indexes from older local databases */
    for (const name of ["favorites", "queue"]) {
        if (!await database.listCollections({ name }).hasNext()) continue;

        const collection = database.collection(name);
        const indexes = await collection.listIndexes().toArray();

        for (const index of indexes) {
            if (index.name === "uniq_fav_user_podcast"
                || (index.unique && index.key?.userId === 1 && index.key.podcastId === 1
                    && Object.keys(index.key).length === 2)) {
                await collection.dropIndex(index.name);
            }
        }
    }

    /* Enforce unique usernames */
    await ensureCollection(database, "users", userSchema);
    await database.collection("users").createIndex(
        { name: 1 },
        { unique: true, name: "uniq_users_name" }
    );

    /* Prevent duplicate favorites and support sorting */
    await database.collection("favorites").createIndex(
        { userId: 1, episodeId: 1 },
        { unique: true, name: "uniq_fav_user_episode" }
    );
    await database.collection("favorites").createIndex(
        { userId: 1, createdAt: -1 },
        { name: "idx_fav_user_createdAt" }
    );

    /* Prevent duplicate queue entries and support sorting */
    await database.collection("queue").createIndex(
        { userId: 1, itemType: 1, itemId: 1 },
        { unique: true, name: "uniq_queue_user_type_item" }
    );
    await database.collection("queue").createIndex(
        { userId: 1, createdAt: -1 },
        { name: "idx_queue_user_createdAt" }
    );

    /* Retain the podcast collection and its indexes */
    await ensureCollection(database, "podcasts", podcastSchema);
    await database.collection("podcasts").createIndex(
        { feedUrl: 1 },
        { unique: true, name: "uniq_podcasts_feedurl" }
    );
    await database.collection("podcasts").createIndex(
        { title: "text" },
        { name: "idx_podcasts_title_text" }
    );
    await database.collection("podcasts").createIndex(
        { "episodes.guid": 1 },
        { name: "idx_podcasts_episodes_guid" }
    );
    await database.collection("podcasts").createIndex(
        { "episodes.pubDate": -1 },
        { name: "idx_podcasts_episodes_pubdate" }
    );
}

export async function connectToDatabase() {
    if (db) return db;

    await client.connect();

    /* Refuse to start if required indexes cannot be created */
    const database = client.db(dbName);
    await ensureIndexes(database);
    db = database;
    console.info("MongoDB connected and indexes ready");

    return db;
}

export async function closeDatabaseConnection() {
    await client.close();
    db = null;
}
