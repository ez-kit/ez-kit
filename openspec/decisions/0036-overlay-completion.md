# 0036. Overlay results settle before committed removal

- Status: Accepted
- Recorded: 2026-12-08

## Decision

Choose a result at the first close or resolve command and move the instance to closing. Settle the removal promise after the host commits removal. Preserve the chosen result during forced exit and disposal. Release pending instances on permanent provider unmount and forward render errors through React.

## Context

The caller can handle a saved value immediately and await DOM removal independently. A finite exit watchdog bounds the time a failed exit signal retains the instance.

[Overlay React design](../changes/overlay-react/design.md)
