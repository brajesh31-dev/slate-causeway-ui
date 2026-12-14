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
