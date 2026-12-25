---
'@ez-kit/store-core': minor
'@ez-kit/store-persist': minor
'@ez-kit/zu-store': minor
'@ez-kit/va-store': minor
---

Use `persist={{ url: isSelected }}` on a store Provider to suspend query synchronization for a mounted view. Pending URL writes are cancelled when the last enabled Provider disconnects. Other persistence sources and the cached instance stay active.
