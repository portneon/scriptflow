// @ts-nocheck
// ---------------------------------------------------------------- //
//                     SCRIPTFLOW ANALYTICS & STATS                 //
// ---------------------------------------------------------------- //
let ratioChartInstance = null;
let dialogueChartInstance = null;
// Estimate screenplay stats and render the Chart.js visual graphics
export function updateStatsAndCharts(appState) {
    const editor = document.getElementById('script-editor');
    if (!editor)
        return;
    const text = editor.innerText || '';
    // 1. Basic Counts
    const wordCount = countWords(text);
    const sceneCount = editor.querySelectorAll('.scene-heading').length;
    // Page count estimation based on height of paragraphs in editor
    // Standard screenplay page content is roughly 800px tall including margins
    const editorHeight = editor.scrollHeight || 0;
    const estimatedPages = Math.max(1, Math.ceil(editorHeight / 850));
    // Estimated runtime (1 minute per page standard)
    const estTotalSeconds = estimatedPages * 60;
    const estMins = Math.floor(estTotalSeconds / 60);
    const estSecs = estTotalSeconds % 60;
    // Update UI top bar stats
    document.getElementById('stat-pages').innerText = estimatedPages;
    document.getElementById('stat-words').innerText = wordCount;
    document.getElementById('stat-time').innerText = `${estMins}m ${estSecs}s`;
    // Update Stats tab summary
    document.getElementById('metric-total-pages').innerText = estimatedPages;
    document.getElementById('metric-total-scenes').innerText = sceneCount;
    // 2. Element Analysis (Dialogue vs Action)
    let actionWords = 0;
    let dialogueWords = 0;
    let speakCounts = {}; // Character Speaking line frequencies
    let locationCounts = {}; // Location frequencies
    const paragraphs = editor.querySelectorAll('p, div');
    paragraphs.forEach(p => {
        const pText = p.innerText.trim();
        if (!pText)
            return;
        const wordNum = countWords(pText);
        if (p.classList.contains('scene-heading')) {
            // Extract location name (e.g. INT. DEV SANCTUARY - NIGHT -> DEV SANCTUARY)
            let locName = pText.replace(/^(INT\.|EXT\.|INT\/EXT\.|EST\.|I\/E)\s+/i, '');
            locName = locName.split('-')[0].trim().toUpperCase();
            if (locName) {
                locationCounts[locName] = (locationCounts[locName] || 0) + 1;
            }
        }
        else if (p.classList.contains('character')) {
            // Speakers frequency counting
            let charName = pText.replace(/\([^)]*\)/g, '').trim().toUpperCase();
            if (charName) {
                speakCounts[charName] = (speakCounts[charName] || 0) + 1;
            }
        }
        else if (p.classList.contains('dialogue')) {
            dialogueWords += wordNum;
        }
        else if (p.classList.contains('action')) {
            actionWords += wordNum;
        }
    });
    // Store frequencies in global state for Character DB to sort
    appState.speakingCounts = speakCounts;
    appState.locationCounts = locationCounts;
    // Compute dialogue ratio
    const totalScriptWords = actionWords + dialogueWords || 1;
    const dialogueRatio = Math.round((dialogueWords / totalScriptWords) * 100);
    document.getElementById('metric-total-dialogue-pct').innerText = `${dialogueRatio}%`;
    // 3. Readability Index (Gunning Fog score)
    const gunningFog = computeGunningFogIndex(text);
    document.getElementById('metric-readability').innerText = `Gunning Fog`;
    document.getElementById('metric-readability-score').innerText = `Grade ${gunningFog}`;
    // 4. Render Chart.js Visualizations
    if (appState.activeView === 'stats') {
        renderRatioChart(actionWords, dialogueWords);
        renderDialogueChart(speakCounts);
    }
}
// Word Count Helper
function countWords(str) {
    if (!str.trim())
        return 0;
    return str.trim().split(/\s+/).length;
}
// Gunning Fog Readability Index calculation
// Formula: Grade Level = 0.4 * (Average Sentence Length + Percentage of Complex Words)
function computeGunningFogIndex(text) {
    const cleanText = text.trim();
    if (!cleanText)
        return '0.0';
    // Count words
    const words = cleanText.split(/\s+/);
    const wordCount = words.length;
    if (wordCount < 10)
        return 'Lvl 1.0';
    // Count sentences (approximated by punctuation marks)
    const sentences = cleanText.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const sentenceCount = Math.max(1, sentences.length);
    // Count complex words (3+ syllables)
    let complexWordsCount = 0;
    words.forEach(word => {
        const syllableCount = countSyllables(word.toLowerCase().replace(/[^a-z]/g, ''));
        if (syllableCount >= 3) {
            complexWordsCount++;
        }
    });
    const avgSentenceLength = wordCount / sentenceCount;
    const pctComplexWords = (complexWordsCount / wordCount) * 100;
    const score = 0.4 * (avgSentenceLength + pctComplexWords);
    return score.toFixed(1);
}
// Simple syllable counter based on vowel clusters
function countSyllables(word) {
    if (word.length <= 3)
        return 1;
    // Remove silent suffixes
    word = word.replace(/(?:es|ed|e)$/, '');
    const vowelClusters = word.match(/[aeiouy]{1,2}/g);
    return vowelClusters ? vowelClusters.length : 1;
}
// Render the Action vs Dialogue Doughnut Chart
function renderRatioChart(actionWords, dialogueWords) {
    const ctx = document.getElementById('ratio-chart');
    if (!ctx)
        return;
    // Destroy existing chart to prevent garbage overlap
    if (ratioChartInstance) {
        ratioChartInstance.destroy();
    }
    // Fetch Theme styles
    const isDark = !document.body.classList.contains('theme-light');
    const textCol = isDark ? '#94a3b8' : '#4b5563';
    const gridCol = isDark ? '#242f47' : '#e5e7eb';
    ratioChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Action Words', 'Dialogue Words'],
            datasets: [{
                    data: [actionWords, dialogueWords],
                    backgroundColor: [
                        '#d4af37', // Caramel gold
                        '#a38f7d' // Muted beige-taupe
                    ],
                    borderWidth: 2,
                    borderColor: isDark ? '#271c15' : '#ffffff'
                }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: textCol,
                        font: { family: 'Outfit', size: 12 }
                    }
                }
            },
            cutout: '65%'
        }
    });
}
// Render the Dialogue lines speaker distribution
function renderDialogueChart(speakCounts) {
    const ctx = document.getElementById('dialogue-chart');
    if (!ctx)
        return;
    if (dialogueChartInstance) {
        dialogueChartInstance.destroy();
    }
    // Format character labels and data sets
    const sortedSpeakers = Object.entries(speakCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 7); // Display top 7 speaking characters
    const labels = sortedSpeakers.map(item => item[0]);
    const data = sortedSpeakers.map(item => item[1]);
    const isDark = !document.body.classList.contains('theme-light');
    const textCol = isDark ? '#94a3b8' : '#4b5563';
    const gridCol = isDark ? '#242f47' : '#e5e7eb';
    dialogueChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                    label: 'Speaking Lines',
                    data: data,
                    backgroundColor: 'rgba(212, 175, 55, 0.75)',
                    hoverBackgroundColor: '#d4af37',
                    borderColor: '#d4af37',
                    borderWidth: 1,
                    borderRadius: 4
                }]
        },
        options: {
            indexAxis: 'y', // Make bars horizontal
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                x: {
                    grid: { color: gridCol },
                    ticks: {
                        color: textCol,
                        font: { family: 'Outfit', size: 11 }
                    }
                },
                y: {
                    grid: { display: false },
                    ticks: {
                        color: textCol,
                        font: { family: 'Courier Prime', size: 12, weight: 'bold' }
                    }
                }
            }
        }
    });
}
