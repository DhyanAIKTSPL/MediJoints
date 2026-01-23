import { createClient, RedisClientType } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

let client: RedisClientType | null = null;
let isConnected = false;

// Initialize Redis only if REDIS_URL is configured
const initRedis = async (): Promise<void> => {
    if (!process.env.REDIS_URL) {
        console.log('⚠️ Redis URL not configured - caching disabled');
        return;
    }

    try {
        client = createClient({
            url: process.env.REDIS_URL
        });

        client.on('error', (err) => {
            console.log('Redis Client Error:', err.message);
            isConnected = false;
        });

        client.on('connect', () => {
            console.log('✅ Redis Client Connected');
            isConnected = true;
        });

        await client.connect();
    } catch (error) {
        console.log('⚠️ Redis connection failed - caching disabled');
        client = null;
        isConnected = false;
    }
};

// Initialize on module load (non-blocking)
initRedis().catch(() => { });

// Export a safe wrapper for Redis operations
export const redisClient = {
    isAvailable: () => isConnected && client !== null,

    async get(key: string): Promise<string | null> {
        if (!this.isAvailable()) return null;
        try {
            return await client!.get(key);
        } catch {
            return null;
        }
    },

    async set(key: string, value: string, options?: { EX?: number }): Promise<void> {
        if (!this.isAvailable()) return;
        try {
            await client!.set(key, value, options);
        } catch {
            // Silently fail - caching is optional
        }
    },

    async setEx(key: string, seconds: number, value: string): Promise<void> {
        if (!this.isAvailable()) return;
        try {
            await client!.setEx(key, seconds, value);
        } catch {
            // Silently fail
        }
    },

    async setNX(key: string, value: string): Promise<boolean> {
        if (!this.isAvailable()) return true; // Allow operation to proceed
        try {
            const result = await client!.setNX(key, value);
            return result;
        } catch {
            return true; // Allow operation to proceed on error
        }
    },

    async del(key: string): Promise<void> {
        if (!this.isAvailable()) return;
        try {
            await client!.del(key);
        } catch {
            // Silently fail
        }
    },

    async keys(pattern: string): Promise<string[]> {
        if (!this.isAvailable()) return [];
        try {
            return await client!.keys(pattern);
        } catch {
            return [];
        }
    },

    async expire(key: string, seconds: number): Promise<void> {
        if (!this.isAvailable()) return;
        try {
            await client!.expire(key, seconds);
        } catch {
            // Silently fail
        }
    },

    async hSet(key: string, field: string, value: string): Promise<void> {
        if (!this.isAvailable()) return;
        try {
            await client!.hSet(key, field, value);
        } catch {
            // Silently fail
        }
    },

    async hGetAll(key: string): Promise<Record<string, string>> {
        if (!this.isAvailable()) return {};
        try {
            return await client!.hGetAll(key);
        } catch {
            return {};
        }
    }
};
