import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
// Keep one thread on this Windows/8 GB workspace. Concurrent process workers
// exceeded startup deadlines after a host restart; thread mode passed all tests.
export default defineConfig({ plugins: [react()], test: { environment: 'jsdom', pool: 'threads', maxWorkers: 1, include: ['tests/**/*.test.{ts,tsx}'], setupFiles: ['./tests/setup.ts'], restoreMocks: true } });
