// @ts-nocheck
import * as http from 'http';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';
import { fileURLToPath } from 'url';
import { ensureDatabaseExists, sequelize } from './config/db.js';
import { asyncLocalStorage, logEvent } from './utils/logger.js';
import { router } from './routes/index.js';
import { SYSTEM_MESSAGES } from './constants/messages.js';
import { GUEST_SESSION } from './utils/auth.js';
import { User } from './models/index.js';
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = 8000;
const MIME_TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.ts': 'application/javascript; charset=utf-8',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon'
};
const server = http.createServer((req, res) => {
    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;
    const requestId = crypto.randomUUID();
    const startTime = Date.now();
    const isApi = pathname.startsWith('/api/');
    const logType = isApi ? 'API' : 'STATIC';
    asyncLocalStorage.run({ requestId, method: req.method || 'GET', pathname }, () => {
        logEvent('info', `${logType}_START`, `Incoming ${req.method} request to ${pathname}`);
        res.on('finish', () => {
            const duration = Date.now() - startTime;
            const level = res.statusCode >= 400 ? 'error' : 'info';
            logEvent(level, `${logType}_END`, `Request completed with status ${res.statusCode}`, {
                status: res.statusCode,
                durationMs: duration
            });
        });
        handleRequest(req, res, pathname, url).catch(err => {
            logEvent('error', 'SERVER_ERROR', `Unhandled request error: ${err.message}`, { error: err.stack || err.message });
            if (!res.headersSent) {
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('500 Internal Server Error');
            }
        });
    });
});
async function handleRequest(req, res, pathname, url) {
    const sendJson = (status, payload, headersToSet = {}) => {
        res.writeHead(status, {
            'Content-Type': 'application/json',
            'Cache-Control': 'no-store, no-cache, must-revalidate',
            ...headersToSet
        });
        res.end(JSON.stringify(payload));
    };
    const readBody = () => {
        return new Promise((resolve, reject) => {
            let body = '';
            req.on('data', chunk => {
                body += chunk.toString();
            });
            req.on('end', () => resolve(body));
            req.on('error', err => reject(err));
        });
    };
    // Try API Router
    const handled = await router(req, res, pathname, sendJson, readBody, url);
    if (handled)
        return;
    // Serve static files
    let safePath = pathname.replace(/^(\.\.[\/\\])+/, '');
    if (safePath === '/')
        safePath = '/index.html';
    const filePath = path.join(__dirname, '..', 'frontend', 'dist', safePath);
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    fs.readFile(filePath, (err, fileData) => {
        if (err) {
            if (err.code === 'ENOENT') {
                res.writeHead(404, { 'Content-Type': 'text/plain' });
                res.end('404 Not Found');
            }
            else {
                res.writeHead(500, { 'Content-Type': 'text/plain' });
                res.end('500 Internal Server Error');
            }
            return;
        }
        res.writeHead(200, {
            'Content-Type': contentType,
            'Cache-Control': 'no-store, no-cache, must-revalidate'
        });
        res.end(fileData);
    });
}
async function start() {
    logEvent('info', 'SYSTEM_STARTUP', 'Ensuring database exists');
    await ensureDatabaseExists();
    try {
        logEvent('info', 'SYSTEM_STARTUP', 'Syncing Sequelize database models');
        try {
            await sequelize.sync({ alter: true });
        }
        catch (syncErr) {
            logEvent('info', 'SYSTEM_STARTUP', `Sync alter failed (e.g. index limit), falling back to standard sync: ${syncErr.message}`);
            await sequelize.sync();
        }
        logEvent('info', 'SYSTEM_STARTUP', SYSTEM_MESSAGES.DB_SYNC_SUCCESS);
        // Ensure default Guest user exists for bypass mode
        const [guestUser] = await User.findOrCreate({
            where: { username: 'Guest' },
            defaults: {
                password: 'disabled-auth-guest-password',
                is_premium: true
            }
        });
        GUEST_SESSION.id = guestUser.id;
        logEvent('info', 'SYSTEM_STARTUP', `Default Guest user ID set to ${guestUser.id}`);
    }
    catch (err) {
        logEvent('error', 'SYSTEM_STARTUP', SYSTEM_MESSAGES.DB_SYNC_FAILURE, { error: err.message });
        process.exit(1);
    }
    server.listen(PORT, () => {
        logEvent('info', 'SYSTEM_STARTUP', `${SYSTEM_MESSAGES.STARTUP} running at http://localhost:${PORT}`);
    });
}
start().catch(err => {
    logEvent('error', 'SYSTEM_STARTUP', `Failed to start server: ${err.message}`, { error: err.message });
});
