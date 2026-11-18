# 3D Engine Specification

## 1. Responsibility boundaries
The 3D engine is responsible for visualization and user interaction. Domain calculations and validation must be implemented in testable modules, not buried inside React components.

Recommended frontend modules:
- `engine/scene/` — scene, lights, ground, environment.
- `engine/truck/` — truck bed and optional vehicle model.
- `engine/geometry/` — procedural steel cross-sections and extrusion.
- `engine/placement/` — placement state and transform operations.
- `engine/collision/` — broad-phase and narrow-phase collision.
- `engine/camera/` — camera presets and controls.
- `engine/measurement/` — dimension lines and labels.
- `engine/rendering/` — instancing, materials and performance.

## 2. Units and coordinate convention
Use millimeters as the canonical domain unit in APIs and persisted data. Convert to meters only at the rendering boundary if the chosen Three.js scene scale uses meters.

Recommended truck-local axes:
- X: truck length, from front/headboard toward rear.
- Y: truck width, left to right.
- Z: vertical, upward.

Truck loading volume local origin:
- X=0 at the inside front boundary of the usable bed.
- Y=0 at the inside left boundary.
- Z=0 at the usable bed floor.

A placement stores a well-defined anchor convention. Prefer a lower-left-front bounding-box anchor for rectangular placement envelopes. Document any profile-specific local origin separately.

Do not mix world coordinates and truck-local coordinates in persisted data. Persist truck-local positions and transform to world coordinates for rendering.

## 3. Truck geometry
The visual truck asset may be GLB/GLTF, but it is not authoritative for dimensions. Generate the usable loading volume from truck master data.

Required visible elements:
- bed floor and boundary;
- front/headboard boundary if configured;
- side rails if configured;
- rear boundary;
- optional axle/wheel visual markers;
- loading envelope outline;
- dimension annotations.

Changing truck dimensions must update the loading envelope immediately. A vehicle model may be scaled or swapped for appearance, but must not distort the measured loading envelope.

## 4. Procedural steel geometry
Generate each product from its profile parameters and length.

Required initial profiles:
- SHS: hollow square tube;
- RHS: hollow rectangular tube;
- WF/H-beam: web plus two flanges;
- I-beam: web plus two flanges;
- equal/unequal angle: L cross-section;
- channel/CNP: channel cross-section, with lip if specified;
- flat bar: rectangular solid;
- round bar: cylinder;
- square bar: square solid;
- custom profile: validated 2D polygon with optional holes, extruded along length.

Use a cross-section polygon/extrusion approach where practical. Hollow profiles require actual holes/openings, not a solid rectangle with a painted dark face. Validate thickness and dimensions (for example, thickness must be positive and physically smaller than outer dimensions). For complex profiles, use shape holes or a robust CSG/shape extrusion method and test normals.

Create reusable geometry keyed by profile type and dimension parameters. Materials/colors are presentation properties, not geometry dimensions.

## 5. Placement representation
A placed item should contain:
- placement ID;
- product snapshot reference;
- quantity represented by the placement (initially one physical piece per placement is simplest and safest);
- truck-local anchor position;
- orientation/rotation;
- derived oriented dimensions/bounds;
- layer or support grouping if used;
- validation state.

Prefer one scene object per physical piece for accurate interaction at early stages. Optimize later using instancing for repeated pieces that are not individually selected. If using bundle objects, define their internal arrangement and collision envelope explicitly.

## 6. Rotation and orientation
Support only allowed discrete orientations in the first release, normally 90-degree rotations around the vertical axis. Do not permit arbitrary rotations unless the product and loading rules explicitly allow them.

Rotation must update:
- oriented bounding box;
- profile orientation;
- placement envelope;
- collision checks;
- dimension labels;
- weight distribution model if applicable.

For long products, support orientation must be explicit: lengthwise, crosswise, or permitted overhang arrangement. A product must not be silently shortened or scaled to fit.

## 7. Placement and snapping
- Use raycasting from pointer to a placement plane or selected surface.
- Convert pointer intersection into truck-local coordinates.
- Snap position to a configurable grid increment.
- Keep a visible ghost preview.
- Validate preview continuously, but debounce expensive checks if needed.
- Confirm placement only after authoritative validation.
- Support keyboard/numeric position entry for precision.

## 8. Collision and boundaries
Start with a broad-phase spatial index or grid to reduce candidate pairs. Use axis-aligned bounding boxes for broad phase, then oriented bounding boxes or profile-aware checks where required.

Important distinction:
- AABB overlap can conservatively reject valid rotated arrangements.
- Bounding boxes can overestimate occupied space for open profiles.
- Product support and contact cannot be inferred from a simple no-overlap check.

For the first release, a conservative bounding-envelope mode is acceptable if clearly disclosed. Do not claim precise profile-to-profile nesting unless a profile-aware collision algorithm is implemented.

## 9. Support and stacking
A piece cannot float. For each placed item, determine whether it is supported by the bed or by lower items according to configured contact/support rules.

Initial conservative policy:
- bottom layer must contact the bed/support zones;
- upper layer must have minimum support contact ratio or supported contact points;
- disallow unsupported bridging unless configured;
- define allowable stack height;
- do not infer friction or stability without data.

The UI should distinguish “geometrically fits” from “support validated”.

## 10. Performance
- Reuse geometries and materials.
- Use InstancedMesh for large repeated groups where interaction allows.
- Avoid recreating the entire scene on every state update.
- Use spatial indexing for collision candidates.
- Keep React state for application data; use refs or a dedicated scene adapter for high-frequency pointer transforms.
- Add performance profiling and test scenes with 100, 500 and 1,000 pieces.
- Provide graceful performance warnings for very large scenes.

## 11. Reference asset rules
- Use GLB/GLTF assets for truck body, wheels, forklift or warehouse environment if useful.
- Verify commercial/license terms before using downloaded assets.
- The custom loading envelope must be generated from truck data regardless of visual asset.
- Avoid making the simulator dependent on a paid asset.
- Provide a simple procedural truck fallback so the application runs without external assets.
