// @ts-nocheck
// ---------------------------------------------------------------- //
//                     SCRIPTFLOW COLLABORATION SIMULATOR           //
// ---------------------------------------------------------------- //
// DOM References
const sidebarRight = document.getElementById('sidebar-right');
const btnDuet = document.getElementById('btn-duet');
const chatMessagesContainer = document.getElementById('chat-messages-container');
const chatInput = document.getElementById('chat-input');
const btnChatSend = document.getElementById('btn-chat-send');
const closeRightSidebar = document.getElementById('close-right-sidebar');
const simStatusText = document.getElementById('sim-status-text');
const simStatusDot = document.getElementById('sim-status-dot');
const btnStopSim = document.getElementById('btn-stop-sim');
let activeSimInterval = null;
let currentTimeout = null;
let typingActive = false;
let appStateRef = null;
let syncCallback = null;
// Initialize Collaboration / Simulator Systems
export function initCollabSimulator(appState, saveAndSyncCallback) {
    appStateRef = appState;
    syncCallback = saveAndSyncCallback;
    // Right sidebar triggers
    btnDuet.addEventListener('click', (e) => {
        if (appStateRef.isPremium) {
            toggleRightSidebar();
        }
        else {
            if (typeof window.openRazorpayModal === 'function') {
                window.openRazorpayModal();
            }
        }
    });
    closeRightSidebar.addEventListener('click', closeSidebar);
    // Chat input hooks
    btnChatSend.addEventListener('click', handleUserSendMessage);
    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter')
            handleUserSendMessage();
    });
    // Tab selector inside right sidebar
    document.querySelectorAll('.collab-tab').forEach(tab => {
        tab.addEventListener('click', (e) => {
            const panel = tab.dataset.panel;
            if (panel === 'collab-panel-ai' && !appStateRef.isPremium) {
                e.preventDefault();
                e.stopPropagation();
                if (typeof window.openRazorpayModal === 'function') {
                    window.openRazorpayModal();
                }
                return;
            }
            document.querySelectorAll('.collab-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.collab-view-container').forEach(v => v.classList.remove('active-collab-view'));
            tab.classList.add('active');
            document.getElementById(panel).classList.add('active-collab-view');
        });
    });
    // Scenario Trigger Hooks
    document.getElementById('btn-sim-action').addEventListener('click', () => runScenario('action'));
    document.getElementById('btn-sim-dialogue').addEventListener('click', () => runScenario('dialogue'));
    document.getElementById('btn-sim-review').addEventListener('click', () => runScenario('review'));
    btnStopSim.addEventListener('click', stopSimulation);
}
// Opens/closes the collaboration panel
function toggleRightSidebar() {
    sidebarRight.classList.toggle('collapsed');
    btnDuet.classList.toggle('active');
}
function closeSidebar() {
    sidebarRight.classList.add('collapsed');
    btnDuet.classList.remove('active');
}
// Add bubble message to Chat area
export function addChatMessage(sender, text, type = 'them') {
    const msg = document.createElement('div');
    msg.className = `chat-message ${type}`;
    if (type === 'them') {
        msg.innerHTML = `<span class="chat-sender-name">${sender}</span><span class="chat-text">${text}</span>`;
    }
    else {
        msg.innerHTML = `<span class="chat-text">${text}</span>`;
    }
    chatMessagesContainer.appendChild(msg);
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
}
// ---------------------------------------------------------------- //
//                       USER CHAT INTERACTION                      //
// ---------------------------------------------------------------- //
function handleUserSendMessage() {
    const val = chatInput.value.trim();
    if (!val)
        return;
    addChatMessage('Krishna', val, 'me');
    chatInput.value = '';
    // Simulated co-writer response
    setSimulationStatus('typing', 'Leo is typing reply...');
    currentTimeout = setTimeout(() => {
        const replies = [
            "That's a great point! Let's check how it fits our outline.",
            "Agreed, let's keep writing. Do you think we need another scene here?",
            "Awesome! I'm looking over the character distribution, looks balanced.",
            "Makes sense. I'll continue drafting, let me know if we need changes.",
            "Perfect. I love the pacing of this script!"
        ];
        const randomReply = replies[Math.floor(Math.random() * replies.length)];
        addChatMessage('Leo (Co-writer)', randomReply, 'them');
        setSimulationStatus('idle', 'Online');
    }, 1500);
}
// ---------------------------------------------------------------- //
//                       SCENARIOS SIMULATION ENGINE                //
// ---------------------------------------------------------------- //
function setSimulationStatus(status, text) {
    simStatusDot.className = 'status-dot';
    if (status === 'typing') {
        simStatusDot.classList.add('id-running');
        simStatusText.innerText = text;
        btnStopSim.classList.remove('hidden');
        btnDuet.classList.add('pulsing');
    }
    else {
        simStatusDot.classList.add('id-stopped');
        simStatusText.innerText = text;
        btnStopSim.classList.add('hidden');
        btnDuet.classList.remove('pulsing');
    }
}
function stopSimulation() {
    if (activeSimInterval)
        clearInterval(activeSimInterval);
    if (currentTimeout)
        clearTimeout(currentTimeout);
    // Clean up cursor elements
    const cursors = document.querySelectorAll('.collab-remote-cursor');
    cursors.forEach(c => {
        const parent = c.parentNode;
        if (parent) {
            parent.innerHTML = parent.innerText; // Strip cursor html
        }
    });
    typingActive = false;
    setSimulationStatus('idle', 'Online');
    if (syncCallback)
        syncCallback();
}
function runScenario(type) {
    if (typingActive) {
        alert('A simulation is already active. Please stop or wait for it to complete.');
        return;
    }
    // Open sidebar if closed so they see the chat context
    sidebarRight.classList.remove('collapsed');
    btnDuet.classList.add('active');
    if (type === 'action') {
        runActionScenario();
    }
    else if (type === 'dialogue') {
        runDialogueScenario();
    }
    else if (type === 'review') {
        runReviewScenario();
    }
}
// 1. Scenario: Leo Writes Action in Scene 2
function runActionScenario() {
    typingActive = true;
    addChatMessage('Leo (Co-writer)', "Hey Krishna! I think Lisa needs some ambient action in the coffee shop to break up her dialogue. Let me add a quick block.", 'them');
    setSimulationStatus('typing', 'Leo is typing dialogue...');
    currentTimeout = setTimeout(() => {
        const editor = document.getElementById('script-editor');
        // Find Coffee Shop Scene
        const paragraphs = Array.from(editor.querySelectorAll('p, div'));
        const targetHeading = paragraphs.find(p => p.innerText.includes('COFFEE SHOP') && p.classList.contains('scene-heading'));
        if (!targetHeading) {
            alert("Coffee Shop scene not found. Please reload default script.");
            stopSimulation();
            return;
        }
        // Find the next paragraph after target
        let insertRef = targetHeading.nextSibling;
        while (insertRef && insertRef.innerText.includes('wearing thick glasses')) {
            insertRef = insertRef.nextSibling;
        }
        // Insert empty paragraph
        const newP = document.createElement('p');
        newP.className = 'action';
        editor.insertBefore(newP, insertRef);
        newP.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const textToType = "She takes a sip of her lukewarm cappuccino, grimacing at the bitter taste. Her fingers hover, frozen over the keys.";
        simulateLiveTyping(newP, textToType, () => {
            addChatMessage('Leo (Co-writer)', "There we go. Gives it a bit more texture.", 'them');
            setSimulationStatus('idle', 'Online');
            typingActive = false;
        });
    }, 2500);
}
// 2. Scenario: Leo Edits Dialogue in Scene 1
function runDialogueScenario() {
    typingActive = true;
    addChatMessage('Leo (Co-writer)', "I feel like Krishna's line 'Is the compiler done yet?' is a bit dry. Let's make it a bit more anxious.", 'them');
    setSimulationStatus('typing', 'Leo is editing script...');
    currentTimeout = setTimeout(() => {
        const editor = document.getElementById('script-editor');
        const paragraphs = Array.from(editor.querySelectorAll('p, div'));
        const targetDialogue = paragraphs.find(p => p.innerText.includes('Is the compiler done yet?') && p.classList.contains('dialogue'));
        if (!targetDialogue) {
            alert("Target dialogue not found. Please reload default script.");
            stopSimulation();
            return;
        }
        targetDialogue.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetDialogue.innerHTML = '';
        const textToType = "Is it finished compiling? Please tell me it didn't crash. If I have to re-write that database adapter, I might actually lose my mind.";
        simulateLiveTyping(targetDialogue, textToType, () => {
            addChatMessage('Leo (Co-writer)', "What do you think of this? Sounds more like a stressed dev at midnight!", 'them');
            setSimulationStatus('idle', 'Online');
            typingActive = false;
        });
    }, 2500);
}
// 3. Scenario: Leo Reviews & Wraps Up Screenplay
function runReviewScenario() {
    typingActive = true;
    addChatMessage('Leo (Co-writer)', "Let's give this script a proper punchline ending! Let me add one final exchange.", 'them');
    setSimulationStatus('typing', 'Leo is typing ending...');
    currentTimeout = setTimeout(() => {
        const editor = document.getElementById('script-editor');
        editor.scrollTop = editor.scrollHeight;
        // Add character block
        const pChar = document.createElement('p');
        pChar.className = 'character';
        editor.appendChild(pChar);
        pChar.scrollIntoView({ behavior: 'smooth', block: 'center' });
        simulateLiveTyping(pChar, "LISA", () => {
            // Add dialogue block
            const pDial = document.createElement('p');
            pDial.className = 'dialogue';
            editor.appendChild(pDial);
            pDial.scrollIntoView({ behavior: 'smooth', block: 'center' });
            simulateLiveTyping(pDial, "Let's write a blockbuster.", () => {
                addChatMessage('Leo (Co-writer)', "Done! That fits the theme perfectly. Let's run analytics to see how the character distribution looks now.", 'them');
                setSimulationStatus('idle', 'Online');
                typingActive = false;
            });
        });
    }, 2500);
}
// ---------------------------------------------------------------- //
//                       LIVE TYPING SIMULATOR CARD                 //
// ---------------------------------------------------------------- //
function simulateLiveTyping(elementNode, fullText, callback) {
    let charIdx = 0;
    elementNode.innerHTML = `<span class="collab-remote-cursor"><span class="collab-cursor-flag">Leo (Co-writer)</span>|</span>`;
    activeSimInterval = setInterval(() => {
        if (charIdx < fullText.length) {
            const typedSoFar = fullText.substring(0, charIdx + 1);
            elementNode.innerHTML = `${typedSoFar}<span class="collab-remote-cursor"><span class="collab-cursor-flag">Leo (Co-writer)</span>|</span>`;
            charIdx++;
            // Auto-extract database names if uppercase character block finishes
            if (elementNode.className === 'character' && charIdx === fullText.length) {
                setTimeout(() => {
                    autoExtractCharacters(appStateRef);
                }, 50);
            }
        }
        else {
            clearInterval(activeSimInterval);
            elementNode.innerHTML = fullText; // remove cursor
            if (syncCallback)
                syncCallback();
            if (callback)
                callback();
        }
    }, 60); // standard typing speed (60ms per character)
}
