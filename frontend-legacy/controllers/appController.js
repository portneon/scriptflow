// @ts-nocheck
import { loadProjects, saveProjects, parseFountainToHtml, parseHtmlToFountain } from '../services/storage.js';
import { updateOutlineSidebar } from '../components/editor.js';
import { renderStoryboardCards } from '../components/cards.js';
import { renderGrids, autoExtractCharacters } from '../components/database.js';
import { updateStatsAndCharts } from '../components/stats.js';
import { loadTransactions } from '../components/transactions.js';
import { ALERT_MESSAGES } from '../constants/messages.js';
export class ApplicationState {
    projects;
    currentProjectId;
    activeView;
    editorMode;
    theme;
    isPremium;
    speakingCounts;
    locationCounts;
    constructor() {
        this.projects = [];
        this.currentProjectId = '';
        this.activeView = 'editor';
        this.editorMode = 'page';
        this.theme = 'dark';
        this.isPremium = false;
        this.speakingCounts = {};
        this.locationCounts = {};
    }
    getCurrentProject() {
        return this.projects.find(p => p.id === this.currentProjectId) || null;
    }
    async saveProjectsToStorage() {
        saveProjects(this.projects);
        try {
            const current = this.getCurrentProject();
            if (current) {
                await fetch('/api/projects', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(current)
                });
            }
        }
        catch (err) {
            console.warn('Backend sync failed, saved locally only:', err);
        }
    }
}
export const appState = new ApplicationState();
export function ensureDefaultEntries() {
    if (appState.projects.length === 0) {
        appState.projects = loadProjects();
    }
    appState.projects.forEach(p => {
        if (!p.characters || p.characters.length === 0) {
            p.characters = [{
                    id: 'char_default',
                    name: 'DEFAULT CHARACTER',
                    role: 'Supporting',
                    bio: 'Default character created.',
                    traits: ''
                }];
        }
        if (!p.locations || p.locations.length === 0) {
            p.locations = [{
                    id: 'loc_default',
                    name: 'DEFAULT LOCATION',
                    setting: 'Interior',
                    time: 'DAY',
                    notes: 'Default location created.'
                }];
        }
    });
}
export function populateProjectDropdown() {
    const projectSelect = document.getElementById('project-select');
    if (!projectSelect)
        return;
    projectSelect.innerHTML = '';
    appState.projects.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.innerText = p.title;
        if (p.id === appState.currentProjectId) {
            opt.selected = true;
        }
        projectSelect.appendChild(opt);
    });
    const optCreate = document.createElement('option');
    optCreate.value = 'CREATE_NEW';
    optCreate.style.color = 'var(--accent-color)';
    optCreate.innerText = '+ Create New Screenplay...';
    projectSelect.appendChild(optCreate);
    projectSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (val === 'CREATE_NEW') {
            createNewProject();
        }
        else {
            appState.currentProjectId = val;
            loadActiveProject();
        }
    });
}
function createNewProject() {
    const title = prompt(ALERT_MESSAGES.NEW_SCRIPT_PROMPT);
    const projectSelect = document.getElementById('project-select');
    if (!title || !title.trim()) {
        if (projectSelect)
            projectSelect.value = appState.currentProjectId;
        return;
    }
    const newId = crypto.randomUUID();
    const newProj = {
        id: newId,
        title: title.trim(),
        fountainText: 'INT. SCENE HEADING - DAY\n\nWrite action text here.',
        lastModified: new Date().toISOString(),
        cardSynopses: {},
        characters: [],
        locations: []
    };
    appState.projects.push(newProj);
    appState.currentProjectId = newId;
    ensureDefaultEntries();
    appState.saveProjectsToStorage();
    populateProjectDropdown();
    loadActiveProject();
}
export function loadActiveProject() {
    const project = appState.getCurrentProject();
    if (!project)
        return;
    const editorNode = document.getElementById('script-editor');
    if (!editorNode)
        return;
    const editorHtml = parseFountainToHtml(project.fountainText);
    editorNode.innerHTML = editorHtml;
    updateOutlineSidebar();
    updateStatsAndCharts(appState);
    renderGrids(appState);
    renderStoryboardCards();
    const scroller = document.getElementById('editor-scroller');
    if (scroller)
        scroller.scrollTop = 0;
}
let saveTimeout = null;
export function onEditorContentChange() {
    const saveStatus = document.getElementById('save-status');
    if (saveStatus) {
        saveStatus.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';
        saveStatus.style.backgroundColor = 'rgba(245, 158, 11, 0.1)';
        saveStatus.style.color = 'var(--accent-warning)';
    }
    updateOutlineSidebar();
    updateStatsAndCharts(appState);
    autoExtractCharacters(appState);
    const project = appState.getCurrentProject();
    if (project) {
        const editorNode = document.getElementById('script-editor');
        project.fountainText = parseHtmlToFountain(editorNode.innerHTML);
        project.lastModified = new Date().toISOString();
        saveProjects(appState.projects);
    }
    if (saveTimeout)
        clearTimeout(saveTimeout);
    saveTimeout = setTimeout(async () => {
        try {
            if (project) {
                await fetch('/api/projects', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(project)
                });
            }
            if (saveStatus) {
                saveStatus.innerHTML = '<i class="fa-solid fa-cloud-check"></i> Saved';
                saveStatus.style.backgroundColor = 'rgba(16, 185, 129, 0.1)';
                saveStatus.style.color = 'var(--accent-success)';
            }
        }
        catch (err) {
            console.warn('Backend sync failed, saved locally:', err);
            if (saveStatus) {
                saveStatus.innerHTML = '<i class="fa-solid fa-cloud-exclamation"></i> Saved Locally';
                saveStatus.style.backgroundColor = 'rgba(245, 158, 11, 0.1)';
                saveStatus.style.color = 'var(--accent-warning)';
            }
        }
    }, 250);
}
export function initHeaderAndTabListeners() {
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.view-panel').forEach(p => p.classList.remove('active-panel'));
            tab.classList.add('active');
            const view = tab.dataset.view;
            appState.activeView = view;
            const panel = document.getElementById(`panel-${view}`);
            if (panel)
                panel.classList.add('active-panel');
            if (view === 'storyboard') {
                renderStoryboardCards();
            }
            else if (view === 'database') {
                renderGrids(appState);
            }
            else if (view === 'stats') {
                updateStatsAndCharts(appState);
            }
            else if (view === 'editor') {
                updateOutlineSidebar();
            }
            else if (view === 'transactions') {
                loadTransactions();
            }
        });
    });
    document.querySelectorAll('.dropdown-trigger').forEach(trigger => {
        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            const menu = trigger.nextElementSibling;
            document.querySelectorAll('.dropdown-menu').forEach(m => {
                if (m !== menu)
                    m.classList.remove('active');
            });
            menu.classList.toggle('active');
        });
    });
    document.addEventListener('click', () => {
        document.querySelectorAll('.dropdown-menu').forEach(m => m.classList.remove('active'));
        const themeDropdown = document.getElementById('theme-dropdown');
        if (themeDropdown)
            themeDropdown.classList.remove('active');
    });
    const btnExportPdf = document.getElementById('export-pdf');
    if (btnExportPdf)
        btnExportPdf.addEventListener('click', () => window.print());
    const themeMenuBtn = document.getElementById('theme-menu-btn');
    const themeDropdown = document.getElementById('theme-dropdown');
    if (themeMenuBtn && themeDropdown) {
        themeMenuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            themeDropdown.classList.toggle('active');
        });
        themeDropdown.querySelectorAll('.theme-opt').forEach(opt => {
            opt.addEventListener('click', () => {
                const targetTheme = opt.dataset.theme;
                document.body.classList.remove('theme-dark', 'theme-cyber', 'theme-sepia', 'theme-light');
                document.body.classList.add(`theme-${targetTheme}`);
                themeDropdown.querySelectorAll('.theme-opt').forEach(o => o.classList.remove('active'));
                opt.classList.add('active');
                appState.theme = targetTheme;
                if (appState.activeView === 'stats')
                    updateStatsAndCharts(appState);
            });
        });
    }
}
