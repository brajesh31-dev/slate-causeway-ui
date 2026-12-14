# Architecture

The gallery and isolated demo use the same browser module. The element owns an open shadow root, a native slider for each endpoint, and an SVG chart. Endpoint positions, readouts and chart bands are derived from a single ordered pair. The five-kilometer constraint holds under pointer, keyboard and programmatic updates.

```mermaid
flowchart LR
    Native[Native range input and change] --> draft[Clamp and render draft]
    Drag[Chart pointer capture] --> draft
    draft --> Readable[Text, handles and selected band]
    draft --> input[slate-input]
    draft --> Result{Commit or cancel}
    Result -->|release| change[Reflect attributes and emit slate-change]
    Result -->|cancel| restore[Restore previous pair]
    API[Property or setRange update] --> Readable
    API --> Reflect[Reflect without user events]
```

The SVG is decorative for assistive technology. The native ranges supply focus, roles, bounds and value names. A polite status message speaks committed values, not every intermediate drag pixel. Native keyboard works without imitating dragging. Reduced motion removes the lever transition and settle pulse without changing the chosen values.

The project draws original vector contours in source code, not from licensed geographic datasets. The prototype describes abstract kilometers on a 0–100 scale, not a real river.

Lock Stages keeps a reflected tuple of stage index and status. Both scene art and text derive from this tuple. Navigation buttons emit a user event, while the app can update the tuple directly for read-only progress indicators. Reduced motion makes gates and water switch without transitions.

Datum Switch stores separate collections of datums and observations. Selecting a datum recalculates relative values from the selected reference without mutating observation data. Scaling considers the full absolute range across all baselines and observations, so changing the selection leaves point positions fixed. Native selection and a data table retain the exact values regardless of the visibility or size of the SVG graph.
