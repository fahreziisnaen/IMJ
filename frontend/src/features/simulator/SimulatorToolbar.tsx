import React, { useEffect } from 'react';
import { 
  Undo2, 
  Redo2, 
  RotateCw, 
  Copy,
  RotateCcw, 
  Trash2, 
  Grid, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  MousePointer,
  PlusCircle
} from 'lucide-react';
import { usePlacementStore } from '../../stores/placementStore';
import { Truck } from '../../types';

interface SimulatorToolbarProps {
  truck: Truck;
}

export const SimulatorToolbar: React.FC<SimulatorToolbarProps> = ({ truck }) => {
  const {
    undoStack,
    redoStack,
    selectedItemIds,
    activeTool,
    candidateProduct,
    placementGhost,
    snappingGridMm,
    rotation,
    undo,
    redo,
    cycleRotation,
    duplicateSelected,
    deleteSelected,
    clearAll,
    setSnappingGridMm,
    setActiveTool,
    setCandidateProduct,
  } = usePlacementStore();

  // Keyboard shortcut listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't capture when typing in inputs/modals
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        cycleRotation();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelected();
      } else if (e.key === 'Escape') {
        setCandidateProduct(null);
        setActiveTool('select');
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cycleRotation, deleteSelected, undo, redo, setCandidateProduct, setActiveTool]);

  return (
    <div className="absolute top-14 left-4 z-10 flex flex-col gap-2 pointer-events-none select-none">
      {/* 1. Main Action Toolbar */}
      <div className="flex items-center gap-1 bg-[#0f172a]/90 backdrop-blur-md p-1.5 rounded-lg border border-slate-800 shadow-xl pointer-events-auto">
        {/* Undo / Redo */}
        <button
          onClick={undo}
          disabled={undoStack.length === 0}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          onClick={redo}
          disabled={redoStack.length === 0}
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="h-5 w-[1px] bg-slate-800 mx-1"></div>

        {/* Rotate 90 deg */}
        <button
          onClick={cycleRotation}
          title="Rotate 90° (Key: R)"
          className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 text-slate-200 hover:text-white hover:bg-slate-700 text-xs font-mono font-semibold transition-colors"
        >
          <RotateCw className="w-3.5 h-3.5 text-cyan-400" />
          <span>{rotation}</span>
        </button>

        {/* Duplicate Selected */}
        <button
          onClick={() => duplicateSelected(truck)}
          disabled={selectedItemIds.length === 0}
          title="Duplicate selected item(s)"
          className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
        >
          <Copy className="w-4 h-4" />
        </button>

        {/* Delete Selected */}
        <button
          onClick={deleteSelected}
          disabled={selectedItemIds.length === 0}
          title="Delete selected item(s) (Key: Delete)"
          className="p-1.5 rounded text-slate-300 hover:text-rose-400 hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        {/* Reset All Placed Items to 0 */}
        <button
          onClick={() => {
            const count = usePlacementStore.getState().placedItems.length;
            if (count === 0) return;
            if (window.confirm(`Kosongkan bak truk? Seluruh ${count} batang muatan akan dihapus kembali ke 0.`)) {
              clearAll();
            }
          }}
          title="Reset / Kosongkan Seluruh Muatan Bak Truk (Kembali ke 0)"
          className="flex items-center gap-1 px-2 py-1 rounded bg-rose-950/40 hover:bg-rose-900/60 border border-rose-800/50 text-rose-300 text-xs font-semibold transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-rose-400" />
          <span>Reset (0)</span>
        </button>

        <div className="h-5 w-[1px] bg-slate-800 mx-1"></div>

        {/* Snapping Grid Selector */}
        <div className="flex items-center gap-1 text-[11px] text-slate-400 px-1">
          <Grid className="w-3.5 h-3.5 text-slate-500" />
          <span>Snap:</span>
          {[10, 50, 100].map((gridVal) => (
            <button
              key={gridVal}
              onClick={() => setSnappingGridMm(gridVal)}
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold transition-colors ${
                snappingGridMm === gridVal
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-800/80 text-slate-400 hover:text-white'
              }`}
            >
              {gridVal}mm
            </button>
          ))}
        </div>
      </div>

      {/* 2. Active Placement Mode Indicator & Validation Badge */}
      {activeTool === 'place' && candidateProduct && (
        <div className="flex items-center gap-2 bg-[#0b1220]/95 backdrop-blur-md px-3 py-2 rounded-lg border border-cyan-500/50 shadow-xl pointer-events-auto">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-cyan-500"></span>
            </span>
            <span className="text-xs font-bold text-white">Placing: {candidateProduct.name}</span>
          </div>

          <div className="h-4 w-[1px] bg-slate-800 mx-1"></div>

          {placementGhost ? (
            placementGhost.validation.is_valid ? (
              <div className="flex items-center gap-1 text-emerald-400 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Ready to place (Click bed)</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-rose-400 text-xs font-semibold">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate max-w-xs">{placementGhost.validation.reason}</span>
              </div>
            )
          ) : (
            <span className="text-xs text-slate-400">Hover over truck bed</span>
          )}

          <button
            onClick={() => {
              setCandidateProduct(null);
              setActiveTool('select');
            }}
            className="text-[10px] uppercase font-bold text-slate-400 hover:text-white ml-2 bg-slate-800 px-2 py-0.5 rounded"
          >
            Cancel [ESC]
          </button>
        </div>
      )}
    </div>
  );
};
