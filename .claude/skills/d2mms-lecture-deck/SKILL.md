---
name: d2mms-lecture-deck
description: >-
  Build, convert or edit a D2MMS (Data-Driven Modelling for Mechanical Systems) lecture as a Quarto revealjs deck
  (never a continuous HTML notes page) in this course's house style: GPT-4.1-style prose, definition-first math, engineering opening scenarios, examples
  and mistakes posed as questions with Show-answer folds, interactive applets, figures as SVG files. Use for any
  request to create or convert a lecture (1.2, 2.3, ...) into slides, add or rewrite slides in an existing deck,
  or check a deck against the course rules. Lecture 1.1 (lectures/Unit-1/01-vector-spaces/slides.qmd) is the
  approved model deck.
---

# D2MMS lecture deck

> **Rule: every lecture is delivered as Quarto revealjs slides, never as a continuous HTML notes page.** When a
> lecture is created, converted or rewritten (1.2, 1.3, ..., 2.x, 3.x), its content goes into `slides.qmd`
> (`format: revealjs`). The old long-form `index.qmd` notes are replaced by the short page in
> `templates/index.qmd`, which only embeds the deck. Do not add or extend lecture content in `index.qmd`, and do
> not produce a scrolling HTML page as the lecture.

Every lecture is one revealjs deck, `lectures/Unit-X/NN-name/slides.qmd`. The lecture page `index.qmd` only shows
the deck in an iframe. **Lecture 1.1 is the approved model: read `lectures/Unit-1/01-vector-spaces/slides.qmd`
before writing a new deck and match it.**

## Workflow

1. **Read the source.** The old notes page (`index.qmd`, or `git show HEAD:<path>/index.qmd` if it was already
   replaced), the 1.1 model deck, and `reference/style-sample.md`.
2. **Plan the sections** in order of dependence (each concept only uses earlier ones). One `##` divider per
   concept; slides inside it follow the section pattern below.
3. **Write `slides.qmd`** from `templates/slides.qmd`. Carry every definition, theorem, proof and example over
   faithfully. Never strip content to terse bullets.
4. **Make figures** for every geometric idea with `scripts/svgfig.py` (or by hand), saved in `figs/` next to the
   deck.
5. **Replace `index.qmd`** with `templates/index.qmd` (keep `pagetitle`, `description`, the h1 and the
   `d2-lead`).
6. **Render** from the project root: `quarto render lectures/Unit-X/NN-name/slides.qmd` (and `index.qmd`). If it
   fails with "access denied" on rename, OneDrive held the file: run it again.
7. **Check in the browser** (preview server `docs`, port 8765) with `scripts/check_deck.js`: 0 math errors, every
   applet mounted, no slide taller than 700 px with folds closed **and** open. Fix overflow with `{.small}` or
   `{.smaller}` on the slide heading, or by splitting the slide.
8. **Report** what changed, what was checked, and what was not. Commit only when the user asks.

## Section pattern

Each `## Concept {background-color="#00100F"}` section, in this order:

1. **Opening scenario slide** (no "Motivation" label). 3–4 sentences of engineering context that end by naming
   the new term in bold: "In mathematical terms, we express these lists as **vectors**."
2. **Definition** in a box: `::: {.def data-title="Definition · Name"}`.
3. **Theorem** in a box (`{.thm data-title="Theorem k · Name"}`), proof in a `<details><summary>Proof</summary>` fold.
4. **Link to the known**: a fold that checks the new idea against something students know (e.g. "Verification:
   2D and 3D arrows satisfy all eight axioms").
5. **Examples as questions**: `**Question.** ...` then `<details><summary>Show answer</summary> ... </details>`.
   Every worked example, including mechanics examples (setup visible, computation folded).
6. **Applet slide** (if one exists): `[**Question.** what to look for]{.question}` then
   `<div class="viz" data-viz="name"></div>`. Widget names are the `W.name = {` entries in `assets/js/la-viz.js`.
7. **Key point**: `::: keypoint` with a 2–3 sentence summary, as the last element of the section.

After all concept sections: `## Mistakes to Avoid` (one `### Test k` slide each: question, then a Show-answer fold
with the reason and a `Fix:` line), then `## Materials and References`. **No Exercises section.**

## Content rules

- **Language: GPT-4.1 style.** See `reference/style-sample.md`. Smooth, connected textbook prose; medium-length
  sentences joined by transitions ("For example", "In contrast", "Consequently", "In mathematical terms");
  precise, slightly formal words; short paragraphs; no contractions; no choppy one-clause sentences; no
  dramatization or anecdotes (the instructor supplies those). Bullets only for real lists.
- **Definition-first math** in full sentences, as in the existing notes. The concept is defined before any
  mechanics equivalence is shown.
- **Concrete first, then general.** Example: change of basis starts with a 2D frame rotation $\mathbf R(\theta)$,
  then moves to a general basis matrix $\mathbf B$.
- **Matrix form throughout**: bases, maps and systems as explicit matrices
  (`\begin{bmatrix}1&1\\1&-1\end{bmatrix}`), never tuple lists such as $((1,1)^{\mathsf T},(1,-1)^{\mathsf T})$.
- **Scenarios only from what students already know** (statics, strength of materials, FE basics, earlier
  lectures). Never from untaught topics (no reduced-order models before they are taught). Do not use trusses,
  joints and bars, strain gauges or invented sensor stories; prefer the FE model, beam deflection, supports,
  cantilever load cases, simple 2D geometry. Keep one thread of scenarios through the lecture.
- **Forward pointers** name where an idea is used later ("Lecture 1.2", "Lecture 2.2", "Unit 7").
- **Figures** for every geometric idea; one idea per figure; vectors with positive components so guide lines
  do not run off the axes; axes solid, guides dotted.
- **Only key content**: key formulations, concepts, mistakes and questions. Parsimony: if removing an element
  costs no understanding, cut it.
- **Do not** humanize the text (no conversational rhythm, contractions or "Here's the point"); the user rejected it.

## Deck mechanics

| Need | Markup |
|---|---|
| Section divider | `## Title {background-color="#00100F"}` |
| Slide | `### Title` (`{.small}` = 80 % text, `{.smaller}` = 72 %) |
| Two columns | `:::: {.columns}` / `::: {.column width="60%"}` ... `:::` / `::::` |
| Figure | `![](figs/name.svg){fig-alt="..."}` (fills a column automatically) |
| Fold | `<details><summary>Show answer</summary>` + blank line + content + `</details>` |
| Applet | `<div class="viz" data-viz="span"></div>` |

Shared files (edit once, all decks change): theme `assets/slides/d2mms-slides.scss`, settings
`assets/slides/deck.yml`, header `assets/slides/slides-head.html` (password gate, applet loading and redraw).

## Gotchas

- **Never write LaTeX through a bash heredoc or `sed`**: Git Bash collapses `\\` to `\`, which turns matrix rows
  `1&1\\1&-1` into one row. Use the Write/Edit tools, or a Python script saved to a file.
- An HTML comment `<!-- -->` between slides creates an empty slide. Put notes in YAML `#` comments in the header.
- The deck front matter must contain `format: revealjs` and
  `metadata-files: [../../../assets/slides/deck.yml]`. Do not add a `_metadata.yml` with `format: html` in a unit
  folder: it makes Quarto also render the deck as HTML and the two outputs clash. Unit page settings live in
  `lectures/Unit-X/_page.yml`, loaded by each `index.qmd` with `metadata-files: [../_page.yml]`.
- Paths in `deck.yml` and `_page.yml` resolve relative to the document, so every deck must sit at
  `lectures/Unit-X/NN-name/`.
- Reveal shows lists as inline blocks; the theme fixes this inside folds. Text right after a list elsewhere needs
  a blank line.
- Applets measure their canvas after each slide transition (`la-viz:resize`). A custom applet that sizes its own
  canvas must use `offsetWidth/offsetHeight`, not `getBoundingClientRect()`, or it distorts during transitions.
- The first overflow measurement after a reload can be wrong while fonts load: re-measure one slide before fixing.
- `_quarto.yml` renders `lectures/Unit-*/*/slides.qmd`; other deck file names are not built.
