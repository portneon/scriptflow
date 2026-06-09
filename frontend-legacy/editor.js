// @ts-nocheck
// ---------------------------------------------------------------- //
//                     SCRIPTFLOW SCREENWRITING ENGINE              //
// ---------------------------------------------------------------- //
// DOM References
const editor = document.getElementById('script-editor');
const sceneListUl = document.getElementById('scene-list-ul');
const elementsBar = document.getElementById('editor-elements-bar');
const slashMenu = document.getElementById('slash-menu');
let appStateRef = null;
let onEditorChangeCallback = null;
// Initialize the Editor Engine
export function initEditor(appState, changeCallback) {
    appStateRef = appState;
    onEditorChangeCallback = changeCallback;
    // Base setup
    editor.addEventListener('keydown', handleKeyDown);
    editor.addEventListener('keyup', handleKeyUp);
    editor.addEventListener('click', handleEditorClick);
    editor.addEventListener('input', handleEditorInput);
    // Floating bottom bar clicks
    elementsBar.addEventListener('click', handleElementSelectorClick);
    // Slash menu item clicks
    slashMenu.querySelectorAll('.slash-item').forEach(item => {
        item.addEventListener('click', () => {
            const type = item.dataset.type;
            formatCurrentParagraph(type);
            hideSlashMenu();
        });
    });
    // Close slash menu on outside click
    document.addEventListener('click', (e) => {
        if (!slashMenu.contains(e.target) && e.target !== editor) {
            hideSlashMenu();
        }
    });
    // Outline Add Scene button
    document.getElementById('btn-add-scene').addEventListener('click', addNewSceneHeading);
    // Search outline filter
    document.getElementById('scene-search').addEventListener('input', filterOutline);
    // Ensure editor is never completely empty
    ensureBaseParagraph();
}
// Ensure there is at least one paragraph to type into
function ensureBaseParagraph() {
    if (editor.innerHTML.trim() === '') {
        editor.innerHTML = '<p class="scene-heading">INT. NEW SCENE - DAY</p><p class="action"></p>';
        updateCaretToStart();
    }
}
// ---------------------------------------------------------------- //
//                       KEYBOARD EVENT HANDLERS                    //
// ---------------------------------------------------------------- //
function handleKeyDown(e) {
    const p = getCurrentParagraph();
    if (!p)
        return;
    // 1. Handle TAB Key (Cycle Element Types)
    if (e.key === 'Tab') {
        e.preventDefault();
        cycleElementFormat(p, e.shiftKey);
        return;
    }
    // 2. Handle ENTER Key (Smart Screenplay Line Transitions)
    if (e.key === 'Enter') {
        // If slash menu is visible, let it handle Enter (or select)
        if (slashMenu.style.display === 'flex') {
            const activeItem = slashMenu.querySelector('.slash-item.hover');
            if (activeItem) {
                e.preventDefault();
                formatCurrentParagraph(activeItem.dataset.type);
                hideSlashMenu();
                return;
            }
        }
        // Check caret at end of line and handle default formatting
        e.preventDefault();
        handleSmartEnter(p);
        return;
    }
    // 3. Handle Slash Command Trigger (Show Floating Selection Menu)
    if (e.key === '/') {
        // Defer check to keyup so the character / is printed first
        setTimeout(showSlashMenu, 10);
    }
    // Close slash menu on escape
    if (e.key === 'Escape') {
        hideSlashMenu();
    }
}
function handleKeyUp(e) {
    // Sync caret format highlights
    syncFormatHighlight();
    // Handle empty editor
    if (editor.innerHTML.trim() === '' || editor.innerHTML === '<br>') {
        ensureBaseParagraph();
    }
}
function handleEditorClick() {
    syncFormatHighlight();
    hideSlashMenu();
}
function handleEditorInput(e) {
    // Trigger outline redraw and storage save
    if (onEditorChangeCallback) {
        onEditorChangeCallback();
    }
}
// ---------------------------------------------------------------- //
//                       SMART FORMAT CYCLING                       //
// ---------------------------------------------------------------- //
// Cycles the current paragraph class type when pressing Tab
function cycleElementFormat(p, shiftKey) {
    const currentClass = p.className || 'action';
    const formats = [
        'scene-heading',
        'action',
        'character',
        'parenthetical',
        'dialogue',
        'transition'
    ];
    let idx = formats.indexOf(currentClass);
    if (idx === -1)
        idx = 1; // Default to action
    if (shiftKey) {
        idx = (idx - 1 + formats.length) % formats.length;
    }
    else {
        idx = (idx + 1) % formats.length;
    }
    formatParagraph(p, formats[idx]);
}
// Formats a paragraph node to a target screenplay type
function formatParagraph(p, type) {
    p.className = type;
    // Text transform helpers for typing ease
    if (type === 'scene-heading' || type === 'character' || type === 'transition') {
        p.innerText = p.innerText.toUpperCase();
    }
    // If parenthetical, auto enclose in brackets if not already present
    if (type === 'parenthetical') {
        let text = p.innerText.trim();
        if (text && !text.startsWith('('))
            text = '(' + text;
        if (text && !text.endsWith(')'))
            text = text + ')';
        p.innerText = text;
    }
    syncFormatHighlight();
    if (onEditorChangeCallback)
        onEditorChangeCallback();
}
// Format the currently focused paragraph
function formatCurrentParagraph(type) {
    const p = getCurrentParagraph();
    if (p)
        formatParagraph(p, type);
}
// ---------------------------------------------------------------- //
//                       SMART ENTER KEY LOGIC                      //
// ---------------------------------------------------------------- //
function handleSmartEnter(p) {
    const selection = window.getSelection();
    if (!selection.rangeCount)
        return;
    const range = selection.getRangeAt(0);
    const text = p.innerText.trim();
    const currentType = p.className || 'action';
    // Split paragraph at caret position
    const nextRange = range.cloneRange();
    nextRange.selectNodeContents(p);
    nextRange.setStart(range.endContainer, range.endOffset);
    const remainingText = nextRange.toString().trim();
    // Extract remaining content to move to the next paragraph
    const newP = document.createElement('p');
    newP.innerText = remainingText;
    // Remove moved text from current paragraph
    range.deleteContents();
    // Determine next paragraph type based on Screenplay standards
    let nextType = 'action';
    if (currentType === 'scene-heading') {
        nextType = 'action';
    }
    else if (currentType === 'character') {
        nextType = 'dialogue';
    }
    else if (currentType === 'parenthetical') {
        nextType = 'dialogue';
    }
    else if (currentType === 'dialogue') {
        // If double Enter, we might want action, or keep dialogue. Standard is Action.
        nextType = 'action';
    }
    else if (currentType === 'transition') {
        nextType = 'scene-heading';
    }
    else {
        // Default action -> action
        nextType = 'action';
    }
    newP.className = nextType;
    // Handle empty character enter
    if (currentType === 'character' && text === '') {
        // Fall back to Action if they hit Enter on empty Character block
        p.className = 'action';
        p.innerHTML = '<br>';
        return;
    }
    // Insert new paragraph after current
    p.parentNode.insertBefore(newP, p.nextSibling);
    // If parenthetical, format it correctly
    if (nextType === 'parenthetical') {
        newP.innerText = '()';
    }
    // Put focus on new paragraph
    const newRange = document.createRange();
    newRange.selectNodeContents(newP);
    newRange.collapse(true); // collapse to start
    selection.removeAllRanges();
    selection.addRange(newRange);
    newP.focus();
    // Auto uppercase scene headings / transitions
    if (nextType === 'scene-heading') {
        newP.innerText = 'INT. ';
        // Move cursor after the space
        const offsetRange = document.createRange();
        offsetRange.setStart(newP.firstChild, 5);
        offsetRange.collapse(true);
        selection.removeAllRanges();
        selection.addRange(offsetRange);
    }
    if (onEditorChangeCallback)
        onEditorChangeCallback();
}
// ---------------------------------------------------------------- //
//                       FLOATING SELECTORS & HIGHLIGHTS            //
// ---------------------------------------------------------------- //
// Updates bottom action bar format highlight to match the active element type
function syncFormatHighlight() {
    const p = getCurrentParagraph();
    if (!p)
        return;
    const currentClass = p.className || 'action';
    const buttons = elementsBar.querySelectorAll('.elem-select-btn');
    buttons.forEach(btn => {
        if (btn.dataset.type === currentClass) {
            btn.classList.add('active');
        }
        else {
            btn.classList.remove('active');
        }
    });
}
function handleElementSelectorClick(e) {
    const btn = e.target.closest('.elem-select-btn');
    if (!btn)
        return;
    const type = btn.dataset.type;
    formatCurrentParagraph(type);
    editor.focus();
}
// ---------------------------------------------------------------- //
//                       SLASH MENU SYSTEM                          //
// ---------------------------------------------------------------- //
function showSlashMenu() {
    const p = getCurrentParagraph();
    if (!p)
        return;
    const selection = window.getSelection();
    if (!selection.rangeCount)
        return;
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    const scrollerRect = editor.parentNode.getBoundingClientRect();
    // Check if slash typed
    if (!p.innerText.includes('/'))
        return;
    // Remove slash character from editor text
    p.innerText = p.innerText.replace('/', '');
    // Position menu right underneath active word
    slashMenu.style.left = `${rect.left + window.scrollX}px`;
    slashMenu.style.top = `${rect.bottom + window.scrollY + 5}px`;
    slashMenu.style.display = 'flex';
    // Add first item hover
    slashMenu.querySelectorAll('.slash-item').forEach(i => i.classList.remove('hover'));
    slashMenu.querySelector('.slash-item').classList.add('hover');
}
function hideSlashMenu() {
    slashMenu.style.display = 'none';
}
// ---------------------------------------------------------------- //
//                       SCENE OUTLINE NAVIGATION                   //
// ---------------------------------------------------------------- //
// Re-creates the Outline scene navigation list in real-time
export function updateOutlineSidebar() {
    const sceneBlocks = Array.from(editor.querySelectorAll('.scene-heading'));
    sceneListUl.innerHTML = '';
    if (sceneBlocks.length === 0) {
        sceneListUl.innerHTML = '<li class="no-scenes-msg">No scenes detected.</li>';
        return;
    }
    sceneBlocks.forEach((scene, index) => {
        const headingText = scene.innerText.trim().toUpperCase();
        // Skip empty lines disguised as headings
        if (!headingText)
            return;
        const li = document.createElement('li');
        li.className = 'scene-item';
        li.dataset.index = index;
        li.innerHTML = `
      <span class="scene-item-text">${headingText}</span>
      <span class="scene-item-meta">P. ${Math.max(1, Math.ceil(scene.offsetTop / 850))}</span>
    `;
        // Click navigates editor view directly to scene
        li.addEventListener('click', () => {
            // Highlight scene item
            sceneListUl.querySelectorAll('.scene-item').forEach(el => el.classList.remove('active'));
            li.classList.add('active');
            // Scroll smoothly
            scene.scrollIntoView({ behavior: 'smooth', block: 'center' });
            // Temporarily flash highlight on the screenplay heading block
            scene.style.transition = 'background-color 0.5s ease';
            scene.style.backgroundColor = 'var(--accent-glow)';
            setTimeout(() => {
                scene.style.backgroundColor = '';
            }, 1000);
        });
        sceneListUl.appendChild(li);
    });
}
// Adds a new scene heading at the end of the script
function addNewSceneHeading() {
    const newHeading = document.createElement('p');
    newHeading.className = 'scene-heading';
    newHeading.innerText = 'INT. NEW SCENE - DAY';
    editor.appendChild(newHeading);
    const newAction = document.createElement('p');
    newAction.className = 'action';
    newAction.innerHTML = '<br>';
    editor.appendChild(newAction);
    newHeading.scrollIntoView({ behavior: 'smooth', block: 'center' });
    // Set caret inside the heading
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(newHeading);
    range.collapse(false); // collapse to end
    selection.removeAllRanges();
    selection.addRange(range);
    newHeading.focus();
    if (onEditorChangeCallback)
        onEditorChangeCallback();
}
// Filters the outline view list by keyword search
function filterOutline() {
    const query = document.getElementById('scene-search').value.toLowerCase();
    const items = sceneListUl.querySelectorAll('.scene-item');
    items.forEach(item => {
        const text = item.querySelector('.scene-item-text').innerText.toLowerCase();
        if (text.includes(query)) {
            item.style.display = 'flex';
        }
        else {
            item.style.display = 'none';
        }
    });
}
// ---------------------------------------------------------------- //
//                       DOM CARET HELPERS                          //
// ---------------------------------------------------------------- //
// Find direct child block of editor containing current keyboard focus
function getCurrentParagraph() {
    const selection = window.getSelection();
    if (!selection.rangeCount)
        return null;
    let node = selection.anchorNode;
    while (node && node !== editor) {
        if (node.parentNode === editor) {
            return node;
        }
        node = node.parentNode;
    }
    return null;
}
function updateCaretToStart() {
    const selection = window.getSelection();
    const range = document.createRange();
    if (editor.firstChild) {
        range.selectNodeContents(editor.firstChild);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
        editor.firstChild.focus();
    }
}
