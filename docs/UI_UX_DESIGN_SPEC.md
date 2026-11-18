# UI / UX Design Specification

## 1. Product experience
Build a desktop-first industrial planning tool that feels like a polished logistics simulation game while remaining suitable for warehouse operations. The target is a dense but readable desktop workspace. The 3D truck scene is the main focus.

Use the supplied dashboard reference image as a visual direction, not as a source of operational data. Recreate the layout and hierarchy with real controls and live application state. Do not embed the reference screenshot as the simulator.

## 2. Visual language
- Theme: dark navy / steel blue industrial interface.
- Background: deep navy; panels slightly lighter navy with restrained borders.
- Primary accent: bright blue for selection and primary actions.
- Success: green; warning: amber; invalid placement: red.
- Typography: highly legible sans-serif; compact labels, strong section hierarchy.
- Surface treatment: subtle shadows, restrained gradients, rounded corners.
- Avoid excessive glow, decorative animation, or visual clutter.
- Use consistent spacing and iconography. Icons must have labels or tooltips where meaning is not obvious.

## 3. Main simulator page layout
Desktop target: 1440×900 and 1920×1080. Minimum supported workspace width should be documented and tested.

Recommended layout:
- Top navigation: company identity, Dashboard, Loading Simulator, Steel Products, Truck Management, Loading History, Reports, Settings, user menu.
- Left panel (approximately 280–320 px): product catalog, search, profile filters, product cards, quantity control, Add to Truck.
- Center canvas (flexible, dominant): interactive 3D truck scene, camera controls, dimensions, selection and placement preview.
- Right panel (approximately 300–340 px): live loading summary, capacity metrics, validation breakdown and product breakdown.
- Bottom dock: truck information, validation status, loading mode switch, Save Session and Generate Report.
- Optional footer/status bar: online status, session ID, last save, app version.

Do not allow side panels to cover the selected object or critical truck boundaries. On smaller screens, panels may become collapsible drawers; preserve access to every function.

## 4. Product catalog
Each product card should show:
- profile thumbnail or procedural cross-section icon;
- SKU and product name;
- dimensions/profile notation;
- piece length;
- weight per piece;
- available stock;
- selected/loaded quantity.

Provide:
- search by SKU/name;
- filter by profile family;
- sort by name, profile or stock;
- quantity stepper;
- clear out-of-stock state;
- Add to Truck action.

A product card selection must not silently add items. The user must confirm quantity or use an explicit add action.

## 5. 3D viewport controls
Provide:
- Isometric / perspective view;
- Top view;
- Front view;
- Side view;
- Fit truck to view;
- Zoom in/out;
- Orbit and pan;
- Toggle dimensions;
- Toggle grid;
- Toggle product labels;
- Screenshot/export view.

Camera controls must not conflict with object manipulation. Provide a clear mode or modifier-key convention for orbiting versus selecting/moving.

## 6. Manual mode interaction
1. Select a product and quantity in the catalog.
2. Start placement by drag/drop or explicit “Add to truck”.
3. Show a translucent preview at the pointer ray intersection with the loading plane.
4. Snap to configured increment (default can be 10 mm; configurable).
5. Rotate in 90-degree increments, with a visible rotation control and keyboard shortcut.
6. Show placement outline in green if valid, red if invalid.
7. Show a concise reason for invalid placement: outside bounds, collision, stock exceeded, unsupported placement, height limit, or weight limit.
8. Confirm placement; update all metrics.
9. Support move, duplicate, delete, multi-select, undo and redo.

Do not make drag-and-drop the only way to place products; provide accessible click-to-add and numeric position controls.

## 7. Automatic mode
- Show a setup panel for selected products and requested quantities.
- Allow optimization objective selection: maximize pieces, maximize weight utilization, maximize volume utilization, or priority-weighted mix.
- Show constraints and assumptions before running.
- Show progress and allow cancellation for long jobs.
- Display the resulting actual placements in the same 3D viewport.
- Provide a comparison summary: requested, loaded, remaining, total weight, payload remaining, utilization, validation results.
- Explain unplaced quantities and why they could not be placed.

## 8. Live summary
Metrics must be derived from current validated placements:
- total loaded pieces;
- number of product types;
- total cargo mass;
- remaining payload;
- occupied bounding volume or defined volume utilization metric;
- length/width/height envelope used;
- number of layers (define precisely);
- requested versus loaded versus remaining quantity.

Do not present a single “92% full” number without explaining what it measures. Weight utilization, volume utilization and floor-area utilization are distinct metrics.

## 9. Validation presentation
Show separate statuses:
- Geometry: valid / invalid;
- Truck boundary: valid / invalid;
- Payload: valid / invalid;
- Support/stacking: validated / not validated / invalid;
- Axle distribution: validated / not validated / invalid;
- Restraint/transport safety: not assessed until explicitly implemented.

Never show “Transport Safe” as a default green status. Use “Not assessed” until a qualified, configured validation process exists.

## 10. Empty, error and loading states
Design:
- empty truck state;
- no products found;
- product out of stock;
- invalid geometry parameters;
- optimizer infeasible;
- optimizer running/cancelled/failed;
- unsaved changes;
- API disconnected;
- session save failure;
- report generation failure.

Every error must explain what happened and the next corrective action.

## 11. Accessibility and usability
- Keyboard-accessible forms and buttons.
- Visible focus states.
- Tooltips for 3D controls.
- Color is never the only indication of valid/invalid state; include icon and text.
- Confirm destructive operations.
- Provide undo for reversible placement actions.
- Use Indonesian as the initial UI language; structure strings for future localization.
