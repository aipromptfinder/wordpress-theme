# Daymark multipurpose theme plan

**Starting point** — Daymark 1.6.2 in `build-1.6.2/daymark`. This is a proposed roadmap. Keep that ZIP as the rollback version. Work locally in a separate release directory. No Drive upload, remote push, email campaign or production deployment is part of this plan.

## The publishing experience

Set a default niche once per WordPress site. For each post, choose a format independently. A home decor site can publish a recipe, a recipe site can publish a kitchen makeover, and both can publish ordinary stories. Changing the site default must leave existing articles intact.

Keep three choices separate.

| Choice | Controls | Example |
|---|---|---|
| Site niche | Homepage sections, category labels, suggested formats and signup defaults | Home decor |
| Post format | Required fields, reader tools, card layout and structured data | Room makeover |
| Design preset | Typography, colors, spacing and image treatment | Warm linen |

Build on the existing homepage topic, eight design presets, native recipe blocks and Field Guide editor. Keep one codebase and independent WordPress installations. No shared subscriber database or mandatory plugins.

## Formats to support

| Format | What the writer adds | What the reader can do |
|---|---|---|
| Standard article | Title, featured image, introduction, headings, paragraphs and optional images | Read, jump to a heading, save a photo on Pinterest |
| Home decor | Room photos, palette, makeover steps, optional product links and budget | Compare before and after, copy a color code, browse the room's shopping list |
| Recipe | Existing recipe block, ingredients, times, servings and photographed steps | Jump to the recipe, check ingredients and follow visual steps |
| AI image prompts | Example image, exact prompt, optional negative prompt, model and aspect ratio | Copy the exact prompt or a variation |
| Coloring pages | Preview image, printable PDF or image, paper size and difficulty | Preview uncropped art, print or download the correct file |
| Product roundup | Photo, product name, reason for inclusion, optional price with checked date and merchant link | Compare items and follow a clearly disclosed merchant link |
| Any other niche | Standard article plus optional gallery, checklist, steps, downloads or product cards | Use only the tools relevant to that post |

Shopping is assumed to mean outbound product or affiliate links. Inventory, payment collection, tax, order management and checkout would require a separate decision.

## Proposed paste-to-WordPress workflow

**Assumption to confirm** — the writer wants to paste prepared HTML into WordPress and visually edit the result. Start with a manual paste. Do not assume an email inbox, automatic publishing or an outside AI service.

1. In Posts → Add New, choose **Start with a template**, **Paste HTML** or **Blank article**. Existing editing remains available.
2. Paste only the article body. Offer a downloadable example and a copyable HTML outline for each format. Accept ordinary HTML without Daymark-specific markers.
3. Show a preview of the cleaned article, a list of excluded elements and any missing assets. Never execute pasted HTML. Strip scripts, event handlers, styles, forms, embeds and unsafe URLs before preview or storage. Use a strict allowlist and WordPress sanitization on the server.
4. Map headings, paragraphs, lists, quotes, links and figures into editable core blocks. Resolve existing Media Library images by verified attachment ID or local URL. Flag unresolved photos for selection. Never fetch arbitrary URLs automatically.
5. Offer explicit mappings for specialty fields. For example, the writer selects the ingredients list and numbered directions for a recipe. Show the output before converting. Preserve ambiguous content as normal blocks. Report anything that cannot be mapped.
6. Insert into a new draft by default. In an existing draft, insert at the cursor with one undo action. Never silently replace a published article. Use native WordPress capabilities, revisions, autosave and nonces. Keep publishing a separate editorial action.
7. Preview phone and desktop layouts. Check title, featured photo, image descriptions, step order, destination links, disclosures and schema. Let the writer correct warnings and publish through WordPress.

### Example input for the first test

```html
<p>A small bedroom feels calmer when every lamp has a job.</p>
<h2>Start at the bedside</h2>
<p>Place the reading light just above the height of your shoulder.</p>
<ul>
  <li>Measure the nightstand before buying a lamp.</li>
  <li>Keep the switch within reach from the bed.</li>
</ul>
```

Expected result is two editable paragraphs, one heading and a two-item list in the original order. The writer adds a room photo from the Media Library. Daymark supplies the title layout, Pinterest link and navigation. The writer never has to paste theme CSS or JavaScript.

## Shared design and engineering rules

- Keep the visual-first homepage and 60/40 desktop reading layout where photos are available. Stack on mobile. Preserve a readable text-only layout. Use a taller recipe hero and uncropped coloring sheets where appropriate.
- Keep Pinterest Save on eligible public images. Exclude private and password-protected posts. Preserve the separate Field Guide moodboards. Do not restore the old Keep overlay.
- Keep steps, recipes, prompts and printable controls together. Place ads, newsletter forms, related links and polls between complete sections. Reserve image and ad dimensions. Preserve category-matched freebies and the existing subscriber privacy controls.
- Keep reusable content in core blocks wherever possible. Provide a conversion to readable core blocks for specialty cards before a theme switch. Avoid proprietary shortcodes for new content.
- Generate structured data from the visible fields. Use the existing Recipe support for complete recipes and Article for ordinary posts. Respect the schema toggle and external schema detection. Never invent ratings, prices, authors or health claims.
- Load editing tools only in the editor and format-specific assets only on relevant pages. Target under 50 KB of theme CSS and JS combined and under 12 KB gzipped theme JS per page. Measure with and without ads separately.

## Delivery order and acceptance tests

| Stage | Deliverable | Acceptance test |
|---|---|---|
| 1. Local prototype | Standard article and recipe paste workflow, plus one home decor example | Paste, preview, edit, undo, save and reopen. Compare text and step order. No changes to existing published posts. |
| 2. Shared settings | Site defaults, per-post format picker, preset independence and fallback | Publish a recipe on the decor demo, change the site's design preset and confirm the recipe remains intact. |
| 3. Specialty cards | Room, prompt, printable and optional shopping blocks | Test copy fidelity, print dimensions, download links, disclosures and empty fields. |
| 4. Regression and release | Local installable ZIP, sample HTML pack, setup guide, test report and rollback notes | Verify fresh installation and upgrade from 1.6.2, existing settings, all four demos and a generic fifth niche. |

At every stage, test 320, 390, 820 and 1280 pixel layouts, keyboard navigation, long titles, missing images and ordinary posts. Check draft permissions with contributor, editor and administrator roles. Verify no reader-facing editor assets, no duplicate schema and no public subscriber data. Test the final build on a private production-like WordPress stack before rollout.

**First milestone** — a writer can paste one ordinary article and one recipe, correct both in the native editor, and preview both on a phone without touching source code or installing a plugin.
