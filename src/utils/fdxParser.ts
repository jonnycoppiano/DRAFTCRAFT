/**
 * Final Draft XML (.fdx) Import & Export Utilities
 * Provides full bi-directional conversion between Final Draft .fdx format and screenplay text.
 */

export function parseFDXToText(fdxXml: string): string {
  try {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(fdxXml, 'text/xml');

    const parserError = xmlDoc.getElementsByTagName('parsererror');
    if (parserError.length > 0) {
      throw new Error('Invalid Final Draft XML file format.');
    }

    const paragraphs = xmlDoc.getElementsByTagName('Paragraph');
    const outputLines: string[] = [];

    for (let i = 0; i < paragraphs.length; i++) {
      const p = paragraphs[i];
      const type = p.getAttribute('Type') || 'Action';
      
      // Collect text elements
      const textNodes = p.getElementsByTagName('Text');
      let lineText = '';
      for (let j = 0; j < textNodes.length; j++) {
        lineText += textNodes[j].textContent || '';
      }

      const trimmed = lineText.trim();
      if (!trimmed) {
        continue;
      }

      switch (type) {
        case 'Scene Heading':
          outputLines.push(`\n${trimmed}\n`);
          break;
        case 'Character':
          outputLines.push(`\n${trimmed.toUpperCase()}`);
          break;
        case 'Parenthetical':
          outputLines.push(`(${trimmed.replace(/^\(|\)$/g, '')})`);
          break;
        case 'Dialogue':
          outputLines.push(trimmed);
          break;
        case 'Transition':
          outputLines.push(`\n${trimmed}\n`);
          break;
        case 'Action':
        case 'General':
        default:
          outputLines.push(`\n${trimmed}`);
          break;
      }
    }

    return outputLines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  } catch (err: any) {
    console.error('Error parsing FDX file:', err);
    throw err;
  }
}

export function exportTextToFDX(screenplayText: string, title: string = 'Screenplay Draft'): string {
  const lines = screenplayText.split(/\r?\n/);
  const paragraphsXml: string[] = [];

  let lastWasCharacter = false;

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      lastWasCharacter = false;
      return;
    }

    // Escape XML special characters
    const safeText = trimmed
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

    if (/^(INT|EXT|INT\/EXT|I\/E)[\.\s]/i.test(trimmed)) {
      paragraphsXml.push(`    <Paragraph Type="Scene Heading"><Text>${safeText}</Text></Paragraph>`);
      lastWasCharacter = false;
    } else if (/^(FADE IN:|FADE OUT:|CUT TO:|DISSOLVE TO:|SMASH CUT TO:)$/i.test(trimmed) || (trimmed.endsWith('TO:') && trimmed === trimmed.toUpperCase())) {
      paragraphsXml.push(`    <Paragraph Type="Transition"><Text>${safeText}</Text></Paragraph>`);
      lastWasCharacter = false;
    } else if (/^\s*\(.+?\)\s*$/.test(trimmed)) {
      paragraphsXml.push(`    <Paragraph Type="Parenthetical"><Text>${safeText}</Text></Paragraph>`);
      lastWasCharacter = false;
    } else if (lastWasCharacter) {
      paragraphsXml.push(`    <Paragraph Type="Dialogue"><Text>${safeText}</Text></Paragraph>`);
      lastWasCharacter = false;
    } else if (
      trimmed === trimmed.toUpperCase() &&
      trimmed.length <= 35 &&
      !trimmed.endsWith('.') &&
      !trimmed.includes('THE ')
    ) {
      paragraphsXml.push(`    <Paragraph Type="Character"><Text>${safeText}</Text></Paragraph>`);
      lastWasCharacter = true;
    } else {
      paragraphsXml.push(`    <Paragraph Type="Action"><Text>${safeText}</Text></Paragraph>`);
      lastWasCharacter = false;
    }
  });

  return `<?xml version="1.0" encoding="UTF-8" standalone="no" ?>
<FinalDraft DocumentType="Script" Template="No" Version="1">
  <HeaderAndFooter Footnote="No" Header="Yes">
    <Header>
      <Paragraph Alignment="Right">
        <Text>${title.replace(/&/g, '&amp;')} · DraftCraft</Text>
      </Paragraph>
    </Header>
  </HeaderAndFooter>
  <Content>
${paragraphsXml.join('\n')}
  </Content>
</FinalDraft>`;
}
