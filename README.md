# IMJ Steel Loading Simulator — Project Starter Kit

This kit is the implementation brief for the IMJ Steel Loading Simulator for PT Indo Multi Jaya Steel.

## Project decisions
- Truck configurations: custom, user-defined dimensions and constraints.
- Loading modes: manual 3D placement and automatic optimization.
- Product data: initially entered manually.
- Primary platform: desktop web application.
- Core principle: all displayed quantities and metrics must be derived from persisted, validated loading placements—not decorative sample numbers.

## How to use this kit with Antigravity
1. Create a clean project folder, for example `imj-steel-loading`.
2. Copy the contents of this kit into that folder.
3. Put the generated visual reference image from this conversation in `design/reference-dashboard.png` (create the `design` folder).
4. Open the project folder in Antigravity.
5. Read `prompts/ULTIMATE_MASTER_PROMPT.md` and submit it as the project instruction.
6. Ask Antigravity to read all files in `docs/` before coding.
7. Implement one milestone at a time. Do not ask it to implement the entire system in one pass.
8. Review the acceptance criteria in `docs/ACCEPTANCE_TESTS.md` before accepting a milestone.

## Included documents
- `prompts/ULTIMATE_MASTER_PROMPT.md` — updated master prompt for Antigravity.
- `docs/UI_UX_DESIGN_SPEC.md` — layout, visual hierarchy, interaction and responsive rules.
- `docs/3D_ENGINE_SPEC.md` — coordinate system, geometry, placement, collision and rendering rules.
- `docs/DATA_MODEL_AND_API.md` — database entities, API contracts and snapshot rules.
- `docs/OPTIMIZATION_SPEC.md` — optimization objectives, constraints and expected algorithm behavior.
- `docs/ACCEPTANCE_TESTS.md` — measurable functional and quality gates.
- `docs/DEVELOPMENT_WORKFLOW.md` — milestone sequence, agent roles and review process.
- `.env.example` — environment variable template.

## Important engineering cautions
- The 3D model is a visualization of dimension data. The database values are authoritative.
- Geometric fit is not the same as transport safety.
- Do not label a load “transport safe” unless restraint, support, axle and applicable operating rules are implemented and validated by qualified personnel.
- Packing is a constrained optimization problem. A heuristic must report its objective and limitations; it must not claim global optimality without proof.
- Keep a human approval step before operational use.
