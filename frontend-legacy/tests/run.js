import test from 'node:test';
import assert from 'node:assert';
import { parseFountainToHtml, parseHtmlToFountain } from '../utils/fountain.js';
test('Fountain Parser: plain text to HTML conversion', () => {
    const fountain = `INT. COFFEE SHOP - DAY\n\nKrishna sits at his laptop.\n\nKRISHNA\n(sighing)\nIs this compiler done yet?`;
    const html = parseFountainToHtml(fountain);
    assert.ok(html.includes('<p class="scene-heading">INT. COFFEE SHOP - DAY</p>'), 'Failed to parse scene heading');
    assert.ok(html.includes('<p class="action">Krishna sits at his laptop.</p>'), 'Failed to parse action line');
    assert.ok(html.includes('<p class="character">KRISHNA</p>'), 'Failed to parse character name');
    assert.ok(html.includes('<p class="parenthetical">(sighing)</p>'), 'Failed to parse parenthetical');
    assert.ok(html.includes('<p class="dialogue">Is this compiler done yet?</p>'), 'Failed to parse dialogue');
});
test('Fountain Parser: HTML blocks back to plain text', () => {
    const html = `<p class="scene-heading">EXT. PARK - DAY</p><p class="action">Birds are singing.</p><p class="character">LEO</p><p class="parenthetical">(smiling)</p><p class="dialogue">What a beautiful day.</p><p class="transition">FADE OUT.</p>`;
    const fountain = parseHtmlToFountain(html);
    const expectedParts = [
        'EXT. PARK - DAY',
        '',
        'Birds are singing.',
        '',
        'LEO',
        '(smiling)',
        'What a beautiful day.',
        '',
        '> FADE OUT.'
    ].join('\n');
    assert.strictEqual(fountain, expectedParts, 'HTML to Fountain string mismatch');
});
