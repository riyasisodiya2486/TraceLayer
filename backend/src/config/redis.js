import { createClient } from "redis";

const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";

let client;

export const getRedisClient = () => {
  if (!client) {
    client = createClient({ url: redisUrl });
    client.on("error", (err) => {
      console.error("Redis Client Error", err);
    });
    client.connect().catch((err) => {
      console.error("Failed to connect to Redis", err);
    });
  }
  return client;
};

export const cacheGet = async (key) => {
  try {
    const c = getRedisClient();
    const value = await c.get(key);
    if (!value) return null;
    return JSON.parse(value);
  } catch {
    return null;
  }
};

export const cacheSet = async (key, value, ttlSeconds = 60) => {
  try {
    const c = getRedisClient();
    await c.set(key, JSON.stringify(value), { EX: ttlSeconds });
  } catch {
    // ignore cache failures
  }
};

