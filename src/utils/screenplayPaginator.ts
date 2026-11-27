import { NON_CHARACTER_HEADINGS } from './screenplayParser';

/**
 * Industry-standard US Letter screenplay geometry (12pt Courier, 10 CPI, 6 LPI)
 * 8.5" x 11.0" paper | 1.0" top/bottom | 1.5" left | 1.0" right
 * Printable body: 6.0" wide (60 chars) x 9.0" tall (54 lines)
 */
export const PAGE_SPECS = {
  PAPER_WIDTH_IN: 8.5,
  PAPER_HEIGHT_IN: 11.0,
  PAPER_WIDTH_PX: 816, // 8.5in * 96dpi
  PAPER_HEIGHT_PX: 1056, // 11.0in * 96dpi
  MARGIN_TOP_PX: 96, // 1.0in
  MARGIN_BOTTOM_PX: 96, // 1.0in
  MARGIN_LEFT_PX: 144, // 1.5in
  MARGIN_RIGHT_PX: 96, // 1.0in
  BODY_WIDTH_PX: 576, // 6.0in = 60ch at 10 CPI (9.6px/ch)
  BODY_HEIGHT_PX: 864, // 9.0in = 54 lines * 16px
  LINE_HEIGHT_PX: 16, // 1/6in = 12pt = 6 LPI
  LINES_PER_PAGE: 54,
  COLUMNS: {
    scene_heading: 60,
    action: 60,
    character: 38,
    parenthetical: 25,
    dialogue: 35,
    transition: 25,
    act_break: 60,
    more: 38,
  },
  // Offsets relative to the 1.5" left action margin (in inches and px at 96dpi)
  INDENT_PX: {
    scene_heading: 0, // 1.5" from page edge
    action: 0, // 1.5" from page edge
    dialogue: 96, // 2.5" from page edge (+1.0")
    parenthetical: 154, // ~3.1" from page edge (+1.6")
    character: 211, // ~3.7" from page edge (+2.2")
    more: 211, // ~3.7" from page edge (+2.2")
    transition: 0, // right-aligned to 7.5" edge
    act_break: 0, // centered across 6.0" column
  },
  // PDF point coordinates (72pt = 1 inch)
  PDF: {
    PAGE_WIDTH_PT: 612,
    PAGE_HEIGHT_PT: 792,
    MARGIN_TOP_PT: 72,
    MARGIN_BOTTOM_PT: 72,
    LINE_HEIGHT_PT: 12, // exact 6 LPI: 54 * 12pt = 648pt = 9.0"
    LEFT_ACTION_PT: 108, // 1.5"
    LEFT_DIALOGUE_PT: 180, // 2.5"
    LEFT_PARENTHETICAL_PT: 223, // 3.1"
    LEFT_CHARACTER_PT: 266, // 3.7"
    RIGHT_EDGE_PT: 540, // 7.5" (8.5" - 1.0")
    PAGE_NUM_Y_PT: 36, // 0.5" from top
  },
} as const;

export type PaginatedLineType =
  | 'scene_heading'
  | 'action'
  | 'character'
  | 'parenthetical'
  | 'dialogue'
  | 'transition'
  | 'act_break'
  | 'more'
  | 'empty';

export interface PaginatedLine {
  id: string;
  type: PaginatedLineType;
  text: string;
  sourceLineIndex: number | null;
  sceneId?: string;
  sceneNumber?: number;
  isSynthetic?: boolean;
  isContd?: boolean;
}

export interface PaginatedPage {
  pageNumber: number;
  lines: PaginatedLine[];
  lineCount: number;
  sceneNumbersOnPage: number[];
  firstSourceLine: number | null;
  lastSourceLine: number | null;
}

export interface PaginationResult {
  pages: PaginatedPage[];
  totalPages: number;
  /** Maps first sourceLineIndex of each page (>= 2) to its 1-based page number */
  pageBreakSourceLines: Map<number, number>;
  /** Maps every raw 0-based source line index to its 1-based page number */
  sourceLineToPage: number[];
  /** Maps sceneId to the 1-based page number where the scene heading starts */
  sceneIdToPage: Map<string, number>;
}

interface WrappedFragment {
  type: 'scene_heading' | 'action' | 'character' | 'parenthetical' | 'dialogue' | 'transition' | 'act_break';
  text: string;
  sourceLineIndex: number;
  endsSentence: boolean;
  sceneId?: string;
  sceneNumber?: number;
}

type ScriptBlock =
  | {
      kind: 'page_break';
      sourceLineIndex: number;
    }
  | {
      kind: 'scene_heading';
      lines: WrappedFragment[];
      sceneId?: string;
      sceneNumber?: number;
      extraBlankBefore: number;
    }
  | {
      kind: 'act_break';
      lines: WrappedFragment[];
      extraBlankBefore: number;
    }
  | {
      kind: 'transition';
      lines: WrappedFragment[];
      extraBlankBefore: number;
    }
  | {
      kind: 'action';
      lines: WrappedFragment[];
      extraBlankBefore: number;
    }
  | {
      kind: 'dialogue_block';
      characterName: string;
      characterLines: WrappedFragment[];
      bodyLines: WrappedFragment[];
      extraBlankBefore: number;
    };

const SCENE_HEADING_RE = /^(INT|EXT|INT\/EXT|INT\.\/EXT\.|I\/E)[\.\s]/i;
const TRANSITION_RE =
  /^(FADE IN:|FADE OUT\.?|FADE TO BLACK\.?|CUT TO:|DISSOLVE TO:|SMASH CUT TO:|MATCH CUT TO:|JUMP CUT TO:|CUT TO BLACK\.?|IRIS OUT\.?)$/i;
const PAGE_BREAK_RE = /^(={3,}|---+\s*PAGE BREAK\s*---+)$/i;
const ACT_BREAK_RE = /^(END OF )?(COLD OPEN|TEASER|ACT (ONE|TWO|THREE|FOUR|FIVE|SIX|\d+)|TAG|EPILOGUE|PROLOGUE)$/i;
const ACTION_VERBS_RE =
  /\b(EXPLODES|CRASHES|SHATTERS|RUMBLES|COLLAPSES|BURSTS|IGNITES|FIRES|SCREAMS|SHUTS|CLOSES|OPENS|TURNS|LOOKS|WALKS|RUNS|FALLS)\b/;

function endsWithSentencePunctuation(text: string): boolean {
  const trimmed = text.trimEnd();
  if (!trimmed) return false;
  return /[.!?]["')\]]*$|—$|--$/.test(trimmed);
}

/**
 * Word-wraps a single line strictly within maxCols characters (10 CPI Courier).
 * Guarantees zero visual overflow beyond the formal screenplay column width.
 */
export function wrapTextToColumns(text: string, maxCols: number): string[] {
  const cleaned = text.replace(/\t/g, '    ').trim();
  if (!cleaned) return [''];
  if (cleaned.length <= maxCols) return [cleaned];

  const words = cleaned.split(/\s+/);
  const result: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      if (word.length <= maxCols) {
        current = word;
      } else {
        // Hard-split any single token longer than column width (e.g. URL)
        let rem = word;
        while (rem.length > maxCols) {
          result.push(rem.slice(0, maxCols));
          rem = rem.slice(maxCols);
        }
        current = rem;
      }
      continue;
    }

    if (current.length + 1 + word.length <= maxCols) {
      current = `${current} ${word}`;
    } else {
      result.push(current);
      if (word.length <= maxCols) {
        current = word;
      } else {
        let rem = word;
        while (rem.length > maxCols) {
          result.push(rem.slice(0, maxCols));
          rem = rem.slice(maxCols);
        }
        current = rem;
      }
    }
  }

  if (current) {
    result.push(current);
  }

  return result.length > 0 ? result : [''];
}

function makeContdCue(characterCue: string): string {
  const clean = characterCue.trim().replace(/\s*\(CONT['’]?D\)\s*$/i, '').trim();
  return `${clean} (CONT'D)`;
}

function wrapFragments(
  text: string,
  type: WrappedFragment['type'],
  maxCols: number,
  sourceLineIndex: number,
  meta?: { sceneId?: string; sceneNumber?: number }
): WrappedFragment[] {
  const wrapped = wrapTextToColumns(text, maxCols);
  return wrapped.map((w) => ({
    type,
    text: w,
    sourceLineIndex,
    endsSentence: endsWithSentencePunctuation(w),
    sceneId: meta?.sceneId,
    sceneNumber: meta?.sceneNumber,
  }));
}

/**
 * Parses raw screenplay text into structural blocks (Scene Headings, Action paragraphs,
 * Dialogue blocks with Character + Parentheticals + Dialogue, Transitions, Act Breaks).
 */
function parseToScreenplayBlocks(
  scriptText: string,
  sceneMap?: Map<string, { id: string; number: number }>
): { blocks: ScriptBlock[]; totalRawLines: number } {
  const rawLines = scriptText.split(/\r?\n/);
  const blocks: ScriptBlock[] = [];

  let currentSceneNum = 0;
  let currentSceneId = '';
  let consecutiveBlanks = 0;
  let activeDialogue: Extract<ScriptBlock, { kind: 'dialogue_block' }> | null = null;
  let activeAction: Extract<ScriptBlock, { kind: 'action' }> | null = null;

  const flushOpenBlocks = () => {
    if (activeDialogue) {
      blocks.push(activeDialogue);
      activeDialogue = null;
    }
    if (activeAction) {
      blocks.push(activeAction);
      activeAction = null;
    }
  };

  for (let i = 0; i < rawLines.length; i++) {
    const raw = rawLines[i];
    const trimmed = raw.trim();
    const indent = raw.length - raw.trimStart().length;

    if (!trimmed) {
      flushOpenBlocks();
      consecutiveBlanks++;
      continue;
    }

    const extraBlankBefore = consecutiveBlanks >= 2 ? 1 : 0;

    // 0. Explicit manual page break (===)
    if (PAGE_BREAK_RE.test(trimmed)) {
      flushOpenBlocks();
      blocks.push({ kind: 'page_break', sourceLineIndex: i });
      consecutiveBlanks = 0;
      continue;
    }

    // 1. Scene Heading (INT./EXT.)
    if (SCENE_HEADING_RE.test(trimmed)) {
      flushOpenBlocks();
      const upper = trimmed.toUpperCase();
      const matched = sceneMap?.get(upper);
      if (matched) {
        currentSceneNum = matched.number;
        currentSceneId = matched.id;
      } else {
        currentSceneNum++;
        currentSceneId = `scene-${currentSceneNum}`;
      }
      blocks.push({
        kind: 'scene_heading',
        lines: wrapFragments(upper, 'scene_heading', PAGE_SPECS.COLUMNS.scene_heading, i, {
          sceneId: currentSceneId,
          sceneNumber: currentSceneNum,
        }),
        sceneId: currentSceneId,
        sceneNumber: currentSceneNum,
        extraBlankBefore,
      });
      consecutiveBlanks = 0;
      continue;
    }

    // 2. Transitions
    if (
      TRANSITION_RE.test(trimmed) ||
      (trimmed.endsWith('TO:') && trimmed === trimmed.toUpperCase() && trimmed.length <= 28)
    ) {
      flushOpenBlocks();
      const upper = trimmed.toUpperCase();
      blocks.push({
        kind: 'transition',
        lines: wrapFragments(upper, 'transition', PAGE_SPECS.COLUMNS.transition, i),
        extraBlankBefore,
      });
      consecutiveBlanks = 0;
      continue;
    }

    // 3. Act Breaks / Structural Centered Headers
    const upperTrimmed = trimmed.toUpperCase();
    if (NON_CHARACTER_HEADINGS.has(upperTrimmed) || ACT_BREAK_RE.test(upperTrimmed)) {
      flushOpenBlocks();
      blocks.push({
        kind: 'act_break',
        lines: wrapFragments(upperTrimmed, 'act_break', PAGE_SPECS.COLUMNS.act_break, i),
        extraBlankBefore,
      });
      consecutiveBlanks = 0;
      continue;
    }

    // 4. Parenthetical inside or starting dialogue
    if (/^\(.+?\)$/.test(trimmed) && activeDialogue) {
      activeDialogue.bodyLines.push(
        ...wrapFragments(trimmed, 'parenthetical', PAGE_SPECS.COLUMNS.parenthetical, i)
      );
      consecutiveBlanks = 0;
      continue;
    }

    // 5. Character Cue (only when not currently inside dialogue)
    const isCharacterCue =
      !activeDialogue &&
      ((indent >= 16 && indent <= 28) || indent < 6) &&
      /^[A-Z0-9\s.'-]{2,35}(\s*\(.*?\))?$/.test(trimmed) &&
      trimmed === upperTrimmed &&
      !trimmed.endsWith('.') &&
      !trimmed.startsWith('THE ') &&
      !trimmed.includes(' - ') &&
      !trimmed.startsWith('TITLE CARD:') &&
      !trimmed.startsWith('SUPER:') &&
      !ACTION_VERBS_RE.test(trimmed);

    // Peek next non-blank line: a true Character Cue is followed directly (without blank line)
    // by a parenthetical or dialogue line. If followed by a blank line or EOF, treat as action!
    const nextRaw = i + 1 < rawLines.length ? rawLines[i + 1].trim() : '';
    const hasImmediateFollower =
      nextRaw.length > 0 &&
      !SCENE_HEADING_RE.test(nextRaw) &&
      !TRANSITION_RE.test(nextRaw) &&
      !PAGE_BREAK_RE.test(nextRaw);

    if (isCharacterCue && hasImmediateFollower) {
      flushOpenBlocks();
      activeDialogue = {
        kind: 'dialogue_block',
        characterName: upperTrimmed,
        characterLines: wrapFragments(upperTrimmed, 'character', PAGE_SPECS.COLUMNS.character, i),
        bodyLines: [],
        extraBlankBefore,
      };
      consecutiveBlanks = 0;
      continue;
    }

    // 6. Dialogue continuation line
    if (activeDialogue) {
      activeDialogue.bodyLines.push(
        ...wrapFragments(trimmed, 'dialogue', PAGE_SPECS.COLUMNS.dialogue, i)
      );
      consecutiveBlanks = 0;
      continue;
    }

    // 7. Action line (merge consecutive non-blank action lines into one paragraph block)
    const actionFrags = wrapFragments(trimmed, 'action', PAGE_SPECS.COLUMNS.action, i);
    if (activeAction) {
      activeAction.lines.push(...actionFrags);
    } else {
      activeAction = {
        kind: 'action',
        lines: actionFrags,
        extraBlankBefore,
      };
    }
    consecutiveBlanks = 0;
  }

  flushOpenBlocks();
  return { blocks, totalRawLines: rawLines.length };
}

/**
 * Estimates minimum lines needed by the block immediately following a Scene Heading or Act Break
 * so headings are never orphaned at the bottom of a page.
 */
function getMinFollowerLines(nextBlock: ScriptBlock | undefined): number {
  if (!nextBlock) return 0;
  switch (nextBlock.kind) {
    case 'page_break':
      return 0;
    case 'action':
      return Math.min(2, nextBlock.lines.length);
    case 'dialogue_block': {
      // Character cue + optional leading parenthetical + min 2 dialogue lines (or full speech if shorter)
      let leadingParens = 0;
      while (
        leadingParens < nextBlock.bodyLines.length &&
        nextBlock.bodyLines[leadingParens].type === 'parenthetical'
      ) {
        leadingParens++;
      }
      const dialogueOnlyCount = nextBlock.bodyLines.filter((l) => l.type === 'dialogue').length;
      return nextBlock.characterLines.length + leadingParens + Math.min(2, Math.max(1, dialogueOnlyCount));
    }
    case 'scene_heading':
      return nextBlock.lines.length + 2;
    case 'transition':
      return nextBlock.lines.length;
    case 'act_break':
      return nextBlock.lines.length;
  }
}

interface DialogueSplitResult {
  before: WrappedFragment[];
  after: WrappedFragment[];
}

/**
 * Splits a dialogue block's bodyLines cleanly across a page boundary:
 *  - Requires at least 2 dialogue lines before (MORE) and 2 dialogue lines after (CONT'D)
 *  - Never leaves a parenthetical stranded right before (MORE)
 *  - Prefers splitting at an exact sentence boundary (even mid-line, re-wrapping the
 *    remainder cleanly under CHARACTER (CONT'D), matching Final Draft / WGA rules)
 */
function splitDialogueForPageBreak(
  bodyLines: WrappedFragment[],
  maxBodyOnPage: number
): DialogueSplitResult | null {
  if (maxBodyOnPage < 2) return null;

  const totalDialogue = bodyLines.filter((l) => l.type === 'dialogue').length;
  if (totalDialogue < 4) return null; // Keep short speeches together

  // First try exact sentence-boundary splitting inside contiguous dialogue runs
  // Walk backwards from the last fitting index to find a sentence end inside a dialogue fragment
  const maxCandidate = Math.min(maxBodyOnPage, bodyLines.length - 1);

  for (let k = maxCandidate; k >= 2; k--) {
    const frag = bodyLines[k - 1];
    if (frag.type !== 'dialogue') continue;

    // Collect contiguous dialogue fragments belonging to the same spoken run around k-1
    let runStart = k - 1;
    while (runStart > 0 && bodyLines[runStart - 1].type === 'dialogue') {
      runStart--;
    }
    let runEnd = k - 1;
    while (runEnd + 1 < bodyLines.length && bodyLines[runEnd + 1].type === 'dialogue') {
      runEnd++;
    }

    const prefixBeforeRun = bodyLines.slice(0, runStart);
    const suffixAfterRun = bodyLines.slice(runEnd + 1);
    const runFragments = bodyLines.slice(runStart, runEnd + 1);
    const fullRunText = runFragments.map((f) => f.text).join(' ');
    const runSourceLine = runFragments[0].sourceLineIndex;

    // Find all sentence-ending cut points inside fullRunText
    const sentenceEndMatches = [...fullRunText.matchAll(/[.!?]["')\]]*(?=\s+|$)|—(?=\s+|$)/g)];
    if (sentenceEndMatches.length > 0) {
      // Pick the latest sentence cut point whose wrapped lines fit within (maxBodyOnPage - prefixBeforeRun.length)
      const maxRunLinesOnPage = maxBodyOnPage - prefixBeforeRun.length;
      for (let m = sentenceEndMatches.length - 1; m >= 0; m--) {
        const match = sentenceEndMatches[m];
        const cutPos = (match.index ?? 0) + match[0].length;
        const headText = fullRunText.slice(0, cutPos).trim();
        const tailText = fullRunText.slice(cutPos).trim();

        const headWrapped = headText
          ? wrapFragments(headText, 'dialogue', PAGE_SPECS.COLUMNS.dialogue, runSourceLine)
          : [];
        const tailWrapped = tailText
          ? wrapFragments(tailText, 'dialogue', PAGE_SPECS.COLUMNS.dialogue, runSourceLine)
          : [];

        const before = [...prefixBeforeRun, ...headWrapped];
        const after = [...tailWrapped, ...suffixAfterRun];

        const beforeDialogueCount = before.filter((l) => l.type === 'dialogue').length;
        const afterDialogueCount = after.filter((l) => l.type === 'dialogue').length;

        if (
          before.length <= maxBodyOnPage &&
          headWrapped.length <= maxRunLinesOnPage &&
          beforeDialogueCount >= 2 &&
          afterDialogueCount >= 2 &&
          before[before.length - 1]?.type !== 'parenthetical'
        ) {
          return { before, after };
        }
      }
    }

    // Only need to inspect each contiguous dialogue run once
    k = runStart + 1;
  }

  // Fallback: line-level split respecting >= 2 dialogue lines on both sides & no dangling parenthetical
  const lineMaxCandidate = Math.min(maxBodyOnPage, bodyLines.length - 2);
  let bestFallback: number | null = null;
  let dialogueBefore = 0;

  for (let k = 1; k <= lineMaxCandidate; k++) {
    const lastBefore = bodyLines[k - 1];
    if (lastBefore.type === 'dialogue') {
      dialogueBefore++;
    }
    const dialogueAfter = totalDialogue - dialogueBefore;
    if (dialogueBefore < 2 || dialogueAfter < 2) continue;
    if (lastBefore.type === 'parenthetical') continue;
    bestFallback = k;
  }

  if (bestFallback === null) return null;
  return {
    before: bodyLines.slice(0, bestFallback),
    after: bodyLines.slice(bestFallback),
  };
}

/**
 * Finds the cleanest split index inside an action paragraph:
 *  - At least 2 lines on the current page (no 1-line orphan)
 *  - At least 2 lines on the next page (no 1-line widow)
 *  - Prefers a sentence boundary within the last 3 lines
 */
function findBestActionSplit(lines: WrappedFragment[], maxOnPage: number): number | null {
  if (lines.length < 4 || maxOnPage < 2) return null;
  const upper = Math.min(maxOnPage, lines.length - 2);
  if (upper < 2) return null;

  for (let k = upper; k >= Math.max(2, upper - 3); k--) {
    if (lines[k - 1].endsSentence) {
      return k;
    }
  }
  return upper;
}

/**
 * Formal Screenplay Pagination Engine
 * Breaks screenplay text into exact 54-line US Letter pages with:
 *  - Zero orphaned Scene Headings, Act Breaks, Character Cues, or Parentheticals
 *  - Action paragraph widow/orphan control (minimum 2 lines on each side)
 *  - Formal dialogue splitting with `(MORE)` and `CHARACTER (CONT'D)`
 *  - Transition protection (keeps transitions attached to end of scene)
 *  - Zero leading or trailing blank lines at page boundaries
 */
export function paginateScreenplay(
  scriptText: string,
  sceneMap?: Map<string, { id: string; number: number }>
): PaginationResult {
  const { blocks, totalRawLines } = parseToScreenplayBlocks(scriptText, sceneMap);
  const LPP = PAGE_SPECS.LINES_PER_PAGE;

  const pages: PaginatedPage[] = [];
  let currentLines: PaginatedLine[] = [];
  let lineUid = 0;

  const nextId = (prefix: string) => `${prefix}-${lineUid++}`;

  const remaining = () => LPP - currentLines.length;

  const pushEmptyLines = (count: number) => {
    if (currentLines.length === 0) return; // Never start a page with blank lines
    const actual = Math.min(count, remaining());
    for (let k = 0; k < actual; k++) {
      currentLines.push({
        id: nextId('empty'),
        type: 'empty',
        text: '',
        sourceLineIndex: null,
      });
    }
  };

  const pushFragment = (frag: WrappedFragment) => {
    currentLines.push({
      id: nextId(frag.type),
      type: frag.type,
      text: frag.text,
      sourceLineIndex: frag.sourceLineIndex,
      sceneId: frag.sceneId,
      sceneNumber: frag.sceneNumber,
    });
  };

  const finalizeCurrentPage = () => {
    // Strip trailing blank lines so pages end crisply
    while (currentLines.length > 0 && currentLines[currentLines.length - 1].type === 'empty') {
      currentLines.pop();
    }
    if (currentLines.length === 0) return;

    const sceneNums: number[] = [];
    let firstSrc: number | null = null;
    let lastSrc: number | null = null;

    for (const l of currentLines) {
      if (l.sceneNumber && !sceneNums.includes(l.sceneNumber)) {
        sceneNums.push(l.sceneNumber);
      }
      if (l.sourceLineIndex !== null) {
        if (firstSrc === null) firstSrc = l.sourceLineIndex;
        lastSrc = l.sourceLineIndex;
      }
    }

    pages.push({
      pageNumber: pages.length + 1,
      lines: currentLines,
      lineCount: currentLines.length,
      sceneNumbersOnPage: sceneNums,
      firstSourceLine: firstSrc,
      lastSourceLine: lastSrc,
    });
    currentLines = [];
  };

  const getSpaceBefore = (block: ScriptBlock, prevKind: ScriptBlock['kind'] | null): number => {
    if (currentLines.length === 0) return 0;
    if (block.kind === 'page_break') return 0;
    if (block.kind === 'scene_heading') {
      // Industry standard: 2 blank lines before a scene heading (1 after act break or FADE IN:)
      return prevKind === 'act_break' || prevKind === 'transition' ? 1 : 2;
    }
    if (block.kind === 'act_break') {
      return 2;
    }
    return 1;
  };

  let prevKind: ScriptBlock['kind'] | null = null;

  for (let bIdx = 0; bIdx < blocks.length; bIdx++) {
    const block = blocks[bIdx];
    const nextBlock = blocks[bIdx + 1];

    // 1. Explicit manual page break
    if (block.kind === 'page_break') {
      finalizeCurrentPage();
      prevKind = 'page_break';
      continue;
    }

    const spaceBefore = getSpaceBefore(block, prevKind);

    // 2. Act Break (keep with opening scene/action)
    if (block.kind === 'act_break') {
      const minFollow = getMinFollowerLines(nextBlock);
      const needed = spaceBefore + block.lines.length + (minFollow > 0 ? 1 + minFollow : 0);
      if (needed > remaining() && currentLines.length > 0) {
        finalizeCurrentPage();
      }
      pushEmptyLines(getSpaceBefore(block, prevKind));
      block.lines.forEach(pushFragment);
      prevKind = 'act_break';
      continue;
    }

    // 3. Scene Heading (never orphan at bottom of page)
    if (block.kind === 'scene_heading') {
      const minFollow = getMinFollowerLines(nextBlock);
      const needed = spaceBefore + block.lines.length + (minFollow > 0 ? 1 + minFollow : 0);
      if (needed > remaining() && currentLines.length > 0) {
        finalizeCurrentPage();
      }
      pushEmptyLines(getSpaceBefore(block, prevKind));
      block.lines.forEach(pushFragment);
      prevKind = 'scene_heading';
      continue;
    }

    // 4. Transition (keep attached to end of scene; never orphan alone at top of next page)
    if (block.kind === 'transition') {
      const needed = spaceBefore + block.lines.length;
      if (needed > remaining() && currentLines.length > 0) {
        // Attempt to pull the last 2 action lines onto the next page with the transition
        // if the current page ended with a >= 4-line action block so the transition isn't orphaned
        let trailingActionCount = 0;
        for (let t = currentLines.length - 1; t >= 0; t--) {
          if (currentLines[t].type === 'action') trailingActionCount++;
          else break;
        }

        if (trailingActionCount >= 4) {
          const pulled = currentLines.splice(currentLines.length - 2, 2);
          finalizeCurrentPage();
          currentLines.push(...pulled);
          pushEmptyLines(1);
          block.lines.forEach(pushFragment);
        } else {
          finalizeCurrentPage();
          block.lines.forEach(pushFragment);
        }
      } else {
        pushEmptyLines(spaceBefore);
        block.lines.forEach(pushFragment);
      }
      prevKind = 'transition';
      continue;
    }

    // 5. Action Paragraph (widow & orphan protection)
    if (block.kind === 'action') {
      let remainingFrags = block.lines.slice();
      let isFirstChunk = true;

      while (remainingFrags.length > 0) {
        const sp = isFirstChunk ? getSpaceBefore(block, prevKind) : 0;
        const avail = remaining() - sp;

        if (remainingFrags.length <= avail) {
          pushEmptyLines(sp);
          remainingFrags.forEach(pushFragment);
          remainingFrags = [];
          break;
        }

        const splitAt = findBestActionSplit(remainingFrags, avail);
        if (splitAt !== null) {
          pushEmptyLines(sp);
          remainingFrags.slice(0, splitAt).forEach(pushFragment);
          remainingFrags = remainingFrags.slice(splitAt);
          finalizeCurrentPage();
          isFirstChunk = false;
        } else if (currentLines.length > 0) {
          // Move the whole remaining action paragraph cleanly to the next page
          finalizeCurrentPage();
          isFirstChunk = false;
        } else {
          // Single massive paragraph exceeding an entire 54-line page
          const forcedTake = Math.max(1, LPP - 2);
          remainingFrags.slice(0, forcedTake).forEach(pushFragment);
          remainingFrags = remainingFrags.slice(forcedTake);
          finalizeCurrentPage();
          isFirstChunk = false;
        }
      }

      prevKind = 'action';
      continue;
    }

    // 6. Dialogue Block (Character + Parentheticals + Dialogue with (MORE) / (CONT'D))
    if (block.kind === 'dialogue_block') {
      let remainingBody = block.bodyLines.slice();
      let isContinued = false;
      let isFirstChunk = true;

      while (remainingBody.length > 0 || isFirstChunk) {
        const sp = isFirstChunk ? getSpaceBefore(block, prevKind) : 0;
        const cueLines: PaginatedLine[] = isContinued
          ? [
              {
                id: nextId('contd'),
                type: 'character',
                text: makeContdCue(block.characterName),
                sourceLineIndex: null,
                isSynthetic: true,
                isContd: true,
              },
            ]
          : block.characterLines.map((f) => ({
              id: nextId('character'),
              type: 'character',
              text: f.text,
              sourceLineIndex: f.sourceLineIndex,
            }));

        const totalNeeded = sp + cueLines.length + remainingBody.length;

        // Entire (remaining) dialogue block fits on this page
        if (totalNeeded <= remaining()) {
          pushEmptyLines(sp);
          currentLines.push(...cueLines);
          remainingBody.forEach(pushFragment);
          remainingBody = [];
          isFirstChunk = false;
          break;
        }

        // Reserve 1 line for (MORE) at bottom of current page
        const maxBodyOnPage = remaining() - sp - cueLines.length - 1;
        const splitResult = splitDialogueForPageBreak(remainingBody, maxBodyOnPage);

        if (splitResult !== null) {
          pushEmptyLines(sp);
          currentLines.push(...cueLines);
          splitResult.before.forEach(pushFragment);
          currentLines.push({
            id: nextId('more'),
            type: 'more',
            text: '(MORE)',
            sourceLineIndex: null,
            isSynthetic: true,
          });
          remainingBody = splitResult.after;
          finalizeCurrentPage();
          isContinued = true;
          isFirstChunk = false;
        } else if (currentLines.length > 0) {
          // Move entire dialogue block cleanly to next page (never orphan character cue)
          finalizeCurrentPage();
          isFirstChunk = false;
        } else {
          // Edge case: single monologue longer than 54 lines starting at top of page
          const maxBodyFullPage = LPP - cueLines.length - 1;
          const forcedSplit = Math.min(
            Math.max(2, maxBodyFullPage),
            Math.max(1, remainingBody.length - 2)
          );
          currentLines.push(...cueLines);
          remainingBody.slice(0, forcedSplit).forEach(pushFragment);
          if (forcedSplit < remainingBody.length) {
            currentLines.push({
              id: nextId('more'),
              type: 'more',
              text: '(MORE)',
              sourceLineIndex: null,
              isSynthetic: true,
            });
          }
          remainingBody = remainingBody.slice(forcedSplit);
          finalizeCurrentPage();
          isContinued = true;
          isFirstChunk = false;
        }
      }

      prevKind = 'dialogue_block';
    }
  }

  finalizeCurrentPage();

  if (pages.length === 0) {
    pages.push({
      pageNumber: 1,
      lines: [],
      lineCount: 0,
      sceneNumbersOnPage: [],
      firstSourceLine: null,
      lastSourceLine: null,
    });
  }

  // Build lookup tables for Script Editor page-break indicators & Scene-to-Page navigation
  const pageBreakSourceLines = new Map<number, number>();
  const sceneIdToPage = new Map<string, number>();
  const sourceLineToPage = new Array<number>(Math.max(1, totalRawLines)).fill(1);

  for (const page of pages) {
    if (page.pageNumber >= 2 && page.firstSourceLine !== null) {
      if (!pageBreakSourceLines.has(page.firstSourceLine)) {
        pageBreakSourceLines.set(page.firstSourceLine, page.pageNumber);
      }
    }

    for (const line of page.lines) {
      if (line.sceneId && !sceneIdToPage.has(line.sceneId)) {
        sceneIdToPage.set(line.sceneId, page.pageNumber);
      }
      if (line.sourceLineIndex !== null && line.sourceLineIndex < sourceLineToPage.length) {
        sourceLineToPage[line.sourceLineIndex] = page.pageNumber;
      }
    }
  }

  // Forward-fill blank source lines so every raw line maps cleanly to its surrounding page
  let lastAssignedPage = 1;
  for (let i = 0; i < sourceLineToPage.length; i++) {
    const breakPage = pageBreakSourceLines.get(i);
    if (breakPage !== undefined) {
      lastAssignedPage = breakPage;
    }
    if (sourceLineToPage[i] > lastAssignedPage) {
      lastAssignedPage = sourceLineToPage[i];
    } else if (sourceLineToPage[i] === 1 && lastAssignedPage > 1) {
      sourceLineToPage[i] = lastAssignedPage;
    }
  }

  return {
    pages,
    totalPages: pages.length,
    pageBreakSourceLines,
    sourceLineToPage,
    sceneIdToPage,
  };
}
