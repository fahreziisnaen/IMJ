# Loading Optimization Specification

## 1. Problem definition
This is a constrained 3D loading and placement problem for long steel products. It is not a generic container packing demo. Products have profile geometry, fixed length, mass, orientation restrictions, support requirements and stock quantities. Trucks have custom loading envelopes and payload limits.

## 2. Inputs
- truck loading envelope and configured constraints;
- product snapshots (profile, dimensions, length, mass);
- available stock;
- requested quantity per product;
- priority weight per product;
- allowed orientations;
- overhang rules;
- stacking/support rules;
- objective selection.

## 3. Objectives
Support selectable objectives:
1. Maximize total number of pieces.
2. Maximize loaded mass without exceeding payload.
3. Maximize defined volume utilization.
4. Priority-weighted loading.
5. Maximize fulfilled requested quantity.

Do not combine objectives into an undocumented score. Expose the objective and weighting to the user.

## 4. Hard constraints
- no collision/overlap under the selected geometric model;
- no placement outside the allowed loading envelope;
- quantity does not exceed available stock;
- total cargo mass does not exceed payload;
- product length is not altered;
- allowed orientations only;
- configured height and overhang limits;
- stacking/support constraints if enabled.

If a required safety input is missing, mark the related check “Not assessed”; do not assume pass.

## 5. Recommended staged algorithm
Stage A — normalize inputs and reject invalid product/truck data.

Stage B — generate candidate orientations for each product, respecting its allowed orientation list.

Stage C — order products using configurable heuristics:
- longest-first;
- largest-envelope-first;
- heaviest-first;
- priority-first;
- constrained-product-first.

Stage D — generate candidate placements using a practical heuristic such as extreme points, layer-based placement, or a hybrid shelf/layer approach.

Stage E — check each candidate against boundaries, collision, payload and enabled support constraints.

Stage F — evaluate candidate layouts under the selected objective.

Stage G — run several deterministic heuristic strategies and retain the best feasible result found within a time/iteration budget.

Stage H — return exact placements, metrics, unplaced quantities, warnings and algorithm metadata.

Use a seeded random strategy only if seed is recorded for reproducibility.

## 6. Long steel specifics
- Treat piece length as a primary dimension, not merely a volume contribution.
- Allow lengthwise and crosswise placement only if truck and operational rules permit.
- Overhang must be explicitly configured and separately validated.
- Avoid assuming steel pieces can be stacked arbitrarily.
- Profile-aware nesting (for example, one tube inside another) must be disabled unless specifically implemented and validated.
- Bundle placement can be added later as a separate load unit with its own dimensions, mass, strapping and internal arrangement.

## 7. Result schema
Return:
- run_id;
- algorithm name/version;
- objective and parameters;
- status: succeeded / partial / infeasible / failed / cancelled;
- placements with product snapshot ID, position, orientation, layer and quantity;
- requested, loaded and unplaced quantities per SKU;
- total cargo mass;
- remaining payload;
- clearly defined utilization metrics;
- geometry, boundary, payload and support status;
- not-assessed checks;
- warnings and unplaced reasons;
- runtime and search budget.

## 8. Manual/automatic interoperability
Manual and automatic modes must use the same placement data model and validation services. A manually edited plan can be revalidated. An optimization result must be previewed in the 3D scene and explicitly applied by the user.

## 9. Honest result language
Use:
- “Feasible layout found”;
- “Best layout found within search budget”;
- “No feasible layout found under current constraints”;
- “Support validation not configured”;
- “Axle load not assessed”.

Do not use:
- “Perfect loading”;
- “100% optimal”;
- “Transport safe” without complete, verified safety assessment.
