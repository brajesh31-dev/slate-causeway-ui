# Slate Causeway UI

A field instruments prototype with an original slate river chart. **Reach Bracket is implemented.** Lock Stages and Datum Switch are future concepts, not installable modules.

- [Run the gallery](#run-the-gallery)
- [Integrate Reach Bracket](#integrate-reach-bracket)
- [Test the instrument](#test-the-instrument)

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

## Test the instrument

```sh
npm test
npm run test:packages
CHROME_PATH=/path/to/chromium npm run test:browser
```

The package tests verify offline installs from local tarballs. No registry or release has been published. The artwork is illustrative and not intended for navigation.

[Architecture](./docs/ARCHITECTURE.md) · [Project notice](./NOTICE.md) · [MIT license](./LICENSE)
