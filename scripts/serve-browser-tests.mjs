import { spawnSync, spawn } from 'node:child_process';
// Synthetic public config is restricted to an ignored test build. Every remote
// request is intercepted/blocked in e2e. This is not a production App Check key.
const env = { ...process.env, VITE_RECAPTCHA_ENTERPRISE_SITE_KEY: 'test-only-enterprise-site-key', VITE_FIREBASE_API_KEY: 'test-only-api-key', VITE_FIREBASE_AUTH_DOMAIN: 'spur-test.firebaseapp.com', VITE_FIREBASE_PROJECT_ID: 'spur-test', VITE_FIREBASE_APP_ID: '1:123:web:testing', VITE_ENABLE_SESSION_SYNC: 'false' };
const build = spawnSync(process.execPath, ['./node_modules/vite/bin/vite.js', 'build', '--outDir', 'reports/browser-build'], { stdio: 'inherit', env });
if (build.status !== 0) process.exit(build.status || 1);
const server = spawn(process.execPath, ['./node_modules/vite/bin/vite.js', 'preview', '--outDir', 'reports/browser-build', '--host', '127.0.0.1', '--port', '4174', '--strictPort'], { stdio: 'inherit', env });
process.on('SIGTERM', () => server.kill());
server.on('exit', code => process.exit(code || 0));
