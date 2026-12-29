# 0057. Keep router persistence edits scoped to their owner

- Status: Accepted
- Recorded: 2026-12-29
- Related: [0051](./0051-router-navigation-coordination.md), [0052](./0052-router-owner-disconnect.md), [0053](./0053-router-edit-queue.md), [0054](./0054-router-blocked-merge.md), [0055](./0055-router-history-recovery.md), [0056](./0056-router-recovery-queue.md)

## Decision

Discard an owner's URL edits that are still queued when it disconnects. Once a navigation is dispatched, do not roll it back or manipulate its loader or application blockers; it may still commit after the owner leaves. Merge pending edits and preserve `push` if any edit requests it. Keep edits pending while an application blocker holds navigation. If reset or redirect does not confirm the requested URL, leave the store dirty unless the application restores it externally.

## Context, rationale and rejected alternatives

The recovery queue tried to make URL persistence undo an already dispatched navigation, repair its history entry, retry merged edits, and coordinate cleanup with application blockers. React Router does not expose a targeted cancellation for a running loader, and trying to synthesize one can trigger more loader work or interfere with an application's navigation decision. The smaller ownership contract is predictable: deactivation withdraws only work not yet dispatched; already dispatched work belongs to the router and may complete. A blocker is not a failure, so an edit remains pending until navigation is confirmed. A reset or redirect is an unconfirmed outcome, so persistence does not silently claim success or clear dirty state. This applies equally to both store bindings. The router provider continues to publish restored state to sibling readers together. The adapter observes generated keys and accepts a write only when its target commits. Query equality alone cannot distinguish an external redirect or another navigation to the same URL.
