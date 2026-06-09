import React, { useState, useRef, useEffect } from 'react';

interface CardNode {
  id: string;
  type: string;
  title: string;
  content: string;
  x: number;
  y: number;
  image?: string;
  color?: string;
}

export const Flowboard: React.FC = () => {
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [nodes, setNodes] = useState<CardNode[]>([
    {
      id: 'n1',
      type: 'CORE THEME',
      title: 'The Weightless City',
      content: 'A utopian civilization living in pressurized glass spheres high above the toxic clouds of Earth Prime.',
      x: 1000,
      y: 1000,
      color: 'bg-primary'
    },
    {
      id: 'n2',
      type: 'SCENE OUTLINE',
      title: 'Infrastructure',
      content: 'Oxygen harvesting through synthetic vertical forests. Bio-luminescent moss for street lighting.',
      x: 1350,
      y: 1200,
      image: 'https://lh3.googleusercontent.com/aida-public/AB6AXuAvheuWjor7YHmr5EihZk4L917G7N_lZo357n5dVJcO8hjDnDPOLp9F4ejnwLZgMO_nyujV-PF2zeMyBmeP8qb6rXpJbHwqdYh90OgdtHnkJfnKBJq0YeOEe4EGUnOTOm-2oJy2Nwta6coFGuMXTGX6XVDiPZSlZ6MgA9q_AeCbS5QNWfCQrp4umeqDC2hNRybwzNwSzXOX5ZltvekH3LmFmMt6WTdQsCy50pzzqraGflq7dq1jxCD6ToMsH8R9TLyNKIJHauuHgk0J'
    },
    {
      id: 'n3',
      type: 'CHARACTER PROFILE',
      title: 'Elara',
      content: '"She could feel the hum of the city in her very marrow."',
      x: 700,
      y: 1150
    },
    {
      id: 'n4',
      type: 'CONFLICT ARC',
      title: 'Conflict Arc',
      content: 'Pressure failure in Sector 7 leads to the discovery of the \'Cloud-Dwellers\' beneath.',
      x: 1550,
      y: 1050,
      color: 'bg-error'
    }
  ]);

  const [activeDragNode, setActiveDragNode] = useState<string | null>(null);
  const [nodeDragStart, setNodeDragStart] = useState({ x: 0, y: 0 });

  const containerRef = useRef<HTMLDivElement>(null);

  // Center the canvas on load
  useEffect(() => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setPan({
        x: rect.width / 2 - 1000,
        y: rect.height / 2 - 1000
      });
    }
  }, []);

  const handleMouseDown = (e: React.MouseEvent) => {
    // If clicking a card, don't drag canvas
    if ((e.target as HTMLElement).closest('.flowboard-card')) return;
    
    setIsDraggingCanvas(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDraggingCanvas) {
      setPan({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      });
    } else if (activeDragNode) {
      const dx = (e.clientX - nodeDragStart.x) / scale;
      const dy = (e.clientY - nodeDragStart.y) / scale;
      
      setNodes(prev => prev.map(n => {
        if (n.id === activeDragNode) {
          return { ...n, x: n.x + dx, y: n.y + dy };
        }
        return n;
      }));
      setNodeDragStart({ x: e.clientX, y: e.clientY });
    }
  };

  const handleMouseUp = () => {
    setIsDraggingCanvas(false);
    setActiveDragNode(null);
  };

  const handleNodeDragStart = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setActiveDragNode(id);
    setNodeDragStart({ x: e.clientX, y: e.clientY });
  };

  const zoomIn = () => setScale(s => Math.min(s + 0.1, 2));
  const zoomOut = () => setScale(s => Math.max(s - 0.1, 0.4));
  const resetZoom = () => {
    setScale(1);
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setPan({
        x: rect.width / 2 - 1000,
        y: rect.height / 2 - 1000
      });
    }
  };

  // SVG Path generation between nodes (simple curved connectors)
  // Let's connect: n1 (Center) -> n2 (Infrastructure), n1 -> n3 (Elara), n2 -> n4 (Conflict)
  const getConnectionPath = (fromId: string, toId: string) => {
    const fromNode = nodes.find(n => n.id === fromId);
    const toNode = nodes.find(n => n.id === toId);
    if (!fromNode || !toNode) return '';
    
    // Core sizes of cards: w=256, h=160 approx.
    const startX = fromNode.x + 128;
    const startY = fromNode.y + 80;
    const endX = toNode.x + 128;
    const endY = toNode.y + 80;
    
    const midX = (startX + endX) / 2;
    const midY = (startY + endY) / 2;
    
    return `M ${startX} ${startY} Q ${midX} ${startY} ${midX} ${midY} T ${endX} ${endY}`;
  };

  return (
    <div 
      ref={containerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      className="relative w-full h-[calc(100vh-140px)] mt-24 rounded-2xl border border-outline-variant/30 bg-surface-container-lowest overflow-hidden cursor-grab active:cursor-grabbing select-none"
    >
      {/* Infinite Dot Grid */}
      <div className="absolute inset-0 canvas-dot-grid pointer-events-none" />

      {/* Zoomable & Pannable Content */}
      <div 
        className="absolute origin-top-left transition-transform duration-75 ease-out"
        style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`, width: '3000px', height: '3000px' }}
      >
        {/* SVG Connectors */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          <path className="connection-line" d={getConnectionPath('n1', 'n2')} />
          <path className="connection-line" d={getConnectionPath('n1', 'n3')} />
          <path className="connection-line" d={getConnectionPath('n2', 'n4')} />
        </svg>

        {/* Nodes rendering */}
        {nodes.map(node => (
          <div 
            key={node.id}
            onMouseDown={(e) => handleNodeDragStart(e, node.id)}
            style={{ left: `${node.x}px`, top: `${node.y}px` }}
            className="flowboard-card absolute w-64 p-5 glass-island bg-white/40 dark:bg-white/5 rounded-xl shadow-lg hover:shadow-xl hover:translate-y-[-2px] transition-shadow duration-300 border border-outline-variant/30 cursor-move z-10"
          >
            <div className="flex justify-between items-start mb-3">
              <span className="px-2 py-0.5 rounded bg-primary/10 text-primary font-label-sm text-[10px] tracking-wider uppercase font-semibold">
                {node.type}
              </span>
              <span className="material-symbols-outlined text-on-surface-variant/40 text-lg cursor-pointer hover:text-primary">
                more_horiz
              </span>
            </div>

            {node.image && (
              <div className="mb-3 h-32 w-full rounded-lg overflow-hidden grayscale hover:grayscale-0 transition-all duration-500">
                <img src={node.image} alt={node.title} className="w-full h-full object-cover" />
              </div>
            )}

            <h3 className="font-headline-md text-primary dark:text-primary-fixed-dim mb-1 text-base font-bold">
              {node.title}
            </h3>
            
            <p className="font-body-md text-on-surface-variant/80 text-xs leading-relaxed">
              {node.content}
            </p>

            <div className="mt-4 pt-3 border-t border-white/20 dark:border-white/5 flex gap-2">
              <span className={`w-2 h-2 rounded-full ${node.color || 'bg-primary/40'}`} />
              <span className="w-2 h-2 rounded-full bg-secondary-container" />
            </div>
          </div>
        ))}
      </div>

      {/* Control Buttons */}
      <div className="absolute bottom-6 right-6 flex gap-3 z-50">
        <div className="glass-island bg-white/30 dark:bg-black/30 rounded-full p-1 flex items-center gap-1 shadow-lg border border-outline-variant/30">
          <button 
            onClick={zoomOut}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/50 dark:hover:bg-white/10 transition-colors text-primary dark:text-primary-fixed-dim active:scale-90"
          >
            <span className="material-symbols-outlined">remove</span>
          </button>
          <span className="font-label-md text-primary dark:text-primary-fixed-dim px-2 min-w-[48px] text-center font-bold">
            {Math.round(scale * 100)}%
          </span>
          <button 
            onClick={zoomIn}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/50 dark:hover:bg-white/10 transition-colors text-primary dark:text-primary-fixed-dim active:scale-90"
          >
            <span className="material-symbols-outlined">add</span>
          </button>
        </div>
        <div className="glass-island bg-white/30 dark:bg-black/30 rounded-full p-1 shadow-lg border border-outline-variant/30">
          <button 
            onClick={resetZoom}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-white/50 dark:hover:bg-white/10 transition-colors text-primary dark:text-primary-fixed-dim active:scale-90"
            title="Recenter Canvas"
          >
            <span className="material-symbols-outlined">center_focus_strong</span>
          </button>
        </div>
      </div>
    </div>
  );
};
