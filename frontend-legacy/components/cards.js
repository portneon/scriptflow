// @ts-nocheck
// ---------------------------------------------------------------- //
//                     SCRIPTFLOW STORYBOARD & INDEX CARDS          //
// ---------------------------------------------------------------- //
// References to DOM Elements
const corkboard = document.getElementById('storyboard-corkboard');
let draggedCardIndex = null;
let appStateRef = null;
let updateCallback = null;
// Initialize Storyboard controls
export function initStoryboard(appState, saveAndSyncCallback) {
    appStateRef = appState;
    updateCallback = saveAndSyncCallback;
    // Drag over handler for drop zone
    corkboard.addEventListener('dragover', handleDragOver);
}
// Render all Index Cards on the corkboard canvas
export function renderStoryboardCards() {
    if (!appStateRef)
        return;
    const project = appStateRef.getCurrentProject();
    if (!project)
        return;
    const editor = document.getElementById('script-editor');
    const sceneBlocks = Array.from(editor.querySelectorAll('.scene-heading'));
    corkboard.innerHTML = '';
    if (sceneBlocks.length === 0) {
        corkboard.innerHTML = `
      <div class="no-items" style="grid-column: span 3; text-align: center; padding: 40px;">
        <i class="fa-solid fa-folder-open" style="font-size: 32px; margin-bottom: 12px; color: var(--text-muted);"></i>
        <p>No scenes detected in the screenplay yet.</p>
        <p style="font-size:12px; color:var(--text-muted); margin-top:4px;">Write your first scene heading (starts with INT. or EXT.) in the Editor, and it will appear here!</p>
      </div>
    `;
        return;
    }
    // Extract card synopses map from state, or initialize
    if (!project.cardSynopses)
        project.cardSynopses = {};
    sceneBlocks.forEach((sceneElem, index) => {
        const sceneText = sceneElem.innerText.trim().toUpperCase();
        const synopsis = project.cardSynopses[sceneText] || project.cardSynopses[index.toString()] || 'Click here to write a synopsis for this scene...';
        // Create card element
        const card = document.createElement('div');
        card.className = 'index-card';
        card.draggable = true;
        card.dataset.index = index;
        card.dataset.sceneHeading = sceneText;
        card.innerHTML = `
      <div class="index-card-header">
        <span class="index-card-title">${sceneText || 'Untitled Scene'}</span>
        <span class="index-card-num">#${index + 1}</span>
      </div>
      <div class="index-card-body" contenteditable="true" spellcheck="false" title="Click to edit synopsis">
        ${synopsis}
      </div>
      <div class="index-card-footer">
        <div class="index-card-actions">
          <button class="card-action-btn btn-move-left" title="Move Scene Up"><i class="fa-solid fa-arrow-left"></i></button>
          <button class="card-action-btn btn-move-right" title="Move Scene Down"><i class="fa-solid fa-arrow-right"></i></button>
        </div>
        <button class="card-action-btn btn-delete-card" title="Delete Scene"><i class="fa-solid fa-trash"></i></button>
      </div>
    `;
        // Register Drag and Drop events
        card.addEventListener('dragstart', handleDragStart);
        card.addEventListener('dragend', handleDragEnd);
        card.addEventListener('drop', handleDrop);
        // Synopsis edit blur sync
        const bodyText = card.querySelector('.index-card-body');
        bodyText.addEventListener('focus', () => {
            if (bodyText.innerText.trim().includes('Click here to write a synopsis')) {
                bodyText.innerText = '';
            }
        });
        bodyText.addEventListener('blur', () => {
            const val = bodyText.innerText.trim();
            if (!val) {
                bodyText.innerText = 'Click here to write a synopsis for this scene...';
            }
            project.cardSynopses[sceneText] = val || 'Click here to write a synopsis for this scene...';
            project.cardSynopses[index.toString()] = val || 'Click here to write a synopsis for this scene...'; // Backup sync
            appStateRef.saveProjectsToStorage();
        });
        // Navigation buttons
        card.querySelector('.btn-move-left').addEventListener('click', () => {
            moveScene(index, index - 1);
        });
        card.querySelector('.btn-move-right').addEventListener('click', () => {
            moveScene(index, index + 1);
        });
        card.querySelector('.btn-delete-card').addEventListener('click', () => {
            if (confirm(`Are you sure you want to delete this entire scene: "${sceneText}"? This will delete all script action/dialogue content under it.`)) {
                deleteScene(index);
            }
        });
        corkboard.appendChild(card);
    });
}
// ---------------------------------------------------------------- //
//                       DRAG & DROP LOGIC                          //
// ---------------------------------------------------------------- //
function handleDragStart(e) {
    draggedCardIndex = parseInt(this.dataset.index);
    this.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', draggedCardIndex);
}
function handleDragEnd(e) {
    this.classList.remove('dragging');
    draggedCardIndex = null;
    // Clean up any remaining drop indicators
    const cards = corkboard.querySelectorAll('.index-card');
    cards.forEach(c => c.style.border = '');
}
function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const targetCard = e.target.closest('.index-card');
    if (targetCard && parseInt(targetCard.dataset.index) !== draggedCardIndex) {
        // Show visual border hint for insert position
        const targetIdx = parseInt(targetCard.dataset.index);
        if (draggedCardIndex < targetIdx) {
            targetCard.style.borderRight = '3px solid var(--accent-color)';
            targetCard.style.borderLeft = '';
        }
        else {
            targetCard.style.borderLeft = '3px solid var(--accent-color)';
            targetCard.style.borderRight = '';
        }
    }
}
function handleDrop(e) {
    e.preventDefault();
    const targetCard = e.target.closest('.index-card');
    if (!targetCard)
        return;
    const fromIdx = draggedCardIndex;
    const toIdx = parseInt(targetCard.dataset.index);
    if (fromIdx !== null && fromIdx !== toIdx) {
        moveScene(fromIdx, toIdx);
    }
}
// ---------------------------------------------------------------- //
//                   SCRIPT REARRANGING ENGINE                      //
// ---------------------------------------------------------------- //
// Reorders a scene block inside the screenplay editor content editable
function moveScene(fromIdx, toIdx) {
    const editor = document.getElementById('script-editor');
    const paragraphs = Array.from(editor.querySelectorAll('p, div'));
    if (paragraphs.length === 0)
        return;
    // Group paragraphs into scenes
    const sceneGroups = [];
    let currentGroup = [];
    paragraphs.forEach(p => {
        if (p.classList.contains('scene-heading') && currentGroup.length > 0) {
            sceneGroups.push(currentGroup);
            currentGroup = [];
        }
        currentGroup.push(p);
    });
    if (currentGroup.length > 0) {
        sceneGroups.push(currentGroup);
    }
    // Boundary check
    if (toIdx < 0 || toIdx >= sceneGroups.length)
        return;
    // Swap scene groups in array
    const temp = sceneGroups[fromIdx];
    sceneGroups.splice(fromIdx, 1);
    sceneGroups.splice(toIdx, 0, temp);
    // Clear editor content and re-insert in new order
    editor.innerHTML = '';
    sceneGroups.forEach(group => {
        group.forEach(p => {
            editor.appendChild(p);
        });
    });
    // Re-render and save script
    if (updateCallback)
        updateCallback();
}
// Deletes an entire scene block (headings + action + dialogue)
function deleteScene(sceneIdx) {
    const editor = document.getElementById('script-editor');
    const paragraphs = Array.from(editor.querySelectorAll('p, div'));
    if (paragraphs.length === 0)
        return;
    const sceneGroups = [];
    let currentGroup = [];
    paragraphs.forEach(p => {
        if (p.classList.contains('scene-heading') && currentGroup.length > 0) {
            sceneGroups.push(currentGroup);
            currentGroup = [];
        }
        currentGroup.push(p);
    });
    if (currentGroup.length > 0) {
        sceneGroups.push(currentGroup);
    }
    // Delete the target group
    if (sceneIdx >= 0 && sceneIdx < sceneGroups.length) {
        sceneGroups.splice(sceneIdx, 1);
    }
    // Write back to editor
    editor.innerHTML = '';
    sceneGroups.forEach(group => {
        group.forEach(p => {
            editor.appendChild(p);
        });
    });
    // Re-render and save script
    if (updateCallback)
        updateCallback();
}
