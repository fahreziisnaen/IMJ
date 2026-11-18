# Acceptance Tests and Definition of Done

A milestone is not complete because the page renders. It is complete only when its acceptance criteria pass.

## A. Product master
- Create, edit, view, search and soft-delete a product.
- Reject zero/negative dimensions, invalid thickness and invalid profile parameters.
- Reject duplicate SKU.
- Weight per piece is stored and displayed consistently.
- Stock cannot be negative.
- Historical session snapshot remains unchanged after product edit.

## B. Truck master
- Create at least two trucks with different custom dimensions.
- Edit bed length/width/height and verify loading envelope changes.
- Reject non-positive dimensions and impossible payload/gross-weight combinations.
- Optional axle fields can be absent; axle validation then shows Not assessed.

## C. Geometry
- SHS/RHS visibly have a real hollow opening.
- WF/I-beam has web and two flanges.
- Angle has an L cross-section.
- Flat bar is rectangular solid.
- Round bar is cylindrical.
- Extrusion length matches product length within documented rendering tolerance.
- Invalid profile parameters are rejected.

## D. Manual placement
- Add one product to an empty truck.
- Move and rotate the product.
- Verify persisted truck-local coordinates and orientation.
- Reject placement outside the loading envelope.
- Reject overlapping placement under the selected collision model.
- Reject quantity exceeding available stock.
- Undo and redo restore exact placement state.
- Delete updates all metrics.
- Camera orbit does not accidentally move a product.

## E. Calculations
- Cargo mass equals sum of placed quantity × snapshot mass per piece.
- Remaining payload is correct.
- Payload over-limit placement is rejected.
- Requested/loaded/unplaced quantities reconcile.
- Volume metric has an explicit definition and test.
- No displayed metric uses hardcoded demo values after real data is loaded.

## F. Automatic optimization
- A known simple test case produces a feasible arrangement.
- Every returned placement passes the same validation service as manual placement.
- Optimizer never exceeds stock or payload.
- Infeasible case returns an explicit infeasible/partial status and reason.
- Applying a result requires user confirmation.
- The 3D scene matches returned placement coordinates.
- Re-running with the same deterministic seed and inputs is reproducible where supported.
- Runtime and search budget are recorded.

## G. History and reports
- Save and reopen a session with exact placements.
- Product/truck master edits do not alter historical snapshots.
- PDF/XLSX report values match the saved session.
- Report labels distinguish payload utilization from volume utilization.
- Report does not claim transport safety if checks are not assessed.

## H. UX and performance
- Main simulator layout matches UI specification at 1440×900 and 1920×1080.
- All primary buttons work.
- Loading, empty, error and success states exist.
- 100-piece scene remains usable on agreed development hardware.
- 500-piece scene is profiled and any limits documented.
- No unhandled browser console errors during core workflows.

## Release gate
Do not use the application for real dispatch decisions until:
- product weights and dimensions have been verified against company data;
- truck dimensions and payload limits have been verified against vehicle documents;
- operational loading, restraint and safety rules have been reviewed by qualified personnel;
- acceptance tests pass on representative real-world cases;
- a human approval workflow is in place.
