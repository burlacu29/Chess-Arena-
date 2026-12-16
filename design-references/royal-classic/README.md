# Royal Classic — approved visual references

User-approved design direction (16 December 2026). These files are **reference images only**, not code or imported 3D models. The preview is a visual mockup, not the live game or an authoritative chess position.

| File | Purpose |
| --- | --- |
| [curtain-wall.webp](curtain-wall.webp) | Main reference: dark luxury curtains, wall panels, amber light and subtle library at the sides |
| [lamp.png](lamp.png) | Ornate cylindrical brass lantern, warm amber light |
| [bookshelf.png](bookshelf.png) | Dark wooden bookcase, leather-bound books, brass details and illuminated shelves |
| [plant.png](plant.png) | Separate decor reference; **do not** add this plant back to the targeted wall |
| [approved-preview-90deg.png](approved-preview-90deg.png) | User-approved overall direction for the frontal black-piece view |

## Implementation brief for Codex

- Work in the existing Chess Arena repository and preserve current work. Start by inspecting the current Royal Classic scene and camera orientation. The targeted view is the reference labeled **90°**, with black pieces facing the viewer and the white pieces across the table.
- Replace only the dull plain brown wall and existing plant/basic lights behind the white pieces in this view. Use a dark, elegant, deeply pleated curtain, warm amber pools of light, brass lantern details and the library/paneling at the edges, following the provided references and approved preview.
- Build the decorative elements as believable 3D geometry/materials and lighting where appropriate, not as a flat overlay that covers the board. Keep the environment stationary in world space while the camera rotates; avoid abrupt changes or clipping between angles.
- Preserve the existing chessboard, pieces, table, camera perspective, sizes, game UI and gameplay. Do not copy any incidental chess-piece positioning, shape, gold markings or camera deviations from the generated mockup. The approved change is the environment behind the pieces, not the board or table.
- Do not modify Royal Zen, Royal Futuristic, or the unrelated interior walls. The redesigned wall may naturally be seen from adjacent angles in a continuous 3D scene, but do not redesign those other views.
- Before publishing an implementation, run the usual project checks and provide a screenshot at 90° and a neighboring angle for the user's review.

This reference-only commit intentionally contains no changes to game code.
