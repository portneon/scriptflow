// @ts-nocheck
import { appState, ensureDefaultEntries, populateProjectDropdown, loadActiveProject, onEditorContentChange, initHeaderAndTabListeners } from './controllers/appController.js';
import { initAuth, checkAuth } from './components/auth.js';
import { initPayments, checkPremiumOrPrompt } from './components/payments.js';
import { initEditor } from './components/editor.js';
import { initStoryboard } from './components/cards.js';
import { initDatabaseUI, renderGrids } from './components/database.js';
import { updateStatsAndCharts } from './components/stats.js';
import { initCollabSimulator } from './components/collab.js';
import { localizeScreenplay } from './ai.js';
import { loadProjects, saveProjects, parseHtmlToFountain, parseFountainToHtml } from './services/storage.js';
// Application Initialization
async function initializeApp(username) {
    const headerUsername = document.getElementById('header-username');
    const userProfileWidget = document.getElementById('user-profile-widget');
    const authOverlay = document.getElementById('auth-overlay');
    if (headerUsername)
        headerUsername.innerText = username;
    if (userProfileWidget)
        userProfileWidget.style.display = 'flex';
    if (authOverlay)
        authOverlay.classList.add('hidden');
    try {
        const res = await fetch('/api/projects');
        if (res.ok) {
            const serverProjects = await res.json();
            if (serverProjects && serverProjects.length > 0) {
                appState.projects = serverProjects;
                appState.currentProjectId = serverProjects[0].id;
            }
        }
    }
    catch (err) {
        console.warn('Backend server offline, loading from local cache.');
        appState.projects = loadProjects();
    }
    ensureDefaultEntries();
    if (appState.projects.length > 0) {
        if (!appState.currentProjectId || !appState.projects.some(p => p.id === appState.currentProjectId)) {
            appState.currentProjectId = appState.projects[0].id;
        }
        saveProjects(appState.projects);
        try {
            const current = appState.getCurrentProject();
            if (current) {
                await fetch('/api/projects', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(current)
                });
            }
        }
        catch (err) {
            console.warn('Startup backend sync failed.');
        }
    }
    initEditor(appState, onEditorContentChange);
    initStoryboard(appState, () => {
        onEditorContentChange();
        renderStoryboardCards();
    });
    initDatabaseUI(appState, () => {
        appState.saveProjectsToStorage();
        renderGrids(appState);
        updateStatsAndCharts(appState);
    });
    initCollabSimulator(appState, () => {
        onEditorContentChange();
    });
    populateProjectDropdown();
    loadActiveProject();
}
// AI Assistant
function initAIAssistant() {
    const aiApiKeyInput = document.getElementById('ai-api-key');
    const btnAiLocalize = document.getElementById('btn-ai-localize');
    const btnHeaderAi = document.getElementById('btn-header-ai');
    const savedKey = localStorage.getItem('scriptflow_gemini_key');
    if (savedKey && aiApiKeyInput)
        aiApiKeyInput.value = savedKey;
    if (aiApiKeyInput) {
        aiApiKeyInput.addEventListener('change', () => {
            localStorage.setItem('scriptflow_gemini_key', aiApiKeyInput.value.trim());
        });
    }
    if (btnAiLocalize) {
        btnAiLocalize.addEventListener('click', () => {
            checkPremiumOrPrompt(appState, handleAILocalizeClick);
        });
    }
    if (btnHeaderAi) {
        btnHeaderAi.addEventListener('click', () => {
            checkPremiumOrPrompt(appState, () => {
                const sidebar = document.getElementById('sidebar-right');
                const btnDuet = document.getElementById('btn-duet');
                if (sidebar)
                    sidebar.classList.remove('collapsed');
                if (btnDuet)
                    btnDuet.classList.add('active');
                const aiTab = document.querySelector('.collab-tab[data-panel="collab-panel-ai"]');
                if (aiTab)
                    aiTab.click();
            });
        });
    }
}
async function handleAILocalizeClick() {
    const aiApiKeyInput = document.getElementById('ai-api-key');
    const aiCountrySelect = document.getElementById('ai-country');
    const btnAiLocalize = document.getElementById('btn-ai-localize');
    const aiStatusBox = document.getElementById('ai-status-box');
    const aiStatusText = document.getElementById('ai-status-text');
    const editorNode = document.getElementById('script-editor');
    const apiKey = aiApiKeyInput.value.trim();
    const country = aiCountrySelect.value;
    if (!apiKey) {
        alert("Please enter a valid Gemini API Key.");
        aiApiKeyInput.focus();
        return;
    }
    const currentProject = appState.getCurrentProject();
    if (!currentProject)
        return;
    const fountainText = parseHtmlToFountain(editorNode.innerHTML);
    try {
        if (aiStatusBox)
            aiStatusBox.classList.remove('hidden');
        if (btnAiLocalize) {
            btnAiLocalize.disabled = true;
            btnAiLocalize.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing...';
        }
        if (aiStatusText)
            aiStatusText.innerText = `Gemini is rewriting action lines for ${country}...`;
        const localizedFountain = await localizeScreenplay(apiKey, country, fountainText);
        editorNode.innerHTML = parseFountainToHtml(localizedFountain);
        onEditorContentChange();
        alert(`Success! Screenplay localized successfully for ${country}.`);
    }
    catch (err) {
        alert(`Failed to localize screenplay: ${err.message}`);
    }
    finally {
        if (aiStatusBox)
            aiStatusBox.classList.add('hidden');
        if (btnAiLocalize) {
            btnAiLocalize.disabled = false;
            btnAiLocalize.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> Localize Screenplay';
        }
    }
}
// Wire everything up
function startApp() {
    initAuth(appState, initializeApp);
    initPayments(appState);
    initHeaderAndTabListeners();
    initAIAssistant();
    checkAuth(appState, initializeApp);
}
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startApp);
}
else {
    startApp();
}
