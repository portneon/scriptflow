// @ts-nocheck
// ---------------------------------------------------------------- //
//                     SCRIPTFLOW CHARACTER & LOCATION DB           //
// ---------------------------------------------------------------- //
// References to DOM Elements
const modal = document.getElementById('db-modal');
const modalTitle = document.getElementById('modal-title');
const modalForm = document.getElementById('db-form');
const modalItemId = document.getElementById('modal-item-id');
const modalItemType = document.getElementById('modal-item-type');
const modalName = document.getElementById('modal-name');
const modalCharFields = document.getElementById('modal-char-fields');
const modalRole = document.getElementById('modal-role');
const modalBio = document.getElementById('modal-bio');
const modalTraits = document.getElementById('modal-traits');
const modalLocFields = document.getElementById('modal-loc-fields');
const modalSetting = document.getElementById('modal-setting');
const modalTime = document.getElementById('modal-time');
const modalLocNotes = document.getElementById('modal-loc-notes');
const btnSaveModal = document.getElementById('btn-save-modal');
const btnCancelModal = document.getElementById('btn-cancel-modal');
const btnDeleteModal = document.getElementById('btn-delete-modal');
const btnCloseModal = document.getElementById('close-modal');
const addDbLabel = document.getElementById('add-db-label');
const charGrid = document.getElementById('char-cards-grid');
const locGrid = document.getElementById('loc-cards-grid');
let activeDbTab = 'characters'; // 'characters' or 'locations'
let onSaveCallback = null;
// Initialize Database listeners
export function initDatabaseUI(appState, saveCallback) {
    onSaveCallback = saveCallback;
    // Set up tab toggle
    document.getElementById('db-tab-chars').addEventListener('click', (e) => {
        switchDbTab('characters');
    });
    document.getElementById('db-tab-locs').addEventListener('click', (e) => {
        switchDbTab('locations');
    });
    // Add new item button
    document.getElementById('btn-add-db-item').addEventListener('click', () => {
        openModal(activeDbTab, null, appState);
    });
    // Modal buttons
    btnCloseModal.addEventListener('click', closeModal);
    btnCancelModal.addEventListener('click', (e) => {
        e.preventDefault();
        closeModal();
    });
    btnDeleteModal.addEventListener('click', (e) => {
        e.preventDefault();
        if (confirm('Are you sure you want to delete this profile?')) {
            deleteItem(appState);
        }
    });
    btnSaveModal.addEventListener('click', (e) => {
        e.preventDefault();
        saveItem(appState);
    });
    // Search & Sort filters
    document.getElementById('char-search').addEventListener('input', () => renderGrids(appState));
    document.getElementById('char-sort').addEventListener('change', () => renderGrids(appState));
    document.getElementById('loc-search').addEventListener('input', () => renderGrids(appState));
    document.getElementById('loc-sort').addEventListener('change', () => renderGrids(appState));
}
// Switch between Characters and Locations subtabs
export function switchDbTab(tab) {
    activeDbTab = tab;
    const charTab = document.getElementById('db-tab-chars');
    const locTab = document.getElementById('db-tab-locs');
    const charView = document.getElementById('db-characters-view');
    const locView = document.getElementById('db-locations-view');
    if (tab === 'characters') {
        charTab.classList.add('active');
        locTab.classList.remove('active');
        charView.classList.add('active-db-panel');
        locView.classList.remove('active-db-panel');
        addDbLabel.innerText = 'Add Character';
    }
    else {
        charTab.classList.remove('active');
        locTab.classList.add('active');
        charView.classList.remove('active-db-panel');
        locView.classList.add('active-db-panel');
        addDbLabel.innerText = 'Add Location';
    }
}
// Render both characters and locations grids based on search/sort
export function renderGrids(appState) {
    const project = appState.getCurrentProject();
    if (!project)
        return;
    // --- 1. Render Characters ---
    const charSearch = document.getElementById('char-search').value.toLowerCase();
    const charSort = document.getElementById('char-sort').value;
    let characters = [...(project.characters || [])];
    // Filter
    if (charSearch) {
        characters = characters.filter(c => c.name.toLowerCase().includes(charSearch) ||
            (c.bio && c.bio.toLowerCase().includes(charSearch)) ||
            (c.traits && c.traits.toLowerCase().includes(charSearch)));
    }
    // Sort
    if (charSort === 'name') {
        characters.sort((a, b) => a.name.localeCompare(b.name));
    }
    else if (charSort === 'dialogue') {
        // Speaking count sort (calculated in stats, defaults to 0 if not present)
        const dialogueCounts = appState.speakingCounts || {};
        characters.sort((a, b) => (dialogueCounts[b.name] || 0) - (dialogueCounts[a.name] || 0));
    }
    // Build Grid HTML
    charGrid.innerHTML = '';
    if (characters.length === 0) {
        charGrid.innerHTML = '<div class="no-items">No characters found. Add one above!</div>';
    }
    else {
        characters.forEach(char => {
            const dialogueCounts = appState.speakingCounts || {};
            const speakingTime = dialogueCounts[char.name] || 0;
            const card = document.createElement('div');
            card.className = 'db-card';
            let tagClass = 'db-tag';
            if (char.role === 'Protagonist')
                tagClass += ' protagonist';
            else if (char.role === 'Antagonist')
                tagClass += ' antagonist';
            else if (char.role === 'Supporting')
                tagClass += ' supporting';
            card.innerHTML = `
        <div class="db-card-header">
          <div class="db-avatar">${char.name.charAt(0)}</div>
          <div class="db-info">
            <h4 class="db-name">${char.name}</h4>
            <span class="${tagClass}">${char.role || 'Unspecified'}</span>
          </div>
        </div>
        <div class="db-card-body">
          <p>${char.bio || 'No biography written yet.'}</p>
          ${char.traits ? `<div style="margin-top: 8px; font-size: 11px;"><strong style="color:var(--text-primary)">Traits:</strong> ${char.traits}</div>` : ''}
        </div>
        <div class="db-card-footer">
          <span><i class="fa-solid fa-comments"></i> Speaking lines: ${speakingTime}</span>
          <button class="db-edit-btn" data-id="${char.id}">Edit Profile</button>
        </div>
      `;
            card.querySelector('.db-edit-btn').addEventListener('click', () => {
                openModal('characters', char.id, appState);
            });
            charGrid.appendChild(card);
        });
    }
    // --- 2. Render Locations ---
    const locSearch = document.getElementById('loc-search').value.toLowerCase();
    const locSort = document.getElementById('loc-sort').value;
    let locations = [...(project.locations || [])];
    // Filter
    if (locSearch) {
        locations = locations.filter(l => l.name.toLowerCase().includes(locSearch) ||
            (l.notes && l.notes.toLowerCase().includes(locSearch)));
    }
    // Sort
    if (locSort === 'name') {
        locations.sort((a, b) => a.name.localeCompare(b.name));
    }
    else if (locSort === 'scenes') {
        const sceneFreq = appState.locationCounts || {};
        locations.sort((a, b) => (sceneFreq[b.name] || 0) - (sceneFreq[a.name] || 0));
    }
    // Build Grid HTML
    locGrid.innerHTML = '';
    if (locations.length === 0) {
        locGrid.innerHTML = '<div class="no-items">No locations found. Add one above!</div>';
    }
    else {
        locations.forEach(loc => {
            const sceneFreq = appState.locationCounts || {};
            const count = sceneFreq[loc.name] || 0;
            const card = document.createElement('div');
            card.className = 'db-card';
            card.innerHTML = `
        <div class="db-card-header">
          <div class="db-avatar" style="color: var(--accent-warning);"><i class="fa-solid fa-location-dot"></i></div>
          <div class="db-info">
            <h4 class="db-name">${loc.name}</h4>
            <span class="db-tag location-tag">${loc.setting || 'INT.'} / ${loc.time || 'DAY'}</span>
          </div>
        </div>
        <div class="db-card-body">
          <p>${loc.notes || 'No visual description added yet.'}</p>
        </div>
        <div class="db-card-footer">
          <span><i class="fa-solid fa-clapperboard"></i> Scene Count: ${count}</span>
          <button class="db-edit-btn" data-id="${loc.id}">Edit Profile</button>
        </div>
      `;
            card.querySelector('.db-edit-btn').addEventListener('click', () => {
                openModal('locations', loc.id, appState);
            });
            locGrid.appendChild(card);
        });
    }
}
// Open modal for editing or creating an item
export function openModal(type, id, appState) {
    const project = appState.getCurrentProject();
    if (!project)
        return;
    modalItemId.value = id || '';
    modalItemType.value = type;
    if (type === 'characters') {
        modalTitle.innerText = id ? 'Edit Character Sheet' : 'New Character Profile';
        modalCharFields.classList.add('active-fields');
        modalLocFields.classList.remove('active-fields');
        if (id) {
            const char = project.characters.find(c => c.id === id);
            modalName.value = char.name;
            modalRole.value = char.role || 'Supporting';
            modalBio.value = char.bio || '';
            modalTraits.value = char.traits || '';
            btnDeleteModal.classList.remove('hidden');
        }
        else {
            modalName.value = '';
            modalRole.value = 'Supporting';
            modalBio.value = '';
            modalTraits.value = '';
            btnDeleteModal.classList.add('hidden');
        }
    }
    else {
        modalTitle.innerText = id ? 'Edit Location Sheet' : 'New Location Profile';
        modalCharFields.classList.remove('active-fields');
        modalLocFields.classList.add('active-fields');
        if (id) {
            const loc = project.locations.find(l => l.id === id);
            modalName.value = loc.name;
            modalSetting.value = loc.setting || 'Interior';
            modalTime.value = loc.time || 'DAY';
            modalLocNotes.value = loc.notes || '';
            btnDeleteModal.classList.remove('hidden');
        }
        else {
            modalName.value = '';
            modalSetting.value = 'Interior';
            modalTime.value = 'DAY';
            modalLocNotes.value = '';
            btnDeleteModal.classList.add('hidden');
        }
    }
    modal.classList.add('active');
}
// Close the modal dialog
export function closeModal() {
    modal.classList.remove('active');
    modalForm.reset();
}
// Save active modal item
function saveItem(appState) {
    const project = appState.getCurrentProject();
    if (!project)
        return;
    const id = modalItemId.value;
    const type = modalItemType.value;
    const name = modalName.value.trim().toUpperCase(); // screenplay names standard to CAPS
    if (!name) {
        alert('Please enter a name.');
        return;
    }
    if (type === 'characters') {
        if (!project.characters)
            project.characters = [];
        const charData = {
            id: id || crypto.randomUUID(),
            name: name,
            role: modalRole.value,
            bio: modalBio.value.trim(),
            traits: modalTraits.value.trim()
        };
        if (id) {
            // Update existing
            const idx = project.characters.findIndex(c => c.id === id);
            if (idx !== -1)
                project.characters[idx] = charData;
        }
        else {
            // Add new
            // Check for duplicate names
            if (project.characters.some(c => c.name === name)) {
                alert('A character with this name already exists.');
                return;
            }
            project.characters.push(charData);
        }
    }
    else {
        // Locations
        if (!project.locations)
            project.locations = [];
        const locData = {
            id: id || crypto.randomUUID(),
            name: name,
            setting: modalSetting.value,
            time: modalTime.value,
            notes: modalLocNotes.value.trim()
        };
        if (id) {
            const idx = project.locations.findIndex(l => l.id === id);
            if (idx !== -1)
                project.locations[idx] = locData;
        }
        else {
            if (project.locations.some(l => l.name === name)) {
                alert('A location with this name already exists.');
                return;
            }
            project.locations.push(locData);
        }
    }
    closeModal();
    if (onSaveCallback)
        onSaveCallback();
}
// Delete current modal item
function deleteItem(appState) {
    const project = appState.getCurrentProject();
    if (!project)
        return;
    const id = modalItemId.value;
    const type = modalItemType.value;
    if (!id)
        return;
    if (type === 'characters') {
        project.characters = project.characters.filter(c => c.id !== id);
    }
    else {
        project.locations = project.locations.filter(l => l.id !== id);
    }
    closeModal();
    if (onSaveCallback)
        onSaveCallback();
}
// Automatically scans editor and parses dialogue speakers.
// If a character name is not found in database, we auto-create a shell character.
export function autoExtractCharacters(appState) {
    const project = appState.getCurrentProject();
    if (!project)
        return;
    const editor = document.getElementById('script-editor');
    const characterBlocks = editor.querySelectorAll('.character');
    if (characterBlocks.length === 0)
        return;
    let databaseModified = false;
    if (!project.characters)
        project.characters = [];
    const existingNames = new Set(project.characters.map(c => c.name.toUpperCase().trim()));
    characterBlocks.forEach(block => {
        // Strip parenthetical text or voice-over notations like (V.O.) or (O.S.)
        let name = block.innerText.trim().toUpperCase();
        name = name.replace(/\([^)]*\)/g, '').trim(); // Remove brackets
        if (name && !existingNames.has(name) && name !== 'GHOST WRITER') {
            // Auto create a supporting character shell
            project.characters.push({
                id: crypto.randomUUID(),
                name: name,
                role: 'Supporting',
                bio: 'Automatically detected from screenplay dialogue.',
                traits: ''
            });
            existingNames.add(name);
            databaseModified = true;
        }
    });
    if (databaseModified && onSaveCallback) {
        onSaveCallback();
    }
}
