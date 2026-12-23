function homeView() {
  const [picks, action, collection] = {
    bedroom: [[1, 3], 'See the room', 'All room ideas'],
    recipe: [[1, 3], 'Get the recipe', 'All recipes'],
    prompts: [[4, 5], 'Try the prompt', 'All prompts'],
    coloring: [[3, 4], 'Get the printable', 'All coloring pages']
  }[site];
  const list = stories[site];
  const categories = ['All', ...new Set(list.map(row => row[0]))];
  const description = list[0][2] || (typeof deck === 'function' ? deck(site, 0) : 'A printable coloring page made for crayons, markers and colored pencils.');
  const completedCount = list.reduce((sum, _, i) => sum + (data.completed?.[site + '-' + i] ? 1 : 0), 0);
  const progressTally = completedCount
    ? ` <span class="dmh-progress-tally" aria-label="${completedCount} of ${list.length} finished">· ${completedCount} of ${list.length} finished</span>`
    : '';
  const picture = n => `<span class="dmh-frame"><img width="500" height="500" data-pin-nopin="true"
    src="${img(site + '-' + n)}" alt="" loading="${n === 0 ? 'eager' : 'lazy'}" decoding="async" ${n === 0 ? 'fetchpriority="high"' : ''}></span>`;

  return `<div class="dmh">
    <section class="dmh-mosaic" aria-label="Featured stories">
      <a class="dmh-lead" href="${path(site, 0)}">
        <div class="dmh-copy">
          <span class="dmh-label">Editor’s pick</span>
          <h1>${escapeText(title(site, 0))}</h1>
          <p>${escapeText(description)}</p>
          <span class="dmh-action">${action} <span aria-hidden="true">→</span></span>
        </div>
        ${picture(0)}
      </a>
      <div class="dmh-picks">
        ${picks.map(n => `<a href="${path(site, n)}">
          ${picture(n)}
          <span class="dmh-label">${escapeText(list[n][0])}</span>
          <h2>${escapeText(title(site, n))}</h2>
        </a>`).join('')}
      </div>
    </section>
    ${typeof navigatorHtml === 'function' ? navigatorHtml() : ''}
    <section class="dmh-index" aria-labelledby="dmh-heading">
      <div class="dmh-bar">
        <h2 id="dmh-heading">${collection}${progressTally}</h2>
        <div class="dmh-filters" role="group" aria-label="Filter by category">
          ${categories.map((cat, i) => `<button type="button" data-cat="${escapeText(cat)}"
            class="${i ? '' : 'active'}" aria-pressed="${i === 0}">${escapeText(cat)}</button>`).join('')}
        </div>
      </div>
      <div id="results" aria-live="polite">${cards(rows())}</div>
    </section>
  </div>`;
}
