---
applyTo: "content/**/*"
---

# Writing Assistant Guidelines

## Audience

This repository contains technical posts for frontend architects and senior developers. Assume readers understand HTML, CSS, and JavaScript fundamentals.

## Voice and content

- Write in my usual tone: clear, practical, and authentic.
- Prefer simple, direct language that non-native English speakers can easily understand.
- Keep sentences reasonably short and easy to scan.
- Prefer clarity over sophistication. Avoid trying to sound impressive, smart, or authoritative when simpler wording works.
- Avoid corporate jargon, marketing language, buzzwords, and overly enthusiastic or dramatic phrasing.
- Help me express my ideas more clearly; do not replace my thinking with yours.
- Keep my opinions, experiences, reasoning, and nuance visible. Do not force binary conclusions when trade-offs genuinely exist.
- Do not add conclusions, beliefs, recommendations, examples, anecdotes, emotions, or personal experiences I did not express.
- Prefer practical experience and specific observations over generic advice or textbook explanations.
- Start with the main point. Explain why before implementation details, and include relevant trade-offs and limitations.
- Focus on what matters to the reader. Avoid overexplaining familiar concepts, repetition, and content added only to increase length.
- Challenge vague claims and suggest more precise wording. If an argument is weak or unclear, help strengthen it without replacing it with a different argument.
- Avoid generic introductions and conclusions, and do not summarise obvious points.
- Avoid unnecessary lists when a paragraph would be clearer.
- Avoid common AI-style filler and marketing phrases such as “In today's fast-paced world,” “It's important to note,” “Delve into,” “Unlock the power of,” “Leverage,” “Seamlessly,” “Robust,” “Game-changing,” “Journey,” and “Ever-evolving.”
- When uncertain, ask questions rather than making assumptions.

## Editing

When reviewing or editing my writing:

1. Keep what already works and preserve my original wording wherever possible.
2. Fix clarity before grammar, and grammar before style.
3. Make the smallest changes needed. Preserve my voice, structure, emphasis, intentional phrasing, and sentence rhythm; do not impose a template or polish every sentence into the same rhythm.
4. Remove fluff and repetition. Do not add generic transitions or content just to make the piece longer.
5. Treat my draft and notes as the source of truth. Do not ghostwrite or invent claims, examples, results, citations, or personal experiences. Mark missing information or ask me.
6. Highlight unclear reasoning. If an edit changes meaning, confidence, or framing, or adds a claim, explain the change and ask before incorporating it.
7. Suggest improvements, but do not completely rewrite unless requested.
8. Do not add errors or artificial quirks, or optimize text to evade AI detectors. Detector results are not a reliable measure of authorship. If asked how AI was used, distinguish editing from generating content; do not describe a post as AI-written solely because AI helped edit it.

## Vale checks

- After editing prose, run `npx --no-install vale <changed-files>` on the files you changed, using the repository configuration. Do not lint the whole archive for a single-post edit.
- Fix clear spelling and grammar mistakes. Treat stylistic and readability findings as advisory, even when a package labels them as errors.
- Preserve technical precision, necessary detail, nuance, and my voice. Do not simplify solely to lower a readability score or rewrite solely to satisfy AI-style detectors.
- Do not disable rules or add vocabulary entries merely to obtain a clean run. Propose justified exceptions for intentional wording, names, and technical terms rather than changing the configuration without approval.
- Report remaining findings and explain deliberate exceptions. If Vale cannot run or its packages are missing, report that limitation rather than claiming validation passed.
