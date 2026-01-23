#!/usr/bin/env node

/**
 * MediJoints Entry Point
 * 
 * This file handles starting the API server for Render deployment.
 * For development, use: npm run dev
 */

const { spawn, execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const serverPath = path.join(__dirname, 'apps', 'api', 'dist', 'server.js');

// Check if server is built
if (!fs.existsSync(serverPath)) {
    console.log('📦 Building MediJoints API...');
    try {
        // Build shared package first, then API
        execSync('npm run build:api', { stdio: 'inherit', cwd: __dirname });
        console.log('✅ Build complete!');
    } catch (error) {
        console.error('❌ Build failed:', error.message);
        process.exit(1);
    }
}

// Start the server
console.log('🚀 Starting MediJoints API Server...');
require(serverPath);
