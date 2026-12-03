---
title: "ASCII Geometry and Gentle Motion"
description: "Notes on simulating wind, growth, and organic flora using nothing more than a fixed-width character grid."
planted: 2026-10-22
tended: 2026-12-01
stage: "budding"
tags: ["ascii", "creative-coding", "react"]
---

Text grids are surprisingly expressive. Even without color gradients or shaders, a handful of characters—`/`, `\`, `|`, `*`, `@`, `~`—can suggest pine canopies, swaying stems, and blooming petals.

The trick to making ASCII art feel alive rather than jittery is **restraint**:

1. Keep trunks and roots anchored so the silhouette stays legible.
2. Oscillate only the upper canopy and flower heads using a slow sine wave.
3. Let cursor proximity nudge nearby stems or open a closed bud (`o` -> `*` -> `@`).

Every frame is still plain text, selectable and crisp on any display.
