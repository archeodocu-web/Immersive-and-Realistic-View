## 0.4.5-alpha.4
- Fixed the interaction between the soft vision boundary and Darkness: when both are enabled, boundary opacity is applied relative to the configured Darkness strength, so the boundary no longer forces the entire outside area to black.
- Kept the Darkness strength as the target level beyond the vision edge while the boundary width controls the fade approaching it.
- Serialized settings writes to prevent rapid slider or checkbox changes from completing out of order and overwriting a newer token profile.
- Added German and English help text describing the combined behavior.

## 0.4.5-alpha.2
- Fixed wall-echo rendering across PixiJS Graphics API variants used by Foundry releases.
- Uses `stroke(style)` on PixiJS 8 and falls back to `lineStyle(width, color, alpha)` on older PixiJS versions.
- Avoids chaining Graphics path methods, preventing the `lineTo(...).stroke is not a function` runtime error.

## 0.4.5-alpha.1
- Added automatic wall-contour echoes for blinded tokens with active native Feel Tremor detection or a Tremorsense Vision Mode.
- Wall segments are clipped to the relevant Tremorsense radius and rendered as subdued, pulsing cyan outlines.
- The overlay updates with token movement and scene wall changes without modifying native vision or Fog of War.

## 0.4.4-alpha.2
- Kept the existing settings panel layout and removed the separate tab navigation.
- Integrated the Blur controls as one additional section in the existing panel.
- Retained configurable blur strength, blur radius, and fade distance beyond the vision edge.
- The union of selected tokens' nominal vision ranges remains sharp.

## 0.4.3-alpha.1
- Rebased on the Alpha 0.4.2 `ApplicationV2` panel and retained the floating translucent window style.
- Added native Foundry vision enable/range/mode controls using TokenDocument updates and `updateVisionMode`.
- Added multi-token editing: the panel lists all selected tokens and applies the first selected token's profile to the selected group.
- Added a dedicated adjustable vision-edge transition zone and black opacity control.
- Added fine-to-coarse distance pixel sizing while retaining the prior per-cell dissolve shader.
- Retained independent Immersive View and Darkness controls.
- Added a Tremorsense-only Echo option that enables native Feel Tremor detection when registered and displays an expanding echo pulse. Actual geometry-aware wall reflections are not yet implemented.

## 0.4.2-alpha.1
- Added an independent per-token Darkness mode to darken the scene beyond the selected token's nominal vision range.
- Added controls for enable/disable, darkening onset (as a percentage of token range), and darkness strength.
- Darkness is applied independently of Realistic View and Immersive View.
- Clarified that the radial darkness post-process is not yet clipped to wall-blocked visibility polygons and does not replace Foundry Fog of War.

# Changelog

## 0.4.5-alpha.3
- Added live wall-profile recognition using Foundry V14 `WallDocument.getWallCategory()` and current document data.
- Distinguishes normal, terrain, invisible, ethereal, blank, window, door, and secret-door wall categories.
- Distinguishes closed, open, and locked doors with separate Tremorsense echo signatures; open doors show their threshold/jambs.
- Windows return a double glass-like contour; secret doors retain an ordinary-wall signature until discovered.
- Redraws wall echoes immediately on `createWall`, `updateWall`, and `deleteWall`, in addition to the live ticker refresh.
- Reads wall properties on each update so door state and wall type are not cached.


## 0.4.1-alpha.1
- Reworked Realistic View from a continuous radial pixelation blend to a token-anchored pixel-cell dissolve.
- Pixel cells now receive staggered, stable fade thresholds to reduce the visible circular wave/ring.
- The former transition-width control is now labelled Pixel Dissolve Spread and controls the variation between individual block fade points.
- Reduced the default maximum pixel block size to 12 px and limited the slider to 24 px for finer mosaic detail.
- Immersive View remains a separate effect and can still be enabled independently.

## 0.4.0-alpha.1
- Added a dedicated IRV eye control to the Token scene controls.
- Added per-token Realistic View and Immersive View profiles.
- Added English and German localization.
