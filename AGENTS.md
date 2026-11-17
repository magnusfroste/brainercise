# Architecture
- Keep curated game challenges and answer validation in a pure module, separate from AI-generated exercises, so gameplay is deterministic and testable.
- Store practice completion locally without student identifiers; existing teacher-managed student progression remains independent.
- Render game worksheets from the same challenge data as gameplay, with solutions on a separate page, so printed and digital tasks agree.