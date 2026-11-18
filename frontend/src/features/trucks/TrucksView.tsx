import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Truck as TruckIcon, Plus, Edit2, Trash2, CheckCircle2, Box, ArrowRight } from 'lucide-react';
import { getTrucks, createTruck, updateTruck, deleteTruck } from '../../services/api';
import { Truck } from '../../types';
import { TruckModal } from './TruckModal';

interface TrucksViewProps {
  activeTruckId: string;
  onSelectActiveTruck: (truck: Truck) => void;
  onNavigateToSimulator: () => void;
}

export const TrucksView: React.FC<TrucksViewProps> = ({
  activeTruckId,
  onSelectActiveTruck,
  onNavigateToSimulator,
}) => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [truckToEdit, setTruckToEdit] = useState<Truck | null>(null);

  const { data: trucks = [], isLoading } = useQuery({
    queryKey: ['trucks'],
    queryFn: () => getTrucks(),
  });

  const createMutation = useMutation({
    mutationFn: (data: Partial<Truck>) => createTruck(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trucks'] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Truck> }) => updateTruck(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trucks'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTruck(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['trucks'] });
    },
  });

  const handleSaveTruck = async (truckData: Partial<Truck>) => {
    if (truckToEdit) {
      await updateMutation.mutateAsync({ id: truckToEdit.id, data: truckData });
    } else {
      await createMutation.mutateAsync(truckData);
    }
  };

  const handleDeleteTruck = async (truck: Truck) => {
    if (confirm(`Are you sure you want to delete ${truck.name} (${truck.code})?`)) {
      await deleteMutation.mutateAsync(truck.id);
    }
  };

  return (
    <div className="flex-1 bg-imj-bg flex flex-col min-h-0 overflow-hidden select-none p-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-imj-border">
        <div>
          <div className="flex items-center gap-2">
            <TruckIcon className="w-6 h-6 text-amber-400" />
            <h1 className="text-xl font-bold text-white tracking-wide">Custom Truck Master Management</h1>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Configure custom flatbeds, box trucks, bed envelopes, payloads, tare weights, and axle ratings.
          </p>
        </div>

        <button
          onClick={() => {
            setTruckToEdit(null);
            setIsModalOpen(true);
          }}
          className="bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs px-4 py-2.5 rounded-lg flex items-center gap-2 shadow-sm transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Truck</span>
        </button>
      </div>

      {/* Truck Grid */}
      <div className="flex-1 overflow-y-auto py-6">
        {isLoading ? (
          <div className="text-center py-12 text-slate-500 text-xs">Loading truck fleet...</div>
        ) : trucks.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs">No truck configurations found.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {trucks.map((truck) => {
              const isSelected = activeTruckId === truck.id;
              return (
                <div
                  key={truck.id}
                  className={`bg-[#111827] rounded-xl p-5 border flex flex-col justify-between transition-all ${
                    isSelected
                      ? 'border-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.3)] bg-gradient-to-b from-[#111827] to-[#12223a]'
                      : 'border-slate-800 hover:border-slate-700 hover:bg-[#141e33]'
                  }`}
                >
                  <div>
                    {/* Top Status & Code */}
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[11px] font-mono font-bold text-cyan-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                        {truck.code}
                      </span>
                      {isSelected ? (
                        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/50 text-emerald-400 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Active in Simulator</span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500">Standby</span>
                      )}
                    </div>

                    {/* Truck Title */}
                    <h3 className="text-sm font-bold text-white mb-2">{truck.name}</h3>

                    {/* Bed Envelope Metrics */}
                    <div className="bg-[#0b1220] rounded-lg p-3 border border-slate-800/80 mb-3 space-y-2 text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                          Usable Bed Dimensions
                        </span>
                        <span className="text-cyan-300 font-mono font-bold text-sm">
                          {truck.bed_length_mm.toLocaleString()} × {truck.bed_width_mm.toLocaleString()} ×{' '}
                          {truck.usable_loading_height_mm.toLocaleString()} mm
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-[11px]">
                        <div>
                          <span className="text-slate-400 block">Max Payload:</span>
                          <span className="font-mono font-bold text-emerald-400">
                            {truck.max_payload_kg.toLocaleString()} kg
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Tare Weight:</span>
                          <span className="font-mono text-slate-200">
                            {truck.tare_weight_kg.toLocaleString()} kg
                          </span>
                        </div>
                      </div>

                      {truck.sidewall_height_mm && (
                        <div className="text-[10px] text-slate-400 pt-1">
                          Sidewalls: <span className="text-slate-200 font-mono">{truck.sidewall_height_mm} mm</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => {
                          setTruckToEdit(truck);
                          setIsModalOpen(true);
                        }}
                        className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                        title="Edit truck"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteTruck(truck)}
                        className="p-1.5 rounded hover:bg-rose-950/50 text-slate-400 hover:text-rose-400 transition-colors"
                        title="Delete truck"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {isSelected ? (
                      <button
                        onClick={onNavigateToSimulator}
                        className="flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
                      >
                        <span>Open in 3D</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        onClick={() => onSelectActiveTruck(truck)}
                        className="px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition-colors"
                      >
                        Select for Simulator
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      <TruckModal
        isOpen={isModalOpen}
        truckToEdit={truckToEdit}
        onClose={() => {
          setIsModalOpen(false);
          setTruckToEdit(null);
        }}
        onSave={handleSaveTruck}
      />
    </div>
  );
};

