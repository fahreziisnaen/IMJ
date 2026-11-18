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
            {/* Main Product Mesh */}
            <mesh geometry={geom} castShadow receiveShadow>
              <meshStandardMaterial
                color={item.product_snapshot.display_color || '#3b82f6'}
                roughness={isPreviewActive ? 0.2 : 0.4}
                metalness={isPreviewActive ? 0.8 : 0.65}
                emissive={isPreviewActive ? '#1e3a8a' : '#000000'}
                emissiveIntensity={isPreviewActive ? 0.35 : 0.0}
              />
            </mesh>

            {/* Selection Outline Box */}
            {isSelected && (
              <lineSegments position={[0, 0, 0]}>
                <edgesGeometry args={[new THREE.BoxGeometry(
                  item.product_snapshot.length_mm / 1000,
                  0.08,
                  0.08
                )]} />
                <lineBasicMaterial color="#38bdf8" linewidth={2} />
              </lineSegments>
            )}
          </group>
        );
      })}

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
