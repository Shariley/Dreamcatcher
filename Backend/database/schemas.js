/* Podcast metadata schema */
export const podcastSchema = {
    bsonType: "object",
    required: ["feedUrl", "title", "lastFetched"],
    properties: {
        _id: { bsonType: "string" },
        feedUrl: {
            bsonType: "string",
            pattern: "^https?://.*"
        },
        title: { bsonType: "string" },
        description: { bsonType: "string" },
        imageUrl: { bsonType: "string" },
        author: { bsonType: "string" },
        lastFetched: { bsonType: "date" },
        episodes: {
            bsonType: "array",
            items: {
                bsonType: "object",
                required: ["guid", "title", "pubDate"],
                properties: {
                    guid: { bsonType: "string" },
                    title: { bsonType: "string" },
                    description: { bsonType: "string" },
                    audioUrl: { bsonType: "string" },
                    duration: { bsonType: "int" },
                    pubDate: { bsonType: "date" },
                    played: { bsonType: "bool" }
                }
            }
        }
    }
};

/* User account schema */
export const userSchema = {
    bsonType: "object",
    required: ["name", "createdAt"],
    properties: {
        name: { bsonType: "string" },
        email: { bsonType: "string" },
        createdAt: { bsonType: "date" }
    }
};
