---
'@ez-kit/form-heroui': patch
---

Keep `NumberField` controlled when cleared and store `undefined` for an empty value. Use `commitBehavior="validate"` by default so the input displays the form's value even when it falls outside the configured bounds. Set `commitBehavior="snap"` to opt in to clamping and step snapping. Prevent selection of disabled options in plain `SelectField`.
