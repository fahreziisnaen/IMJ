import React, { useRef } from 'react';
import { useThree, ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { Truck, LoadingItem, RotationCode } from '../../types';
import { usePlacementStore } from '../../stores/placementStore';
import { getOrCreateSteelGeometry } from '../geometry/steelGeometryFactory';
import { computeItemBounds, validatePlacement } from '../collision/collisionEngine';

interface PlacementInteractionLayerProps {
  truck: Truck;
}

// Convert rotation code to Three.js Euler rotation angle around vertical Y axis
function getRotationY(code: RotationCode): number {
  switch (code) {
    case 'R90':
      return -Math.PI / 2;
    case 'R180':
      return Math.PI;
    case 'R270':
      return Math.PI / 2;
    case 'R0':
    default:
      return 0;
  }
}

export const PlacementInteractionLayer: React.FC<PlacementInteractionLayerProps> = ({ truck }) => {
  const {
    placedItems,
    previewItems,
    selectedItemIds,
    activeTool,
    candidateProduct,
    placementGhost,
    snappingGridMm,
    rotation,
    selectItem,
    clearSelection,
    setGhost,
    placeCandidate,
  } = usePlacementStore();

  const isPreviewActive = !!previewItems;
  const itemsToRender = previewItems || placedItems;

  const lengthM = truck.bed_length_mm / 1000;
  const widthM = truck.bed_width_mm / 1000;
  const heightM = truck.usable_loading_height_mm / 1000;

  // Handle raycast pointer move over truck bed
  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (activeTool !== 'place' || !candidateProduct) return;
    e.stopPropagation();

    // Raycast intersection point in Three.js world space
    const pt = e.point;

    // Convert from Three.js world space (centered at 0,0,0) to truck-local mm
    // World X -> Truck Length (X)
    // World Z -> Truck Width (Y)
    // World Y -> Truck Height (Z)
    const rawXMm = (pt.x + lengthM / 2) * 1000;
    const rawYMm = (pt.z + widthM / 2) * 1000;
    let rawZMm = Math.max(0, pt.y * 1000);

    // Apply grid snapping
    const snappedX = Math.round(rawXMm / snappingGridMm) * snappingGridMm;
    const snappedY = Math.round(rawYMm / snappingGridMm) * snappingGridMm;
    const snappedZ = Math.round(rawZMm / 10) * 10; // 10mm vertical snap

    const candidatePos: [number, number, number] = [snappedX, snappedY, snappedZ];
    const bounds = computeItemBounds(candidatePos, candidateProduct, rotation);
    const validation = validatePlacement(bounds, candidateProduct, placedItems, truck);

    setGhost({
      product: candidateProduct,
      position_mm: candidatePos,
      rotation,
      validation,
    });
  };

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (activeTool === 'place' && placementGhost) {
      e.stopPropagation();
      placeCandidate(truck);
    } else if (activeTool === 'select' && e.target === e.currentTarget) {
      clearSelection();
    }
  };

  return (
    <group>
      {/* 1. Invisible Raycasting Deck Plane for Pointer Intersection */}
      <mesh
        position={[0, 0.01, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        visible={false}
      >
        <planeGeometry args={[lengthM * 1.5, widthM * 1.5]} />
        <meshBasicMaterial />
      </mesh>

      {/* 2. Render Placed Steel Items (or Optimization Preview Items) */}
      {itemsToRender.map((item) => {
        const isSelected = selectedItemIds.includes(item.id);
        const geom = getOrCreateSteelGeometry(item.product_snapshot);
        const rotY = getRotationY(item.rotation_code);

        // Position in Three.js world coordinates
        const posX = item.position_x_mm / 1000 - lengthM / 2;
        const posZ = item.position_y_mm / 1000 - widthM / 2;
        const posY = item.position_z_mm / 1000;

        const itemL = item.product_snapshot.length_mm / 1000;
        const itemW = (Number(item.product_snapshot.profile_parameters?.width_mm) || 50) / 1000;
        const itemH = (Number(item.product_snapshot.profile_parameters?.height_mm) || Number(item.product_snapshot.profile_parameters?.depth_mm) || 50) / 1000;

        // Realistic Gunmetal Structural Steel Metallic Finish (Matching Reference)
        const isHollow = item.product_snapshot.profile_type === 'RHS' || item.product_snapshot.profile_type === 'SHS';
        const isBeam = item.product_snapshot.profile_type === 'WF' || item.product_snapshot.profile_type === 'I_BEAM';
        const steelColor = isHollow 
          ? '#233044' 
          : isBeam 
          ? '#283b52' 
          : item.product_snapshot.display_color || '#334155';

        return (
          <group
            key={item.id}
            position={[posX, posY, posZ]}
            rotation={[0, rotY, 0]}
            onClick={(e) => {
              if (isPreviewActive) return;
              e.stopPropagation();
              selectItem(item.id, e.shiftKey);
            }}
          >
            {/* Main Product Mesh with Authentic Metallic PBR Shading */}
            <mesh geometry={geom} castShadow receiveShadow>
              <meshStandardMaterial
                color={steelColor}
                roughness={0.25}
                metalness={0.85}
                emissive={isPreviewActive ? '#1e3a8a' : '#000000'}
                emissiveIntensity={isPreviewActive ? 0.35 : 0.0}
              />
            </mesh>

            {/* Glowing Holographic CAD Blueprint Selection Volume (Matching Reference) */}
            {isSelected && (
              <group position={[itemL / 2, itemH / 2, itemW / 2]}>
                {/* Translucent Glowing Blue Fill */}
                <mesh>
                  <boxGeometry args={[itemL + 0.015, itemH + 0.015, itemW + 0.015]} />
                  <meshStandardMaterial
                    color="#00e5ff"
                    emissive="#00e5ff"
                    emissiveIntensity={0.7}
                    transparent
                    opacity={0.32}
                    roughness={0.1}
                  />
                </mesh>
                {/* High-Tech Glowing Wireframe Edges */}
                <lineSegments>
                  <edgesGeometry args={[new THREE.BoxGeometry(itemL + 0.015, itemH + 0.015, itemW + 0.015)]} />
                  <lineBasicMaterial color="#00e5ff" linewidth={2.5} />
                </lineSegments>
              </group>
            )}
          </group>
        );
      })}

      {/* Industrial Yellow Strapping Bands (Sabuk Pengikat Bundel Baja - Matching Reference) */}
      {itemsToRender.length > 0 && (
        <group>
          {[1.8, 3.6, 5.4, 8.2, 10.2].map((xStrap, idx) => {
            if (xStrap >= lengthM - 0.5) return null;
            // Find items near this longitudinal position to calculate strap height
            const itemsAtX = itemsToRender.filter((it) => {
              const xStart = it.position_x_mm / 1000;
              const xEnd = xStart + it.product_snapshot.length_mm / 1000;
              return xStrap >= xStart && xStrap <= xEnd;
            });
            if (itemsAtX.length === 0) return null;

            const maxZMm = Math.max(...itemsAtX.map((it) => {
              const h = Number(it.product_snapshot.profile_parameters?.height_mm) || Number(it.product_snapshot.profile_parameters?.depth_mm) || 50;
              return it.position_z_mm + h;
            }));
            const strapHeightM = maxZMm / 1000;
            if (strapHeightM <= 0.05) return null;

            const strapX = xStrap - lengthM / 2;

            return (
              <group key={`strap-${idx}`} position={[strapX, 0, 0]}>
                {/* Horizontal Top Strap Band */}
                <mesh position={[0, strapHeightM + 0.005, 0]} castShadow>
                  <boxGeometry args={[0.045, 0.008, widthM - 0.06]} />
                  <meshStandardMaterial color="#eab308" roughness={0.35} metalness={0.4} />
                </mesh>
                {/* Left Vertical Strap */}
                <mesh position={[0, strapHeightM / 2, -widthM / 2 + 0.03]} castShadow>
                  <boxGeometry args={[0.045, strapHeightM, 0.008]} />
                  <meshStandardMaterial color="#eab308" roughness={0.35} metalness={0.4} />
                </mesh>
                {/* Right Vertical Strap */}
                <mesh position={[0, strapHeightM / 2, widthM / 2 - 0.03]} castShadow>
                  <boxGeometry args={[0.045, strapHeightM, 0.008]} />
                  <meshStandardMaterial color="#eab308" roughness={0.35} metalness={0.4} />
                </mesh>
                {/* Chrome Tension Ratchet Buckle */}
                <mesh position={[0, strapHeightM + 0.02, -widthM * 0.25]} castShadow>
                  <boxGeometry args={[0.08, 0.03, 0.08]} />
                  <meshStandardMaterial color="#e2e8f0" roughness={0.2} metalness={0.9} />
                </mesh>
              </group>
            );
          })}
        </group>
      )}

      {/* 3. Render Placement Ghost Preview */}
      {placementGhost && (
        <group
          position={[
            placementGhost.position_mm[0] / 1000 - lengthM / 2,
            placementGhost.position_mm[2] / 1000,
            placementGhost.position_mm[1] / 1000 - widthM / 2,
          ]}
          rotation={[0, getRotationY(placementGhost.rotation), 0]}
        >
          {/* Ghost Mesh */}
          <mesh
            geometry={getOrCreateSteelGeometry(placementGhost.product)}
          >
            <meshStandardMaterial
              color={placementGhost.validation.is_valid ? '#10b981' : '#ef4444'}
              transparent
              opacity={0.65}
              roughness={0.3}
              metalness={0.2}
            />
          </mesh>

          {/* Ghost Outline Wireframe */}
          <lineSegments>
            <edgesGeometry args={[new THREE.BoxGeometry(
              placementGhost.product.length_mm / 1000,
              0.08,
              0.08
            )]} />
            <lineBasicMaterial
              color={placementGhost.validation.is_valid ? '#34d399' : '#f87171'}
              linewidth={2}
            />
          </lineSegments>
        </group>
      )}
    </group>
  );
};
