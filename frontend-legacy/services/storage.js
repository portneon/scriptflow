// @ts-nocheck
const TEMPLATE_FOUNTAIN = `FADE IN:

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

Lisa (20s), wearing thick glasses and a vintage oversized sweater, types on a beat-up laptop. 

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

FADE OUT.`;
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
    const defaultProjects = [
        {
            id: 'default-project-1',
            title: 'The Antigravity Project',
            fountainText: TEMPLATE_FOUNTAIN,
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
export { parseFountainToHtml, parseHtmlToFountain } from '../utils/fountain.js';
