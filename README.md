# Slate Causeway UI

![An original slate survey chart with a bracket crossing a blue river](assets/reach-chart.svg)

A field instruments collection with an original slate river chart. The gallery contains Reach Bracket, Lock Stages, and Datum Switch, three independent controls with no runtime dependencies. All values and drawings in the demos are illustrative, not equipment controls or navigation data.

[Live gallery](https://brajesh31-dev.github.io/slate-causeway-ui/) · [Architecture](docs/ARCHITECTURE.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Release guide](RELEASE.md)

## Contents

- [Run the gallery](#run-the-gallery)
- [Integrate Reach Bracket](#integrate-reach-bracket)
- [Integrate Lock Stages](#integrate-lock-stages)
- [Integrate Datum Switch](#integrate-datum-switch)
- [Install from GitHub Packages](#install-from-github-packages)
- [Test the instruments](#test-the-instruments)

## Run the gallery

```sh
python3 -m http.server 8000
```

Open the gallery root in your browser, or its [standalone Reach Bracket demo](./reach-bracket/). No runtime downloads or build are required.

## Integrate Reach Bracket

```html
<script type="module" src="./reach-bracket/reach-bracket.js"></script>
<slate-reach-bracket start="24" end="76"></slate-reach-bracket>
<script type="module">
  const bracket = document.querySelector("slate-reach-bracket");
  bracket.setRange(30, 65);
  bracket.addEventListener("slate-change", ({detail}) => {
    console.log(detail.start, detail.end);
  });
</script>
```

- `start` and `end` are whole kilometers on the inclusive 0–100 scale. A 5 km separation is enforced when each endpoint moves.
- `setRange(start, end)` changes both endpoints as one operation. It clamps start to 0–95 and end to start + 5 through 100.
- `slate-input` emits draft values as a user adjusts an endpoint, while `slate-change` emits one committed pair for the completed interaction. Both bubble, are composed, and include `{start,end}` as `event.detail`. A cancelled chart drag with a changed draft emits `slate-cancel` with the restored range. Programmatic changes emit none of these events.
- Use pointer, touch, or the labeled native ranges with keyboard. A chart drag lifts the closer lever before moving the selected bracket. The selected reach gets a brief settle highlight after commit. A cancelled pointer drag returns to the last committed range without a new commit event.
- The textual endpoints and accessible native range values do not depend on color or SVG. Reduced motion keeps direct position feedback and skips decorative movement.

## Integrate Lock Stages

```html
<script type="module" src="./lock-stages/lock-stages.js"></script>
<slate-lock-stages stage="1" status="active"></slate-lock-stages>
```

`stage` is a zero-based checkpoint: Approach, Secure, Equalize, or Exit. Use `element.update({stage: 2, status: "blocked"})` to update the visible state in one operation. Status is `active`, `blocked` (navigation disabled while the host resolves an issue), or `complete` (all checkpoints recorded; the stage moves to Exit). Add `readonly` to hide navigation and drive the indicator entirely from your app. Native button changes emit the composed, bubbling `slate-stagechange` event with `{stage,status}`. Programmatic updates emit none. The ordered list exposes the current step outside the artwork.

## Integrate Datum Switch

```html
<script type="module" src="./datum-switch/datum-switch.js"></script>
<slate-datum-switch datum="deck"></slate-datum-switch>
```

Assign `element.datums` to an array of `{id, label, level}` entries and `element.measurements` to an array of `{label, elevation}` entries. Values are absolute meters. Each array accepts up to nine valid entries. Choose a datum by its ID with `element.datum`; this changes only the reference overlay and the displayed difference, `elevation - level`. Recorded heights and chart markers stay fixed. The native select emits the composed, bubbling `slate-datumchange` event with `{datum,level}` for user changes only. This component does no survey conversion and is not navigational equipment.

## Install from GitHub Packages

Configure and authenticate the `@brajesh31-dev` scope for GitHub Packages. Select only what your app needs:

| Instrument | Install command |
| --- | --- |
| Reach Bracket | `npm install @brajesh31-dev/slate-causeway-ui-reach-bracket` |
| Lock Stages | `npm install @brajesh31-dev/slate-causeway-ui-lock-stages` |
| Datum Switch | `npm install @brajesh31-dev/slate-causeway-ui-datum-switch` |
| Umbrella | `npm install @brajesh31-dev/slate-causeway-ui` |

Register these modules in the browser after hydration if using server-side rendering. The device-independent input remains necessary even if you adapt the visuals.

## Test the instruments

```sh
npm test
npm run test:packages
CHROME_PATH=/path/to/chromium npm run test:browser
```

The package tests verify offline installs from local tarballs. Local tests do not prove hosted registry or release status. The isolated demo for each control imports only its own module.

[Architecture](./docs/ARCHITECTURE.md) · [Accessibility](./docs/ACCESSIBILITY.md) · [Project notice](./NOTICE.md) · [MIT license](./LICENSE)
