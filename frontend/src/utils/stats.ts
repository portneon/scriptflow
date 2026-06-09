export function countWords(str: string): number {
  if (!str.trim()) return 0;
  return str.trim().split(/\s+/).length;
}

export function countSyllables(word: string): number {
  if (word.length <= 3) return 1;
  // Remove silent suffixes
  word = word.replace(/(?:es|ed|e)$/, '');
  const vowelClusters = word.match(/[aeiouy]{1,2}/g);
  return vowelClusters ? vowelClusters.length : 1;
}

export function computeGunningFogIndex(text: string): string {
  const cleanText = text.trim();
  if (!cleanText) return '0.0';
  
  const words = cleanText.split(/\s+/);
  const wordCount = words.length;
  if (wordCount < 10) return '1.0';
  
  const sentences = cleanText.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const sentenceCount = Math.max(1, sentences.length);
  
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

export interface ScreenplayStats {
  wordCount: number;
  sceneCount: number;
  estimatedPages: number;
  actionWords: number;
  dialogueWords: number;
  dialogueRatio: number;
  gunningFog: string;
  speakingCounts: Record<string, number>;
  locationCounts: Record<string, number>;
}

export function calculateStats(fountainText: string): ScreenplayStats {
  const wordCount = countWords(fountainText);
  
  let sceneCount = 0;
  let actionWords = 0;
  let dialogueWords = 0;
  const speakingCounts: Record<string, number> = {};
  const locationCounts: Record<string, number> = {};

  const lines = fountainText.split(/\r?\n/);
  let inDialogue = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === '') {
      inDialogue = false;
      continue;
    }

    const wc = countWords(line);

    // Scene Heading
    if (
      line.startsWith('INT.') || 
      line.startsWith('EXT.') || 
      line.startsWith('INT/EXT') || 
      line.startsWith('EST.') ||
      line.startsWith('I/E') ||
      /^[A-Z0-9 ]+ - [A-Z0-9 ]+$/.test(line)
    ) {
      sceneCount++;
      let locName = line.replace(/^(INT\.|EXT\.|INT\/EXT\.|EST\.|I\/E)\s+/i, '');
      locName = locName.split('-')[0].trim().toUpperCase();
      if (locName) {
        locationCounts[locName] = (locationCounts[locName] || 0) + 1;
      }
      inDialogue = false;
      continue;
    }

    // Transition
    if (
      line.endsWith('TO:') || 
      line.startsWith('>') || 
      line === 'FADE IN:' || 
      line === 'FADE OUT.' ||
      line === 'FADE TO BLACK.'
    ) {
      inDialogue = false;
      continue;
    }

    // Character
    const isAllCaps = /^[A-Z0-9_\-\s\(\)\'\.\&]+$/.test(line) && !line.startsWith('(');
    let hasFollowingDialogue = false;
    if (isAllCaps) {
      let nextIdx = i + 1;
      while (nextIdx < lines.length && lines[nextIdx].trim() === '') {
        nextIdx++;
      }
      if (nextIdx < lines.length) {
        const nextLine = lines[nextIdx].trim();
        if (nextLine !== '' && !nextLine.startsWith('INT.') && !nextLine.startsWith('EXT.')) {
          hasFollowingDialogue = true;
        }
      }
    }

    if (isAllCaps && hasFollowingDialogue) {
      const charName = line.replace(/\([^)]*\)/g, '').trim().toUpperCase();
      if (charName) {
        speakingCounts[charName] = (speakingCounts[charName] || 0) + 1;
      }
      inDialogue = true;
      continue;
    }

    if (inDialogue && line.startsWith('(') && line.endsWith(')')) {
      continue;
    }

    if (inDialogue) {
      dialogueWords += wc;
      continue;
    }

    actionWords += wc;
  }

  // Page count estimation: standard screenplay is about 250 words per page
  const estimatedPages = Math.max(1, Math.ceil(wordCount / 250));
  const totalScriptWords = actionWords + dialogueWords || 1;
  const dialogueRatio = Math.round((dialogueWords / totalScriptWords) * 100);
  const gunningFog = computeGunningFogIndex(fountainText);

  return {
    wordCount,
    sceneCount,
    estimatedPages,
    actionWords,
    dialogueWords,
    dialogueRatio,
    gunningFog,
    speakingCounts,
    locationCounts
  };
}
