# 3D Map

`main.js` is the source of `docs/assets/command3d.js`, the three.js map on the dashboard (the Skyline and Network views are in the source but have no buttons).
The built file is committed, so the daily run needs no Node. After editing `main.js`, rebuild from the repo root:

    npm i --no-save three@0.187.0 topojson-client@3.1.0 esbuild@0.28.2
    npx esbuild tools/command3d/main.js --bundle --minify --format=iife --legal-comments=eof --outfile=docs/assets/command3d.js

The page passes its data and filter functions in `window.SWBridge` and sends `sw:view` after each filter change
(see `swatch/dashboard.html`). Country outlines come from `docs/dashboard/world.json`.
