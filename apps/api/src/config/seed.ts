import { query } from './db';
import bcrypt from 'bcryptjs';

const seed = async () => {
    try {
        // 1. Create User
        const email = 'hospital@test.com';
        const passHash = await bcrypt.hash('password123', 10);

        const userResult = await query(
            `INSERT INTO users (email, password_hash, role, name) 
       VALUES ($1, $2, 'HOSPITAL', 'Test Hospital Admin') 
       ON CONFLICT (email) DO UPDATE SET email = EXCLUDED.email
       RETURNING id`,
            [email, passHash]
        );
        const userId = userResult.rows[0].id;
        console.log('User Seeded:', userId);

        // 2. Create Hospital
        const hospitalResult = await query(
            `INSERT INTO hospitals (name, location_lat, location_lng, owner_id)
       VALUES ('General Hospital', 12.9716, 77.5946, $1)
       RETURNING id`,
            [userId]
        );
        const hospitalId = hospitalResult.rows[0].id;
        console.log('Hospital Seeded:', hospitalId);

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

seed();
