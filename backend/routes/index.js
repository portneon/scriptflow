// @ts-nocheck
import { authController } from '../controllers/authController.js';
import { projectController } from '../controllers/projectController.js';
import { paymentController } from '../controllers/paymentController.js';
import { aiController } from '../controllers/aiController.js';
import { versionController } from '../controllers/versionController.js';
import { getAuthorizedUser } from '../utils/auth.js';
export async function router(req, res, pathname, sendJson, readBody, url) {
    if (req.method === 'OPTIONS') {
        res.writeHead(204, {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Cookie'
        });
        res.end();
        return true;
    }
    // --- AUTH ROUTES ---
    if (pathname === '/api/me' && req.method === 'GET') {
        console.log('Handling /api/me request');
        const user = getAuthorizedUser(req.headers);
        if (!user) {
            sendJson(401, { error: 'Unauthorized' });
            return true;
        }
        await authController.me(req, res, user, sendJson);
        return true;
    }
    if (pathname === '/api/check-username' && req.method === 'GET') {
        const parsedUrl = url || new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
        await authController.checkUsername(req, res, parsedUrl, sendJson);
        return true;
    }
    if (pathname === '/api/check-email' && req.method === 'GET') {
        const parsedUrl = url || new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
        await authController.checkEmail(req, res, parsedUrl, sendJson);
        return true;
    }
    if (pathname === '/api/register' && req.method === 'POST') {
        await authController.register(req, res, readBody, sendJson);
        return true;
    }
    if (pathname === '/api/login' && req.method === 'POST') {
        await authController.login(req, res, readBody, sendJson);
        return true;
    }
    if (pathname === '/api/logout' && req.method === 'POST') {
        await authController.logout(req, res, sendJson);
        return true;
    }
    // --- PROJECT ROUTES ---
    if (pathname === '/api/projects') {
        const user = getAuthorizedUser(req.headers);
        if (!user) {
            sendJson(401, { error: 'Unauthorized' });
            return true;
        }
        if (req.method === 'GET') {
            await projectController.getProjects(req, res, user, sendJson);
            return true;
        }
        if (req.method === 'POST') {
            await projectController.saveProject(req, res, user, readBody, sendJson);
            return true;
        }
    }
    // --- VERSION HISTORY ROUTES ---
    if (pathname === '/api/versions') {
        const user = getAuthorizedUser(req.headers);
        if (!user) {
            sendJson(401, { error: 'Unauthorized' });
            return true;
        }
        if (req.method === 'GET') {
            await versionController.getVersions(req, res, user, sendJson);
            return true;
        }
        if (req.method === 'POST') {
            await versionController.createVersion(req, res, user, readBody, sendJson);
            return true;
        }
    }
    if (pathname === '/api/versions/restore' && req.method === 'POST') {
        const user = getAuthorizedUser(req.headers);
        if (!user) {
            sendJson(401, { error: 'Unauthorized' });
            return true;
        }
        await versionController.restoreVersion(req, res, user, readBody, sendJson);
        return true;
    }
    // --- PAYMENT ROUTES ---
    if (pathname === '/api/payments' && req.method === 'POST') {
        const user = getAuthorizedUser(req.headers);
        if (!user) {
            sendJson(401, { error: 'Unauthorized' });
            return true;
        }
        await paymentController.savePayment(req, res, user, readBody, sendJson);
        return true;
    }
    if (pathname === '/api/transactions' && req.method === 'GET') {
        const user = getAuthorizedUser(req.headers);
        if (!user) {
            sendJson(401, { error: 'Unauthorized' });
            return true;
        }
        await paymentController.getTransactions(req, res, user, sendJson);
        return true;
    }
    // --- AI ROUTES ---
    if (pathname === '/api/ai/localize' && req.method === 'POST') {
        const user = getAuthorizedUser(req.headers);
        if (!user) {
            sendJson(401, { error: 'Unauthorized' });
            return true;
        }
        await aiController.localize(req, res, readBody, sendJson);
        return true;
    }
    return false; // Not handled by API router
}
