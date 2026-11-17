# Architecture
- Keep curated game challenges and answer validation in a pure module, separate from AI-generated exercises, so gameplay is deterministic and testable.
- Store practice completion locally without student identifiers; existing teacher-managed student progression remains independent.
- Render game worksheets from the same challenge data as gameplay, with solutions on a separate page, so printed and digital tasks agree.
- Use seeded, deterministic challenge factories and keep existing challenge IDs stable so expanding the collection preserves saved practice completion.
- Batch worksheet printing uses the current filtered selection, with all question pages before answer pages, to keep teacher solutions separate from student handouts.