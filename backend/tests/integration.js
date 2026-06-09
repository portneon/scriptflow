// @ts-nocheck
import test from 'node:test';
import assert from 'node:assert';
import { User, Project } from '../models/index.js';
import { authController } from '../controllers/authController.js';
import { versionController } from '../controllers/versionController.js';
import { sequelize } from '../config/db.js';
test('Integration Test Suite: Auth & Versioning', async (t) => {
    // Ensure we are connected and sync models
    await sequelize.sync({ alter: true });
    // Clean up any test users from previous runs
    await User.destroy({ where: { username: 'integration_test_user' }, force: true });
    let registeredUserId = null;
    let projectId = null;
    let versionId = null;
    await t.test('1. Register user with all fields (username, email, phone, names, dob, password)', async () => {
        let responseCode = 0;
        let responseData = null;
        const mockReq = {};
        const mockRes = {};
        const mockReadBody = async () => JSON.stringify({
            username: 'integration_test_user',
            password: 'testPassword123',
            email: 'integration@example.com',
            phone: '+919999999999',
            first_name: 'Integration',
            last_name: 'Tester',
            dob: '1990-01-01'
        });
        const mockSendJson = (code, data) => {
            responseCode = code;
            responseData = data;
        };
        await authController.register(mockReq, mockRes, mockReadBody, mockSendJson);
        assert.strictEqual(responseCode, 200, 'Registration should return 200');
        assert.strictEqual(responseData.success, true, 'Registration response should be success: true');
        // Retrieve from database to verify fields and get ID
        const dbUser = await User.findOne({ where: { username: 'integration_test_user' } });
        assert.ok(dbUser, 'User should be found in database');
        assert.strictEqual(dbUser.email, 'integration@example.com');
        assert.strictEqual(dbUser.phone, '+919999999999');
        assert.strictEqual(dbUser.first_name, 'Integration');
        assert.strictEqual(dbUser.last_name, 'Tester');
        assert.strictEqual(dbUser.dob, '1990-01-01');
        registeredUserId = dbUser.id;
        // Verify auto-created default project
        const defaultProject = await Project.findOne({ where: { userId: dbUser.id } });
        assert.ok(defaultProject, 'A default project should have been created for the user');
        projectId = defaultProject.id;
    });
    await t.test('2. Registration fails for duplicate username', async () => {
        let responseCode = 0;
        let responseData = null;
        const mockReq = {};
        const mockRes = {};
        const mockReadBody = async () => JSON.stringify({
            username: 'integration_test_user', // duplicate
            password: 'anotherPassword',
            email: 'different_email@example.com',
            phone: '+918888888888'
        });
        const mockSendJson = (code, data) => {
            responseCode = code;
            responseData = data;
        };
        await authController.register(mockReq, mockRes, mockReadBody, mockSendJson);
        assert.strictEqual(responseCode, 400, 'Duplicate username registration should return 400');
        assert.ok(responseData.error.includes('already exists') || responseData.error.includes('taken') || responseData.error);
    });
    await t.test('3. Registration fails for duplicate email', async () => {
        let responseCode = 0;
        let responseData = null;
        const mockReq = {};
        const mockRes = {};
        const mockReadBody = async () => JSON.stringify({
            username: 'unique_user_2',
            password: 'anotherPassword',
            email: 'integration@example.com', // duplicate email
            phone: '+918888888888'
        });
        const mockSendJson = (code, data) => {
            responseCode = code;
            responseData = data;
        };
        await authController.register(mockReq, mockRes, mockReadBody, mockSendJson);
        assert.strictEqual(responseCode, 400, 'Duplicate email registration should return 400');
    });
    await t.test('4. Registration fails for duplicate phone number', async () => {
        let responseCode = 0;
        let responseData = null;
        const mockReq = {};
        const mockRes = {};
        const mockReadBody = async () => JSON.stringify({
            username: 'unique_user_3',
            password: 'anotherPassword',
            email: 'unique_email_3@example.com',
            phone: '+919999999999' // duplicate phone
        });
        const mockSendJson = (code, data) => {
            responseCode = code;
            responseData = data;
        };
        await authController.register(mockReq, mockRes, mockReadBody, mockSendJson);
        assert.strictEqual(responseCode, 400, 'Duplicate phone registration should return 400');
    });
    await t.test('5. Login successfully using Email ID', async () => {
        let responseCode = 0;
        let responseData = null;
        const mockReq = {};
        const mockRes = {};
        const mockReadBody = async () => JSON.stringify({
            username: 'integration@example.com', // Log in with email
            password: 'testPassword123'
        });
        const mockSendJson = (code, data) => {
            responseCode = code;
            responseData = data;
        };
        await authController.login(mockReq, mockRes, mockReadBody, mockSendJson);
        assert.strictEqual(responseCode, 200, 'Should log in successfully with email');
        assert.strictEqual(responseData.success, true);
        assert.strictEqual(responseData.username, 'integration_test_user');
    });
    await t.test('6. Login successfully using Phone Number', async () => {
        let responseCode = 0;
        let responseData = null;
        const mockReq = {};
        const mockRes = {};
        const mockReadBody = async () => JSON.stringify({
            username: '+919999999999', // Log in with phone
            password: 'testPassword123'
        });
        const mockSendJson = (code, data) => {
            responseCode = code;
            responseData = data;
        };
        await authController.login(mockReq, mockRes, mockReadBody, mockSendJson);
        assert.strictEqual(responseCode, 200, 'Should log in successfully with phone');
        assert.strictEqual(responseData.success, true);
        assert.strictEqual(responseData.username, 'integration_test_user');
    });
    await t.test('7. Version Control: Create backup version', async () => {
        let responseCode = 0;
        let responseData = null;
        const mockReq = {};
        const mockRes = {};
        const mockUser = { id: registeredUserId, username: 'integration_test_user' };
        const mockReadBody = async () => JSON.stringify({
            projectId: projectId,
            versionName: 'First Test Backup'
        });
        const mockSendJson = (code, data) => {
            responseCode = code;
            responseData = data;
        };
        await versionController.createVersion(mockReq, mockRes, mockUser, mockReadBody, mockSendJson);
        assert.strictEqual(responseCode, 200, 'Should return 200 for backup creation');
        assert.strictEqual(responseData.success, true);
        assert.ok(responseData.version);
        assert.strictEqual(responseData.version.versionName, 'First Test Backup');
        versionId = responseData.version.id;
    });
    await t.test('8. Version Control: Retrieve backup versions list', async () => {
        let responseCode = 0;
        let responseData = null;
        const mockReq = {
            url: `/api/versions?projectId=${projectId}`
        };
        const mockRes = {};
        const mockUser = { id: registeredUserId, username: 'integration_test_user' };
        const mockSendJson = (code, data) => {
            responseCode = code;
            responseData = data;
        };
        await versionController.getVersions(mockReq, mockRes, mockUser, mockSendJson);
        assert.strictEqual(responseCode, 200, 'Should load versions with 200');
        assert.ok(Array.isArray(responseData));
        assert.strictEqual(responseData.length, 1);
        assert.strictEqual(responseData[0].id.toString(), versionId.toString());
    });
    await t.test('9. Version Control: Restore backup version', async () => {
        // 1. Modify project text first
        const project = await Project.findByPk(projectId);
        project.fountainText = 'INT. NEW SCENE - NIGHT\n\nModified screenplay text.';
        await project.save();
        let responseCode = 0;
        let responseData = null;
        const mockReq = {};
        const mockRes = {};
        const mockUser = { id: registeredUserId, username: 'integration_test_user' };
        const mockReadBody = async () => JSON.stringify({
            projectId: projectId,
            versionId: versionId
        });
        const mockSendJson = (code, data) => {
            responseCode = code;
            responseData = data;
        };
        await versionController.restoreVersion(mockReq, mockRes, mockUser, mockReadBody, mockSendJson);
        assert.strictEqual(responseCode, 200, 'Restore should return 200');
        assert.strictEqual(responseData.success, true);
        // Verify database project is restored to default text
        const restoredProj = await Project.findByPk(projectId);
        assert.strictEqual(restoredProj.fountainText, 'INT. SCENE HEADING - DAY\n\nWrite action text here.');
    });
    // Cleanup at end
    await User.destroy({ where: { id: registeredUserId }, force: true });
});
