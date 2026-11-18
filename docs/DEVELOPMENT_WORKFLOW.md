# Development Workflow for Antigravity

## 1. Before coding
- Read every document in `docs/`.
- Inspect the dashboard reference image if provided.
- Summarize architecture, assumptions, risks and milestones.
- Ask questions only when a missing decision blocks implementation; otherwise document a conservative assumption.

## 2. Recommended repository structure
```text
imj-steel-loading/
├── frontend/
│   └── src/
│       ├── app/
│       ├── components/
│       ├── features/
│       │   ├── products/
│       │   ├── trucks/
│       │   ├── simulator/
│       │   ├── optimization/
│       │   ├── history/
│       │   └── reports/
│       ├── engine/
│       │   ├── geometry/
│       │   ├── placement/
│       │   ├── collision/
│       │   ├── camera/
│       │   └── measurements/
│       ├── stores/
│       ├── services/
│       └── types/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── optimization/
│   │   ├── validation/
│   │   └── core/
│   ├── migrations/
│   └── tests/
├── docs/
├── prompts/
├── infrastructure/
├── design/
└── README.md
```

## 3. Milestones
M0 — Discovery and architecture confirmation.
M1 — Running skeleton, database, API health check, navigation and design system.
M2 — Product and custom truck CRUD.
M3 — Procedural geometry and 3D truck loading envelope.
M4 — Manual placement, rotation, snapping, collision, undo/redo.
M5 — Calculation and validation services.
M6 — Automatic optimization and preview/apply workflow.
M7 — History, reports, authentication, audit.
M8 — Hardening, performance, deployment and operational acceptance.

Do not start M6 until M4 and M5 acceptance tests pass.

## 4. Agent role separation
If using multiple agents, assign bounded responsibilities:
- UI engineer: layout, components, accessibility.
- 3D engineer: geometry, scene, camera and interaction.
- backend engineer: API, database and snapshots.
- algorithm engineer: placement, optimization and validation.
- QA engineer: test cases and regression.

One agent/owner must coordinate shared types, API contracts and integration. Avoid agents independently redefining schemas.

## 5. Required loop for each milestone
1. Read relevant specifications.
2. State the implementation plan.
3. Implement a small vertical slice.
4. Run lint, typecheck, unit tests and backend tests.
5. Start the app and verify in browser.
6. Fix defects before expanding scope.
7. Update docs and note deviations.
8. Report completed items, tests, known limitations and next milestone.

## 6. Do not accept
- dead buttons;
- fake metrics;
- static images pretending to be 3D;
- random placements presented as optimization;
- client-only validation with no server validation;
- hardcoded truck dimensions;
- silent unit conversions;
- unlabelled utilization metrics;
- unsupported “transport safe” claims.

## 7. Definition of done
A feature is done only when it has:
- working UI;
- real state and API integration where applicable;
- validation and error states;
- automated tests;
- documentation;
- browser verification.
