import React, { useState, useEffect, useRef } from 'react';
import type { Project } from '../services/api';
import { parseFountainToHtml, parseHtmlToFountain } from '../utils/fountain';
import type { ScreenplayStats } from '../utils/stats';
import { fetchVersions, createVersion, restoreVersion } from '../services/api';

interface EditorProps {
  project: Project;
  stats: ScreenplayStats;
  onUpdate: (updatedProject: Project) => void;
  onFocusModeToggle: (isFocus: boolean) => void;
  isFocusMode: boolean;
  isSaving?: boolean;
}

export const Editor: React.FC<EditorProps> = ({
  project,
  stats,
  onUpdate,
  onFocusModeToggle,
  isFocusMode,
  isSaving = false
}) => {
  const [layoutMode, setLayoutMode] = useState<'page' | 'flow'>('page');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [outlineFilter, setOutlineFilter] = useState('');
  const [isTypewriterMode, setIsTypewriterMode] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportFountain = () => {
    if (!editorRef.current) return;
    const html = editorRef.current.innerHTML;
    const fountainText = parseHtmlToFountain(html);
    const blob = new Blob([fountainText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${project.title || 'screenplay'}.fountain`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportFountain = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (text !== undefined) {
        const html = parseFountainToHtml(text);
        if (editorRef.current) {
          editorRef.current.innerHTML = html;
        }
        onUpdate({
          ...project,
          fountainText: text,
          lastModified: new Date().toISOString()
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePrintPDF = () => {
    window.print();
  };

  const typewriterScroll = () => {
    if (!isTypewriterMode) return;
    const p = getCurrentParagraph();
    if (!p) return;
    
    const container = editorRef.current?.parentElement;
    if (!container) return;
    
    const containerHeight = container.clientHeight;
    const elementTop = p.offsetTop;
    const elementHeight = p.offsetHeight;
    
    const targetScrollTop = elementTop + (elementHeight / 2) - (containerHeight / 2);
    container.scrollTop = targetScrollTop;
  };

  useEffect(() => {
    if (isTypewriterMode) {
      typewriterScroll();
    }
  }, [isTypewriterMode]);

  // Version History State
  const [showHistory, setShowHistory] = useState(false);
  const [versions, setVersions] = useState<any[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<any | null>(null);
  const [historyTab, setHistoryTab] = useState<'overall' | 'page'>('overall');
  const [historyLoading, setHistoryLoading] = useState(false);
  
  // Slash Command Menu
  const [slashMenu, setSlashMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    activeIdx: number;
  }>({
    visible: false,
    x: 0,
    y: 0,
    activeIdx: 0
  });

  const [activeElementClass, setActiveElementClass] = useState('sc-action');

  const editorRef = useRef<HTMLDivElement>(null);
  const slashMenuRef = useRef<HTMLDivElement>(null);

  // Re-load editor HTML when project ID changes
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = parseFountainToHtml(project.fountainText);
      syncFormatHighlight();
    }
  }, [project.id]);

  const loadVersions = async () => {
    try {
      setHistoryLoading(true);
      const data = await fetchVersions(project.id);
      setVersions(data);
    } catch (err: any) {
      console.warn('Failed to load version history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    if (showHistory) {
      loadVersions();
    } else {
      setSelectedVersion(null);
    }
  }, [showHistory, project.id]);

  const splitFountainIntoPages = (text: string): string[] => {
    const lines = (text || '').split('\n');
    const pages: string[][] = [];
    let currentPageLines: string[] = [];
    
    for (const line of lines) {
      if (line.trim().startsWith('===')) {
        if (currentPageLines.length > 0) {
          pages.push(currentPageLines);
          currentPageLines = [];
        }
        currentPageLines.push(line);
      } else {
        currentPageLines.push(line);
        if (currentPageLines.length >= 50) {
          pages.push(currentPageLines);
          currentPageLines = [];
        }
      }
    }
    if (currentPageLines.length > 0) {
      pages.push(currentPageLines);
    }
    return pages.map(page => page.join('\n'));
  };

  const getPageText = (text: string, pageNum: number): string => {
    const pages = splitFountainIntoPages(text);
    if (pageNum > 0 && pageNum <= pages.length) {
      return pages[pageNum - 1];
    }
    return '(Empty Page)';
  };

  const handleCreateBackup = async () => {
    const versionName = prompt('Enter a label for this backup version (optional):');
    if (versionName === null) return;

    try {
      setHistoryLoading(true);
      let text = '';
      if (editorRef.current) {
        text = parseHtmlToFountain(editorRef.current.innerHTML);
        onUpdate({
          ...project,
          fountainText: text,
          lastModified: new Date().toISOString()
        });
      }

      await createVersion(project.id, versionName);
      alert('Backup version created successfully!');
      if (showHistory) {
        await loadVersions();
      }
    } catch (err: any) {
      alert(err.message || 'Failed to create backup.');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleRestore = async (versionId: string) => {
    const isPageRestore = historyTab === 'page';
    const confirmMsg = isPageRestore 
      ? `Are you sure you want to restore only Page ${currentPage} from this backup? This will overwrite your current draft's Page ${currentPage}.`
      : 'Are you sure you want to restore this overall script version? This will overwrite your current draft.';
      
    if (window.confirm(confirmMsg)) {
      try {
        setHistoryLoading(true);
        let targetFountainText = '';
        
        if (isPageRestore) {
          const currentFountain = parseHtmlToFountain(editorRef.current?.innerHTML || '');
          const currentPages = splitFountainIntoPages(currentFountain);
          const pastPages = splitFountainIntoPages(selectedVersion.fountainText);
          
          if (currentPage > 0 && currentPage <= currentPages.length && currentPage <= pastPages.length) {
            currentPages[currentPage - 1] = pastPages[currentPage - 1];
            targetFountainText = currentPages.join('\n');
          } else {
            throw new Error('Invalid page range for restoration.');
          }

          const updatedProj = {
            ...project,
            fountainText: targetFountainText,
            lastModified: new Date().toISOString()
          };
          
          onUpdate(updatedProj);
        } else {
          // Overall script restore via backend API
          const response = await restoreVersion(project.id, versionId);
          targetFountainText = response.project.fountainText;
          onUpdate(response.project);
        }
        
        if (editorRef.current) {
          editorRef.current.innerHTML = parseFountainToHtml(targetFountainText);
        }
        
        alert(isPageRestore ? `Page ${currentPage} restored successfully!` : 'Overall script restored successfully!');
        setSelectedVersion(null);
        await loadVersions();
      } catch (err: any) {
        alert(err.message || 'Failed to restore.');
      } finally {
        setHistoryLoading(false);
      }
    }
  };

  // Handle caret position element format highlight
  const syncFormatHighlight = () => {
    const p = getCurrentParagraph();
    const editor = editorRef.current;

    // Recalculate page breaks and apply .page-end class
    if (editor && layoutMode === 'page') {
      const paragraphs = Array.from(editor.children) as HTMLElement[];
      let currentPageHeight = 800; // standard page height threshold before break
      let cumulativeHeight = 0;
      let total = 1;
      
      paragraphs.forEach((el, idx) => {
        el.classList.remove('page-end');
        
        const elHeight = el.offsetHeight || 24;
        cumulativeHeight += elHeight + 16; // height + margin
        
        if (cumulativeHeight > currentPageHeight) {
          const targetEl = idx > 0 ? paragraphs[idx - 1] : el;
          targetEl.classList.add('page-end');
          currentPageHeight += 800;
          total++;
        }
      });

      setTotalPages(total);

      // Calculate current page by counting page-end classes before p
      if (p) {
        setActiveElementClass(p.className || 'sc-action');
        let page = 1;
        for (let i = 0; i < paragraphs.length; i++) {
          const el = paragraphs[i];
          if (el === p) break;
          if (el.classList.contains('page-end')) {
            page++;
          }
        }
        setCurrentPage(page);
      }
    } else if (p) {
      setActiveElementClass(p.className || 'sc-action');
      setCurrentPage(1);
      setTotalPages(1);
    }
  };

  const getCurrentParagraph = (): HTMLElement | null => {
    const selection = window.getSelection();
    if (!selection || !selection.rangeCount) return null;
    
    let node: Node | null = selection.anchorNode;
    while (node && node !== editorRef.current) {
      if (node.parentNode === editorRef.current) {
        return node as HTMLElement;
      }
      node = node.parentNode;
    }
    return null;
  };

  const formatParagraph = (p: HTMLElement, type: string) => {
    p.className = type;
    
    if (type === 'sc-heading' || type === 'sc-character' || type === 'sc-transition') {
      p.innerText = p.innerText.toUpperCase();
    }
    
    if (type === 'sc-parenthetical') {
      let text = p.innerText.trim();
      if (text && !text.startsWith('(')) text = '(' + text;
      if (text && !text.endsWith(')')) text = text + ')';
      p.innerText = text;
    }
    
    setActiveElementClass(type);
    triggerContentChange();
  };

  const formatCurrentParagraph = (type: string) => {
    const p = getCurrentParagraph();
    if (p) {
      formatParagraph(p, type);
    }
  };

  const triggerContentChange = () => {
    if (editorRef.current) {
      const html = editorRef.current.innerHTML;
      const text = parseHtmlToFountain(html);
      
      // Auto-extract speaking characters to project database
      const extractedNames = new Set<string>();
      const paragraphs = editorRef.current.querySelectorAll('.sc-character');
      paragraphs.forEach(p => {
        let name = p.textContent?.trim().toUpperCase() || '';
        name = name.replace(/\([^)]*\)/g, '').trim();
        if (name && name !== 'GHOST WRITER') {
          extractedNames.add(name);
        }
      });

      const existingCharacters = [...project.characters];
      
      extractedNames.forEach(name => {
        if (!existingCharacters.some(c => c.name === name)) {
          existingCharacters.push({
            id: crypto.randomUUID(),
            name,
            role: 'Supporting',
            bio: 'Automatically detected from screenplay dialogue.',
            traits: ''
          });
        }
      });

      onUpdate({
        ...project,
        fountainText: text,
        lastModified: new Date().toISOString(),
        characters: existingCharacters
      });
    }
  };

  const handleEditorInput = () => {
    triggerContentChange();
    syncFormatHighlight();
    setTimeout(typewriterScroll, 10);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const p = getCurrentParagraph();
    if (!p) return;

    // 1. TAB Key: Cycle formatting
    if (e.key === 'Tab') {
      e.preventDefault();
      const formats = ['sc-heading', 'sc-action', 'sc-character', 'sc-parenthetical', 'sc-dialogue', 'sc-transition'];
      let idx = formats.indexOf(p.className || 'sc-action');
      if (idx === -1) idx = 1;
      
      if (e.shiftKey) {
        idx = (idx - 1 + formats.length) % formats.length;
      } else {
        idx = (idx + 1) % formats.length;
      }
      formatParagraph(p, formats[idx]);
      return;
    }

    // 2. ENTER Key: Smart script formatting transitions
    if (e.key === 'Enter') {
      if (slashMenu.visible) {
        e.preventDefault();
        const formats = ['sc-heading', 'sc-action', 'sc-character', 'sc-parenthetical', 'sc-dialogue', 'sc-transition'];
        formatParagraph(p, formats[slashMenu.activeIdx]);
        setSlashMenu(prev => ({ ...prev, visible: false }));
        return;
      }

      e.preventDefault();
      const selection = window.getSelection();
      if (!selection || !selection.rangeCount) return;

      const range = selection.getRangeAt(0);
      const text = p.innerText.trim();
      const currentType = p.className || 'sc-action';

      // Safe split using document range extraction
      const nextRange = document.createRange();
      nextRange.setStart(range.endContainer, range.endOffset);
      nextRange.setEndAfter(p.lastChild || p);
      const fragment = nextRange.extractContents();

      const newP = document.createElement('p');
      newP.appendChild(fragment);

      let nextType = 'sc-action';
      if (currentType === 'sc-heading') nextType = 'sc-action';
      else if (currentType === 'sc-character') nextType = 'sc-dialogue';
      else if (currentType === 'sc-parenthetical') nextType = 'sc-dialogue';
      else if (currentType === 'sc-dialogue') nextType = 'sc-action';
      else if (currentType === 'sc-transition') nextType = 'sc-heading';

      newP.className = nextType;

      if (currentType === 'sc-character' && text === '') {
        p.className = 'sc-action';
        p.innerHTML = '<br>';
        return;
      }

      p.parentNode?.insertBefore(newP, p.nextSibling);

      if (nextType === 'sc-parenthetical') {
        newP.innerText = '()';
      }

      // Ensure empty elements have <br> so they don't collapse
      if (newP.innerHTML.trim() === '') {
        newP.innerHTML = '<br>';
      }
      if (p.innerHTML.trim() === '') {
        p.innerHTML = '<br>';
      }

      const newRange = document.createRange();
      newRange.selectNodeContents(newP);
      newRange.collapse(true);
      selection.removeAllRanges();
      selection.addRange(newRange);

      if (nextType === 'sc-heading') {
        newP.innerText = 'INT. ';
        const offsetRange = document.createRange();
        offsetRange.setStart(newP.firstChild!, 5);
        offsetRange.collapse(true);
        selection.removeAllRanges();
        selection.addRange(offsetRange);
      }

      triggerContentChange();
      setTimeout(typewriterScroll, 10);
      return;
    }

    // 3. Escape key closes menus
    if (e.key === 'Escape') {
      setSlashMenu(prev => ({ ...prev, visible: false }));
    }

    // 4. Arrow keys inside slash menu
    if (slashMenu.visible) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSlashMenu(prev => ({ ...prev, activeIdx: (prev.activeIdx + 1) % 6 }));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSlashMenu(prev => ({ ...prev, activeIdx: (prev.activeIdx - 1 + 6) % 6 }));
      }
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent) => {
    syncFormatHighlight();

    if (e.key === '/') {
      const p = getCurrentParagraph();
      if (p && p.innerText.includes('/')) {
        p.innerText = p.innerText.replace('/', '');
        
        const selection = window.getSelection();
        if (selection && selection.rangeCount) {
          const range = selection.getRangeAt(0);
          const rect = range.getBoundingClientRect();
          
          setSlashMenu({
            visible: true,
            x: rect.left + window.scrollX,
            y: rect.bottom + window.scrollY + 5,
            activeIdx: 0
          });
        }
      }
    }

    if (editorRef.current && (editorRef.current.innerHTML.trim() === '' || editorRef.current.innerHTML === '<br>')) {
      editorRef.current.innerHTML = '<p class="sc-heading">INT. NEW SCENE - DAY</p><p class="sc-action"></p>';
      triggerContentChange();
    }
    setTimeout(typewriterScroll, 10);
  };

  const handleEditorClick = () => {
    syncFormatHighlight();
    setSlashMenu(prev => ({ ...prev, visible: false }));
    setTimeout(typewriterScroll, 10);
  };

  const handleOutlineItemClick = (sceneIndex: number) => {
    if (!editorRef.current) return;
    const sceneBlocks = Array.from(editorRef.current.querySelectorAll('.sc-heading'));
    const scene = sceneBlocks[sceneIndex] as HTMLElement;
    if (scene) {
      scene.scrollIntoView({ behavior: 'smooth', block: 'center' });
      scene.style.transition = 'background-color 0.5s ease';
      scene.style.backgroundColor = 'rgba(87, 87, 154, 0.15)';
      setTimeout(() => {
        scene.style.backgroundColor = '';
      }, 1000);
    }
  };

  const handleAddSceneHeading = () => {
    if (!editorRef.current) return;
    
    const newHeading = document.createElement('p');
    newHeading.className = 'sc-heading';
    newHeading.innerText = 'INT. NEW SCENE - DAY';
    
    editorRef.current.appendChild(newHeading);
    
    const newAction = document.createElement('p');
    newAction.className = 'sc-action';
    newAction.innerHTML = '<br>';
    editorRef.current.appendChild(newAction);
    
    newHeading.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(newHeading);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
      newHeading.focus();
    }
    
    triggerContentChange();
  };

  // Scene outline elements matching filters
  const getOutlineScenes = () => {
    if (!editorRef.current) return [];
    const sceneBlocks = Array.from(editorRef.current.querySelectorAll('.sc-heading'));
    
    return sceneBlocks.map((el, idx) => {
      const text = el.textContent || '';
      const page = Math.max(1, Math.ceil((el as HTMLElement).offsetTop / 850));
      return { text, page, index: idx };
    }).filter(s => s.text.toLowerCase().includes(outlineFilter.toLowerCase()));
  };

  const outlineScenes = getOutlineScenes();

  return (
    <div className="flex h-[calc(100vh-140px)] mt-24 relative w-full select-none">
      
      {/* Scene Outline Navigation Sidebar */}
      {!isFocusMode && (
        <aside 
          className={`h-full bg-surface-container-high/60 dark:bg-inverse-surface/60 backdrop-blur-xl border border-outline-variant/30 shadow-sm rounded-xl flex flex-col p-4 gap-4 z-40 scene-nav-transition ${
            isSidebarCollapsed ? 'w-16' : 'w-64'
          }`}
        >
          <div className="flex items-center justify-between">
            {!isSidebarCollapsed && (
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary dark:text-primary-fixed-dim">format_list_numbered</span>
                <span className="font-label-md text-xs font-bold text-primary dark:text-primary-fixed-dim uppercase tracking-wider">
                  Scene Navigator
                </span>
              </div>
            )}
            <button 
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="material-symbols-outlined text-secondary dark:text-tertiary-fixed-dim hover:text-primary transition-colors mx-auto active:scale-95"
            >
              {isSidebarCollapsed ? 'dock_to_right' : 'dock_to_left'}
            </button>
          </div>

          {!isSidebarCollapsed && (
            <>
              <div className="relative">
                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline/60 text-base">search</span>
                <input 
                  type="text"
                  placeholder="Filter scenes..."
                  value={outlineFilter}
                  onChange={(e) => setOutlineFilter(e.target.value)}
                  className="w-full h-9 pl-9 pr-3 bg-white/40 dark:bg-white/5 border border-outline-variant/20 rounded-lg text-xs font-body-md focus:ring-1 focus:ring-primary/20 focus:outline-none text-on-surface"
                />
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 pr-1">
                {outlineScenes.length === 0 ? (
                  <p className="text-xs text-secondary/60 text-center py-4">No scenes found.</p>
                ) : (
                  outlineScenes.map(scene => (
                    <button 
                      key={scene.index}
                      onClick={() => handleOutlineItemClick(scene.index)}
                      className="w-full flex items-center justify-between p-3 hover:bg-surface-container dark:hover:bg-white/5 rounded-lg text-left text-xs font-screenplay transition-all"
                    >
                      <span className="truncate pr-2 text-on-surface/90 font-bold">{scene.text}</span>
                      <span className="text-[10px] text-secondary/50 font-bold whitespace-nowrap">P. {scene.page}</span>
                    </button>
                  ))
                )}
              </div>

              <button 
                onClick={handleAddSceneHeading}
                className="w-full flex items-center justify-center gap-1.5 p-3 text-primary dark:text-primary-fixed-dim font-label-md text-xs font-bold bg-primary/5 dark:bg-primary-fixed-dim/5 hover:bg-primary/10 dark:hover:bg-primary-fixed-dim/10 rounded-lg transition-all"
              >
                <span className="material-symbols-outlined text-sm">add</span>
                New Scene
              </button>
            </>
          )}
        </aside>
      )}

      {/* Main Canvas Area */}
      <main 
        className={`flex-1 h-full flex flex-col items-center justify-start overflow-y-auto no-scrollbar transition-all duration-500 pb-16 ${
          isFocusMode ? 'pl-0' : 'pl-6'
        }`}
      >
        
        {/* Floating Status Bar */}
        {!isFocusMode && (
          <div className="z-30 mb-6 bg-surface-container/80 dark:bg-inverse-surface/80 backdrop-blur-lg px-4 py-2 rounded-xl shadow-sm border border-outline-variant/30 text-label-sm text-xs text-on-surface-variant dark:text-surface-variant flex items-center gap-4 transition-all animate-fade-in">
            {isSaving ? (
              <span className="flex items-center gap-1.5 text-amber-500 font-semibold animate-pulse">
                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                Saving changes...
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-emerald-500 font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Autosaved
              </span>
            )}
            <span className="text-outline-variant">|</span>
            <span>{stats.wordCount} words</span>
            <span className="text-outline-variant">|</span>
            <span>Page {currentPage} of {totalPages}</span>
            <span className="text-outline-variant">|</span>
            <span>Est. Runtime: {stats.estimatedPages}m 0s</span>
          </div>
        )}

        {/* Screenplay Editor Canvas */}
        <div 
          className={`w-full max-w-[850px] bg-white dark:bg-white/5 rounded-xl shadow-lg relative overflow-hidden flex flex-col border border-outline-variant/20 transition-all duration-500 ${
            isFocusMode ? 'h-[85vh]' : 'h-[calc(100vh-250px)]'
          }`}
        >
          <div className="flex justify-between items-center px-6 py-3 border-b border-outline-variant/10 bg-white/10">
            <span className="font-label-sm text-xs font-bold text-secondary uppercase tracking-widest">
              Screenplay Editor
            </span>
            <div className="flex gap-2">
              <button 
                onClick={() => setLayoutMode('page')}
                className={`px-3 py-1 text-xs rounded-lg font-bold transition-all ${
                  layoutMode === 'page' 
                    ? 'bg-primary/10 text-primary dark:text-primary-fixed-dim' 
                    : 'text-secondary/60 hover:bg-secondary/5'
                }`}
              >
                Page Layout
              </button>
              <button 
                onClick={() => setLayoutMode('flow')}
                className={`px-3 py-1 text-xs rounded-lg font-bold transition-all ${
                  layoutMode === 'flow' 
                    ? 'bg-primary/10 text-primary dark:text-primary-fixed-dim' 
                    : 'text-secondary/60 hover:bg-secondary/5'
                }`}
              >
                Continuous Flow
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto no-scrollbar fade-edges p-12 pb-72">
            <div 
              className={`max-w-[650px] mx-auto focus:outline-none min-h-full font-screenplay text-[16px] leading-[1.3] text-on-surface/90 dark:text-inverse-on-surface/90 typewriter-cursor ${
                layoutMode === 'page' ? 'bg-white dark:bg-zinc-900 shadow-[0_0_20px_rgba(0,0,0,0.03)] p-12 min-h-[800px] border border-outline-variant/10 page-layout-mode' : ''
              }`}
              contentEditable="true"
              ref={editorRef}
              onInput={handleEditorInput}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyUp}
              onClick={handleEditorClick}
              data-placeholder="INT. OBSERVATION DECK - NIGHT..."
            />
          </div>
        </div>

        {/* Floating Screenplay Formatting Toolbar at the bottom */}
        <div className={`fixed z-50 transition-all duration-500 ${isFocusMode ? 'bottom-6' : 'bottom-16'}`}>
          <div className="bg-surface-container-highest/90 dark:bg-inverse-surface/90 backdrop-blur-2xl px-6 py-4 rounded-xl shadow-xl border border-outline-variant/30 flex flex-col items-center gap-3">
            
            {/* Element Formats Selection */}
            <div className="flex items-center gap-1 px-4 py-1.5 bg-surface-container dark:bg-white/5 rounded-lg border border-outline-variant/10">
              <button 
                onClick={() => formatCurrentParagraph('sc-heading')}
                className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-colors ${
                  activeElementClass === 'sc-heading' ? 'bg-primary/20 text-primary' : 'text-on-surface-variant hover:bg-primary/5'
                }`}
              >
                Heading
              </button>
              <button 
                onClick={() => formatCurrentParagraph('sc-action')}
                className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-colors ${
                  activeElementClass === 'sc-action' ? 'bg-primary/20 text-primary' : 'text-on-surface-variant hover:bg-primary/5'
                }`}
              >
                Action
              </button>
              <button 
                onClick={() => formatCurrentParagraph('sc-character')}
                className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-colors ${
                  activeElementClass === 'sc-character' ? 'bg-primary/20 text-primary' : 'text-on-surface-variant hover:bg-primary/5'
                }`}
              >
                Char
              </button>
              <button 
                onClick={() => formatCurrentParagraph('sc-parenthetical')}
                className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-colors ${
                  activeElementClass === 'sc-parenthetical' ? 'bg-primary/20 text-primary' : 'text-on-surface-variant hover:bg-primary/5'
                }`}
              >
                Par
              </button>
              <button 
                onClick={() => formatCurrentParagraph('sc-dialogue')}
                className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-colors ${
                  activeElementClass === 'sc-dialogue' ? 'bg-primary/20 text-primary' : 'text-on-surface-variant hover:bg-primary/5'
                }`}
              >
                Dial
              </button>
              <button 
                onClick={() => formatCurrentParagraph('sc-transition')}
                className={`px-3 py-1 text-[10px] font-bold uppercase rounded-md transition-colors ${
                  activeElementClass === 'sc-transition' ? 'bg-primary/20 text-primary' : 'text-on-surface-variant hover:bg-primary/5'
                }`}
              >
                Trans
              </button>
            </div>

            {/* Standard Editor helpers */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3 pr-6 border-r border-outline-variant/30">
                <button className="material-symbols-outlined text-on-surface-variant dark:text-tertiary-fixed-dim hover:text-primary p-1.5 rounded-lg hover:bg-surface-container dark:hover:bg-white/10 text-lg">format_bold</button>
                <button className="material-symbols-outlined text-on-surface-variant dark:text-tertiary-fixed-dim hover:text-primary p-1.5 rounded-lg hover:bg-surface-container dark:hover:bg-white/10 text-lg">format_italic</button>
                <button className="material-symbols-outlined text-on-surface-variant dark:text-tertiary-fixed-dim hover:text-primary p-1.5 rounded-lg hover:bg-surface-container dark:hover:bg-white/10 text-lg">search_check</button>
                <button className="material-symbols-outlined text-on-surface-variant dark:text-tertiary-fixed-dim hover:text-primary p-1.5 rounded-lg hover:bg-surface-container dark:hover:bg-white/10 text-lg">history</button>
              </div>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setIsTypewriterMode(!isTypewriterMode)}
                  className={`material-symbols-outlined p-1.5 rounded-lg hover:bg-surface-container dark:hover:bg-white/10 text-lg transition-colors ${
                    isTypewriterMode ? 'text-primary font-bold' : 'text-on-surface-variant dark:text-tertiary-fixed-dim hover:text-primary'
                  }`}
                  title="Typewriter Mode"
                >
                  keyboard
                </button>
                <button 
                  onClick={() => onFocusModeToggle(!isFocusMode)}
                  className={`material-symbols-outlined p-1.5 rounded-lg hover:bg-surface-container dark:hover:bg-white/10 text-lg transition-colors ${
                    isFocusMode ? 'text-primary' : 'text-on-surface-variant'
                  }`}
                  title="Focus Mode"
                >
                  center_focus_strong
                </button>
                <button 
                  onClick={() => setShowHistory(!showHistory)}
                  className={`material-symbols-outlined p-1.5 rounded-lg hover:bg-surface-container dark:hover:bg-white/10 text-lg transition-colors ${
                    showHistory ? 'text-primary' : 'text-on-surface-variant'
                  }`}
                  title="Version History"
                >
                  history
                </button>
                <div className="h-6 w-[1px] bg-outline-variant/30"></div>
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1.5 px-3 py-2 bg-surface-container hover:bg-surface-container-high dark:bg-white/5 dark:hover:bg-white/10 text-on-surface border border-outline-variant/20 rounded-lg font-label-md text-xs font-semibold transition-colors"
                  title="Import Fountain File"
                >
                  <span className="material-symbols-outlined text-base">file_upload</span>
                  Import
                </button>
                <button 
                  onClick={handleExportFountain}
                  className="flex items-center gap-1.5 px-3 py-2 bg-surface-container hover:bg-surface-container-high dark:bg-white/5 dark:hover:bg-white/10 text-on-surface border border-outline-variant/20 rounded-lg font-label-md text-xs font-semibold transition-colors"
                  title="Export Fountain File"
                >
                  <span className="material-symbols-outlined text-base">file_download</span>
                  Export
                </button>
                <button 
                  onClick={handlePrintPDF}
                  className="flex items-center gap-1.5 px-3 py-2 bg-surface-container hover:bg-surface-container-high dark:bg-white/5 dark:hover:bg-white/10 text-on-surface border border-outline-variant/20 rounded-lg font-label-md text-xs font-semibold transition-colors"
                  title="Print to PDF"
                >
                  <span className="material-symbols-outlined text-base">print</span>
                  Print PDF
                </button>
                <button 
                  onClick={handleCreateBackup}
                  className="flex items-center gap-1.5 px-4 py-2 bg-primary text-white rounded-lg font-label-md text-xs font-semibold hover:scale-105 transition-transform active:scale-95"
                >
                  <span className="material-symbols-outlined text-base">cloud_upload</span>
                  Backup
                </button>
              </div>
            </div>

          </div>
        </div>

      </main>

      {/* Slash Floating Menu Component */}
      {slashMenu.visible && (
        <div 
          ref={slashMenuRef}
          style={{ left: `${slashMenu.x}px`, top: `${slashMenu.y}px` }}
          className="fixed bg-surface-container-high dark:bg-inverse-surface border border-outline-variant/30 rounded-xl shadow-xl p-2 z-50 flex flex-col gap-1 w-48 text-left animate-in fade-in slide-in-from-top-2 duration-150"
        >
          <div className="text-[10px] text-secondary font-bold uppercase tracking-wider px-3 py-1.5 border-b border-outline-variant/10">
            Change Element Type
          </div>
          {[
            { label: 'Scene Heading', type: 'sc-heading' },
            { label: 'Action Paragraph', type: 'sc-action' },
            { label: 'Character Name', type: 'sc-character' },
            { label: 'Parenthetical Note', type: 'sc-parenthetical' },
            { label: 'Dialogue Line', type: 'sc-dialogue' },
            { label: 'Transition Block', type: 'sc-transition' }
          ].map((item, idx) => (
            <button 
              key={item.type}
              onClick={() => {
                formatCurrentParagraph(item.type);
                setSlashMenu(prev => ({ ...prev, visible: false }));
              }}
              className={`w-full text-xs font-medium px-3 py-2 rounded-lg text-left transition-colors ${
                slashMenu.activeIdx === idx 
                  ? 'bg-primary/15 text-primary dark:text-primary-fixed-dim' 
                  : 'text-on-surface hover:bg-primary/5'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}

      {/* Version History Sidebar */}
      {!isFocusMode && showHistory && (
        <aside className="h-full bg-surface-container-high/60 dark:bg-inverse-surface/60 backdrop-blur-xl border border-outline-variant/30 shadow-sm rounded-xl flex flex-col p-4 gap-4 z-40 w-80 animate-[fadeInUp_0.3s_ease]">
          <div className="flex items-center justify-between border-b border-outline-variant/10 pb-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary dark:text-primary-fixed-dim">history</span>
              <span className="font-label-md text-xs font-bold text-primary dark:text-primary-fixed-dim uppercase tracking-wider">
                Version History
              </span>
            </div>
            <button 
              onClick={() => setShowHistory(false)}
              className="material-symbols-outlined text-secondary hover:text-primary transition-colors active:scale-95 text-lg"
              title="Close Panel"
            >
              close
            </button>
          </div>

          {historyLoading && (
            <div className="flex-1 flex flex-col items-center justify-center text-xs text-secondary/60">
              <span className="material-symbols-outlined animate-spin mb-2 text-primary">sync</span>
              Loading history...
            </div>
          )}

          {!historyLoading && !selectedVersion && (
            <div className="flex-1 flex flex-col overflow-hidden">
              <p className="text-[10px] text-secondary/50 font-bold uppercase tracking-wider mb-3">Saved Checkpoints</p>
              
              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-1">
                {versions.length === 0 ? (
                  <div className="text-center py-8 text-xs text-secondary/60">
                    <span className="material-symbols-outlined text-xl mb-1">cloud_off</span>
                    <p>No backups saved yet.</p>
                    <button 
                      onClick={handleCreateBackup}
                      className="mt-2 text-primary font-bold hover:underline"
                    >
                      Create first backup
                    </button>
                  </div>
                ) : (
                  versions.map((ver) => (
                    <div 
                      key={ver.id}
                      onClick={() => {
                        setSelectedVersion(ver);
                        setHistoryTab('overall');
                      }}
                      className="p-3 bg-white/40 dark:bg-white/5 border border-outline-variant/20 hover:border-primary/30 rounded-xl cursor-pointer hover:shadow-sm transition-all flex flex-col gap-1.5"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <span className="font-body-md text-xs font-bold text-on-surface/90 truncate max-w-[180px]">
                          {ver.versionName}
                        </span>
                        <span className="text-[9px] bg-primary/10 text-primary dark:text-primary-fixed-dim px-2 py-0.5 rounded-full font-bold">
                          v{ver.id}
                        </span>
                      </div>
                      <span className="text-[10px] text-secondary/60 flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs">calendar_today</span>
                        {new Date(ver.created_at).toLocaleString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {!historyLoading && selectedVersion && (
            <div className="flex-1 flex flex-col overflow-hidden gap-3">
              <div className="flex flex-col gap-1 pb-2 border-b border-outline-variant/10">
                <button 
                  onClick={() => setSelectedVersion(null)}
                  className="text-[10px] text-primary dark:text-primary-fixed-dim hover:underline flex items-center gap-0.5 font-bold mb-1"
                >
                  <span className="material-symbols-outlined text-xs">arrow_back</span>
                  ALL CHECKPOINTS
                </button>
                <span className="font-body-md text-xs font-bold text-on-surface truncate">
                  {selectedVersion.versionName}
                </span>
                <span className="text-[10px] text-secondary/50">
                  {new Date(selectedVersion.created_at).toLocaleString()}
                </span>
              </div>

              <div className="flex gap-2 border-b border-outline-variant/10 pb-2">
                <button
                  onClick={() => setHistoryTab('overall')}
                  className={`flex-1 py-1 text-center text-[10px] rounded-lg font-bold transition-all ${
                    historyTab === 'overall'
                      ? 'bg-primary/10 text-primary dark:text-primary-fixed-dim'
                      : 'text-secondary/60 hover:bg-secondary/5'
                  }`}
                >
                  Overall Script
                </button>
                <button
                  onClick={() => setHistoryTab('page')}
                  className={`flex-1 py-1 text-center text-[10px] rounded-lg font-bold transition-all ${
                    historyTab === 'page'
                      ? 'bg-primary/10 text-primary dark:text-primary-fixed-dim'
                      : 'text-secondary/60 hover:bg-secondary/5'
                  }`}
                >
                  Page {currentPage}
                </button>
              </div>

              <div className="flex-1 flex flex-col overflow-hidden">
                {historyTab === 'overall' ? (
                  <div className="flex-1 flex flex-col overflow-hidden gap-2">
                    <span className="text-[10px] text-secondary/60 font-semibold">Script Preview:</span>
                    <pre className="flex-1 p-3 bg-white/40 dark:bg-white/5 border border-outline-variant/20 rounded-xl text-[10px] font-mono overflow-y-auto custom-scrollbar select-text whitespace-pre-wrap max-h-72 leading-relaxed text-on-surface/80">
                      {selectedVersion.fountainText || '(Empty Draft)'}
                    </pre>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col overflow-hidden gap-2">
                    <span className="text-[10px] text-secondary/60 font-semibold">Page {currentPage} Comparison:</span>
                    <div className="flex-1 flex flex-col gap-3 overflow-y-auto custom-scrollbar max-h-72">
                      <div className="flex flex-col p-2 bg-primary/5 border border-primary/10 rounded-lg">
                        <span className="text-[9px] text-primary dark:text-primary-fixed-dim font-bold uppercase tracking-wider mb-1">Past Version:</span>
                        <pre className="text-[10px] font-mono whitespace-pre-wrap select-text leading-relaxed text-on-surface/80">
                          {getPageText(selectedVersion.fountainText, currentPage)}
                        </pre>
                      </div>
                      <div className="flex flex-col p-2 bg-secondary/5 border border-outline-variant/10 rounded-lg">
                        <span className="text-[9px] text-secondary/80 font-bold uppercase tracking-wider mb-1">Current Version:</span>
                        <pre className="text-[10px] font-mono whitespace-pre-wrap select-text leading-relaxed text-on-surface/80">
                          {getPageText(parseHtmlToFountain(editorRef.current?.innerHTML || ''), currentPage)}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <button 
                onClick={() => handleRestore(selectedVersion.id)}
                className="w-full py-3 bg-primary text-white hover:bg-primary/95 rounded-xl font-label-md text-xs font-semibold hover:shadow-lg transition-all flex items-center justify-center gap-1.5 active:scale-98"
              >
                <span className="material-symbols-outlined text-sm">settings_backup_restore</span>
                {historyTab === 'overall' ? 'Restore Overall Script' : `Restore Page ${currentPage} Only`}
              </button>
            </div>
          )}
        </aside>
      )}
      {/* Hidden input for Fountain Import */}
      <input 
        type="file"
        ref={fileInputRef}
        accept=".fountain"
        onChange={handleImportFountain}
        className="hidden"
      />
    </div>
  );
};
export default Editor;
