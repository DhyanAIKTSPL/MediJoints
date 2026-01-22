"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./db");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
// Drop all tables to start fresh
const dropTables = async () => {
    console.log('🗑️ Dropping existing tables...');
    await (0, db_1.query)(`
    DROP TABLE IF EXISTS notifications CASCADE;
    DROP TABLE IF EXISTS sos_alerts CASCADE;
    DROP TABLE IF EXISTS reservations CASCADE;
    DROP TABLE IF EXISTS beds CASCADE;
    DROP TABLE IF EXISTS hospitals CASCADE;
    DROP TABLE IF EXISTS users CASCADE;
  `);
    console.log('✅ Tables dropped');
};
// Create all tables with enhanced schema
const createTables = async () => {
    console.log('🔄 Creating tables...');
    const text = `
    -- Users table with extended fields
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(50) DEFAULT 'CUSTOMER' CHECK (role IN ('CUSTOMER', 'HOSPITAL', 'ADMIN')),
      name VARCHAR(255) NOT NULL,
      phone VARCHAR(50),
      avatar_url TEXT,
      emergency_contacts JSONB DEFAULT '[]',
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Hospitals table with extended registration fields
    CREATE TABLE IF NOT EXISTS hospitals (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name VARCHAR(255) NOT NULL,
      email VARCHAR(255),
      phone VARCHAR(50),
      address TEXT,
      location_lat DECIMAL(10, 7),
      location_lng DECIMAL(10, 7),
      license_number VARCHAR(100),
      specializations TEXT[],
      operating_hours JSONB DEFAULT '{}',
      photos TEXT[],
      description TEXT,
      status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
      rating DECIMAL(2, 1) DEFAULT 0,
      owner_id UUID REFERENCES users(id),
      approved_at TIMESTAMP WITH TIME ZONE,
      approved_by UUID REFERENCES users(id),
      rejection_reason TEXT,
      is_active BOOLEAN DEFAULT true,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Beds table with pricing
    CREATE TABLE IF NOT EXISTS beds (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      hospital_id UUID REFERENCES hospitals(id) ON DELETE CASCADE,
      type VARCHAR(50) NOT NULL CHECK (type IN ('ICU', 'GENERAL', 'EMERGENCY', 'OXYGEN', 'VENTILATOR')),
      total_count INTEGER DEFAULT 0,
      available_count INTEGER DEFAULT 0,
      price_per_day DECIMAL(10, 2) DEFAULT 0,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Reservations table
    CREATE TABLE IF NOT EXISTS reservations (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      customer_id UUID REFERENCES users(id),
      hospital_id UUID REFERENCES hospitals(id),
      bed_type VARCHAR(50) NOT NULL,
      status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed', 'rejected')),
      patient_name VARCHAR(255),
      patient_phone VARCHAR(50),
      notes TEXT,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      confirmed_at TIMESTAMP WITH TIME ZONE,
      expires_at TIMESTAMP WITH TIME ZONE,
      cancelled_at TIMESTAMP WITH TIME ZONE,
      completed_at TIMESTAMP WITH TIME ZONE
    );

    -- SOS Alerts table
    CREATE TABLE IF NOT EXISTS sos_alerts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      customer_id UUID REFERENCES users(id),
      location_lat DECIMAL(10, 7),
      location_lng DECIMAL(10, 7),
      location_address TEXT,
      emergency_type VARCHAR(100),
      status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'responding', 'resolved', 'cancelled')),
      responded_by UUID REFERENCES hospitals(id),
      response_time TIMESTAMP WITH TIME ZONE,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
      resolved_at TIMESTAMP WITH TIME ZONE
    );

    -- Notifications table
    CREATE TABLE IF NOT EXISTS notifications (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID REFERENCES users(id),
      type VARCHAR(100) NOT NULL,
      title VARCHAR(255) NOT NULL,
      message TEXT,
      data JSONB DEFAULT '{}',
      is_read BOOLEAN DEFAULT false,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
    );

    -- Create indexes for performance
    CREATE INDEX idx_hospitals_status ON hospitals(status);
    CREATE INDEX idx_hospitals_location ON hospitals(location_lat, location_lng);
    CREATE INDEX idx_reservations_customer ON reservations(customer_id);
    CREATE INDEX idx_reservations_hospital ON reservations(hospital_id);
    CREATE INDEX idx_reservations_status ON reservations(status);
    CREATE INDEX idx_sos_alerts_status ON sos_alerts(status);
    CREATE INDEX idx_notifications_user ON notifications(user_id);
  `;
    await (0, db_1.query)(text);
    console.log('✅ All tables created successfully');
};
// Seed admin user and sample data
const seedData = async () => {
    console.log('🔄 Seeding initial data...');
    // Generate real bcrypt hashes for passwords
    const adminPassword = await bcryptjs_1.default.hash('admin123', 10);
    const testPassword = await bcryptjs_1.default.hash('password123', 10);
    // Create admin and customer users with parameterized queries
    await (0, db_1.query)(`INSERT INTO users (email, password_hash, role, name, phone) VALUES ($1, $2, $3, $4, $5)`, ['admin@medijoints.com', adminPassword, 'ADMIN', 'System Admin', '+91-9999999999']);
    await (0, db_1.query)(`INSERT INTO users (email, password_hash, role, name, phone) VALUES ($1, $2, $3, $4, $5)`, ['customer@test.com', testPassword, 'CUSTOMER', 'Test Customer', '+91-8888888888']);
    console.log('✅ Admin and test users created');
    // Create hospital owner
    const hospitalOwner = await (0, db_1.query)(`INSERT INTO users (email, password_hash, role, name, phone) VALUES ($1, $2, $3, $4, $5) RETURNING id`, ['hospital@test.com', testPassword, 'HOSPITAL', 'Hospital Admin', '+91-7777777777']);
    const ownerId = hospitalOwner.rows[0].id;
    // Create sample approved hospital
    const hospital = await (0, db_1.query)(`INSERT INTO hospitals (name, email, phone, address, location_lat, location_lng, license_number, specializations, description, status, rating, owner_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`, [
        'City General Hospital',
        'city.general@hospital.com',
        '+91-1234567890',
        '123 Medical Lane, Healthcare District, Mumbai 400001',
        19.0760,
        72.8777,
        'MH-HOS-2024-001',
        ['Emergency Care', 'Cardiology', 'Orthopedics', 'Neurology'],
        'A premier healthcare facility providing comprehensive medical services with state-of-the-art equipment.',
        'approved',
        4.5,
        ownerId
    ]);
    const hospitalId = hospital.rows[0].id;
    // Create bed types for the hospital
    const bedTypes = [
        { type: 'ICU', total: 20, available: 8, price: 15000 },
        { type: 'GENERAL', total: 100, available: 45, price: 3000 },
        { type: 'EMERGENCY', total: 15, available: 5, price: 8000 },
        { type: 'OXYGEN', total: 30, available: 12, price: 5000 },
        { type: 'VENTILATOR', total: 10, available: 3, price: 25000 }
    ];
    for (const bed of bedTypes) {
        await (0, db_1.query)(`INSERT INTO beds (hospital_id, type, total_count, available_count, price_per_day) VALUES ($1, $2, $3, $4, $5)`, [hospitalId, bed.type, bed.total, bed.available, bed.price]);
    }
    console.log('✅ Sample hospital with beds created');
    console.log('');
    console.log('📋 Test Credentials:');
    console.log('   Admin:    admin@medijoints.com / admin123');
    console.log('   Customer: customer@test.com / password123');
    console.log('   Hospital: hospital@test.com / password123');
    console.log('');
};
const runMigration = async () => {
    try {
        await dropTables();
        await createTables();
        await seedData();
        console.log('🎉 Migration completed successfully!\n');
        process.exit(0);
    }
    catch (err) {
        console.error('❌ Migration failed:', err);
        process.exit(1);
    }
};
runMigration();
