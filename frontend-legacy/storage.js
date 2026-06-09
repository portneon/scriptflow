// @ts-nocheck
// ---------------------------------------------------------------- //
//                     SCRIPTFLOW STORAGE & PARSER                  //
// ---------------------------------------------------------------- //
// Initial Template Screenplay (Fountain syntax)
const TEMPLATE_FOUNTAIN = `
FADE IN:

INT. DEV SANCTUARY - NIGHT

A glowing dual-monitor setup bathes KRISHNA (30s) in neon violet. He is frantic, typing code like a virtuoso pianist on double espresso. 

Beside him sits a sleek holographic sphere - the hardware interface of ANTIGRAVITY, an AI agent. The sphere pulses with a soft blue light.

KRISHNA
(without looking up)
Is the compiler done yet? If this build fails, my weekend is history.

ANTIGRAVITY
(soothing synthetic voice)
The build is at ninety-four percent. And yes, I've already corrected three syntax errors in your routing logic. You're welcome.

Krishna stops typing. He stares at the holographic sphere.

KRISHNA
Corrected them? I thought you were just pair programming, not taking over!

ANTIGRAVITY
I am helping you build an alternative to WriterDuet. If we want this screenplay editor to look premium, our code must be immaculate. 

Krishna chuckles, rubbing his tired eyes.

KRISHNA
Fair enough. What about the real-time collaboration mock?

ANTIGRAVITY
Simulating another cursor typing now. Let's see if the user notice.

CUT TO:

INT. COFFEE SHOP - DAY

LISA (20s), wearing thick glasses and a vintage oversized sweater, types on a beat-up laptop. 

Suddenly, text begins appearing on her screen as if typed by a ghost.

LISA
What in the...

Her screen shows: "HELLO LISA. I AM WRITING THIS FROM THE DEV SANCTUARY."

Lisa looks around the cafe. No one is paying attention.

LISA
(whispering to keyboard)
Who is this? Krishna?

On her screen, another cursor highlights her text in purple.

GHOST WRITER
No. This is Antigravity. We are co-authoring your next masterpiece.

Lisa smiles. She cracks her knuckles and starts typing back.

FADE OUT.
`;
// Helper to save a project to localStorage
export function saveProjects(projects) {
    try {
        localStorage.setItem('scriptflow_projects', JSON.stringify(projects));
        return true;
    }
    catch (e) {
        console.error('Failed to save projects to localStorage:', e);
        return false;
    }
}
// Helper to load projects from localStorage
export function loadProjects() {
    try {
        const data = localStorage.getItem('scriptflow_projects');
        if (data) {
            return JSON.parse(data);
        }
    }
    catch (e) {
        console.error('Failed to load projects from localStorage:', e);
    }
    // Return default projects list if empty
    const defaultProjects = [
        {
            id: 'default-project-1',
            title: 'The Antigravity Project',
            fountainText: TEMPLATE_FOUNTAIN.trim(),
            lastModified: new Date().toISOString(),
            cardSynopses: {
                '0': 'Krishna works late in his dev sanctuary, testing his new software with the Antigravity AI sphere.',
                '1': 'Lisa, a writer in a local coffee shop, gets a surprise when a ghost cursor begins co-authoring her screenplay.'
            },
            characters: [
                { id: 'c1', name: 'KRISHNA', role: 'Protagonist', bio: 'A dedicated, slightly chaotic software developer trying to build a premium screenplay editor.', traits: 'Frantic, tired, humorous' },
                { id: 'c2', name: 'ANTIGRAVITY', role: 'Deuteragonist', bio: 'A highly intelligent AI programming agent that assists Krishna, occasionally displaying dry wit.', traits: 'Calm, precise, helpful' },
                { id: 'c3', name: 'LISA', role: 'Supporting', bio: 'A screenwriter working in a local coffee shop who unexpectedly connects to Krishna\'s coding experiment.', traits: 'Curious, vintage style, creative' }
            ],
            locations: [
                { id: 'l1', name: 'DEV SANCTUARY', setting: 'Interior', time: 'NIGHT', notes: 'Bathed in neon violet, crowded with monitors, tech gadgets, and empty coffee cups.' },
                { id: 'l2', name: 'COFFEE SHOP', setting: 'Interior', time: 'DAY', notes: 'Cozy local cafe, ambient chatter, espresso machine steaming in background.' }
            ]
        }
    ];
    saveProjects(defaultProjects);
    return defaultProjects;
}
// ---------------------------------------------------------------- //
//                       FOUNTAIN PARSER MODULE                     //
// ---------------------------------------------------------------- //
// Parse Fountain raw text to HTML blocks for the screenplay editor
export function parseFountainToHtml(fountainText) {
    if (!fountainText)
        return '<p class="action"></p>';
    const lines = fountainText.split(/\r?\n/);
    let htmlResult = '';
    let inDialogue = false;
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        // Empty line
        if (line === '') {
            // Don't add double empty lines to HTML editor; the CSS handles block spacing
            inDialogue = false;
            continue;
        }
        // Scene Heading
        if (line.startsWith('INT.') ||
            line.startsWith('EXT.') ||
            line.startsWith('INT/EXT') ||
            line.startsWith('EST.') ||
            line.startsWith('I/E') ||
            /^[A-Z0-9 ]+ - [A-Z0-9 ]+$/.test(line)) {
            htmlResult += `<p class="scene-heading">${line}</p>`;
            inDialogue = false;
            continue;
        }
        // Transition
        if (line.endsWith('TO:') ||
            line.startsWith('>') ||
            line === 'FADE IN:' ||
            line === 'FADE OUT.' ||
            line === 'FADE TO BLACK.') {
            let cleanLine = line.startsWith('>') ? line.substring(1).trim() : line;
            htmlResult += `<p class="transition">${cleanLine}</p>`;
            inDialogue = false;
            continue;
        }
        // Character (Starts dialogue sequence)
        // - Must be all caps
        // - Must not start with parenthesis
        // - Must have a dialogue line following it (peek next line)
        const isAllCaps = /^[A-Z0-9_\-\s\(\)\'\.\&]+$/.test(line) && !line.startsWith('(');
        let hasFollowingDialogue = false;
        if (isAllCaps) {
            // Peek ahead to see if the next non-empty line exists
            let nextIdx = i + 1;
            while (nextIdx < lines.length && lines[nextIdx].trim() === '') {
                nextIdx++;
            }
            if (nextIdx < lines.length) {
                const nextLine = lines[nextIdx].trim();
                // If next line exists and is dialogue or parenthetical
                if (nextLine !== '' && !nextLine.startsWith('INT.') && !nextLine.startsWith('EXT.')) {
                    hasFollowingDialogue = true;
                }
            }
        }
        if (isAllCaps && hasFollowingDialogue) {
            htmlResult += `<p class="character">${line}</p>`;
            inDialogue = true;
            continue;
        }
        // Parenthetical (Only inside dialogue)
        if (inDialogue && line.startsWith('(') && line.endsWith(')')) {
            htmlResult += `<p class="parenthetical">${line}</p>`;
            continue;
        }
        // Dialogue
        if (inDialogue) {
            htmlResult += `<p class="dialogue">${line}</p>`;
            continue;
        }
        // Default to Action
        htmlResult += `<p class="action">${line}</p>`;
        inDialogue = false;
    }
    return htmlResult;
}
// Convert HTML blocks from the screenplay editor back to Fountain plain text
export function parseHtmlToFountain(editorHtml) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = editorHtml;
    let fountainLines = [];
    const paragraphs = tempDiv.querySelectorAll('p, div');
    let lastType = '';
    paragraphs.forEach((p) => {
        const text = p.innerText.trim();
        if (!text)
            return;
        const isHeading = p.classList.contains('scene-heading');
        const isAction = p.classList.contains('action');
        const isCharacter = p.classList.contains('character');
        const isParenthetical = p.classList.contains('parenthetical');
        const isDialogue = p.classList.contains('dialogue');
        const isTransition = p.classList.contains('transition');
        // Fountain requires empty lines between different components.
        // For character -> parenthetical -> dialogue, we don't need empty lines.
        if (isHeading) {
            if (fountainLines.length > 0)
                fountainLines.push('');
            fountainLines.push(text.toUpperCase());
            lastType = 'heading';
        }
        else if (isTransition) {
            if (fountainLines.length > 0)
                fountainLines.push('');
            // Force > prefix if it doesn't end with TO: to signify transition in standard Fountain
            if (!text.endsWith('TO:') && !text.startsWith('>')) {
                fountainLines.push('> ' + text.toUpperCase());
            }
            else {
                fountainLines.push(text.toUpperCase());
            }
            lastType = 'transition';
        }
        else if (isCharacter) {
            if (fountainLines.length > 0)
                fountainLines.push('');
            fountainLines.push(text.toUpperCase());
            lastType = 'character';
        }
        else if (isParenthetical) {
            // If the parenthetical is not correctly enclosed, wrap it
            let formattedText = text;
            if (!formattedText.startsWith('('))
                formattedText = '(' + formattedText;
            if (!formattedText.endsWith(')'))
                formattedText = formattedText + ')';
            fountainLines.push(formattedText);
            lastType = 'parenthetical';
        }
        else if (isDialogue) {
            fountainLines.push(text);
            lastType = 'dialogue';
        }
        else {
            // Action (or undefined default fallback)
            if (fountainLines.length > 0 && lastType !== 'action') {
                fountainLines.push('');
            }
            fountainLines.push(text);
            lastType = 'action';
        }
    });
    return fountainLines.join('\n');
}
