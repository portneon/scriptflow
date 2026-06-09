import { useState, useEffect, useRef } from 'react';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { Editor } from './components/Editor';
import { Flowboard } from './components/Flowboard';
import { Database } from './components/Database';
import { Transactions } from './components/Transactions';
import { RazorpayModal } from './components/RazorpayModal';
import { CollabPanel } from './components/CollabPanel';
import { fetchMe, fetchProjects, saveProject, logoutUser } from './services/api';
import type { Project } from './services/api';
import { loadProjects, saveProjects as saveLocalProjects } from './services/storage';
import { calculateStats } from './utils/stats';
import type { ScreenplayStats } from './utils/stats';
import { parseHtmlToFountain } from './utils/fountain';

const AUTH_ENABLED = true;

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!AUTH_ENABLED);
  const [username, setUsername] = useState('Guest');
  const [isPremium, setIsPremium] = useState(!AUTH_ENABLED);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const saveTimeoutRef = useRef<any>(null);

  // Projects & Navigation
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string>('');
  const [activeView, setActiveView] = useState<'dashboard' | 'editor' | 'storyboard' | 'database' | 'transactions' | 'settings'>('dashboard');
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);

  // Panels
  const [isCollabOpen, setIsCollabOpen] = useState(false);
  const [isPaymentsOpen, setIsPaymentsOpen] = useState(false);

  // Check session on mount
  useEffect(() => {
    const checkSession = async () => {
      if (!AUTH_ENABLED) {
        await loadWorkspace();
        setLoading(false);
        return;
      }
      const user = await fetchMe();
      if (user) {
        setIsAuthenticated(true);
        setUsername(user.username);
        setIsPremium(user.isPremium);
        await loadWorkspace();
      } else {
        setIsAuthenticated(false);
      }
      setLoading(false);
    };
    checkSession();
  }, []);

  // Cleanup save timeout on unmount
  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  const loadWorkspace = async () => {
    try {
      const dbProjects = await fetchProjects();
      if (dbProjects && dbProjects.length > 0) {
        setProjects(dbProjects);
        setCurrentProjectId(dbProjects[0].id);
      } else {
        const local = loadProjects();
        setProjects(local);
        setCurrentProjectId(local[0].id);
      }
    } catch (err) {
      console.warn('Backend load failed, using local storage:', err);
      const local = loadProjects();
      setProjects(local);
      setCurrentProjectId(local[0].id);
    }
  };

  const handleAuthSuccess = (user: string, premium: boolean) => {
    setIsAuthenticated(true);
    setUsername(user);
    setIsPremium(premium);
    loadWorkspace();
  };

  const handleLogout = async () => {
    if (!AUTH_ENABLED) {
      alert('Authentication is disabled in Guest Mode.');
      return;
    }
    if (window.confirm('Are you sure you want to log out?')) {
      try {
        await logoutUser();
      } catch (err) {
        console.warn('Backend logout failed');
      }
      localStorage.removeItem('scriptflow_projects');
      setIsAuthenticated(false);
      setUsername('Guest');
      setIsPremium(false);
      setProjects([]);
      setCurrentProjectId('');
      setActiveView('dashboard');
    }
  };

  const currentProject = projects.find(p => p.id === currentProjectId) || null;

  // Stats calculation
  const stats: ScreenplayStats = currentProject
    ? calculateStats(currentProject.fountainText)
    : {
        wordCount: 0,
        sceneCount: 0,
        estimatedPages: 1,
        actionWords: 0,
        dialogueWords: 0,
        dialogueRatio: 0,
        gunningFog: '0.0',
        speakingCounts: {},
        locationCounts: {}
      };

  const handleUpdateProject = (updated: Project) => {
    const nextProjects = projects.map(p => p.id === updated.id ? updated : p);
    setProjects(nextProjects);
    saveLocalProjects(nextProjects);

    setIsSaving(true);

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        const result = await saveProject(updated);
        if (result && result.id && String(result.id) !== String(updated.id)) {
          const renamed = { ...updated, id: String(result.id) };
          setProjects(prev => {
            const updatedList = prev.map(p => p.id === updated.id ? renamed : p);
            saveLocalProjects(updatedList);
            return updatedList;
          });
          if (currentProjectId === updated.id) {
            setCurrentProjectId(String(result.id));
          }
        }
      } catch (err) {
        console.warn('Backend sync failed, saved locally:', err);
      } finally {
        setIsSaving(false);
      }
    }, 1500);
  };

  const handleCreateProject = () => {
    const title = prompt('Enter a title for your new screenplay:');
    if (!title || !title.trim()) return;

    const newProj: Project = {
      id: crypto.randomUUID(),
      title: title.trim(),
      fountainText: 'INT. SCENE HEADING - DAY\n\nWrite action text here.',
      lastModified: new Date().toISOString(),
      cardSynopses: {},
      characters: [
        {
          id: 'char_default',
          name: 'DEFAULT CHARACTER',
          role: 'Supporting',
          bio: 'Default character profile.',
          traits: ''
        }
      ],
      locations: [
        {
          id: 'loc_default',
          name: 'DEFAULT LOCATION',
          setting: 'Interior',
          time: 'DAY',
          notes: 'Default location profile.'
        }
      ]
    };

    const nextProjects = [...projects, newProj];
    setProjects(nextProjects);
    setCurrentProjectId(newProj.id);
    saveLocalProjects(nextProjects);
    
    saveProject(newProj).then(result => {
      if (result && result.id) {
        const renamed = { ...newProj, id: String(result.id) };
        setProjects(prev => {
          const updatedList = prev.map(p => p.id === newProj.id ? renamed : p);
          saveLocalProjects(updatedList);
          return updatedList;
        });
        setCurrentProjectId(String(result.id));
      }
    }).catch(err => {
      console.warn('Backend project creation failed:', err);
    });

    setActiveView('editor');
  };

  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    const html = document.documentElement;
    if (isDarkMode) {
      html.classList.remove('dark');
      html.classList.add('light');
    } else {
      html.classList.remove('light');
      html.classList.add('dark');
    }
  };

  // Live Typing Simulation Engine (Leo co-writer simulator)
  const handleTriggerScenario = (
    type: 'action' | 'dialogue' | 'review',
    onComplete: () => void
  ) => {
    const editor = document.querySelector('.typewriter-cursor') as HTMLElement;
    if (!editor) {
      onComplete();
      return;
    }

    if (type === 'action') {
      const headings = Array.from(editor.querySelectorAll('.sc-heading, .scene-heading'));
      const coffeeHeading = headings.find(h => h.textContent?.includes('COFFEE SHOP')) as HTMLElement;
      if (!coffeeHeading) {
        alert('Coffee Shop scene not found. Please reload the default script.');
        onComplete();
        return;
      }

      coffeeHeading.scrollIntoView({ behavior: 'smooth', block: 'center' });

      // Insert action line
      const newP = document.createElement('p');
      newP.className = 'sc-action';
      coffeeHeading.parentNode?.insertBefore(newP, coffeeHeading.nextSibling);

      const text = "She takes a sip of her lukewarm cappuccino, grimacing at the bitter taste. Her fingers hover, frozen over the keys.";
      simulateTyping(newP, text, onComplete);
    } else if (type === 'dialogue') {
      const dialogues = Array.from(editor.querySelectorAll('.sc-dialogue, .dialogue'));
      const targetDialogue = dialogues.find(d => d.textContent?.includes('Is the compiler done yet?')) as HTMLElement;
      if (!targetDialogue) {
        alert('Target dialogue not found. Please reload the default script.');
        onComplete();
        return;
      }

      targetDialogue.scrollIntoView({ behavior: 'smooth', block: 'center' });

      const text = "Is it finished compiling? Please tell me it didn't crash. If I have to re-write that database adapter, I might actually lose my mind.";
      simulateTyping(targetDialogue, text, onComplete);
    } else if (type === 'review') {
      editor.scrollTop = editor.scrollHeight;

      const pChar = document.createElement('p');
      pChar.className = 'sc-character';
      editor.appendChild(pChar);
      pChar.scrollIntoView({ behavior: 'smooth', block: 'center' });

      simulateTyping(pChar, "LISA", () => {
        const pDial = document.createElement('p');
        pDial.className = 'sc-dialogue';
        editor.appendChild(pDial);
        pDial.scrollIntoView({ behavior: 'smooth', block: 'center' });

        simulateTyping(pDial, "Let's write a blockbuster.", onComplete);
      });
    }
  };

  const simulateTyping = (el: HTMLElement, fullText: string, callback: () => void) => {
    let charIdx = 0;
    el.innerHTML = `<span class="collab-remote-cursor"><span class="collab-cursor-flag">Leo (Co-writer)</span>|</span>`;
    
    const interval = setInterval(() => {
      if (charIdx < fullText.length) {
        const typed = fullText.substring(0, charIdx + 1);
        el.innerHTML = `${typed}<span class="collab-remote-cursor"><span class="collab-cursor-flag">Leo (Co-writer)</span>|</span>`;
        charIdx++;
      } else {
        clearInterval(interval);
        el.innerHTML = fullText; // remove cursor
        
        // Sync DOM changes back to react state
        const editor = document.querySelector('.typewriter-cursor') as HTMLElement;
        if (editor && currentProject) {
          const text = parseHtmlToFountain(editor.innerHTML);
          handleUpdateProject({
            ...currentProject,
            fountainText: text,
            lastModified: new Date().toISOString()
          });
        }
        callback();
      }
    }, 50);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-primary">
        <span className="material-symbols-outlined animate-spin text-4xl">sync</span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Auth onSuccess={handleAuthSuccess} />;
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 bg-background ${isDarkMode ? 'dark' : ''}`}>
      
      {/* Top Bar Layout */}
      {!isFocusMode && (
        <header className="fixed top-6 left-6 right-6 rounded-full h-14 glass-island bg-white/20 dark:bg-black/20 shadow-[0_10px_30px_rgba(0,0,0,0.03)] z-40 flex justify-between items-center px-6 border border-outline-variant/30">
          <div className="flex items-center gap-8">
            <span className="font-display text-lg tracking-tight text-primary dark:text-primary-fixed-dim font-bold">Patkatha</span>
            <nav className="hidden md:flex gap-6 font-label-md text-sm font-semibold">
              <button 
                onClick={() => setActiveView('dashboard')}
                className={`transition-colors ${activeView === 'dashboard' ? 'text-primary dark:text-primary-fixed-dim border-b-2 border-primary pb-1' : 'text-on-surface-variant hover:text-primary'}`}
              >
                Dashboard
              </button>
              <button 
                onClick={() => currentProject ? setActiveView('editor') : handleCreateProject()}
                className={`transition-colors ${activeView === 'editor' ? 'text-primary dark:text-primary-fixed-dim border-b-2 border-primary pb-1' : 'text-on-surface-variant hover:text-primary'}`}
              >
                Editor
              </button>
              <button 
                onClick={() => setActiveView('transactions')}
                className={`transition-colors ${activeView === 'transactions' ? 'text-primary dark:text-primary-fixed-dim border-b-2 border-primary pb-1' : 'text-on-surface-variant hover:text-primary'}`}
              >
                Archives
              </button>
            </nav>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={toggleTheme}
              className="material-symbols-outlined text-secondary dark:text-tertiary-fixed-dim hover:text-primary active:scale-95 transition-all text-[20px]"
            >
              {isDarkMode ? 'light_mode' : 'dark_mode'}
            </button>
            <button className="material-symbols-outlined text-secondary dark:text-tertiary-fixed-dim hover:text-primary text-[20px]">
              search
            </button>
            <button className="material-symbols-outlined text-secondary dark:text-tertiary-fixed-dim hover:text-primary text-[20px]">
              notifications
            </button>
            
            {activeView === 'editor' && (
              <button 
                onClick={() => {
                  if (isPremium) {
                    setIsCollabOpen(!isCollabOpen);
                  } else {
                    setIsPaymentsOpen(true);
                  }
                }}
                className={`flex items-center gap-1.5 px-4 py-1.5 rounded-full font-label-md text-xs font-semibold border transition-all ${
                  isCollabOpen 
                    ? 'bg-primary/20 text-primary border-primary' 
                    : 'bg-primary/10 text-primary border-primary/20 hover:bg-primary/20'
                }`}
              >
                <span className="material-symbols-outlined text-base">group</span>
                Duet Mode
              </button>
            )}

            <button 
              onClick={() => setIsPaymentsOpen(true)}
              className="px-4 py-1.5 bg-primary/10 dark:bg-primary-fixed-dim/10 text-primary dark:text-primary-fixed-dim font-label-md text-xs font-semibold rounded-full hover:bg-primary/20 transition-all"
            >
              {isPremium ? 'Pro Account' : 'Upgrade Pro'}
            </button>

            <div className="flex items-center gap-2 border-l border-outline-variant/30 pl-4">
              <span className="text-xs font-semibold text-on-surface-variant hidden lg:inline">{username}</span>
              <button onClick={handleLogout} className="material-symbols-outlined text-secondary hover:text-error text-[18px]" title="Logout">
                logout
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Container */}
      <div className="flex w-full">
        
        {/* Left Navigation Sidebar */}
        {!isFocusMode && isAuthenticated && (
          <aside className="fixed left-6 top-24 bottom-6 w-64 rounded-xl glass-island bg-white/20 dark:bg-black/20 shadow-[0_10px_30px_rgba(0,0,0,0.03)] flex flex-col p-6 gap-4 border border-outline-variant/30 z-30">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                <span className="material-symbols-outlined text-primary dark:text-primary-fixed-dim">auto_awesome</span>
              </div>
              <div>
                <h1 className="font-display text-lg text-primary dark:text-primary-fixed-dim font-bold">Patkatha</h1>
                <p className="font-label-sm text-[10px] text-secondary/60 uppercase tracking-widest font-bold">Creative Space</p>
              </div>
            </div>

            <button 
              onClick={handleCreateProject}
              className="w-full py-3 px-4 bg-primary/10 text-primary dark:text-primary-fixed-dim rounded-xl font-label-md text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-primary/20 transition-all duration-300"
            >
              <span className="material-symbols-outlined text-sm">add</span>
              New Project
            </button>

            <nav className="flex-1 flex flex-col gap-1 mt-6">
              <button 
                onClick={() => { setActiveView('dashboard'); setIsFocusMode(false); }}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-left text-xs font-semibold transition-all ${
                  activeView === 'dashboard' 
                    ? 'bg-primary-container text-on-primary-container border-l-4 border-primary' 
                    : 'text-secondary hover:bg-secondary/5'
                }`}
              >
                <span className="material-symbols-outlined text-lg">dashboard</span>
                Dashboard
              </button>
              
              <button 
                onClick={() => {
                  if (currentProject) {
                    setActiveView('editor');
                  } else {
                    handleCreateProject();
                  }
                }}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-left text-xs font-semibold transition-all ${
                  activeView === 'editor' 
                    ? 'bg-primary-container text-on-primary-container border-l-4 border-primary' 
                    : 'text-secondary hover:bg-secondary/5'
                }`}
              >
                <span className="material-symbols-outlined text-lg">edit_note</span>
                Editor
              </button>

              <button 
                onClick={() => { setActiveView('storyboard'); setIsFocusMode(false); }}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-left text-xs font-semibold transition-all ${
                  activeView === 'storyboard' 
                    ? 'bg-primary-container text-on-primary-container border-l-4 border-primary' 
                    : 'text-secondary hover:bg-secondary/5'
                }`}
              >
                <span className="material-symbols-outlined text-lg">account_tree</span>
                Flowboard
              </button>

              <button 
                onClick={() => { setActiveView('database'); setIsFocusMode(false); }}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-left text-xs font-semibold transition-all ${
                  activeView === 'database' 
                    ? 'bg-primary-container text-on-primary-container border-l-4 border-primary' 
                    : 'text-secondary hover:bg-secondary/5'
                }`}
              >
                <span className="material-symbols-outlined text-lg">groups</span>
                Cast & Crew
              </button>

              <button 
                onClick={() => { setActiveView('transactions'); setIsFocusMode(false); }}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-left text-xs font-semibold transition-all ${
                  activeView === 'transactions' 
                    ? 'bg-primary-container text-on-primary-container border-l-4 border-primary' 
                    : 'text-secondary hover:bg-secondary/5'
                }`}
              >
                <span className="material-symbols-outlined text-lg">receipt</span>
                Billing logs
              </button>
            </nav>

            <div className="mt-auto border-t border-outline-variant/10 pt-4 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 text-primary dark:text-primary-fixed-dim flex items-center justify-center font-bold text-xs uppercase">
                {username.charAt(0)}
              </div>
              <div className="overflow-hidden">
                <p className="font-label-md text-xs font-bold text-on-surface truncate">{username}</p>
                <p className="font-label-sm text-[10px] text-secondary/60 truncate font-semibold">
                  {isPremium ? 'Pro Account' : 'Free tier'}
                </p>
              </div>
            </div>
          </aside>
        )}

        {/* View Routing rendering */}
        <div className={`w-full transition-all duration-500 ${isFocusMode ? 'pl-0' : 'pl-[280px]'}`}>
          {activeView === 'dashboard' && (
            <Dashboard 
              projects={projects}
              currentProjectId={currentProjectId}
              username={username}
              onSelectProject={(id) => {
                setCurrentProjectId(id);
                setActiveView('editor');
              }}
              onCreateProject={handleCreateProject}
            />
          )}

          {activeView === 'editor' && currentProject && (
            <Editor 
              project={currentProject}
              stats={stats}
              onUpdate={handleUpdateProject}
              onFocusModeToggle={setIsFocusMode}
              isFocusMode={isFocusMode}
              isSaving={isSaving}
            />
          )}

          {activeView === 'storyboard' && (
            <Flowboard />
          )}

          {activeView === 'database' && currentProject && (
            <Database 
              project={currentProject}
              speakingCounts={stats.speakingCounts}
              locationCounts={stats.locationCounts}
              onUpdate={handleUpdateProject}
            />
          )}

          {activeView === 'transactions' && (
            <Transactions />
          )}
        </div>

      </div>

      {/* Collaboration Sidebar Panel */}
      {activeView === 'editor' && currentProject && isCollabOpen && (
        <CollabPanel 
          isOpen={isCollabOpen}
          onClose={() => setIsCollabOpen(false)}
          project={currentProject}
          onUpdateProject={handleUpdateProject}
          isPremium={isPremium}
          onOpenPayments={() => setIsPaymentsOpen(true)}
          onTriggerScenario={handleTriggerScenario}
        />
      )}

      {/* Upgrade Premium Razorpay Modal */}
      <RazorpayModal 
        isOpen={isPaymentsOpen}
        onClose={() => setIsPaymentsOpen(false)}
        onSuccess={() => {
          setIsPremium(true);
          alert('Account upgraded to Pro Premium successfully!');
        }}
      />

      {/* Footer Identity */}
      {!isFocusMode && (
        <footer className="fixed bottom-3 right-6 flex gap-4 items-center font-label-sm text-[11px] text-on-surface-variant/60 dark:text-surface-variant/40 z-30 transition-colors duration-500">
          <span>© 2026 Patkatha Screenplay</span>
          <div className="flex gap-3 font-semibold">
            <a className="hover:text-primary transition-opacity opacity-50 hover:opacity-100" href="#">Privacy</a>
            <a className="hover:text-primary transition-opacity opacity-50 hover:opacity-100" href="#">Terms</a>
            <a className="hover:text-primary transition-opacity opacity-50 hover:opacity-100" href="#">Settings</a>
          </div>
        </footer>
      )}
    </div>
  );
}

export default App;
