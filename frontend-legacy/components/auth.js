// @ts-nocheck
import { SELECTORS } from '../constants/selectors.js';
import { ALERT_MESSAGES } from '../constants/messages.js';
const AUTH_ENABLED = true;
let isRegisterMode = false;
export function initAuth(appState, initializeAppCallback) {
    const authForm = document.getElementById(SELECTORS.AUTH_FORM);
    const authToggleBtn = document.getElementById(SELECTORS.AUTH_TOGGLE_BTN);
    const btnLogout = document.getElementById(SELECTORS.LOGOUT_BTN);
    if (authForm)
        authForm.addEventListener('submit', (e) => handleAuthSubmit(e, appState, initializeAppCallback));
    if (authToggleBtn)
        authToggleBtn.addEventListener('click', (e) => {
            e.preventDefault();
            toggleAuthMode();
        });
    if (btnLogout)
        btnLogout.addEventListener('click', handleLogout);
}
export async function checkAuth(appState, initializeAppCallback) {
    const authOverlay = document.getElementById(SELECTORS.AUTH_OVERLAY);
    if (!AUTH_ENABLED) {
        initializeAppCallback('Guest');
        return true;
    }
    try {
        const res = await fetch('/api/me');
        if (res.ok) {
            const data = await res.json();
            localStorage.setItem('scriptflow_logged_in', 'true');
            appState.isPremium = !!data.isPremium;
            initializeAppCallback(data.username);
            return true;
        }
    }
    catch (err) {
        console.warn('Auth check failed:', err);
    }
    localStorage.removeItem('scriptflow_logged_in');
    if (authOverlay)
        authOverlay.classList.remove('hidden');
    return false;
}
function toggleAuthMode() {
    const authError = document.getElementById(SELECTORS.AUTH_ERROR);
    const authForm = document.getElementById(SELECTORS.AUTH_FORM);
    const authSubmitBtn = document.getElementById(SELECTORS.AUTH_SUBMIT_BTN);
    const authToggleBtn = document.getElementById(SELECTORS.AUTH_TOGGLE_BTN);
    const authToggleMsg = document.getElementById(SELECTORS.AUTH_TOGGLE_MSG);
    const authSubtitle = document.getElementById(SELECTORS.AUTH_SUBTITLE);
    isRegisterMode = !isRegisterMode;
    if (authError)
        authError.classList.add('hidden');
    if (authForm)
        authForm.reset();
    if (isRegisterMode) {
        if (authSubtitle)
            authSubtitle.innerText = 'Register a new account to save your scripts';
        if (authSubmitBtn)
            authSubmitBtn.innerText = 'Sign Up';
        if (authToggleMsg)
            authToggleMsg.innerText = 'Already have an account?';
        if (authToggleBtn)
            authToggleBtn.innerText = 'Sign In';
    }
    else {
        if (authSubtitle)
            authSubtitle.innerText = 'Sign in to start writing screenplays';
        if (authSubmitBtn)
            authSubmitBtn.innerText = 'Sign In';
        if (authToggleMsg)
            authToggleMsg.innerText = "Don't have an account?";
        if (authToggleBtn)
            authToggleBtn.innerText = 'Sign Up';
    }
}
function showAuthMessage(msg, isSuccess = false) {
    const authError = document.getElementById(SELECTORS.AUTH_ERROR);
    if (!authError)
        return;
    authError.innerText = msg;
    authError.classList.remove('hidden');
    if (isSuccess) {
        authError.style.backgroundColor = 'rgba(160, 172, 150, 0.15)';
        authError.style.borderColor = 'var(--accent-success)';
        authError.style.color = 'var(--accent-success)';
    }
    else {
        authError.style.backgroundColor = '';
        authError.style.borderColor = '';
        authError.style.color = '';
    }
}
function showAuthError(msg) {
    showAuthMessage(msg, false);
}
async function handleAuthSubmit(e, appState, initializeAppCallback) {
    e.preventDefault();
    const authUsernameInput = document.getElementById(SELECTORS.AUTH_USERNAME);
    const authPasswordInput = document.getElementById(SELECTORS.AUTH_PASSWORD);
    const authSubmitBtn = document.getElementById(SELECTORS.AUTH_SUBMIT_BTN);
    const authError = document.getElementById(SELECTORS.AUTH_ERROR);
    const username = authUsernameInput.value.trim();
    const password = authPasswordInput.value.trim();
    if (!username || !password)
        return;
    const url = isRegisterMode ? '/api/register' : '/api/login';
    try {
        if (authSubmitBtn) {
            authSubmitBtn.disabled = true;
            authSubmitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
        }
        if (authError)
            authError.classList.add('hidden');
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await res.json();
        if (res.ok) {
            if (isRegisterMode) {
                toggleAuthMode();
                showAuthMessage('Account created successfully! Please sign in.', true);
            }
            else {
                localStorage.setItem('scriptflow_logged_in', 'true');
                appState.isPremium = !!data.isPremium;
                initializeAppCallback(data.username);
            }
        }
        else {
            showAuthError(data.error || 'Authentication failed. Please verify credentials.');
        }
    }
    catch (err) {
        showAuthError('Failed to connect to the authentication server.');
    }
    finally {
        if (authSubmitBtn) {
            authSubmitBtn.disabled = false;
            authSubmitBtn.innerText = isRegisterMode ? 'Sign Up' : 'Sign In';
        }
    }
}
async function handleLogout() {
    if (!AUTH_ENABLED)
        return;
    if (confirm(ALERT_MESSAGES.LOGOUT_CONFIRM)) {
        try {
            await fetch('/api/logout', { method: 'POST' });
        }
        catch (err) {
            console.warn('Backend session clear failed.');
        }
        localStorage.removeItem('scriptflow_projects');
        localStorage.removeItem('scriptflow_logged_in');
        window.location.reload();
    }
}
