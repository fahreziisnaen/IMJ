# Data Model and API Specification

## 1. Data conventions
- Canonical length/dimension unit: millimeter (integer where possible).
- Canonical mass unit: kilogram (decimal).
- Coordinates: truck-local millimeters.
- Persist timestamps in UTC; display in configured local timezone.
- Use UUID primary keys.
- Use decimal/numeric types for mass and dimensions where appropriate; avoid binary floating point for persisted business values.
- Validate all inputs server-side.

## 2. Core entities

### products
- id UUID PK
- sku unique
- name
- profile_type enum/string
- length_mm
- weight_per_piece_kg
- stock_qty
- material_grade nullable
- display_color nullable
- is_active
- created_at, updated_at, deleted_at

### product_profiles
- id UUID PK
- product_id FK unique
- parameters JSONB (validated by profile-specific schema)
- custom_cross_section JSONB nullable
- geometry_schema_version
- created_at, updated_at

### trucks
- id UUID PK
- code unique
- name
- bed_length_mm
- bed_width_mm
- usable_loading_height_mm
- max_payload_kg
- tare_weight_kg
- max_gross_weight_kg nullable
- max_front_axle_load_kg nullable
- max_rear_axle_load_kg nullable
- wheelbase_mm nullable
- front_axle_position_mm nullable
- rear_axle_position_mm nullable
- max_front_overhang_mm nullable
- max_rear_overhang_mm nullable
- sidewall_height_mm nullable
- configuration JSONB
- is_active
- created_at, updated_at, deleted_at

### loading_sessions
- id UUID PK
- session_number unique
- truck_id FK
- mode enum: manual / automatic / mixed
- status enum: draft / validating / optimized / approved / completed / cancelled
- truck_snapshot JSONB
- requested_objective nullable
- created_by FK users
- created_at, updated_at, completed_at nullable

### loading_items
- id UUID PK
- session_id FK
- product_id FK nullable (retain snapshot if master product later inactive)
- product_snapshot JSONB
- quantity integer
- position_x_mm, position_y_mm, position_z_mm
- rotation_code / orientation enum
- layer_index nullable
- placement_group nullable
- validation JSONB
- created_at, updated_at

For a first implementation, one row per physical piece is easiest for accurate placement. If one row represents a bundle, define the bundle's internal layout, total mass, external dimensions, and collision envelope explicitly. Do not mix the two representations.

### optimization_runs
- id UUID PK
- session_id FK
- algorithm_name
- algorithm_version
- input_snapshot JSONB
- objective
- status: queued / running / succeeded / infeasible / failed / cancelled
- metrics JSONB
- result_snapshot JSONB
- warnings JSONB
- started_at, finished_at

### users
- id UUID PK
- username unique
- display_name
- password_hash / external identity reference
- role
- is_active
- created_at, updated_at

### loading_audit_logs
- id UUID PK
- session_id FK nullable
- user_id FK nullable
- action
- entity_type
- entity_id
- details JSONB
- created_at

## 3. Snapshot and history rules
A loading session must preserve:
- truck dimensions and constraints at session creation;
- product dimensions, profile parameters, length and weight at the time each item is added;
- optimizer algorithm name/version and all optimization inputs;
- validation rules/version used.

Historical reports must use snapshots, not current master data. Editing a product or truck must not silently change an old loading session.

## 4. API conventions
Prefix: `/api/v1`

Use JSON, typed Pydantic request/response models, pagination, filtering and consistent error envelopes.

Suggested endpoints:

Products:
- GET `/products`
- POST `/products`
- GET `/products/{id}`
- PATCH `/products/{id}`
- DELETE `/products/{id}` (soft delete)

Trucks:
- GET `/trucks`
- POST `/trucks`
- GET `/trucks/{id}`
- PATCH `/trucks/{id}`
- DELETE `/trucks/{id}` (soft delete)

Loading:
- POST `/loading-sessions`
- GET `/loading-sessions`
- GET `/loading-sessions/{id}`
- PATCH `/loading-sessions/{id}`
- POST `/loading-sessions/{id}/items`
- PATCH `/loading-sessions/{id}/items/{item_id}`
- DELETE `/loading-sessions/{id}/items/{item_id}`
- POST `/loading-sessions/{id}/validate`
- POST `/loading-sessions/{id}/complete`

Optimization:
- POST `/loading-sessions/{id}/optimization-runs`
- GET `/optimization-runs/{run_id}`
- POST `/optimization-runs/{run_id}/cancel`

Reports:
- GET `/loading-sessions/{id}/report?format=pdf`
- GET `/loading-sessions/{id}/report?format=xlsx`

## 5. API safety and correctness
- Enforce stock limits transactionally when a session is committed or completed, not merely when a draft is simulated.
- Prevent race conditions when multiple users reserve/commit stock.
- Use optimistic concurrency/version fields for session edits.
- Do not mutate a saved plan when an optimizer run is merely previewed; require explicit apply/accept.
- Validate product/truck snapshots and units.
- Use structured validation errors with field and reason.
- Add authentication and role-based authorization before production deployment.

## 6. Calculation definitions
- Cargo mass = sum(quantity × snapshot weight per piece).
- Remaining payload = truck max payload − cargo mass.
- Payload utilization = cargo mass / max payload.
- Volume utilization must define whether it is bounding-envelope volume, solid material volume, or occupied loading envelope. Label it clearly.
- Do not equate volume utilization with usable capacity for long steel products.
- Axle loads require truck axle positions, vehicle tare axle loads, cargo center of mass and an appropriate static load model. If required inputs are missing, show “Not assessed”.
