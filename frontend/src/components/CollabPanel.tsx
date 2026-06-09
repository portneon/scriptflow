import React, { useState, useEffect, useRef } from 'react';
import { localizeScreenplay } from '../services/api';
import type { Project } from '../services/api';

interface ChatMessage {
  sender: string;
  text: string;
  type: 'me' | 'them' | 'system';
}

interface CollabPanelProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
  onUpdateProject: (updated: Project) => void;
  isPremium: boolean;
  onOpenPayments: () => void;
  onTriggerScenario: (scenarioType: 'action' | 'dialogue' | 'review', onComplete: () => void) => void;
}

export const CollabPanel: React.FC<CollabPanelProps> = ({
  isOpen,
  onClose,
  project,
  onUpdateProject,
  isPremium,
  onOpenPayments,
  onTriggerScenario
}) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'sim' | 'ai'>('chat');
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      sender: 'System',
      text: 'Welcome to Duet Live Collaboration! Invite other writers to co-write scripts together in real time. Toggling the simulator starts a simulated writing partner "Leo".',
      type: 'system'
    }
  ]);
  
  // Simulator statuses
  const [simStatus, setSimStatus] = useState<'idle' | 'typing'>('idle');
  const [simStatusText, setSimStatusText] = useState('Online');

  // AI Assistant states
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [country, setCountry] = useState('India');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStatusText, setAiStatusText] = useState('');

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  if (!isOpen) return null;

  const handleSendMessage = () => {
    const text = chatInput.trim();
    if (!text) return;

    const newMsgs = [...chatMessages, { sender: 'Krishna', text, type: 'me' as const }];
    setChatMessages(newMsgs);
    setChatInput('');

    setSimStatus('typing');
    setSimStatusText('Leo is typing reply...');

    setTimeout(() => {
      const replies = [
        "That's a great point! Let's check how it fits our outline.",
        "Agreed, let's keep writing. Do you think we need another scene here?",
        "Awesome! I'm looking over the character distribution, looks balanced.",
        "Makes sense. I'll continue drafting, let me know if we need changes.",
        "Perfect. I love the pacing of this script!"
      ];
      const randomReply = replies[Math.floor(Math.random() * replies.length)];
      setChatMessages(prev => [...prev, { sender: 'Leo (Co-writer)', text: randomReply, type: 'them' as const }]);
      setSimStatus('idle');
      setSimStatusText('Online');
    }, 1500);
  };

  const handleRunScenario = (type: 'action' | 'dialogue' | 'review') => {
    if (simStatus === 'typing') {
      alert('A simulation is already active. Please stop or wait for it to complete.');
      return;
    }

    setSimStatus('typing');
    let msg = '';
    if (type === 'action') {
      msg = "Hey Krishna! I think Lisa needs some ambient action in the coffee shop to break up her dialogue. Let me add a quick block.";
    } else if (type === 'dialogue') {
      msg = "I feel like Krishna's line 'Is the compiler done yet?' is a bit dry. Let's make it a bit more anxious.";
    } else {
      msg = "Let's give this script a proper punchline ending! Let me add one final exchange.";
    }

    setChatMessages(prev => [...prev, { sender: 'Leo (Co-writer)', text: msg, type: 'them' }]);
    setSimStatusText('Leo is typing script...');

    onTriggerScenario(type, () => {
      let finalMsg = '';
      if (type === 'action') finalMsg = "There we go. Gives it a bit more texture.";
      else if (type === 'dialogue') finalMsg = "What do you think of this? Sounds more like a stressed dev at midnight!";
      else finalMsg = "Done! That fits the theme perfectly. Let's run analytics to see how the character distribution looks now.";

      setChatMessages(prev => [...prev, { sender: 'Leo (Co-writer)', text: finalMsg, type: 'them' }]);
      setSimStatus('idle');
      setSimStatusText('Online');
    });
  };

  const handleLocalize = async () => {
    if (!isPremium) {
      onOpenPayments();
      return;
    }

    if (!apiKey.trim()) {
      alert('Please enter a Gemini API Key.');
      return;
    }

    localStorage.setItem('gemini_api_key', apiKey.trim());
    setAiLoading(true);
    setAiStatusText('Gemini is rewriting action lines...');

    try {
      const localizedText = await localizeScreenplay(apiKey, country, project.fountainText);
      onUpdateProject({
        ...project,
        fountainText: localizedText,
        lastModified: new Date().toISOString()
      });
      alert('Screenplay localized successfully via Gemini!');
    } catch (err: any) {
      alert(err.message || 'Gemini localization failed.');
    } finally {
      setAiLoading(false);
      setAiStatusText('');
    }
  };

  return (
    <aside className="fixed right-6 top-24 bottom-6 w-80 bg-surface-container-high/90 dark:bg-inverse-surface/90 backdrop-blur-xl border border-outline-variant/30 shadow-2xl rounded-xl flex flex-col p-4 gap-4 z-40 animate-in slide-in-from-right duration-300">
      
      {/* Right Sidebar Header */}
      <div className="flex items-center justify-between border-b border-outline-variant/15 pb-2">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" />
          <span className="font-label-md text-xs font-bold text-on-surface uppercase tracking-wider">
            Duet Session
          </span>
        </div>
        <button onClick={onClose} className="material-symbols-outlined text-secondary hover:text-primary active:scale-90 transition-all">
          close
        </button>
      </div>

      {/* Tabs */}
      <div className="flex bg-surface-container dark:bg-white/5 p-1 rounded-lg border border-outline-variant/10 text-xs">
        <button 
          onClick={() => setActiveTab('chat')}
          className={`flex-1 py-1.5 rounded-md font-bold transition-all ${
            activeTab === 'chat' ? 'bg-primary/20 text-primary dark:text-primary-fixed-dim' : 'text-secondary/60 hover:text-primary'
          }`}
        >
          Duet Chat
        </button>
        <button 
          onClick={() => setActiveTab('sim')}
          className={`flex-1 py-1.5 rounded-md font-bold transition-all ${
            activeTab === 'sim' ? 'bg-primary/20 text-primary dark:text-primary-fixed-dim' : 'text-secondary/60 hover:text-primary'
          }`}
        >
          Simulator
        </button>
        <button 
          onClick={() => {
            if (!isPremium) {
              onOpenPayments();
              return;
            }
            setActiveTab('ai');
          }}
          className={`flex-1 py-1.5 rounded-md font-bold transition-all flex items-center justify-center gap-1 ${
            activeTab === 'ai' ? 'bg-primary/20 text-primary dark:text-primary-fixed-dim' : 'text-secondary/60 hover:text-primary'
          }`}
        >
          AI Assist
          {!isPremium && <span className="material-symbols-outlined text-[12px] text-amber-500" style={{ fontVariationSettings: "'FILL' 1" }}>lock</span>}
        </button>
      </div>

      {/* Active Panel View */}
      <div className="flex-1 flex flex-col overflow-hidden">
        
        {/* Chat tab panel */}
        {activeTab === 'chat' && (
          <div className="flex-1 flex flex-col justify-between overflow-hidden">
            <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-1 mb-3">
              {chatMessages.map((msg, idx) => (
                <div 
                  key={idx} 
                  className={`flex flex-col max-w-[85%] ${
                    msg.type === 'me' 
                      ? 'ml-auto items-end' 
                      : msg.type === 'system' 
                        ? 'mx-auto w-full max-w-full text-center' 
                        : 'mr-auto items-start'
                  }`}
                >
                  {msg.type === 'them' && (
                    <span className="text-[10px] text-secondary font-bold mb-0.5">{msg.sender}</span>
                  )}
                  <span className={`p-3 rounded-xl text-xs leading-relaxed ${
                    msg.type === 'me' 
                      ? 'bg-primary text-white rounded-br-none' 
                      : msg.type === 'system' 
                        ? 'bg-secondary/5 text-secondary/70 italic' 
                        : 'bg-surface-container dark:bg-white/5 text-on-surface rounded-bl-none border border-outline-variant/10'
                  }`}>
                    {msg.text}
                  </span>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            <div className="flex gap-2 border-t border-outline-variant/15 pt-3">
              <input 
                type="text" 
                placeholder="Type message to co-writer..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                className="flex-1 h-10 px-3 bg-white/40 dark:bg-white/5 border border-outline-variant/20 rounded-lg text-xs font-body-md focus:ring-1 focus:ring-primary/20 focus:outline-none"
              />
              <button 
                onClick={handleSendMessage}
                className="w-10 h-10 flex items-center justify-center bg-primary text-white rounded-lg hover:shadow-md active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">send</span>
              </button>
            </div>
          </div>
        )}

        {/* Simulator tab panel */}
        {activeTab === 'sim' && (
          <div className="flex-1 flex flex-col justify-between overflow-hidden">
            <div className="space-y-4 pr-1 overflow-y-auto custom-scrollbar">
              <h4 className="font-headline-md text-xs font-bold text-on-surface">Co-writer Simulation</h4>
              <p className="text-[11px] text-secondary/80 leading-relaxed">
                Select a simulation scenario to see real-time co-authoring in action. ScriptFlow supports multi-cursor highlights, real-time typing inserts, and chat commentary.
              </p>

              <div className="space-y-2 pt-2">
                <button 
                  onClick={() => handleRunScenario('action')}
                  disabled={simStatus === 'typing'}
                  className="w-full h-11 flex items-center justify-start gap-2.5 px-3 bg-white/40 dark:bg-white/5 border border-outline-variant/20 rounded-lg text-xs font-semibold hover:bg-primary/5 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-primary text-[18px]">keyboard</span>
                  Sim: Leo Writes Action
                </button>
                <button 
                  onClick={() => handleRunScenario('dialogue')}
                  disabled={simStatus === 'typing'}
                  className="w-full h-11 flex items-center justify-start gap-2.5 px-3 bg-white/40 dark:bg-white/5 border border-outline-variant/20 rounded-lg text-xs font-semibold hover:bg-primary/5 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-primary text-[18px]">comments</span>
                  Sim: Leo Edits Dialogue
                </button>
                <button 
                  onClick={() => handleRunScenario('review')}
                  disabled={simStatus === 'typing'}
                  className="w-full h-11 flex items-center justify-start gap-2.5 px-3 bg-white/40 dark:bg-white/5 border border-outline-variant/20 rounded-lg text-xs font-semibold hover:bg-primary/5 active:scale-[0.98] transition-all disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-primary text-[18px]">check_double</span>
                  Sim: Leo Reviews Scene
                </button>
              </div>
            </div>

            <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 mt-auto">
              <span className="text-[10px] text-secondary font-bold uppercase tracking-wider">Simulation Status</span>
              <div className="flex items-center gap-2 mt-1">
                <span className={`w-2 h-2 rounded-full ${simStatus === 'typing' ? 'bg-amber-500 animate-pulse' : 'bg-green-500'}`} />
                <span className="text-xs font-bold text-on-surface">{simStatusText}</span>
              </div>
            </div>
          </div>
        )}

        {/* AI Assist tab panel */}
        {activeTab === 'ai' && (
          <div className="flex-1 flex flex-col justify-between overflow-hidden">
            <div className="space-y-4 pr-1 overflow-y-auto custom-scrollbar">
              <h4 className="font-headline-md text-xs font-bold text-on-surface">Gemini AI Assistant</h4>
              <p className="text-[11px] text-secondary/80 leading-relaxed">
                Enhance your screenplay using Gemini AI. Translate and format descriptions while keeping characters' dialogue intact.
              </p>

              <div className="space-y-3 pt-2">
                <div className="space-y-1">
                  <label htmlFor="ai-api-key" className="text-[10px] font-bold text-secondary uppercase tracking-wider flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">vpn_key</span>
                    Gemini API Key
                  </label>
                  <input 
                    type="password" 
                    id="ai-api-key"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Enter Gemini API Key"
                    className="w-full h-10 px-3 bg-white/40 dark:bg-white/5 border border-outline-variant/20 rounded-lg text-xs font-mono focus:ring-1 focus:ring-primary/20 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="ai-country" className="text-[10px] font-bold text-secondary uppercase tracking-wider flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm">public</span>
                    I'm from
                  </label>
                  <select 
                    id="ai-country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full h-10 px-3 bg-white/40 dark:bg-white/5 border border-outline-variant/20 rounded-lg text-xs font-semibold focus:ring-1 focus:ring-primary/20 focus:outline-none text-on-surface"
                  >
                    <option value="India">India</option>
                    <option value="International">International</option>
                  </select>
                </div>

                <button 
                  onClick={handleLocalize}
                  disabled={aiLoading}
                  className="w-full h-11 bg-primary text-white rounded-lg text-xs font-bold hover:shadow-lg active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-sm">magic_button</span>
                  Localize Screenplay
                </button>
              </div>
            </div>

            {aiLoading && (
              <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 flex items-center justify-center gap-2 mt-auto">
                <span className="material-symbols-outlined animate-spin text-primary text-base">sync</span>
                <span className="text-xs font-bold text-primary">{aiStatusText}</span>
              </div>
            )}
          </div>
        )}

      </div>
    </aside>
  );
};
export default CollabPanel;
