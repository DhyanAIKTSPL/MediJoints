import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        globals: true,
        environment: 'node',
        include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
        coverage: {
            provider: 'v8',
            reporter: ['text', 'html'],
            include: ['src/services/**/*.ts', 'src/controllers/**/*.ts'],
            exclude: ['node_modules', 'dist']
        },
        testTimeout: 10000,
        hookTimeout: 10000
    }
});
