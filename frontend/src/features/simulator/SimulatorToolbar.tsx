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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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
        e.shiftKey ? redo() : undo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
        redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [cycleRotation, deleteSelected, undo, redo, setCandidateProduct, setActiveTool]);

  return (
    <div className="flex flex-col items-center gap-2 pointer-events-none select-none">
      {/* Main Frosted Action Toolbar */}
      <div className="flex items-center gap-1 bg-white/90 backdrop-blur-xl p-1.5 rounded-2xl border border-white/90 shadow-glass pointer-events-auto">
        <button
          onClick={undo}
          disabled={undoStack.length === 0}
          title="Undo (Ctrl+Z)"
          className="p-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-35 transition-colors"
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          onClick={redo}
          disabled={redoStack.length === 0}
          title="Redo (Ctrl+Y)"
          className="p-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-35 transition-colors"
        >
          <Redo2 className="w-4 h-4" />
        </button>

        <div className="h-4 w-[1px] bg-slate-200 mx-0.5" />

        <button
          onClick={cycleRotation}
          title="Rotate 90° (Key: R)"
          className="flex items-center gap-1 px-2 py-1 rounded-xl bg-slate-100 text-slate-700 hover:text-slate-900 hover:bg-slate-200/80 text-xs font-mono font-bold transition-colors"
        >
          <RotateCw className="w-3.5 h-3.5 text-blue-600" />
          <span>{rotation}</span>
        </button>

        <button
          onClick={() => duplicateSelected(truck)}
          disabled={selectedItemIds.length === 0}
          title="Duplicate selected item(s)"
          className="p-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-35 transition-colors"
        >
          <Copy className="w-4 h-4" />
        </button>

        <button
          onClick={deleteSelected}
          disabled={selectedItemIds.length === 0}
          title="Delete selected item(s) (Key: Delete)"
          className="p-1.5 rounded-xl text-slate-600 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-35 transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>

        <button
          onClick={() => clearAll()}
          title="Reset / Kosongkan Muatan (0)"
          className="flex items-center gap-1 px-2 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-xs font-bold transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset (0)</span>
        </button>

        <div className="h-4 w-[1px] bg-slate-200 mx-0.5" />

        <div className="flex items-center gap-1 text-[10px] text-slate-500 px-1">
          <Grid className="w-3.5 h-3.5 text-slate-400" />
          {[10, 50, 100].map((gridVal) => (
            <button
              key={gridVal}
              onClick={() => setSnappingGridMm(gridVal)}
              className={`px-1.5 py-0.5 rounded-lg font-mono font-bold transition-colors ${
                snappingGridMm === gridVal
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              {gridVal}
            </button>
          ))}
        </div>
      </div>

      {/* Placement Mode Floating Pill */}
      {activeTool === 'place' && candidateProduct && (
        <div className="flex items-center gap-2 bg-white/95 backdrop-blur-xl px-3.5 py-2 rounded-2xl border border-blue-300 shadow-glass pointer-events-auto">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-600" />
          </span>
          <span className="text-xs font-bold text-slate-900">Placing: {candidateProduct.name}</span>

          <div className="h-4 w-[1px] bg-slate-200 mx-1" />

          {placementGhost ? (
            placementGhost.validation.is_valid ? (
              <div className="flex items-center gap-1 text-emerald-600 text-xs font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Click truck bed to place</span>
              </div>
            ) : (
              <div className="flex items-center gap-1 text-rose-600 text-xs font-semibold">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate max-w-xs">{placementGhost.validation.reason}</span>
              </div>
            )
          ) : (
            <span className="text-xs text-slate-500">Hover over truck bed</span>
          )}

          <button
            onClick={() => {
              setCandidateProduct(null);
              setActiveTool('select');
            }}
            className="text-[10px] uppercase font-bold text-slate-600 hover:text-slate-900 ml-1 bg-slate-100 px-2 py-0.5 rounded-lg"
          >
            Cancel [ESC]
          </button>
        </div>
      )}
    </div>
  );
};
