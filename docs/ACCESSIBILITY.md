# Accessibility and interaction

| Control | Native inputs | Text alternative to artwork |
| --- | --- | --- |
| Reach Bracket | Two range inputs with named endpoints and value text | Current endpoint values, range constraints, spoken committed range |
| Lock Stages | Back and next buttons; optional read-only mode | Ordered checkpoints, current-step attribute and status |
| Datum Switch | Reference select | Absolute and relative elevation columns in a real table |

Each control hides decorative graphics from assistive technology and keeps focus on native elements. There is a non-drag alternative to adjusting the chart. Reduced motion disables decorative transitions without changing state or data. Browser testing covers desktop and a 390px emulated mobile device; it does not verify physical devices or screen-reader speech on every OS.
