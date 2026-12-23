# The Chess Club

A local chess studio built with React, TypeScript, Three.js, chess.js, and Stockfish.

## Run locally

Install a current Node.js LTS release, then run:

```sh
npm install
npm run dev
```

Open the local address printed by Vite. Run `npm run build` for a production build and `npm run lint` for lint checks.

## Available now

- Local two-player chess or a Stockfish opponent with adjustable strength.
- 3D and 2D boards with shared game state, camera presets, rotation, zoom, and board flipping.
- Legal-move highlights, promotion choices, undo, move history, and engine-backed move suggestions.
- A local game library with notes and move-by-move review.
- Three color settings, a custom background image, and locally selected music with playback controls.

The current game, saved games, notes, selected theme, board view, and camera preset are stored in the browser. Background images are stored there when space permits; oversized images last only for the current page session. Music files remain on your device and must be selected again after a reload. Browser storage can be cleared by the user or browser. The app uses online-hosted fonts, so they may fall back when offline.

## Planned, not yet implemented

Online games and spectators, chess clocks, puzzles, in-depth analysis and coaching, opponent playing styles, richer 3D environments and piece sets, animations and sound effects, and full offline installation are future work.

## License notice

Stockfish is distributed under GPL-3.0. Review its license and source-distribution requirements before distributing this application.