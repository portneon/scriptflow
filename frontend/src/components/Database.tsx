import React, { useState } from 'react';
import type { Project, Character, LocationProfile } from '../services/api';

interface DatabaseProps {
  project: Project;
  speakingCounts: Record<string, number>;
  locationCounts: Record<string, number>;
  onUpdate: (updatedProject: Project) => void;
}

export const Database: React.FC<DatabaseProps> = ({ 
  project, 
  speakingCounts, 
  locationCounts, 
  onUpdate 
}) => {
  const [activeTab, setActiveTab] = useState<'characters' | 'locations'>('characters');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('name');
  
  // Modal states
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form fields
  const [name, setName] = useState('');
  const [role, setRole] = useState('Supporting');
  const [bio, setBio] = useState('');
  const [traits, setTraits] = useState('');
  
  const [setting, setSetting] = useState('Interior');
  const [time, setTime] = useState('DAY');
  const [notes, setNotes] = useState('');

  const openAddModal = () => {
    setEditingId(null);
    setName('');
    setRole('Supporting');
    setBio('');
    setTraits('');
    setSetting('Interior');
    setTime('DAY');
    setNotes('');
    setIsOpen(true);
  };

  const openEditModal = (id: string) => {
    setEditingId(id);
    if (activeTab === 'characters') {
      const char = project.characters.find(c => c.id === id);
      if (char) {
        setName(char.name);
        setRole(char.role);
        setBio(char.bio);
        setTraits(char.traits);
      }
    } else {
      const loc = project.locations.find(l => l.id === id);
      if (loc) {
        setName(loc.name);
        setSetting(loc.setting);
        setTime(loc.time);
        setNotes(loc.notes);
      }
    }
    setIsOpen(true);
  };

  const handleDelete = () => {
    if (!editingId) return;
    if (!window.confirm('Are you sure you want to delete this profile?')) return;

    const updated = { ...project };
    if (activeTab === 'characters') {
      updated.characters = updated.characters.filter(c => c.id !== editingId);
    } else {
      updated.locations = updated.locations.filter(l => l.id !== editingId);
    }

    onUpdate(updated);
    setIsOpen(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const formattedName = name.trim().toUpperCase();
    if (!formattedName) {
      alert('Please enter a name.');
      return;
    }

    const updated = { ...project };

    if (activeTab === 'characters') {
      const charData: Character = {
        id: editingId || crypto.randomUUID(),
        name: formattedName,
        role,
        bio: bio.trim(),
        traits: traits.trim()
      };

      if (editingId) {
        updated.characters = updated.characters.map(c => c.id === editingId ? charData : c);
      } else {
        if (updated.characters.some(c => c.name === formattedName)) {
          alert('A character with this name already exists.');
          return;
        }
        updated.characters = [...updated.characters, charData];
      }
    } else {
      const locData: LocationProfile = {
        id: editingId || crypto.randomUUID(),
        name: formattedName,
        setting,
        time,
        notes: notes.trim()
      };

      if (editingId) {
        updated.locations = updated.locations.map(l => l.id === editingId ? locData : l);
      } else {
        if (updated.locations.some(l => l.name === formattedName)) {
          alert('A location with this name already exists.');
          return;
        }
        updated.locations = [...updated.locations, locData];
      }
    }

    onUpdate(updated);
    setIsOpen(false);
  };

  // Filter & Sort
  const getFilteredCharacters = () => {
    let list = [...project.characters];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(c => 
        c.name.toLowerCase().includes(q) || 
        c.bio.toLowerCase().includes(q) || 
        c.traits.toLowerCase().includes(q)
      );
    }
    if (sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'dialogue') {
      list.sort((a, b) => (speakingCounts[b.name] || 0) - (speakingCounts[a.name] || 0));
    }
    return list;
  };

  const getFilteredLocations = () => {
    let list = [...project.locations];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(l => 
        l.name.toLowerCase().includes(q) || 
        l.notes.toLowerCase().includes(q)
      );
    }
    if (sort === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sort === 'scenes') {
      list.sort((a, b) => (locationCounts[b.name] || 0) - (locationCounts[a.name] || 0));
    }
    return list;
  };

  const characters = getFilteredCharacters();
  const locations = getFilteredLocations();

  return (
    <div className="max-w-[1200px] mx-auto mt-24 px-4 pb-20 select-none">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-outline-variant/30 pb-6 mb-8">
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-4xl font-light text-primary dark:text-primary-fixed-dim">Screenplay Elements</h2>
          <div className="flex gap-4">
            <button 
              onClick={() => { setActiveTab('characters'); setSort('name'); }}
              className={`pb-1 font-label-md text-sm font-semibold border-b-2 transition-all ${
                activeTab === 'characters' 
                  ? 'text-primary border-primary dark:text-primary-fixed-dim dark:border-primary-fixed-dim' 
                  : 'text-secondary/60 border-transparent hover:text-primary'
              }`}
            >
              Characters
            </button>
            <button 
              onClick={() => { setActiveTab('locations'); setSort('name'); }}
              className={`pb-1 font-label-md text-sm font-semibold border-b-2 transition-all ${
                activeTab === 'locations' 
                  ? 'text-primary border-primary dark:text-primary-fixed-dim dark:border-primary-fixed-dim' 
                  : 'text-secondary/60 border-transparent hover:text-primary'
              }`}
            >
              Locations
            </button>
          </div>
        </div>

        <button 
          onClick={openAddModal}
          className="h-12 px-6 bg-primary text-white rounded-xl font-label-md text-sm font-semibold flex items-center justify-center gap-2 hover:shadow-lg active:scale-95 transition-all duration-300"
        >
          <span className="material-symbols-outlined text-[20px]">add</span>
          {activeTab === 'characters' ? 'Add Character' : 'Add Location'}
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-4 mb-8">
        <div className="relative flex-1">
          <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline/60 text-[20px]">search</span>
          <input 
            type="text" 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={activeTab === 'characters' ? 'Search characters...' : 'Search locations...'}
            className="w-full h-12 pl-12 pr-4 bg-white/40 dark:bg-white/5 border border-outline-variant/30 rounded-xl font-body-md text-sm focus:ring-1 focus:ring-primary/20 focus:outline-none transition-all"
          />
        </div>
        
        <select 
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="h-12 px-4 bg-white/40 dark:bg-white/5 border border-outline-variant/30 rounded-xl font-body-md text-sm focus:ring-1 focus:ring-primary/20 focus:outline-none text-on-surface"
        >
          {activeTab === 'characters' ? (
            <>
              <option value="name">Name (A-Z)</option>
              <option value="dialogue">Dialogue Count (High to Low)</option>
            </>
          ) : (
            <>
              <option value="name">Name (A-Z)</option>
              <option value="scenes">Scene Frequency</option>
            </>
          )}
        </select>
      </div>

      {/* Grid rendering */}
      {activeTab === 'characters' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {characters.length === 0 ? (
            <div className="col-span-full py-16 text-center text-secondary/60">
              <span className="material-symbols-outlined text-4xl mb-2">person_off</span>
              <p>No characters found. Click Add Character to create one!</p>
            </div>
          ) : (
            characters.map(char => {
              const speakingTime = speakingCounts[char.name] || 0;
              let tagColor = 'bg-secondary/10 text-secondary';
              if (char.role === 'Protagonist') tagColor = 'bg-primary/20 text-primary dark:text-primary-fixed-dim';
              else if (char.role === 'Antagonist') tagColor = 'bg-error/10 text-error';
              else if (char.role === 'Deuteragonist') tagColor = 'bg-purple-100 text-purple-700';

              return (
                <div key={char.id} className="p-6 bg-white/40 dark:bg-white/5 rounded-xl border border-outline-variant/20 flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-12 h-12 rounded-full bg-primary/10 text-primary dark:text-primary-fixed-dim flex items-center justify-center font-bold text-lg border border-primary/20">
                        {char.name.charAt(0)}
                      </div>
                      <div className="overflow-hidden">
                        <h4 className="font-headline-md text-base font-bold text-on-surface truncate">{char.name}</h4>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${tagColor}`}>
                          {char.role}
                        </span>
                      </div>
                    </div>
                    <p className="font-body-md text-xs text-on-surface-variant/80 leading-relaxed line-clamp-3 mb-3">
                      {char.bio || 'No biography written yet.'}
                    </p>
                    {char.traits && (
                      <div className="text-[11px] mb-3 text-secondary/70">
                        <strong>Traits:</strong> {char.traits}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between border-t border-outline-variant/10 pt-4 mt-auto">
                    <span className="text-xs text-secondary/80 flex items-center gap-1 font-medium">
                      <span className="material-symbols-outlined text-sm">comment</span>
                      Speaking lines: {speakingTime}
                    </span>
                    <button 
                      onClick={() => openEditModal(char.id)}
                      className="text-xs text-primary dark:text-primary-fixed-dim hover:underline font-bold"
                    >
                      Edit Profile
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {locations.length === 0 ? (
            <div className="col-span-full py-16 text-center text-secondary/60">
              <span className="material-symbols-outlined text-4xl mb-2">location_off</span>
              <p>No locations found. Click Add Location to create one!</p>
            </div>
          ) : (
            locations.map(loc => {
              const sceneFreq = locationCounts[loc.name] || 0;
              return (
                <div key={loc.id} className="p-6 bg-white/40 dark:bg-white/5 rounded-xl border border-outline-variant/20 flex flex-col justify-between hover:shadow-md transition-shadow">
                  <div>
                    <div className="flex items-center gap-4 mb-4">
                      <div className="w-12 h-12 rounded-full bg-secondary/10 text-secondary flex items-center justify-center font-bold text-lg border border-secondary/20">
                        <span className="material-symbols-outlined text-base">location_on</span>
                      </div>
                      <div className="overflow-hidden">
                        <h4 className="font-headline-md text-base font-bold text-on-surface truncate">{loc.name}</h4>
                        <span className="px-2 py-0.5 rounded text-[10px] bg-secondary-container text-on-secondary-container font-bold uppercase tracking-wider">
                          {loc.setting} / {loc.time}
                        </span>
                      </div>
                    </div>
                    <p className="font-body-md text-xs text-on-surface-variant/80 leading-relaxed line-clamp-3 mb-3">
                      {loc.notes || 'No visual description added yet.'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-outline-variant/10 pt-4 mt-auto">
                    <span className="text-xs text-secondary/80 flex items-center gap-1 font-medium">
                      <span className="material-symbols-outlined text-sm">movie</span>
                      Scene count: {sceneFreq}
                    </span>
                    <button 
                      onClick={() => openEditModal(loc.id)}
                      className="text-xs text-primary dark:text-primary-fixed-dim hover:underline font-bold"
                    >
                      Edit Profile
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Edit / Creation Modal */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-[500px] bg-surface-container-high dark:bg-inverse-surface rounded-2xl shadow-xl overflow-hidden border border-outline-variant/20 animate-in fade-in zoom-in-95 duration-200">
            <header className="p-6 border-b border-outline-variant/20 flex justify-between items-center bg-white/10">
              <h3 className="font-display text-xl text-primary dark:text-primary-fixed-dim font-medium">
                {editingId 
                  ? (activeTab === 'characters' ? 'Edit Character Sheet' : 'Edit Location Sheet') 
                  : (activeTab === 'characters' ? 'New Character Profile' : 'New Location Profile')}
              </h3>
              <button onClick={() => setIsOpen(false)} className="material-symbols-outlined text-secondary hover:text-primary">
                close
              </button>
            </header>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-secondary" htmlFor="modal-name">Name</label>
                <input 
                  type="text" 
                  id="modal-name" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required 
                  placeholder={activeTab === 'characters' ? 'e.g. JOHN DOE' : 'e.g. COFFEE SHOP'}
                  className="w-full h-12 px-4 bg-white/30 border border-outline-variant/20 rounded-lg font-body-md text-sm focus:ring-1 focus:ring-primary/20 focus:outline-none uppercase"
                />
              </div>

              {activeTab === 'characters' ? (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-secondary" htmlFor="modal-role">Role Description</label>
                    <select 
                      id="modal-role" 
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full h-12 px-4 bg-white/30 border border-outline-variant/20 rounded-lg font-body-md text-sm focus:ring-1 focus:ring-primary/20 focus:outline-none text-on-surface"
                    >
                      <option value="Protagonist">Protagonist</option>
                      <option value="Antagonist">Antagonist</option>
                      <option value="Deuteragonist">Deuteragonist</option>
                      <option value="Supporting">Supporting Character</option>
                      <option value="Minor">Minor Character</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-secondary" htmlFor="modal-bio">Bio & Motivation</label>
                    <textarea 
                      id="modal-bio" 
                      rows={3} 
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Describe character background, flaws, goals, and ticks..."
                      className="w-full p-4 bg-white/30 border border-outline-variant/20 rounded-lg font-body-md text-sm focus:ring-1 focus:ring-primary/20 focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-secondary" htmlFor="modal-traits">Key Traits (Comma separated)</label>
                    <input 
                      type="text" 
                      id="modal-traits" 
                      value={traits}
                      onChange={(e) => setTraits(e.target.value)}
                      placeholder="e.g. Nervous, witty, sharp dresser"
                      className="w-full h-12 px-4 bg-white/30 border border-outline-variant/20 rounded-lg font-body-md text-sm focus:ring-1 focus:ring-primary/20 focus:outline-none"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-secondary" htmlFor="modal-setting">Setting Type</label>
                    <select 
                      id="modal-setting" 
                      value={setting}
                      onChange={(e) => setSetting(e.target.value)}
                      className="w-full h-12 px-4 bg-white/30 border border-outline-variant/20 rounded-lg font-body-md text-sm focus:ring-1 focus:ring-primary/20 focus:outline-none text-on-surface"
                    >
                      <option value="Interior">Interior (INT.)</option>
                      <option value="Exterior">Exterior (EXT.)</option>
                      <option value="Int/Ext">Combined (INT./EXT.)</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-secondary" htmlFor="modal-time">Standard Time of Day</label>
                    <select 
                      id="modal-time" 
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="w-full h-12 px-4 bg-white/30 border border-outline-variant/20 rounded-lg font-body-md text-sm focus:ring-1 focus:ring-primary/20 focus:outline-none text-on-surface"
                    >
                      <option value="DAY">DAY</option>
                      <option value="NIGHT">NIGHT</option>
                      <option value="DAWN">DAWN</option>
                      <option value="DUSK">DUSK</option>
                      <option value="ANYTIME">ANYTIME/VARIOUS</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-secondary" htmlFor="modal-notes">Visual Notes</label>
                    <textarea 
                      id="modal-notes" 
                      rows={3} 
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Describe layout, color grading, lighting, ambient sound details..."
                      className="w-full p-4 bg-white/30 border border-outline-variant/20 rounded-lg font-body-md text-sm focus:ring-1 focus:ring-primary/20 focus:outline-none"
                    />
                  </div>
                </>
              )}

              <footer className="pt-4 border-t border-outline-variant/10 flex justify-between gap-2">
                <div>
                  {editingId && (
                    <button 
                      type="button" 
                      onClick={handleDelete}
                      className="h-10 px-4 bg-error/10 text-error rounded-lg text-xs font-bold hover:bg-error/20 active:scale-95 transition-all"
                    >
                      Delete Profile
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <button 
                    type="button" 
                    onClick={() => setIsOpen(false)}
                    className="h-10 px-4 bg-secondary/10 text-secondary rounded-lg text-xs font-bold hover:bg-secondary/20 active:scale-95 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="h-10 px-4 bg-primary text-white rounded-lg text-xs font-bold hover:shadow-lg active:scale-95 transition-all"
                  >
                    Save Details
                  </button>
                </div>
              </footer>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
