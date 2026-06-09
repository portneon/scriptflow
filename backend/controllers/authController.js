// @ts-nocheck
import { User, Project } from '../models/index.js';
import { hashPassword, SESSIONS, parseCookies } from '../utils/auth.js';
import { AUTH_MESSAGES } from '../constants/messages.js';
import * as crypto from 'crypto';
import { Op } from 'sequelize';
export const authController = {
    async me(req, res, user, sendJson) {
        try {
            const dbUser = await User.findByPk(user.id);
            const isPremium = dbUser ? !!dbUser.is_premium : false;
            sendJson(200, { username: user.username, isPremium });
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    },
    async checkUsername(req, res, url, sendJson) {
        try {
            const username = (url.searchParams.get('username') || '').trim();
            if (!username) {
                sendJson(400, { error: 'Username parameter is required.' });
                return;
            }
            const existingUser = await User.findOne({ where: { username } });
            sendJson(200, { available: !existingUser });
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    },
    async checkEmail(req, res, url, sendJson) {
        try {
            const email = (url.searchParams.get('email') || '').trim();
            if (!email) {
                sendJson(400, { error: 'Email parameter is required.' });
                return;
            }
            const existingEmail = await User.findOne({ where: { email } });
            sendJson(200, { available: !existingEmail });
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    },
    async register(req, res, readBody, sendJson) {
        try {
            const body = await readBody();
            const payload = JSON.parse(body);
            const username = (payload.username || '').trim();
            const password = (payload.password || '').trim();
            const email = (payload.email || '').trim() || null;
            const phone = (payload.phone || '').trim() || null;
            const first_name = (payload.first_name || '').trim() || null;
            const last_name = (payload.last_name || '').trim() || null;
            const dob = payload.dob || null;
            if (!username || !password) {
                sendJson(400, { error: 'Username and password are required.' });
                return;
            }
            if (!email && !phone) {
                sendJson(400, { error: 'Either emailID or phone number is required.' });
                return;
            }
            // Check unique username
            const existingUsername = await User.findOne({ where: { username } });
            if (existingUsername) {
                sendJson(400, { error: AUTH_MESSAGES.USER_EXISTS });
                return;
            }
            // Check unique email if provided
            if (email) {
                const existingEmail = await User.findOne({ where: { email } });
                if (existingEmail) {
                    sendJson(400, { error: 'Email already exists.' });
                    return;
                }
            }
            // Check unique phone if provided
            if (phone) {
                const existingPhone = await User.findOne({ where: { phone } });
                if (existingPhone) {
                    sendJson(400, { error: 'Phone number already exists.' });
                    return;
                }
            }
            const hashedPassword = hashPassword(password);
            const dbUser = await User.create({
                username,
                email,
                phone,
                password: hashedPassword,
                first_name,
                last_name,
                dob
            });
            // Create default project
            await Project.create({
                userId: dbUser.id,
                title: 'Untitled Screenplay',
                fountainText: 'INT. SCENE HEADING - DAY\n\nWrite action text here.',
                lastModified: new Date().toISOString(),
                cardSynopses: {},
                characters: [],
                locations: []
            });
            sendJson(200, { success: true });
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    },
    async login(req, res, readBody, sendJson) {
        try {
            const body = await readBody();
            const payload = JSON.parse(body);
            const identifier = (payload.identifier || payload.username || '').trim();
            const password = (payload.password || '').trim();
            if (!identifier || !password) {
                sendJson(400, { error: 'Credentials are required.' });
                return;
            }
            const hashedPassword = hashPassword(password);
            // Query user by email OR phone
            const dbUser = await User.findOne({
                where: {
                    [Op.or]: [
                        { email: identifier },
                        { phone: identifier }
                    ],
                    password: hashedPassword
                }
            });
            if (!dbUser) {
                sendJson(401, { error: AUTH_MESSAGES.INVALID_CREDENTIALS });
                return;
            }
            const sessionId = crypto.randomBytes(16).toString('hex');
            SESSIONS[sessionId] = {
                id: dbUser.id,
                username: dbUser.username
            };
            sendJson(200, { success: true, username: dbUser.username, isPremium: !!dbUser.is_premium }, {
                'Set-Cookie': `session_id=${sessionId}; Path=/; HttpOnly; SameSite=Strict; Max-Age=86400`
            });
        }
        catch (err) {
            sendJson(500, { error: err.message });
        }
    },
    async logout(req, res, sendJson) {
        const cookies = parseCookies(req.headers['cookie'] || '');
        const sessionId = cookies['session_id'];
        if (sessionId && SESSIONS[sessionId]) {
            delete SESSIONS[sessionId];
        }
        sendJson(200, { success: true, message: AUTH_MESSAGES.LOGGED_OUT }, {
            'Set-Cookie': 'session_id=; Path=/; Expires=Thu, 01 Jan 1970 00:00:00 GMT'
        });
    }
};
