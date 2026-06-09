// @ts-nocheck
import test from 'node:test';
import assert from 'node:assert';
import { authController } from '../controllers/authController.js';
import { User, Project } from '../models/index.js';
import { AUTH_MESSAGES } from '../constants/messages.js';
test('Auth Controller: Register new user', async (t) => {
    // Mock DB calls
    User.findOne = async () => null; // No existing user
    User.create = async () => ({ id: '1', username: 'testuser' });
    Project.create = async () => ({ id: '10' });
    let responseCode = 0;
    let responseData = null;
    const mockReq = {};
    const mockRes = {};
    const mockReadBody = async () => JSON.stringify({ username: 'testuser', password: 'password123', email: 'testuser@gmail.com' });
    const mockSendJson = (code, data) => {
        responseCode = code;
        responseData = data;
    };
    await authController.register(mockReq, mockRes, mockReadBody, mockSendJson);
    assert.strictEqual(responseCode, 200, 'Should return 200 OK');
    assert.strictEqual(responseData.success, true, 'Should return success: true');
});
test('Auth Controller: Register with existing username', async (t) => {
    User.findOne = async () => ({ id: '2', username: 'existinguser' });
    let responseCode = 0;
    let responseData = null;
    const mockReq = {};
    const mockRes = {};
    const mockReadBody = async () => JSON.stringify({ username: 'existinguser', password: 'password123', email: 'existinguser@gmail.com' });
    const mockSendJson = (code, data) => {
        responseCode = code;
        responseData = data;
    };
    await authController.register(mockReq, mockRes, mockReadBody, mockSendJson);
    assert.strictEqual(responseCode, 400, 'Should return 400 Bad Request');
    assert.strictEqual(responseData.error, AUTH_MESSAGES.USER_EXISTS, 'Should return user exists error');
});
test('Auth Controller: Login with valid credentials', async (t) => {
    User.findOne = async () => ({ id: '1', username: 'testuser', is_premium: 1 });
    let responseCode = 0;
    let responseData = null;
    let responseHeaders = null;
    const mockReq = {};
    const mockRes = {};
    const mockReadBody = async () => JSON.stringify({ username: 'testuser@gmail.com', password: 'password123' });
    const mockSendJson = (code, data, headers) => {
        responseCode = code;
        responseData = data;
        responseHeaders = headers;
    };
    await authController.login(mockReq, mockRes, mockReadBody, mockSendJson);
    assert.strictEqual(responseCode, 200, 'Should return 200 OK');
    assert.strictEqual(responseData.success, true, 'Should return success: true');
    assert.strictEqual(responseData.username, 'testuser', 'Should return username');
    assert.strictEqual(responseData.isPremium, true, 'Should convert tinyint premium to boolean');
    assert.ok(responseHeaders['Set-Cookie'].includes('session_id='), 'Should set session cookie');
});
test('Auth Controller: Check username - available', async (t) => {
    User.findOne = async () => null; // No existing user
    let responseCode = 0;
    let responseData = null;
    const mockReq = {};
    const mockRes = {};
    const mockUrl = new URL('http://localhost/api/check-username?username=availableuser');
    const mockSendJson = (code, data) => {
        responseCode = code;
        responseData = data;
    };
    await authController.checkUsername(mockReq, mockRes, mockUrl, mockSendJson);
    assert.strictEqual(responseCode, 200, 'Should return 200 OK');
    assert.strictEqual(responseData.available, true, 'Should return available: true');
});
test('Auth Controller: Check username - not available', async (t) => {
    User.findOne = async () => ({ id: '1', username: 'takenuser' }); // User exists
    let responseCode = 0;
    let responseData = null;
    const mockReq = {};
    const mockRes = {};
    const mockUrl = new URL('http://localhost/api/check-username?username=takenuser');
    const mockSendJson = (code, data) => {
        responseCode = code;
        responseData = data;
    };
    await authController.checkUsername(mockReq, mockRes, mockUrl, mockSendJson);
    assert.strictEqual(responseCode, 200, 'Should return 200 OK');
    assert.strictEqual(responseData.available, false, 'Should return available: false');
});
test('Auth Controller: Check username - missing parameter', async (t) => {
    let responseCode = 0;
    let responseData = null;
    const mockReq = {};
    const mockRes = {};
    const mockUrl = new URL('http://localhost/api/check-username');
    const mockSendJson = (code, data) => {
        responseCode = code;
        responseData = data;
    };
    await authController.checkUsername(mockReq, mockRes, mockUrl, mockSendJson);
    assert.strictEqual(responseCode, 400, 'Should return 400 Bad Request');
    assert.ok(responseData.error, 'Should return error message');
});
