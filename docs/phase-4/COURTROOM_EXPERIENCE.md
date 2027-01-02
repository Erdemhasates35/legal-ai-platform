# M4 — Immersive Courtroom Experience

## Experience model
- Spatial layer: CSS 3D chamber with judicial bench, prosecution/defence desks, evidence dais, architectural columns and depth-separated agent stations.
- Temporal layer: an interactive session-turn axis. Selecting a turn updates the active role and shows only the persisted opinion for that turn.
- Evidence layer: user-entered evidence remains labelled as asserted/unknown until a separate source-validation process supplies evidence.
- Telemetry layer: provider, simulation state, source-ID matches, graph node/edge counts and soft-verification state are read from actual API responses.

## Data integrity
- The scene receives real simulation status and Private Pro opinion records from CourtroomClient.
- If Private Pro opinions are unavailable, agent nodes are labelled waiting; no synthetic agent output is generated.
- Source counts are labelled as identity matches, not proof of legal validity.
- The R-GCN display retains the deterministic graph-ranking disclaimer; it is not represented as a trained neural network.
- The existing owner-session authorization guard remains part of the simulation API contract.

## Interaction and accessibility
- 3D mode uses CSS perspective and preserve-3d transforms; no WebGL or additional runtime dependency is required.
- A 2D fallback is available from the same control.
- The temporal scrubber and agent stations are keyboard-operable buttons/range input with accessible labels and pressed states.
- Reduced-motion preferences disable transitions.
- Mobile breakpoints reduce depth and move telemetry into a readable layout.

## Quality contract
The M4 test suite checks 3D perspective, 2D fallback, reduced motion, accessible controls, live agent-data binding, evidence provenance labels, and the existing session-ownership guard.
