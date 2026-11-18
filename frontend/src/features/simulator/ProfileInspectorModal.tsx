import React, { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { X, Layers, Info } from 'lucide-react';
import { Product } from '../../types';
import { getOrCreateSteelGeometry } from '../../engine/geometry/steelGeometryFactory';

interface ProfileInspectorModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

const SingleProductScene: React.FC<{ product: Product }> = ({ product }) => {
  const geometry = getOrCreateSteelGeometry(product);
  const meshRef = useRef<any>(null);

  return (
    <group position={[- (product.length_mm / 1000) / 2, 0, 0]}>
      <mesh ref={meshRef} geometry={geometry} castShadow receiveShadow>
        <meshStandardMaterial
          color={product.display_color || '#3b82f6'}
          roughness={0.4}
          metalness={0.7}
        />
      </mesh>
    </group>
  );
};

export const ProfileInspectorModal: React.FC<ProfileInspectorModalProps> = ({
  product,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !product) return null;

  const params = product.profile_parameters || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 select-none">
      <div className="bg-[#111827] border border-slate-700 rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col h-[75vh]">
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-imj-border flex items-center justify-between bg-imj-panel">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="text-sm font-bold text-white">{product.name} — 3D Procedural Cross-Section</h3>
              <span className="text-[10px] text-slate-400 font-mono">
                SKU: {product.sku} | Category: {product.profile_type}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3D Canvas Viewport */}
        <div className="flex-1 relative bg-gradient-to-b from-[#0b101d] to-[#050811] overflow-hidden">
          <Canvas
            camera={{ position: [2.5, 1.2, 2.5], fov: 38 }}
            className="w-full h-full"
          >
            <ambientLight intensity={0.7} />
            <directionalLight position={[5, 10, 5]} intensity={1.5} />
            <directionalLight position={[-5, -5, -5]} intensity={0.4} />
            <pointLight position={[0, 2, 0]} color="#38bdf8" intensity={1} />

            <SingleProductScene product={product} />

            <OrbitControls autoRotate autoRotateSpeed={1.5} enableDamping />
          </Canvas>

          {/* Quick Info Box Overlay */}
          <div className="absolute bottom-3 left-3 bg-[#0f172a]/85 backdrop-blur-md p-3 rounded-lg border border-slate-800 text-xs text-slate-300 max-w-xs space-y-1">
            <div className="flex items-center gap-1.5 text-cyan-400 font-semibold mb-1">
              <Info className="w-3.5 h-3.5" />
              <span>Procedural Geometry Specs</span>
            </div>
            <div>Length: <span className="font-mono text-white">{product.length_mm.toLocaleString()} mm</span></div>
            <div>Unit Weight: <span className="font-mono text-emerald-400">{product.weight_per_piece_kg} kg/pc</span></div>
            {Object.entries(params).map(([k, v]) => (
              <div key={k} className="text-[11px] text-slate-400">
                {k.replace(/_/g, ' ')}: <span className="font-mono text-slate-200">{String(v)}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-[#0d1424] flex items-center justify-between text-xs text-slate-400">
          <span>Drag to orbit, scroll to zoom. Procedural cross-section generated from vector polygon with real openings.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

