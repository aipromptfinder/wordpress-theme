# Daymark 2.3.0

## Changes in 2.3

In the Customizer, select a diagram under Header and mobile navigation or Footer. Choose the mobile menu position independently. The recipe toolbar now copies unchecked items, keeps keyboard focus after scaling and includes cooking notes in the takeaway sheet.

Use Affiliate products to create a published item. Enter the HTTPS merchant URL, optional price, thumbnail and excerpt. Place `[daymark_product id="123"]` or `[daymark_compare ids="123,456"]` in a Shortcode block with your own IDs. The optional Core plugin keeps these shortcodes available after switching themes.

Pinterest Save click counting is off by default. Enable it in Modules to show totals in Overview. It counts guest clicks, including repeats, rather than verified saves. Visitors sending Do Not Track or Global Privacy Control are excluded. The counter stores a total per post. Shared abuse controls use short-lived request limits. Disabling the module stops new counts. Permanently deleting a post removes its total while the theme is active. Review consent requirements before enabling analytics.

When Guardian owns search appearance, a blank description falls back to the manual excerpt, then the recipe summary. Security Center shows WordPress update and scheduler information. Check external cron execution separately if page-triggered cron is off.

Install daymark-2.3.0.zip under Appearance > Themes. The optional daymark-core-2.3.0.zip installs under Plugins. Install the plugin before switching away from Daymark if you need portable content. With Daymark active the theme supplies the shared modules. With another theme Core supplies the dynamic blocks, field guides, search fields, and existing subscriber privacy, retention and delivery jobs. It uses the existing records in place. It does not provide new signup forms, advertising or Daymark admin screens under other themes. Test styles and plugin compatibility on staging.

Use Appearance > Customize > Theme Design & Presets to set colors, typography, header, homepage, article and footer options. Layout controls refresh the preview and are separate from the palette JSON. Page cache adapters can subscribe to daymark_design_changed with the blog ID. Clear stale full pages after deployment.

Post editors can configure Pinterest sharing, search appearance, and optional recipe equipment, substitutions, storage and nutrition notes. The search controls defer to detected external SEO owners. Use Ad Slots to exclude post or category IDs. Confirm each script change after reviewing the provider. Customizer previews suppress scripts. The overview lists aggregate signup counts from retained records only.

Published, non-password-protected standard and recipe posts use Pinterest Save on the hero, qualifying inline photos and recipe step photos in place of The Cut. The link opens Pinterest with the post URL, full-size photo and description only after a click. Pinterest needs publicly reachable URLs to fetch the photo. No Pinterest script is loaded.

## Recipe posts

In Posts → Add New, enter the dish name as the title and set a featured photo of the finished dish. Use a high-resolution image at least 1200 pixels wide where possible. Insert **Daymark Recipe** as one top-level block on a single-page post. Enter the summary, prep and cooking minutes, serving count, course and cuisine. List one measured ingredient per line. Use Add step for each instruction and choose a short title and optional Media Library photo. Reorder steps with Move up and Move down.

Readers can jump to the card, expand Visual contents, follow a photo to its instruction and check off ingredients. Checkmarks reset on reload. Total time is the sum of prep and cook minutes when both are provided. Include all waiting time in the appropriate field or leave time fields empty.

The existing schema switch controls Article and Recipe. Daymark emits Recipe when a single top-level card has an ingredient and a completed step, a post title and a featured image. Otherwise Article remains the fallback. Detected external SEO managers suppress Daymark JSON-LD. Check the published URL with Google's Rich Results Test. Ratings and nutritional values are never invented.

Existing prose recipes require manual conversion. Back up first. This is a theme-provided dynamic block. Its data stays in post content when switching themes, but rendering requires Daymark or the optional Core plugin.

## Security upgrade and recovery

No plugins required. Use WordPress 6.6+ and PHP 8.0+. Back up the database, uploads and theme first. Test a restore on private staging. Upload the ZIP under Appearance → Themes and replace Daymark in place. Open Theme Growth Engine → Security Center and confirm storage is ready. The automatic migration adds subscriber metadata and request counters without clearing previous settings. Verify forms on each site before enabling traffic.

Give each installation its own MailerLite token. Set DAYMARK_MAILERLITE_TOKEN through the host environment or define the same constant in wp-config.php before WordPress loads. The constant takes priority, then the environment, then the old database setting. An explicitly empty server value disables fallback. Verify the source in Security Center and confirm delivery with a test subscriber before revoking the previous credential at MailerLite. The database copy remains until cleared separately. Never put secrets in theme files or exports.

Use Tools → Export Personal Data or Erase Personal Data for local subscriber records. Handle MailerLite separately. Retention defaults to zero (no automatic deletion). Confirming 1–3650 days permanently removes older synced rows in hourly batches of up to 250. Pending rows stay. Verify WP-Cron runs. Restrict CSV access and keep downloads outside public directories. New signups record the source post and notice version.

Security Center lists up to 50 settings events with user IDs. Pause theme ads there or define DAYMARK_DISABLE_ADS as boolean true in wp-config.php. Purge page caches. Review all saved scripts before resuming. Only trusted administrators with unfiltered_html should edit ad code. The switch does not control scripts from other sources.

Keep the four sites in separate hosting accounts or isolated environments with distinct database users, salts, administrator credentials and backups. Verify MFA, updates and restore access with the host. If compromise is suspected, isolate the site, preserve logs, restore a known clean backup, rotate credentials and review administrators before reopening. This theme does not clean up an existing compromise.

For rollback, pause traffic and ads, export recent signups securely, restore the previous verified theme ZIP and matching plugin state and purge caches. Older releases may handle ads and secrets differently. Review old settings before reopening. Leave added columns in place. Restore a database snapshot only with a plan to reconcile later posts and subscriptions.

## Visual reading

Reading typography in Theme Growth Engine controls the 60/40 post layout. Featured images sit beside titles and short opening paragraphs on desktop. On phones they stack vertically. In long posts, add a native Image block immediately after its supporting paragraph for the same treatment. Field Guide chapters also use 60/40. Posts without a featured image retain a single column. Short posts keep their poll, signup and related links after the instructions. Choose the Coloring pages topic to show uncropped illustrations.

## Shared editorial homepage

Enable Editorial homepage under Theme Growth Engine. Under Appearance → Customize → Site Identity choose Homepage topic. Use Bedroom decor, Recipes, AI image prompts, Coloring pages or Editorial. This changes the headings and story link labels in one shared layout. Each installation uses its own site title, menu, posts, categories and featured images.

Set Settings → Reading → Blog pages show at most to 10 for a lead, four supporting stories and a five-story gallery. Publish a post or pin one as sticky to feature it. Use high-resolution featured images and short manual excerpts. Readers can tap hearts to save links in browser storage and open the header heart to manage them. No account is required. Demo media and the preview switcher stay outside the installation ZIP.

## Field Guide articles

Upload the ZIP in Appearance → Themes → Add New → Upload Theme. Back up the existing folder before upgrading. Keep The Cut enabled under Theme Growth Engine for downloadable moodboards.

Create a post with a featured photo and a manual excerpt. Open Field Guide · Build a chapter below the editor. Supply a unique sequential number, short label, heading, image and copy. For a hotspot, enter both coordinates as percentages measured from the left and top of the featured photo. Copy each chapter into its own Shortcode block or the classic Text editor. Next chapter clears the builder. Save the post itself to persist the inserted shortcodes. The builder does not store drafts independently.

Example using Media Library IDs from your own site

    [daymark_step n="1" label="Rug size" title="Go one size bigger" image="123" x="39" y="88" tool="rug"]Measure across the arms of your sofa.[/daymark_step]

Optional attributes include before for a matching comparison attachment ID, detail for a second image and colors for comma-separated hex values. Use the finished image as the main photo and supply a before photo with matching framing. The sizing tool suggests standard US rug sizes using sofa width only. Measure the room before buying.

Field guides use an editorial palette, a chapter directory and an inline 1000 × 1500 PNG moodboard with up to three same-origin images. Selections stay in the reader's browser. Only publish imagery you have rights to distribute. Disable The Cut to remove moodboards. Standard posts use Pinterest Save. Demo posts, images, database records and the local preview toolbar are outside the theme ZIP.


Standalone classic theme. WordPress 6.6+, PHP 8.0+. Tested on an isolated WordPress 6.8.3 / PHP 8.3 installation. No parent theme or companion plugin required.

## Pinterest Save

Standard posts support a featured image and a single local image at least 300 pixels wide in a top-level figure or image-only paragraph. Set data-no-pin on a figure or use the daymark_allow_pin filter to opt out. Field Guide moodboards remain separate.

## Install on staging

1. Back up files and database. Deactivate FB Discover Growth Engine on this site before enabling Daymark to avoid duplicate content filters, metadata and shortcodes. Existing companion settings, votes and subscribers are separate and are not migrated. Upload daymark-2.3.0.zip in Appearance → Themes → Add New → Upload Theme. Activate per site. The theme creates prefix + theme_subscribers and theme_votes tables and an hourly retry event. Switching themes retains records. The worker continues only with Core active.
2. In Theme Growth Engine → Modules review the switches. Ads, email capture, delayed signup and the automatic share row start disabled. The editorial homepage supersedes a static front page while enabled. Use Settings → Reading → Your latest posts for straightforward pagination. Assign a header and footer menu or use automatic category and information links.
3. Appearance → Customize → Theme Design & Presets offers eight looks. Switching looks replaces accent, background and radius. Adjust these after selecting a preset, check contrast and publish. Design tools imports, exports and resets only theme design values. Credentials, ads and subscriber data are excluded.
4. Set a local photo attachment ID, author biography and authority URL under Editorial. Other authors can use Users → Profile. Add a disclosure, default poll and three or four answers. In the post editor use Discover Pre-Flight Guardian for overrides, reviewer name and Start Here. Only claim an actual review. Use [fb_hook_quote]A concise takeaway.[/fb_hook_quote] in its own Shortcode block. Reader recommendations use recent posts in the Yoast or Rank Math primary category, otherwise the first assigned category. Nine eligible alternatives fill every placement. Customize the dock label with the daymark_dock_heading filter if you do not track clicks.
5. Readiness creates missing core pages as drafts. Review the legal text and contact email, publish, and select the privacy page in Settings → Privacy. Duplicate checks use standard slugs, exact titles and the WordPress privacy page setting. Readiness samples the latest 50 public articles. Use Media Library images at least 1200px wide. The robots check reflects WordPress filters. Verify the final published head and HTTP headers. Recognized SEO providers suppress theme JSON-LD. For a custom schema provider turn off Article schema or filter daymark_external_schema to true.
6. In Ad Slots preview spacing on staging. Preview is visible to visitors. Script entry requires manage_options and unfiltered_html. Sidebar units are 300×250, 300×250 and 300×600. Use 250px-high responsive creatives in content and after posts. Do not repeat network loaders or element IDs. Only use scripts appropriate for repeated slots. Sidebar HTML is hidden on phones, so configure provider-side viewport targeting too. Leave manual ads off if your provider manages insertion. Use --daymark-bottom to clear a sticky mobile ad.
7. Publish a page using the Thank You template. Configure the product, local mockup attachment ID, three benefits, price, checkout URL and duration in Offer. In Subscribers save a default headline, pitch, attachment ID, PDF URL, group ID and same-site thank-you URL. Load each desired category and save its override. The token is shared. Enable inline signup, then the delayed form. Use HTTPS. Exclude logged-in users, REST and thank-you URLs from page caching. Preserve daymark_gift, dm_until and dm_access. Unsigned legacy links require a new signup. Keep public HTML cache lifetimes below 12 hours for form nonces.
8. Test signup with a dedicated MailerLite group. The local record is saved before the API call. WP-Cron processes up to ten pending records per batch with an hourly fallback. Provider errors can pause the queue. A working scheduler, enabled email module and token are required. Inspect synced in the CSV. Set up email delivery in MailerLite separately. Protect exports and database credentials. Manage retention, removal, opt-in consent and disclosure of browser storage and hashed network identifiers. An email/category pair is unique. The browser timer remembers the earliest stored deadline for the same title and checkout URL. It cannot enforce pricing across devices or after storage is cleared. Enforce the deadline at checkout. The signup redirect authorizes displaying the download for one hour. The underlying file URL can still be shared. Use private storage for restricted files.

## Mobile and PageSpeed checks

- Use a logged-out, cold-cache production-like URL with compressed local media. Keep the header logo and content images dimensioned. Ordinary top-level paragraphs give predictable inserts. Deeply nested blocks are skipped and very short articles may cluster cards. Guest speed mode removes jQuery, which can affect plugins that depend on it. Check their front-end behavior before launch.
- Test a real phone and Facebook WebView. Append ?fbclid=demo or ?utm_source=discover to simulate context. Detection is heuristic. After 35% scroll rapidly upward to test the dock. At 70% in Facebook mode test the next-story pill. Pass the inline form and wait 25 seconds. Discover requires at least 60% progress as well. The panel respects 14-day dismissal. Traffic classification uses a small inline script before the masthead. Permit it in your CSP and exclude it from script delay. The main bundle is deferred. The editor and Customizer scripts do not load for normal visitors.
- Run PageSpeed Insights and three mobile Lighthouse passes before and after ads. Check the median score, LCP element, layout shifts, and the Network request count including icons and third-party scripts. Inspect interaction latency with the poll, navigation and forms. Monitor field INP, LCP and CLS after launch. Targets are 95–100 mobile, ≤15 requests and 0.00 CLS. Hosting, content, plugins, consent tools and real ad creatives can change those results.
- Confirm one high-priority hero, no duplicate Article markup, valid author and dates, max-image-preview:large, and correct storage and download redirects. Test a fresh session, declined consent, keyboard access and countdown expiry. No placement or score guarantees eligibility for ads or Discover.

For development, edit assets/js/main.js and regenerate assets/js/main.min.js with terser assets/js/main.js -c -m -o assets/js/main.min.js. Only the minified front-end bundle is enqueued.
