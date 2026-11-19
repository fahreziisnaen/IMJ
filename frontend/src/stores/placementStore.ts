import { create } from 'zustand';
import { Product, Truck, LoadingItem, RotationCode } from '../types';
import { computeItemBounds, validatePlacement, ValidationResult } from '../engine/collision/collisionEngine';

interface PlacementGhost {
  product: Product;
  position_mm: [number, number, number];
  rotation: RotationCode;
  validation: ValidationResult;
}

interface PlacementState {
  placedItems: LoadingItem[];
  selectedItemIds: string[];
  activeTool: 'select' | 'place' | 'move';
  candidateProduct: Product | null;
  placementGhost: PlacementGhost | null;
  snappingGridMm: number;
  rotation: RotationCode;
  
  // History for Undo / Redo
  undoStack: LoadingItem[][];
  redoStack: LoadingItem[][];

  // Optimization 3D Preview State
  previewItems: LoadingItem[] | null;
  optimizationResult: any | null;
  setPreview: (items: LoadingItem[] | null, result?: any | null) => void;
  applyPreview: () => void;
  discardPreview: () => void;

  // Actions
  setCandidateProduct: (product: Product | null) => void;
  setActiveTool: (tool: 'select' | 'place' | 'move') => void;
  setSnappingGridMm: (gridMm: number) => void;
  cycleRotation: () => void;
  setGhost: (ghost: PlacementGhost | null) => void;
  
  selectItem: (id: string, multi?: boolean) => void;
  clearSelection: () => void;
  
  placeCandidate: (truck: Truck) => boolean;
  updateItemPosition: (id: string, position_mm: [number, number, number], truck: Truck) => boolean;
  rotateItem: (id: string, truck: Truck) => boolean;
  duplicateSelected: (truck: Truck) => void;
  deleteSelected: () => void;
  clearAll: () => void;
  
  undo: () => void;
  redo: () => void;
  
  loadInitialDemoItems: (products: Product[], truck: Truck) => void;
}

const NEXT_ROTATION: Record<RotationCode, RotationCode> = {
  R0: 'R90',
  R90: 'R180',
  R180: 'R270',
  R270: 'R0',
};

export const usePlacementStore = create<PlacementState>((set, get) => ({
  placedItems: [],
  selectedItemIds: [],
  activeTool: 'select',
  candidateProduct: null,
  placementGhost: null,
  snappingGridMm: 50,
  rotation: 'R0',
  undoStack: [],
  redoStack: [],
  previewItems: null,
  optimizationResult: null,

  setPreview: (items, result = null) => {
    set({ previewItems: items, optimizationResult: result });
  },

  applyPreview: () => {
    const { previewItems, placedItems, undoStack } = get();
    if (!previewItems) return;

    set({
      undoStack: [...undoStack, placedItems],
      redoStack: [],
      placedItems: previewItems,
      previewItems: null,
      optimizationResult: null,
      selectedItemIds: [],
    });
  },

  discardPreview: () => {
    set({ previewItems: null, optimizationResult: null });
  },

  setCandidateProduct: (product) => {
    set({
      candidateProduct: product,
      activeTool: product ? 'place' : 'select',
      placementGhost: null,
    });
  },

  setActiveTool: (tool) => {
    set({
      activeTool: tool,
      placementGhost: tool === 'place' ? get().placementGhost : null,
    });
  },

  setSnappingGridMm: (gridMm) => {
    set({ snappingGridMm: gridMm });
  },

  cycleRotation: () => {
    const next = NEXT_ROTATION[get().rotation];
    set({ rotation: next });
    
    // Also update ghost if active
    const ghost = get().placementGhost;
    if (ghost) {
      set({
        placementGhost: {
          ...ghost,
          rotation: next,
        },
      });
    }
  },

  setGhost: (ghost) => {
    set({ placementGhost: ghost });
  },

  selectItem: (id, multi = false) => {
    if (multi) {
      const current = get().selectedItemIds;
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      set({ selectedItemIds: next });
    } else {
      set({ selectedItemIds: [id] });
    }
  },

  clearSelection: () => {
    set({ selectedItemIds: [] });
  },

  placeCandidate: (truck) => {
    const { placementGhost, placedItems, undoStack } = get();
    if (!placementGhost || !placementGhost.validation.is_valid) {
      return false;
    }

    const newItem: LoadingItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      session_id: 'session-local',
      product_id: placementGhost.product.id,
      product_snapshot: placementGhost.product,
      quantity: 1,
      position_x_mm: placementGhost.position_mm[0],
      position_y_mm: placementGhost.position_mm[1],
      position_z_mm: placementGhost.position_mm[2],
      rotation_code: placementGhost.rotation,
      validation: {
        is_valid: true,
        collision: false,
        out_of_bounds: false,
      },
    };

    // Save history for Undo
    const nextUndoStack = [...undoStack, placedItems];

    set({
      placedItems: [...placedItems, newItem],
      undoStack: nextUndoStack,
      redoStack: [], // Clear redo stack on new action
      selectedItemIds: [newItem.id],
    });

    return true;
  },

  updateItemPosition: (id, position_mm, truck) => {
    const { placedItems, undoStack } = get();
    const item = placedItems.find((it) => it.id === id);
    if (!item) return false;

    const bounds = computeItemBounds(position_mm, item.product_snapshot, item.rotation_code);
    const validation = validatePlacement(bounds, item.product_snapshot, placedItems, truck, id);

    if (!validation.is_valid) return false;

    const nextItems = placedItems.map((it) =>
      it.id === id
        ? {
            ...it,
            position_x_mm: position_mm[0],
            position_y_mm: position_mm[1],
            position_z_mm: position_mm[2],
          }
        : it
    );

    set({
      undoStack: [...undoStack, placedItems],
      redoStack: [],
      placedItems: nextItems,
    });
    return true;
  },

  rotateItem: (id, truck) => {
    const { placedItems, undoStack } = get();
    const item = placedItems.find((it) => it.id === id);
    if (!item) return false;

    const nextRotation = NEXT_ROTATION[item.rotation_code];
    const bounds = computeItemBounds(
      [item.position_x_mm, item.position_y_mm, item.position_z_mm],
      item.product_snapshot,
      nextRotation
    );
    const validation = validatePlacement(bounds, item.product_snapshot, placedItems, truck, id);

    if (!validation.is_valid) return false;

    const nextItems = placedItems.map((it) =>
      it.id === id ? { ...it, rotation_code: nextRotation } : it
    );

    set({
      undoStack: [...undoStack, placedItems],
      redoStack: [],
      placedItems: nextItems,
    });
    return true;
  },

  duplicateSelected: (truck) => {
    const { placedItems, selectedItemIds, undoStack } = get();
    if (selectedItemIds.length === 0) return;

    const newPlaced = [...placedItems];
    const newSelectedIds: string[] = [];

    for (const id of selectedItemIds) {
      const item = placedItems.find((it) => it.id === id);
      if (!item) continue;

      // Offset slightly along width or length
      const offsetPos: [number, number, number] = [
        item.position_x_mm,
        item.position_y_mm + 100,
        item.position_z_mm,
      ];
      const bounds = computeItemBounds(offsetPos, item.product_snapshot, item.rotation_code);
      const validation = validatePlacement(bounds, item.product_snapshot, newPlaced, truck);

      if (validation.is_valid) {
        const copyItem: LoadingItem = {
          ...item,
          id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
          position_x_mm: offsetPos[0],
          position_y_mm: offsetPos[1],
          position_z_mm: offsetPos[2],
        };
        newPlaced.push(copyItem);
        newSelectedIds.push(copyItem.id);
      }
    }

    if (newPlaced.length > placedItems.length) {
      set({
        undoStack: [...undoStack, placedItems],
        redoStack: [],
        placedItems: newPlaced,
        selectedItemIds: newSelectedIds,
      });
    }
  },

  deleteSelected: () => {
    const { placedItems, selectedItemIds, undoStack } = get();
    if (selectedItemIds.length === 0) return;

    const nextItems = placedItems.filter((item) => !selectedItemIds.includes(item.id));
    set({
      undoStack: [...undoStack, placedItems],
      redoStack: [],
      placedItems: nextItems,
      selectedItemIds: [],
    });
  },

  clearAll: () => {
    const { placedItems, previewItems, undoStack } = get();
    const currentItems = previewItems || placedItems;
    if (currentItems.length === 0) return;

    set({
      undoStack: currentItems.length > 0 ? [...undoStack, currentItems] : undoStack,
      redoStack: [],
      placedItems: [],
      previewItems: null,
      optimizationResult: null,
      selectedItemIds: [],
      candidateProduct: null,
      placementGhost: null,
    });
  },

  undo: () => {
    const { undoStack, placedItems, redoStack } = get();
    if (undoStack.length === 0) return;

    const previousState = undoStack[undoStack.length - 1];
    const nextUndoStack = undoStack.slice(0, -1);

    set({
      undoStack: nextUndoStack,
      redoStack: [...redoStack, placedItems],
      placedItems: previousState,
      selectedItemIds: [],
    });
  },

  redo: () => {
    const { redoStack, placedItems, undoStack } = get();
    if (redoStack.length === 0) return;

    const nextState = redoStack[redoStack.length - 1];
    const nextRedoStack = redoStack.slice(0, -1);

    set({
      undoStack: [...undoStack, placedItems],
      redoStack: nextRedoStack,
      placedItems: nextState,
      selectedItemIds: [],
    });
  },

  loadInitialDemoItems: (products, truck) => {
    // Generate authoritative initial load from database products matching the visual reference
    const rhs50 = products.find((p) => p.sku === 'RHS-505023');
    const wf150 = products.find((p) => p.sku === 'WF-1507557');
    const angle40 = products.find((p) => p.sku === 'ANG-40404');

    if (!rhs50 || !wf150) return;

    const items: LoadingItem[] = [];

    // Layer 1: WF 150 beams along bed floor (col spacing 150mm)
    for (let i = 0; i < 14; i++) {
      items.push({
        id: `demo-wf-${i}`,
        session_id: 'session-demo',
        product_id: wf150.id,
        product_snapshot: wf150,
        quantity: 1,
        position_x_mm: 0,
        position_y_mm: 150 + i * 150,
        position_z_mm: 0,
        rotation_code: 'R0',
        validation: { is_valid: true, collision: false, out_of_bounds: false },
      });
    }

    // Layer 2: RHS 50 tubes pack (2 rows x 12 cols stacked above WF beams)
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 12; col++) {
        items.push({
          id: `demo-rhs-${row}-${col}`,
          session_id: 'session-demo',
          product_id: rhs50.id,
          product_snapshot: rhs50,
          quantity: 1,
          position_x_mm: 200,
          position_y_mm: 200 + col * 60,
          position_z_mm: 150 + row * 55,
          rotation_code: 'R0',
          validation: { is_valid: true, collision: false, out_of_bounds: false },
        });
      }
    }

    // Layer 3: Angle 40 pieces stacked above RHS tubes
    if (angle40) {
      for (let col = 0; col < 10; col++) {
        items.push({
          id: `demo-ang-${col}`,
          session_id: 'session-demo',
          product_id: angle40.id,
          product_snapshot: angle40,
          quantity: 1,
          position_x_mm: 250,
          position_y_mm: 250 + col * 60,
          position_z_mm: 260,
          rotation_code: 'R0',
          validation: { is_valid: true, collision: false, out_of_bounds: false },
        });
      }
    }

    set({
      placedItems: items,
      undoStack: [],
      redoStack: [],
    });
  },
}));
