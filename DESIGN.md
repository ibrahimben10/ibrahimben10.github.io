# Design: « Shōnen »

Pinned by the owner (December 2026): a shōnen manga, cover colours, flying 3D panels, replacing the night observatory entirely.

- **World:** a manga cover and its chapters. Paper and ink; three cover flats: red, yellow, blue. Night mode is the inverted page (white ink on black paper); the contact section is the last page, inverted again.
- **Type:** Dela Gothic One (display, titles, sound effects), Zen Kaku Gothic New 400/700 (text), IBM Plex Mono (code and data only).
- **Signature:** the hero is a cover: the name in heavy type with a paper halo, the surname on a tilted red flat, the statement in a speech bubble, the portrait in a slanted panel over a yellow flat, speed lines behind, and a three.js field of manga panels drawn in code (speed lines, screentone, katakana SFX, waves, heartbeat, graphs, code) drifting through it.
- **System:** panels have a 3px ink border and 4px corners; the four worlds form one manga page with slanted gutters (clip-path). Headings carry one word on a tilted yellow flat. Chips and tags are small ink boxes. Sound effects (ドン, ゴゴゴ, バーン) sit in the margins, decorative and aria-hidden.
- **Colour roles:** red (deep #D52D22 under white text) for the main action and labels; yellow as highlight under ink text; blue for the second flat. Text contrast ≥ 4.5:1 in both themes.
- **Motion:** the 3D panels fly in once and drift; pointer parallax; reduced motion renders one still frame; no WebGL shows a static SVG of panels. Panels lift on hover; the reveal is a short slam.
