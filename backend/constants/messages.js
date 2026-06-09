// @ts-nocheck
export const AUTH_MESSAGES = {
    UNAUTHORIZED: 'Unauthorized',
    EMPTY_CREDENTIALS: 'Username and password cannot be empty',
    USER_EXISTS: 'Username already exists',
    INVALID_CREDENTIALS: 'Invalid username or password',
    LOGGED_OUT: 'Logged out successfully'
};
export const PROJECT_MESSAGES = {
    NOT_FOUND: 'Project not found',
    LOAD_SUCCESS: 'Projects loaded successfully',
    SAVE_SUCCESS: 'Project saved successfully',
    CREATE_SUCCESS: 'Project created successfully'
};
export const AI_MESSAGES = {
    MISSING_PARAMS: 'API Key and screenplay text are required',
    NO_RESPONSE: 'No content received from Gemini model',
    LOCALIZE_SUCCESS: 'Screenplay localized successfully'
};
export const SYSTEM_MESSAGES = {
    STARTUP: 'ScriptFlow Node.js backend server started',
    DB_SYNC_SUCCESS: 'Database structures synced successfully',
    DB_SYNC_FAILURE: 'Failed to sync database structure'
};
