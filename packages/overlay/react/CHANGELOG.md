# @ez-kit/overlay-react

## 0.2.0

### Minor Changes

- da031f6: **Breaking:** Replace `OverlayViewProps<Props, Result>` with `OverlayProps<Props, Result>`. Destructure application props directly and call `overlay.close()`, `overlay.resolve(value)` or `overlay.update(patch)` on the injected `overlay` prop. Replace `useOverlayControls()` in descendants with `useCurrentOverlay<Props, Result>()`. The hook returns the same controls as the prop. The exported `OverlayControls` type now takes props before the result type.

## 0.1.0

### Minor Changes

- 80d6842: Add provider-scoped React overlays with typed view props and results, live prop updates, an importable controller, and distinct result and removal promises. The HeroUI adapter ships with the package. The shadcn registry copies editable wrappers and styles into the application.
