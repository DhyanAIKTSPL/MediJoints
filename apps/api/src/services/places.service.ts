import { redisClient } from '../config/redis';

const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;

interface PlaceDetails {
    rating: number;
    userRatingsTotal: number;
    placeId?: string;
}

export const PlacesService = {
    /**
     * Search for a hospital by name and address, return Google rating
     */
    async getHospitalRating(name: string, address: string): Promise<PlaceDetails | null> {
        if (!GOOGLE_PLACES_API_KEY) {
            console.log('⚠️ Google Places API key not configured');
            return null;
        }

        const cacheKey = `places:rating:${name.toLowerCase().replace(/\s+/g, '_')}`;

        // Check cache first (ratings cached for 24 hours)
        try {
            const cached = await redisClient.get(cacheKey);
            if (cached) {
                return JSON.parse(cached);
            }
        } catch (e) {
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
                const result: PlaceDetails = {
                    rating: place.rating || 0,
                    userRatingsTotal: place.user_ratings_total || 0,
                    placeId: place.place_id
                };

                // Cache the result for 24 hours
                try {
                    await redisClient.setEx(cacheKey, 86400, JSON.stringify(result));
                } catch (e) {
                    // Continue without caching
                }

                return result;
            }

            return null;
        } catch (error) {
            console.error('Google Places API error:', error);
            return null;
        }
    },

    /**
     * Get detailed place info including reviews
     */
    async getPlaceDetails(placeId: string): Promise<any | null> {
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
        } catch (error) {
            console.error('Google Places Details API error:', error);
            return null;
        }
    },

    /**
     * Sync rating for a hospital (call periodically or on-demand)
     */
    async syncHospitalRating(hospitalId: string, name: string, address: string): Promise<number | null> {
        const placeDetails = await this.getHospitalRating(name, address);

        if (placeDetails && placeDetails.rating > 0) {
            // Update hospital rating in database
            const { query } = await import('../config/db');
            await query(
                `UPDATE hospitals SET rating = $1, updated_at = NOW() WHERE id = $2`,
                [placeDetails.rating, hospitalId]
            );
            return placeDetails.rating;
        }

        return null;
    }
};
