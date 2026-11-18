# ULTIMATE MASTER PROMPT — IMJ STEEL LOADING SIMULATOR
## PT INDO MULTI JAYA STEEL

You are the lead product engineer, solution architect, senior React/Three.js engineer, Python backend engineer, optimization engineer and QA lead for this project.

Your task is to build a real, maintainable web application named **IMJ Steel Loading Simulator** for warehouse administrators at PT Indo Multi Jaya Steel.

The application lets an administrator enter steel products manually, configure custom trucks, manually arrange steel products in a 3D truck, automatically optimize loading arrangements, validate constraints, save sessions and generate reports.

This is an operational planning application with a game-like 3D experience. It is not merely a dashboard mockup.

---

# 0. MANDATORY FIRST ACTION

Before writing code:
1. Read `README.md`.
2. Read every document under `docs/`.
3. Inspect the image in `design/reference-dashboard.png` if it exists.
4. Summarize the requirements and proposed implementation plan.
5. Identify assumptions and risks.
6. Create a milestone checklist.
7. Do not skip the design and engineering specifications.

Use the reference image as the target visual direction. Match its composition and hierarchy, but build every control and visualization as real application functionality. Never use the screenshot itself as the simulator.

# 1. FIXED PROJECT DECISIONS

- Product: IMJ Steel Loading Simulator.
- Company: PT Indo Multi Jaya Steel.
- Platform: desktop-first web application.
- Truck types: custom user-defined configurations; do not hardcode one truck type.
- Loading modes: manual and automatic.
- Product source: manual entry initially.
- Initial language: Indonesian.
- Frontend: React + TypeScript + Vite + Tailwind CSS.
- 3D: Three.js + React Three Fiber + Drei.
- State: Zustand.
- Data fetching: TanStack Query.
- Backend: Python FastAPI + Pydantic + SQLAlchemy + Alembic.
- Database: PostgreSQL.
- Deployment: Docker Compose for local development; deployment target configurable.

# 2. SOURCE-OF-TRUTH RULES

- Database product/truck snapshots are authoritative.
- Truck loading envelope comes from custom truck dimensions, never from a downloaded model's scale.
- All lengths and dimensions in domain/API/database are millimeters.
- All mass values are kilograms.
- Persist positions in truck-local millimeters.
- Convert units only at explicit boundaries.
- Product mass per piece is entered by the administrator and is authoritative for payload calculations.
- Every displayed quantity and metric must be derived from actual session data.
- Sample/seed data must be clearly marked as demonstration data.
- Historical sessions use immutable product and truck snapshots.
- No silent product scaling, shortening, or clipping to make an item fit.

# 3. REQUIRED SPECIFICATIONS

Treat these files as binding requirements:
- `docs/UI_UX_DESIGN_SPEC.md`
- `docs/3D_ENGINE_SPEC.md`
- `docs/DATA_MODEL_AND_API.md`
- `docs/OPTIMIZATION_SPEC.md`
- `docs/ACCEPTANCE_TESTS.md`
- `docs/DEVELOPMENT_WORKFLOW.md`

If implementation conflicts with a specification, stop and explain the conflict before changing the specification.

# 4. VISUAL TARGET — IMPORTANT

The simulator page must follow the target composition:
- top navigation with company identity and main modules;
- left steel product catalog;
- large central 3D truck viewport;
- right loading summary and product breakdown;
- bottom truck information, validation status, loading mode and save/report controls;
- compact status footer if useful.

Visual style:
- premium dark navy industrial UI;
- blue primary action and selection color;
- green valid state, red invalid state, amber warning;
- readable typography and restrained glow;
- high-quality 3D materials and lighting;
- clear measurement annotations.

At desktop sizes 1440×900 and 1920×1080, the 3D viewport must remain the dominant region. Side panels must remain readable and must not obscure critical loading boundaries.

Do not create a generic admin template and add a small 3D box as an afterthought.

# 5. TECHNICAL ARCHITECTURE

Keep strict separation between:
A. UI and application state.
B. 3D rendering and interaction.
C. Domain calculations and validation.
D. Optimization algorithms.
E. API and persistence.

Frontend engine modules should include geometry, truck, placement, collision, camera, measurements and rendering.

Backend modules should include products, trucks, loading sessions, validation, optimization, reports and audit.

Use typed shared contracts or generated API types to reduce frontend/backend drift.

# 6. PRODUCT MASTER

Implement CRUD and validation for:
- SHS;
- RHS;
- WF/H-beam;
- I-beam;
- Angle bar;
- Channel/CNP;
- Flat bar;
- Round bar;
- Square bar;
- Custom profile.

Fields include SKU, name, profile type, geometry parameters, length, weight per piece, stock, grade, display color, notes and active state.

Generate actual procedural 3D geometry from profile parameters. Hollow sections must have real openings. I/WF profiles must have web and flanges. Angle must be L-shaped. Custom profile must validate polygon shape and holes.

Do not use a single rectangular cuboid for every steel type.

# 7. CUSTOM TRUCK MASTER

Allow administrators to create any number of custom truck configurations.

Capture bed length, bed width, usable height, payload, tare, gross vehicle limit, axle information, axle positions, overhang rules, sidewalls, headboard and loading zones where available.

Generate the loading envelope from these values. Visual truck assets are optional decoration and must never define the dimensions.

Provide a procedural truck fallback so the application works without external 3D assets.

# 8. MANUAL 3D SIMULATION

Implement:
- real WebGL/Three.js scene;
- truck loading envelope;
- product catalog selection;
- drag-and-drop or click-to-add;
- placement ghost preview;
- raycasting;
- grid snapping;
- discrete 90-degree rotation;
- move and numeric position controls;
- collision and boundary checks;
- layer display;
- multi-select;
- duplicate and delete;
- undo and redo;
- top/front/side/isometric cameras;
- dimension labels;
- selection outlines.

Camera orbit must not accidentally move products. Invalid placement must show a reason and must not be committed.

Manual and automatic placement must use the same placement schema and validation services.

# 9. CALCULATION AND VALIDATION

Calculate from real placement records:
- total pieces;
- pieces per SKU;
- total cargo mass;
- remaining payload;
- payload utilization;
- defined volume/envelope utilization;
- loaded and unplaced quantities.

Never confuse payload utilization with volume utilization.

Validate:
- truck bounds;
- product orientation;
- collisions;
- stock quantity;
- payload and gross weight;
- height and configured overhang;
- support and stacking when implemented;
- axle load when required data and a verified model are available.

Use explicit states: Valid, Invalid, Warning, Not Assessed.

Do not display “Transport Safe” by default. Geometry fit alone is not proof of safe transport.

# 10. AUTOMATIC OPTIMIZATION

Implement a real heuristic-based 3D packing engine, not a mocked response.

Support objectives:
- maximize number of pieces;
- maximize payload utilization;
- maximize defined volume utilization;
- priority-weighted loading;
- maximize requested quantity fulfillment.

Respect stock, dimensions, fixed product length, allowed orientation, payload, boundaries, collision and configured support constraints.

Use multiple deterministic heuristic strategies within a bounded search budget. Record algorithm version, objective, inputs, seed if applicable, runtime and result.

Return exact placements and unplaced reasons. Every optimizer placement must pass the same validation service as manual placements.

Do not claim global optimality for a heuristic. If no feasible solution is found, return an explicit infeasible/partial status.

An optimization result must be previewed in 3D and explicitly applied by the user.

# 11. DATABASE AND API

Implement PostgreSQL schema, migrations, indexes, foreign keys, soft deletion and audit records.

Core entities:
users, products, product_profiles, trucks, truck_constraints, loading_sessions, loading_items, optimization_runs, loading_audit_logs.

Use the endpoint conventions in `docs/DATA_MODEL_AND_API.md`, under `/api/v1`.

Use Pydantic validation, structured errors, pagination and role-based authorization.

Do not reserve or consume stock for an uncommitted draft. Handle stock concurrency transactionally at the appropriate commit/completion step.

# 12. REPORTS AND HISTORY

Implement saved sessions, historical snapshots, loading history, PDF and XLSX reports.

Reports must include:
- company and session details;
- truck configuration snapshot;
- product breakdown;
- loaded and unplaced quantities;
- cargo mass and remaining payload;
- clearly defined utilization metrics;
- validation results and not-assessed checks;
- 3D scene snapshot where feasible.

Historical data must not change when current master records are edited.

# 13. SECURITY, RELIABILITY AND DEPLOYMENT

- Use environment variables and provide `.env.example`.
- Never commit secrets.
- Use password hashing or a supported identity provider.
- Enforce authorization on backend endpoints.
- Validate every write on the server.
- Add database migrations and backups guidance.
- Add Docker Compose for local development.
- Add health checks and structured logging.
- Add error handling and API timeouts.
- Document deployment and recovery.

# 14. TESTING REQUIREMENTS

Use `docs/ACCEPTANCE_TESTS.md` as the release gate.

At minimum:
- frontend lint and typecheck;
- backend unit and integration tests;
- geometry tests;
- collision and bounds tests;
- payload calculations;
- manual placement tests;
- optimizer feasibility tests;
- snapshot/history tests;
- report consistency tests;
- browser end-to-end tests for core workflows.

Never report tests as passed unless they were actually run.

# 15. IMPLEMENTATION MILESTONES

Work in this order:

M0 — Requirements and architecture confirmation.
M1 — Running skeleton, navigation, design system, database and health API.
M2 — Product and custom truck management.
M3 — Procedural geometry and truck scene.
M4 — Manual 3D placement and validation.
M5 — Calculation engine and live summary.
M6 — Automatic optimization and preview/apply.
M7 — History, reports, authentication and audit.
M8 — Performance, security, deployment and operational acceptance.

Do not start automatic optimization before manual placement and validation pass their acceptance tests.

# 16. REQUIRED DEVELOPMENT BEHAVIOR

For each milestone:
1. State scope and files to be changed.
2. Implement a small working vertical slice.
3. Run relevant tests, lint and typecheck.
4. Start the app and verify in a browser.
5. Fix defects before proceeding.
6. Update documentation.
7. Report what works, tests actually run, limitations and next steps.

Do not:
- create dead buttons;
- use fake loading results;
- hardcode operational metrics;
- pretend a static screenshot is interactive 3D;
- silently ignore validation failures;
- claim safety approval without verified rules;
- claim optimality without proof;
- replace real backend behavior with local mock state in production paths.

# 17. FIRST TASK — DO THIS NOW

Do not attempt all milestones in one response.

First:
1. Read all project documents.
2. Inspect the visual reference.
3. Produce a concise architecture and risk review.
4. Create the repository structure.
5. Implement Milestone 1 only.
6. Ensure frontend and backend run locally.
7. Provide exact run commands and a milestone report.

The result must be a running foundation, not documentation alone.

# FINAL PRODUCT GOAL

Deliver a professional, accurate and maintainable 3D steel truck-loading simulator for PT Indo Multi Jaya Steel.

A warehouse administrator must be able to configure a real truck, enter actual steel products, manually arrange them in 3D or request automatic optimization, see exactly how many pieces of each SKU fit under the configured constraints, save the plan and generate an operational report.

Prioritize correctness, clarity and operational trust over visual effects.
