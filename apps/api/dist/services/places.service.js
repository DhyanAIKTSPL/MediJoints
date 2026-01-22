"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlacesService = void 0;
const redis_1 = require("../config/redis");
const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;
exports.PlacesService = {
    /**
     * Search for a hospital by name and address, return Google rating
     */
    async getHospitalRating(name, address) {
        if (!GOOGLE_PLACES_API_KEY) {
            console.log('⚠️ Google Places API key not configured');
            return null;
        }
        const cacheKey = `places:rating:${name.toLowerCase().replace(/\s+/g, '_')}`;
        // Check cache first (ratings cached for 24 hours)
        try {
            const cached = await redis_1.redisClient.get(cacheKey);
            if (cached) {
                return JSON.parse(cached);
            }
        }
        catch (e) {
            // Continue without cache
        }
        try {
            // Text search for the hospital
            const searchQuery = encodeURIComponent(`${name} hospital ${address}`);
            const searchUrl = `https://maps.googleapis.com/maps/api/place/textsearch/json?query=${searchQuery}&type=hospital&key=${GOOGLE_PLACES_API_KEY}`;
            const searchRes = await fetch(searchUrl);
            const searchData = await searchRes.json();
            if (searchData.results && searchData.results.length > 0) {
                const place = searchData.results[0];
                const result = {
                    rating: place.rating || 0,
                    userRatingsTotal: place.user_ratings_total || 0,
                    placeId: place.place_id
                };
                // Cache the result for 24 hours
                try {
                    await redis_1.redisClient.setEx(cacheKey, 86400, JSON.stringify(result));
                }
                catch (e) {
                    // Continue without caching
                }
                return result;
            }
            return null;
        }
        catch (error) {
            console.error('Google Places API error:', error);
            return null;
        }
    },
    /**
     * Get detailed place info including reviews
     */
    async getPlaceDetails(placeId) {
        if (!GOOGLE_PLACES_API_KEY || !placeId) {
            return null;
        }
        try {
            const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=rating,reviews,formatted_phone_number,opening_hours,photos&key=${GOOGLE_PLACES_API_KEY}`;
            const res = await fetch(url);
            const data = await res.json();
            if (data.result) {
                return data.result;
            }
            return null;
        }
        catch (error) {
            console.error('Google Places Details API error:', error);
            return null;
        }
    },
    /**
     * Sync rating for a hospital (call periodically or on-demand)
     */
    async syncHospitalRating(hospitalId, name, address) {
        const placeDetails = await this.getHospitalRating(name, address);
        if (placeDetails && placeDetails.rating > 0) {
            // Update hospital rating in database
            const { query } = await Promise.resolve().then(() => __importStar(require('../config/db')));
            await query(`UPDATE hospitals SET rating = $1, updated_at = NOW() WHERE id = $2`, [placeDetails.rating, hospitalId]);
            return placeDetails.rating;
        }
        return null;
    }
};
