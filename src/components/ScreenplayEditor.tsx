import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import { ParsedScene } from '../types/script';
import { autoFormatScreenplayText } from '../utils/screenplayParser';
import { paginateScreenplay, PAGE_SPECS, PaginatedLine } from '../utils/screenplayPaginator';
import {
  MapPin,
  Clock,
  Users,
  Upload,
  Download,
  Edit3,
  Wand2,
  Check,
  BookOpen,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  Scissors,
} from 'lucide-react';

interface ScreenplayEditorProps {
  scriptText: string;
  onChangeScriptText: (newText: string) => void;
  scenes: ParsedScene[];
  onSelectScene: (sceneId: string) => void;
  selectedSceneId: string | null;
  onUploadFile: (file: File) => void;
  onOpenExport: () => void;
}

export const ScreenplayEditor: React.FC<ScreenplayEditorProps> = ({
  scriptText,
  onChangeScriptText,
  scenes,
  onSelectScene,
  selectedSceneId,
  onUploadFile,
  onOpenExport,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const editorFileInputRef = useRef<HTMLInputElement>(null);
  const pagesViewportRef = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());

  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'pages' | 'editor'>('pages');
  const [autoFormatFeedback, setAutoFormatFeedback] = useState<boolean>(false);
  const [zoomPreference, setZoomPreference] = useState<number>(1);
  const [viewportWidth, setViewportWidth] = useState<number>(920);
  const [activePageNumber, setActivePageNumber] = useState<number>(1);
  const [cursorSourceLine, setCursorSourceLine] = useState<number>(0);

  // Measure the pages scroll container so US Letter 8.5x11 sheets scale responsively without clipping
  useEffect(() => {
    const el = pagesViewportRef.current;
    if (!el) return;

    const updateWidth = () => {
      setViewportWidth(el.clientWidth || 920);
    };
    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [viewMode]);

  const effectiveScale = useMemo(() => {
    const horizontalPadding = 48;
    const fitScale = Math.min(1, Math.max(0.55, (viewportWidth - horizontalPadding) / PAGE_SPECS.PAPER_WIDTH_PX));
    return Number(Math.min(zoomPreference, Math.max(fitScale, zoomPreference * fitScale)).toFixed(3));
  }, [viewportWidth, zoomPreference]);

  // Map scene sluglines to their scene numbers and IDs
  const sceneMap = useMemo(() => {
    const map = new Map<string, { id: string; number: number }>();
    scenes.forEach((s) => {
      map.set(s.slugline.toUpperCase().trim(), { id: s.id, number: s.number });
    });
    return map;
  }, [scenes]);

  // Known characters across the screenplay for quick palette
  const existingCharacters = useMemo(() => {
    const set = new Set<string>();
    scenes.forEach((s) => s.characters.forEach((c) => set.add(c.name)));
    return Array.from(set).sort();
  }, [scenes]);

  // Formal 54-line US Letter screenplay pagination engine
  const pagination = useMemo(() => {
    return paginateScreenplay(scriptText, sceneMap);
  }, [scriptText, sceneMap]);

  const rawLines = useMemo(() => scriptText.split(/\r?\n/), [scriptText]);

  const currentCursorPage = useMemo(() => {
    if (cursorSourceLine < 0 || cursorSourceLine >= pagination.sourceLineToPage.length) {
      return 1;
    }
    return pagination.sourceLineToPage[cursorSourceLine] || 1;
  }, [cursorSourceLine, pagination.sourceLineToPage]);

  // Clamp activePageNumber if script shrinks
  useEffect(() => {
    if (activePageNumber > pagination.totalPages) {
      setActivePageNumber(pagination.totalPages);
    }
  }, [activePageNumber, pagination.totalPages]);

  const scrollToPage = useCallback((pageNumber: number) => {
    const clamped = Math.max(1, Math.min(pagination.totalPages, pageNumber));
    setActivePageNumber(clamped);
    const node = pageRefs.current.get(clamped);
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [pagination.totalPages]);

  const jumpToEditorLine = useCallback((sourceLineIndex: number | null) => {
    setViewMode('editor');
    const targetLine = sourceLineIndex ?? 0;
    setCursorSourceLine(targetLine);
    setTimeout(() => {
      const textarea = textareaRef.current;
      if (!textarea) return;
      const lines = scriptText.split(/\r?\n/);
      let offset = 0;
      for (let i = 0; i < Math.min(targetLine, lines.length); i++) {
        offset += lines[i].length + 1;
      }
      textarea.focus();
      textarea.setSelectionRange(offset, offset);
    }, 30);
  }, [scriptText]);

  const updateCursorTracking = useCallback(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const pos = textarea.selectionStart;
    const lineIdx = scriptText.slice(0, pos).split('\n').length - 1;
    setCursorSourceLine(lineIdx);
  }, [scriptText]);

  // Insert screenplay block helper
  const insertElement = (prefix: string, suffix: string = '\n\n') => {
    if (!textareaRef.current) return;
    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const textBefore = scriptText.substring(0, start);
    const textAfter = scriptText.substring(end);

    const newText = `${textBefore}${prefix}${suffix}${textAfter}`;
    onChangeScriptText(newText);

    setTimeout(() => {
      textarea.focus();
      const cursorTarget = start + prefix.length;
      textarea.setSelectionRange(cursorTarget, cursorTarget);
      updateCursorTracking();
    }, 10);
  };

  // Run auto-formatter to format screenplay with standard 20/10/15 indents
  const handleAutoFormat = () => {
    const formatted = autoFormatScreenplayText(scriptText);
    onChangeScriptText(formatted);
    setAutoFormatFeedback(true);
    setTimeout(() => setAutoFormatFeedback(false), 2500);
  };

  // Keyboard navigation & element cycling in textarea
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const currentLine = scriptText.substring(0, start).split('\n').pop() || '';

      if (!currentLine.trim()) {
        insertElement('                    ', ''); // 20 spaces for character
      } else if (currentLine.startsWith('INT.') || currentLine.startsWith('EXT.')) {
        insertElement('\n\n', '');
      } else {
        insertElement('          ', ''); // 10 spaces for dialogue
      }
    }
  };

  const handleInsertCharacter = (charName: string) => {
    if (viewMode === 'pages') {
      setViewMode('editor');
    }
    setTimeout(() => {
      insertElement(`\n                    ${charName}\n          `, '\n\n');
    }, viewMode === 'pages' ? 30 : 0);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      onUploadFile(file);
    }
  };

  const renderPaginatedLine = (line: PaginatedLine) => {
    if (line.type === 'empty') {
      return <div key={line.id} className="h-[16px]" aria-hidden="true" />;
    }

    if (line.type === 'scene_heading') {
      const isSelected = Boolean(selectedSceneId && line.sceneId === selectedSceneId);
      return (
        <div
          key={line.id}
          onClick={() => line.sceneId && onSelectScene(line.sceneId)}
          className={`relative h-[16px] leading-[16px] whitespace-pre font-bold uppercase cursor-pointer rounded-xs -mx-2 px-2 transition-colors ${
            isSelected
              ? 'bg-teal-500/20 text-teal-200'
              : 'text-neutral-100 hover:bg-neutral-800/80'
          }`}
          title="Click to inspect scene breakdown and budget"
        >
          {line.sceneNumber !== undefined && (
            <span className="absolute -left-11 top-0 text-[12px] font-normal text-neutral-500 select-none">
              {line.sceneNumber}
            </span>
          )}
          <span>{line.text}</span>
          {line.sceneNumber !== undefined && (
            <span className="absolute -right-11 top-0 text-[12px] font-normal text-neutral-500 select-none">
              {line.sceneNumber}
            </span>
          )}
        </div>
      );
    }

    if (line.type === 'character') {
      return (
        <div
          key={line.id}
          onDoubleClick={() => jumpToEditorLine(line.sourceLineIndex)}
          style={{ paddingLeft: `${PAGE_SPECS.INDENT_PX.character}px` }}
          className={`h-[16px] leading-[16px] whitespace-pre uppercase ${
            line.isContd ? 'text-teal-300/90' : 'text-neutral-100 font-semibold'
          }`}
          title={line.isContd ? 'Automatic continued speaker cue' : 'Double-click to edit line'}
        >
          {line.text}
        </div>
      );
    }

    if (line.type === 'more') {
      return (
        <div
          key={line.id}
          style={{ paddingLeft: `${PAGE_SPECS.INDENT_PX.more}px` }}
          className="h-[16px] leading-[16px] whitespace-pre uppercase text-teal-300/80"
          title="Dialogue continues on next page"
        >
          {line.text}
        </div>
      );
    }

    if (line.type === 'parenthetical') {
      return (
        <div
          key={line.id}
          onDoubleClick={() => jumpToEditorLine(line.sourceLineIndex)}
          style={{ paddingLeft: `${PAGE_SPECS.INDENT_PX.parenthetical}px` }}
          className="h-[16px] leading-[16px] whitespace-pre text-neutral-400"
        >
          {line.text}
        </div>
      );
    }

    if (line.type === 'dialogue') {
      return (
        <div
          key={line.id}
          onDoubleClick={() => jumpToEditorLine(line.sourceLineIndex)}
          style={{ paddingLeft: `${PAGE_SPECS.INDENT_PX.dialogue}px` }}
          className="h-[16px] leading-[16px] whitespace-pre text-neutral-200"
        >
          {line.text}
        </div>
      );
    }

    if (line.type === 'transition') {
      return (
        <div
          key={line.id}
          onDoubleClick={() => jumpToEditorLine(line.sourceLineIndex)}
          className="h-[16px] leading-[16px] whitespace-pre text-right uppercase text-neutral-200"
        >
          {line.text}
        </div>
      );
    }

    if (line.type === 'act_break') {
      return (
        <div
          key={line.id}
          onDoubleClick={() => jumpToEditorLine(line.sourceLineIndex)}
          className="h-[16px] leading-[16px] whitespace-pre text-center font-bold uppercase underline decoration-teal-500/60 underline-offset-4 text-teal-300"
        >
          {line.text}
        </div>
      );
    }

    // Action line
    return (
      <div
        key={line.id}
        onDoubleClick={() => jumpToEditorLine(line.sourceLineIndex)}
        className="h-[16px] leading-[16px] whitespace-pre text-neutral-300"
      >
        {line.text}
      </div>
    );
  };

  return (
    <div
      className="flex-1 flex overflow-hidden bg-neutral-950 relative"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={handleDrop}
    >
      {/* Drag-and-drop overlay */}
      {isDraggingOver && (
        <div className="absolute inset-0 z-50 bg-neutral-950/90 backdrop-blur-sm border-2 border-dashed border-teal-400 m-4 rounded-2xl flex flex-col items-center justify-center pointer-events-none">
          <Upload className="w-10 h-10 text-teal-400 mb-3" />
          <div className="text-base font-bold text-neutral-100">
            Drop Screenplay File to Import into DraftCraft
          </div>
          <div className="text-xs text-neutral-400 mt-1">
            Supports PDF (.pdf), Word (.docx), Final Draft (.fdx), Fountain (.fountain), Plain Text (.txt)
          </div>
        </div>
      )}

      {/* Left: Screenplay Editor / Formal Pages Main Area */}
      <div className="flex-1 flex flex-col min-w-0 border-r border-neutral-800/80">
        {/* Editor Ribbon Bar */}
        <div className="flex items-center justify-between px-5 py-2.5 bg-neutral-900/90 border-b border-neutral-800/80 text-xs gap-3 flex-wrap">
          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-neutral-950 p-1 rounded-lg border border-neutral-800">
            <button
              onClick={() => setViewMode('pages')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap ${
                viewMode === 'pages'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30 shadow-xs'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
              title="View screenplay formatted in formal US Letter 8.5x11 pages (54 lines/page)"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Formatted Pages</span>
            </button>
            <button
              onClick={() => setViewMode('editor')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap ${
                viewMode === 'editor'
                  ? 'bg-teal-500/20 text-teal-300 border border-teal-500/30 shadow-xs'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
              title="Edit screenplay text with live formal page-break dividers"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Script Editor</span>
            </button>
          </div>

          {/* Formatting & Element Shortcuts */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={handleAutoFormat}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded border transition-colors whitespace-nowrap ${
                autoFormatFeedback
                  ? 'bg-teal-500/30 text-teal-200 border-teal-400'
                  : 'bg-neutral-800 hover:bg-neutral-700 text-teal-300 border-neutral-700'
              }`}
              title="Automatically align characters (20 spaces), dialogue (10 spaces), and parentheticals (15 spaces)"
            >
              {autoFormatFeedback ? (
                <>
                  <Check className="w-3 h-3 text-teal-400" />
                  <span>Formatted</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-3 h-3 text-teal-400" />
                  <span>Auto-Format</span>
                </>
              )}
            </button>

            {viewMode === 'pages' ? (
              /* Page Navigation & Zoom Controls for Formatted Pages */
              <div className="flex items-center gap-2 ml-1">
                <div className="flex items-center gap-1 bg-neutral-950 border border-neutral-800 rounded-md px-1 py-0.5">
                  <button
                    onClick={() => scrollToPage(activePageNumber - 1)}
                    disabled={activePageNumber <= 1}
                    className="p-1 text-neutral-400 hover:text-neutral-100 disabled:opacity-30 transition-colors"
                    title="Previous page"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-1.5 text-[11px] font-mono-numbers text-neutral-300 whitespace-nowrap">
                    Page {activePageNumber} / {pagination.totalPages}
                  </span>
                  <button
                    onClick={() => scrollToPage(activePageNumber + 1)}
                    disabled={activePageNumber >= pagination.totalPages}
                    className="p-1 text-neutral-400 hover:text-neutral-100 disabled:opacity-30 transition-colors"
                    title="Next page"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="hidden sm:flex items-center gap-0.5 bg-neutral-950 border border-neutral-800 rounded-md px-1 py-0.5">
                  <button
                    onClick={() => setZoomPreference((z) => Math.max(0.75, +(z - 0.1).toFixed(2)))}
                    className="p-1 text-neutral-400 hover:text-neutral-100 transition-colors"
                    title="Zoom out"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setZoomPreference(1)}
                    className="px-1.5 text-[11px] font-mono-numbers text-neutral-300 hover:text-teal-300 transition-colors"
                    title="Reset zoom to 100%"
                  >
                    {Math.round(effectiveScale * 100)}%
                  </button>
                  <button
                    onClick={() => setZoomPreference((z) => Math.min(1.25, +(z + 0.1).toFixed(2)))}
                    className="p-1 text-neutral-400 hover:text-neutral-100 transition-colors"
                    title="Zoom in"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <>
                <button
                  onClick={() => insertElement('\nEXT. NEW LOCATION - DAY\n\n')}
                  className="px-2 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded border border-neutral-700 transition-colors text-[11px] whitespace-nowrap"
                >
                  + Heading
                </button>
                <button
                  onClick={() => insertElement('\n                    CHARACTER\n          Dialogue...\n\n')}
                  className="px-2 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded border border-neutral-700 transition-colors text-[11px] whitespace-nowrap"
                >
                  + Dialogue
                </button>
                <button
                  onClick={() => insertElement('\n               (whispering)\n')}
                  className="px-2 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded border border-neutral-700 transition-colors text-[11px] whitespace-nowrap"
                >
                  + Parenthetical
                </button>
                <button
                  onClick={() => insertElement('\n                                             CUT TO:\n\n')}
                  className="px-2 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded border border-neutral-700 transition-colors text-[11px] whitespace-nowrap"
                >
                  + Transition
                </button>
                <button
                  onClick={() => insertElement('\n===\n\n')}
                  className="flex items-center gap-1 px-2 py-1 bg-neutral-800 hover:bg-neutral-700 text-teal-300 rounded border border-neutral-700 transition-colors text-[11px] whitespace-nowrap"
                  title="Insert manual hard page break (===)"
                >
                  <Scissors className="w-3 h-3" />
                  <span>Page Break</span>
                </button>
              </>
            )}
          </div>

          {/* Quick Cast Insert Palette */}
          {existingCharacters.length > 0 && viewMode === 'editor' && (
            <div className="hidden 2xl:flex items-center gap-1.5">
              <span className="text-[11px] text-neutral-500">Cast:</span>
              <div className="flex items-center gap-1">
                {existingCharacters.slice(0, 4).map((c) => (
                  <button
                    key={c}
                    onClick={() => handleInsertCharacter(c)}
                    className="px-2 py-0.5 rounded bg-neutral-950 hover:bg-neutral-800 border border-neutral-800 text-[10px] text-teal-300 font-mono-numbers transition-colors"
                    title={`Insert ${c} cue`}
                  >
                    +{c}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* File Import & Export Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => editorFileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-teal-300 rounded border border-neutral-700 transition-colors font-medium text-xs whitespace-nowrap"
              title="Upload screenplay (.pdf, .docx, .fdx, .txt, .fountain)"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Script</span>
            </button>
            <input
              ref={editorFileInputRef}
              type="file"
              accept=".pdf,.docx,.doc,.fdx,.fountain,.txt,.json"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onUploadFile(file);
                  e.target.value = '';
                }
              }}
              className="hidden"
            />

            <button
              onClick={onOpenExport}
              className="flex items-center gap-1.5 px-3 py-1 bg-teal-400 hover:bg-teal-300 text-neutral-950 font-semibold rounded text-xs transition-colors whitespace-nowrap"
              title="Export screenplay to PDF, Word, Final Draft, or Plain Text"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* VIEW 1: Formal US Letter Screenplay Pages View */}
        {viewMode === 'pages' ? (
          <div
            ref={pagesViewportRef}
            className="flex-1 overflow-y-auto overflow-x-auto px-6 py-8 flex flex-col items-center gap-10 bg-neutral-950"
          >
            {pagination.pages.map((page) => {
              const scaledWidth = Math.round(PAGE_SPECS.PAPER_WIDTH_PX * effectiveScale);
              const scaledHeight = Math.round(PAGE_SPECS.PAPER_HEIGHT_PX * effectiveScale);

              return (
                <div
                  key={`page-${page.pageNumber}`}
                  ref={(el) => {
                    if (el) pageRefs.current.set(page.pageNumber, el);
                    else pageRefs.current.delete(page.pageNumber);
                  }}
                  onMouseEnter={() => setActivePageNumber(page.pageNumber)}
                  className="flex flex-col items-center shrink-0"
                >
                  {/* Unboxed Desk Page Caption (outside formal paper margins) */}
                  <div
                    style={{ width: `${scaledWidth}px` }}
                    className="flex items-center justify-between text-[11px] text-neutral-500 mb-2.5 px-1"
                  >
                    <div className="flex items-center gap-2 font-mono-numbers">
                      <span className="text-neutral-300 font-medium">
                        Page {page.pageNumber} of {pagination.totalPages}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {page.lineCount} / {PAGE_SPECS.LINES_PER_PAGE} lines
                      </span>
                      {page.sceneNumbersOnPage.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>
                            {page.sceneNumbersOnPage.length === 1
                              ? `Scene ${page.sceneNumbersOnPage[0]}`
                              : `Scenes ${page.sceneNumbersOnPage[0]}–${
                                  page.sceneNumbersOnPage[page.sceneNumbersOnPage.length - 1]
                                }`}
                          </span>
                        </>
                      )}
                    </div>

                    <button
                      onClick={() => jumpToEditorLine(page.firstSourceLine)}
                      className="text-neutral-400 hover:text-teal-300 flex items-center gap-1 text-xs transition-colors"
                      title="Jump to this page in Script Editor"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit Page</span>
                    </button>
                  </div>

                  {/* Scaled Wrapper preserving exact 8.5" x 11.0" Letter Aspect Ratio */}
                  <div
                    style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
                    className="relative shrink-0"
                  >
                    <div
                      style={{
                        width: `${PAGE_SPECS.PAPER_WIDTH_PX}px`,
                        height: `${PAGE_SPECS.PAPER_HEIGHT_PX}px`,
                        paddingTop: `${PAGE_SPECS.MARGIN_TOP_PX}px`,
                        paddingBottom: `${PAGE_SPECS.MARGIN_BOTTOM_PX}px`,
                        paddingLeft: `${PAGE_SPECS.MARGIN_LEFT_PX}px`,
                        paddingRight: `${PAGE_SPECS.MARGIN_RIGHT_PX}px`,
                        transform: `scale(${effectiveScale})`,
                        transformOrigin: 'top left',
                      }}
                      className="bg-neutral-900 border border-neutral-800 rounded-sm screenplay-paper relative overflow-hidden"
                    >
                      {/* Formal Top-Right Page Number (Pages 2+ at 0.5" from top, 1.0" from right) */}
                      {page.pageNumber >= 2 && (
                        <div
                          style={{
                            top: '48px',
                            right: `${PAGE_SPECS.MARGIN_RIGHT_PX}px`,
                          }}
                          className="absolute font-screenplay-sheet text-neutral-400 select-none"
                        >
                          {page.pageNumber}.
                        </div>
                      )}

                      {/* Exact 54-Line Printable Body (6.0" wide x 9.0" tall = 576px x 864px) */}
                      <div
                        style={{
                          width: `${PAGE_SPECS.BODY_WIDTH_PX}px`,
                          height: `${PAGE_SPECS.BODY_HEIGHT_PX}px`,
                        }}
                        className="font-screenplay-sheet overflow-hidden"
                      >
                        {page.lines.map(renderPaginatedLine)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* VIEW 2: Monospace Script Editor with Real-Time Synchronized Page-Break Guides */
          <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6 flex justify-center bg-neutral-950">
            <div className="w-full max-w-[816px] bg-neutral-900 border border-neutral-800 rounded-lg px-8 md:px-14 py-8 screenplay-paper flex flex-col self-start min-h-[900px]">
              {/* Paper Header Bar */}
              <div className="flex items-center justify-between text-[11px] text-neutral-500 font-mono-numbers pb-4 mb-6 border-b border-neutral-800/60">
                <div className="flex items-center gap-2.5">
                  <span className="text-neutral-300">Courier 10 CPI</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-teal-400">
                    Page {currentCursorPage} of {pagination.totalPages}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Line {cursorSourceLine + 1}</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setViewMode('pages')}
                    className="text-neutral-400 hover:text-teal-300 flex items-center gap-1 font-sans text-xs transition-colors"
                  >
                    <BookOpen className="w-3 h-3" />
                    <span>Preview Pages</span>
                  </button>
                  <button
                    onClick={handleAutoFormat}
                    className="text-teal-400 hover:text-teal-300 flex items-center gap-1 font-sans text-xs transition-colors"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Auto-Indent</span>
                  </button>
                </div>
              </div>

              {/* Synchronized Mirror + Transparent Textarea for Zero-Drift Page Break Lines */}
              <div className="relative w-full min-h-[760px]">
                {/* Backdrop Mirror (drives exact container height & renders 0px-flow dashed page breaks) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none select-none font-screenplay whitespace-pre-wrap break-words w-full"
                >
                  {rawLines.map((rawLine, idx) => {
                    const breakPageNum = pagination.pageBreakSourceLines.get(idx);
                    return (
                      <div key={idx} className="relative min-h-[22px]">
                        {breakPageNum !== undefined && (
                          <div className="absolute -top-[1px] -left-6 -right-6 border-t border-dashed border-teal-500/50 flex justify-end pointer-events-none">
                            <span className="-mt-2.5 bg-neutral-900 px-2 text-[10px] font-mono-numbers text-teal-400 tracking-wide">
                              Page {breakPageNum}
                            </span>
                          </div>
                        )}
                        <span className="invisible">{rawLine.length > 0 ? rawLine : '\u200b'}</span>
                      </div>
                    );
                  })}
                  {/* Trailing line buffer so pressing Enter at EOF never causes height jump */}
                  <div className="min-h-[44px] invisible">{'\u200b'}</div>
                </div>

                {/* Live Editable Monospace Textarea aligned 1-to-1 over the backdrop */}
                <textarea
                  ref={textareaRef}
                  value={scriptText}
                  onChange={(e) => {
                    onChangeScriptText(e.target.value);
                    updateCursorTracking();
                  }}
                  onKeyDown={handleKeyDown}
                  onKeyUp={updateCursorTracking}
                  onClick={updateCursorTracking}
                  onSelect={updateCursorTracking}
                  placeholder="FADE IN:&#10;&#10;EXT. CITY STREET - NIGHT&#10;&#10;Write or paste your screenplay here..."
                  spellCheck={false}
                  className="absolute inset-0 w-full h-full bg-transparent text-neutral-200 font-screenplay focus:outline-none resize-none overflow-hidden selection:bg-teal-500/30 selection:text-teal-200 whitespace-pre-wrap break-words"
                />
              </div>
            </div>
          </div>
        )}

        {/* Bottom Status Bar */}
        <div className="flex items-center justify-between px-6 py-2 bg-neutral-900/95 border-t border-neutral-800 text-xs text-neutral-400">
          <div className="flex items-center gap-3">
            <span className="text-neutral-300 font-medium">{scenes.length} Scenes</span>
            <span aria-hidden="true" className="text-neutral-600">·</span>
            <span>{existingCharacters.length} Speaking Characters</span>
            <span aria-hidden="true" className="text-neutral-600">·</span>
            <span className="hidden md:inline">
              US Letter 54-line pagination · Auto (MORE) / (CONT&apos;D) · Orphan &amp; widow safe
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-teal-400 font-mono-numbers">
              {pagination.totalPages} {pagination.totalPages === 1 ? 'Page' : 'Pages'} (
              {(scenes.reduce((acc, s) => acc + s.eighths, 0) / 8).toFixed(1)} 8ths)
            </span>
          </div>
        </div>
      </div>

      {/* Right: Live Active Scene & Budget Navigator */}
      <div className="w-80 lg:w-96 flex flex-col bg-neutral-950 overflow-hidden">
        <div className="p-4 border-b border-neutral-800/80 bg-neutral-900/60 flex items-center justify-between">
          <span className="text-xs font-semibold text-neutral-200">
            Live Scene Budgets
          </span>
          <span className="text-[11px] text-teal-400 font-mono-numbers">
            Active Projection
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {scenes.map((scene) => {
            const isSelected = selectedSceneId === scene.id;
            const scenePage = pagination.sceneIdToPage.get(scene.id);
            return (
              <div
                key={scene.id}
                onClick={() => onSelectScene(scene.id)}
                className={`p-3.5 rounded-lg border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-neutral-900 border-teal-500/50 shadow-md ring-1 ring-teal-500/30'
                    : 'bg-neutral-900/60 border-neutral-800/80 hover:bg-neutral-900 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-mono-numbers font-semibold text-neutral-400 shrink-0">
                      SC {scene.number}
                    </span>
                    <span className="text-xs font-semibold text-neutral-200 truncate">
                      {scene.location}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono-numbers text-teal-300 font-semibold shrink-0">
                    ${scene.costBreakdown.totalSceneCost.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-neutral-400 mb-2">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-neutral-500" />
                    <span>{scene.intExt}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-neutral-500" />
                    <span>{scene.timeOfDay}</span>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-numbers">{scene.pageDisplay}</span>
                  {scenePage !== undefined && (
                    <>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (viewMode !== 'pages') setViewMode('pages');
                          setTimeout(() => scrollToPage(scenePage), 40);
                        }}
                        className="font-mono-numbers text-teal-400 hover:text-teal-300 underline underline-offset-2"
                        title={`Jump to Page ${scenePage} in screenplay`}
                      >
                        p. {scenePage}
                      </button>
                    </>
                  )}
                </div>

                {scene.characters.length > 0 ? (
                  <div className="flex items-center gap-1.5 text-[11px] text-neutral-400 flex-wrap">
                    <Users className="w-3 h-3 text-neutral-500 shrink-0" />
                    <span className="text-neutral-500">Actors:</span>
                    {scene.characters.map((c, i) => (
                      <span key={c.name} className="text-neutral-300 font-medium">
                        {c.name}
                        {i < scene.characters.length - 1 ? ',' : ''}
                      </span>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-neutral-500 italic">
                    Action sequence
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
