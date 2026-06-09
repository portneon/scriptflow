// Parse Fountain raw text to HTML blocks for the screenplay editor
export function parseFountainToHtml(fountainText: string): string {
  if (!fountainText) return '<p class="sc-action"></p>';
  
  const lines = fountainText.split(/\r?\n/);
  let htmlResult = '';
  let inDialogue = false;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    if (line === '') {
      inDialogue = false;
      continue;
    }
    
    // Scene Heading
    if (
      line.startsWith('INT.') || 
      line.startsWith('EXT.') || 
      line.startsWith('INT/EXT') || 
      line.startsWith('EST.') ||
      line.startsWith('I/E') ||
      /^[A-Z0-9 ]+ - [A-Z0-9 ]+$/.test(line)
    ) {
      htmlResult += `<p class="sc-heading">${line}</p>`;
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
      let cleanLine = line.startsWith('>') ? line.substring(1).trim() : line;
      htmlResult += `<p class="sc-transition">${cleanLine}</p>`;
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
      htmlResult += `<p class="sc-character">${line}</p>`;
      inDialogue = true;
      continue;
    }
    
    // Parenthetical
    if (inDialogue && line.startsWith('(') && line.endsWith(')')) {
      htmlResult += `<p class="sc-parenthetical">${line}</p>`;
      continue;
    }
    
    // Dialogue
    if (inDialogue) {
      htmlResult += `<p class="sc-dialogue">${line}</p>`;
      continue;
    }
    
    // Default to Action
    htmlResult += `<p class="sc-action">${line}</p>`;
    inDialogue = false;
  }
  
  return htmlResult;
}

// Convert HTML blocks from the screenplay editor back to Fountain plain text
export function parseHtmlToFountain(editorHtml: string): string {
  if (!editorHtml) return '';
  
  const regex = /<(p|div)\s+class="([^"]+)">([\s\S]*?)<\/\1>/gi;
  let match;
  let fountainLines: string[] = [];
  let lastType = '';

  const cleanText = (html: string) => {
    return html
      .replace(/<br\s*\/?>/gi, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();
  };

  while ((match = regex.exec(editorHtml)) !== null) {
    const className = match[2];
    const text = cleanText(match[3]);
    if (!text) continue;

    const isHeading = className === 'sc-heading' || className === 'scene-heading';
    const isCharacter = className === 'sc-character' || className === 'character';
    const isParenthetical = className === 'sc-parenthetical' || className === 'parenthetical';
    const isDialogue = className === 'sc-dialogue' || className === 'dialogue';
    const isTransition = className === 'sc-transition' || className === 'transition';

    if (isHeading) {
      if (fountainLines.length > 0) fountainLines.push('');
      fountainLines.push(text.toUpperCase());
      lastType = 'heading';
    } 
    else if (isTransition) {
      if (fountainLines.length > 0) fountainLines.push('');
      if (!text.endsWith('TO:') && !text.startsWith('>')) {
        fountainLines.push('> ' + text.toUpperCase());
      } else {
        fountainLines.push(text.toUpperCase());
      }
      lastType = 'transition';
    } 
    else if (isCharacter) {
      if (fountainLines.length > 0) fountainLines.push('');
      fountainLines.push(text.toUpperCase());
      lastType = 'character';
    } 
    else if (isParenthetical) {
      let formattedText = text;
      if (!formattedText.startsWith('(')) formattedText = '(' + formattedText;
      if (!formattedText.endsWith(')')) formattedText = formattedText + ')';
      fountainLines.push(formattedText);
      lastType = 'parenthetical';
    } 
    else if (isDialogue) {
      fountainLines.push(text);
      lastType = 'dialogue';
    } 
    else {
      if (fountainLines.length > 0 && lastType !== 'action') {
        fountainLines.push('');
      }
      fountainLines.push(text);
      lastType = 'action';
    }
  }

  return fountainLines.join('\n');
}
