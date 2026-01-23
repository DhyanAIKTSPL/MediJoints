"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisClient = void 0;
const redis_1 = require("redis");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
let client = null;
let isConnected = false;
// Initialize Redis only if REDIS_URL is configured
const initRedis = async () => {
    if (!process.env.REDIS_URL) {
        console.log('⚠️ Redis URL not configured - caching disabled');
        return;
    }
    try {
        client = (0, redis_1.createClient)({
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
    }
    catch (error) {
        console.log('⚠️ Redis connection failed - caching disabled');
        client = null;
        isConnected = false;
    }
};
// Initialize on module load (non-blocking)
initRedis().catch(() => { });
// Export a safe wrapper for Redis operations
exports.redisClient = {
    isAvailable: () => isConnected && client !== null,
    async get(key) {
        if (!this.isAvailable())
            return null;
        try {
            return await client.get(key);
        }
        catch {
            return null;
        }
    },
    async set(key, value, options) {
        if (!this.isAvailable())
            return;
        try {
            await client.set(key, value, options);
        }
        catch {
            // Silently fail - caching is optional
        }
    },
    async setEx(key, seconds, value) {
        if (!this.isAvailable())
            return;
        try {
            await client.setEx(key, seconds, value);
        }
        catch {
            // Silently fail
        }
    },
    async setNX(key, value) {
        if (!this.isAvailable())
            return true; // Allow operation to proceed
        try {
            const result = await client.setNX(key, value);
            return result;
        }
        catch {
            return true; // Allow operation to proceed on error
        }
    },
    async del(key) {
        if (!this.isAvailable())
            return;
        try {
            await client.del(key);
        }
        catch {
            // Silently fail
        }
    },
    async keys(pattern) {
        if (!this.isAvailable())
            return [];
        try {
            return await client.keys(pattern);
        }
        catch {
            return [];
        }
    },
    async expire(key, seconds) {
        if (!this.isAvailable())
            return;
        try {
            await client.expire(key, seconds);
        }
        catch {
            // Silently fail
        }
    },
    async hSet(key, field, value) {
        if (!this.isAvailable())
            return;
        try {
            await client.hSet(key, field, value);
        }
        catch {
            // Silently fail
        }
    },
    async hGetAll(key) {
        if (!this.isAvailable())
            return {};
        try {
            return await client.hGetAll(key);
        }
        catch {
            return {};
        }
    }
};
