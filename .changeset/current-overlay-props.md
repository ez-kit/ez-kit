---
'@ez-kit/overlay-react': minor
---

**Breaking:** Replace `OverlayViewProps<Props, Result>` with `OverlayProps<Props, Result>`. Destructure application props directly and call `overlay.close()`, `overlay.resolve(value)` or `overlay.update(patch)` on the injected `overlay` prop. Replace `useOverlayControls()` in descendants with `useCurrentOverlay<Props, Result>()`. The hook returns the same controls as the prop. The exported `OverlayControls` type now takes props before the result type.
