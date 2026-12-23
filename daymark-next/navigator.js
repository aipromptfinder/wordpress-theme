/* Outcome Navigator — two quick questions produce one tailored guide recommendation.
   Every guide 0..5 in every edition is reachable; links carry one-shot intent payloads. */
const NAVIGATOR = {
  bedroom: {
    heading: 'Find the right room upgrade',
    intro: 'Answer two quick questions and we’ll point you to one guide—plus the planner built into it.',
    questions: [
      { label: 'Where are you starting from?', options: ['Renting a room', 'I own my place', 'A tiny or odd space'] },
      { label: 'What do you want to fix first?', options: ['The whole room', 'The bed', 'The light', 'One cluttered surface'] }
    ],
    picks: [
      [0, 'Start with the full afternoon refresh: renter-friendly layers, a sample budget and a palette you can copy.', { zone: 'room' }],
      [1, 'Make the bed the focal point with a crisp striped sheet, a solid quilt and one matched pillow.', { zone: 'bed' }],
      [2, 'Fix the bedside glow first—choose a shade that hides the bulb when you sit up in bed.', { zone: 'light' }],
      [5, 'Reset one dresser in five minutes: clear it, group the essentials and leave breathing room.', { zone: 'surface' }],
      [0, 'Give the whole room a calm, cohesive pass with warm natural layers and an editable plan.', { zone: 'room' }],
      [4, 'Pair a floral quilt with warm cane and plain pillows so the pattern leads without clutter.', { zone: 'bed' }],
      [2, 'Upgrade the lamp placement and shade so reading light lands evenly across both pages.', { zone: 'light' }],
      [5, 'Anchor the surface with one dish and one vase, then keep the rest of the top clear.', { zone: 'surface' }],
      [3, 'Make a sloped ceiling work for you with a soft sage palette and low, shallow storage.', { zone: 'eaves' }],
      [1, 'Use the blue stripe to add quiet movement to white bedding while keeping the rest plain.', { zone: 'bed' }],
      [2, 'Try the paperback test and shift the lamp until the warm light clears your reading hand.', { zone: 'light' }],
      [5, 'Give the smallest surface one permanent dish for keys and rings so it stays clear for good.', { zone: 'surface' }]
    ]
  },
  recipe: {
    heading: 'Decide what to cook next',
    intro: 'Tell us who you’re feeding and what kind of plate you want. We’ll pick one tested recipe and pre-set the yield.',
    questions: [
      { label: 'Who’s at the table?', options: ['Cooking for two', 'A small crowd', 'Cooking with kids'] },
      { label: 'What do you need?', options: ['Dinner tonight', 'A slow breakfast', 'Something fresh', 'A sweet treat'] }
    ],
    picks: [
      [0, 'A bright 20-minute pasta for two, with a cook mode that keeps each step in view.', { yield: 2 }],
      [1, 'A golden stack for a relaxed morning; the batter rests while the skillet heats.', { yield: 2 }],
      [2, 'Ripe tomatoes, creamy mozzarella and torn basil—no heat required.', { yield: 2 }],
      [3, 'A small-batch tray of six cookies with soft centers and crisp edges.', { yield: 6 }],
      [4, 'Sear garlic butter skillet mushrooms for the table—browned deeply and finished with thyme.', { yield: 4 }],
      [1, 'Scale the blueberry pancakes up cleanly and keep the first batch warm while the next cooks.', { yield: 4 }],
      [2, 'Build a generous tomato platter and let everyone add their own basil, oil and flaky salt.', { yield: 4 }],
      [3, 'Double the cookie batch for a crowd and press a reserved chunk into each warm top.', { yield: 12 }],
      [0, 'A simple skillet pasta kids can help toss, with lemon and cheese tuned to the table.', { yield: 4 }],
      [5, 'Let young helpers swirl raspberry yogurt parfaits and hold the granola for the finish.', { yield: 4 }],
      [5, 'No stove and five minutes flat—chilled berry parfaits layered straight in glasses.', { yield: 2 }],
      [3, 'A quick one-bowl cookie project with clear jobs for every hand in the kitchen.', { yield: 6 }]
    ]
  },
  prompts: {
    heading: 'Choose your next prompt',
    intro: 'Pick the kind of image you want and the mood you’re after. Opening a pick loads the matching direction in the studio.',
    questions: [
      { label: 'What are you making?', options: ['A fantasy scene', 'A close-up or macro', 'A photo-style scene'] },
      { label: 'Which direction sounds right?', options: ['Warm and dreamy', 'Moody light', 'Graphic and layered', 'Surprise me'] }
    ],
    picks: [
      [0, 'Build a floating wildflower meadow with a small red-roofed cottage and warm late light.', { look: 0 }],
      [3, 'Take the palace beneath the waves with Deep sea lighting and glowing jellyfish.', { look: 2 }],
      [5, 'Cut a layered paper forest at dusk with crisp shadows and an orange fox framed by pines.', { look: 0 }],
      [0, 'Switch the floating cottage into Blue hour so a single glowing window carries the scene.', { look: 1 }],
      [1, 'Turn poppies into handblown glass with Prism light caustics across cream.', { look: 1 }],
      [1, 'Swap to Dark velvet behind the lit glass bloom for high-contrast rim light.', { look: 2 }],
      [5, 'Try First snow on the cut-paper pines for crisp tactile shadows and torn edges up close.', { look: 1 }],
      [3, 'Line the underwater arches with Pearl glow and let soft pink reflections ripple across marble.', { look: 1 }],
      [2, 'Send a vintage car down a sunlit desert highway with faded analog film haze.', { look: 0 }],
      [4, 'Use Tokyo After the Rain with Neon rain reflections and a lone clear umbrella.', { look: 1 }],
      [4, 'Add the Last train gliding between wet rooftops as a warm band of window light.', { look: 2 }],
      [2, 'Open the desert highway on Route 66 with a faded roadside diner far behind the car.', { look: 1 }]
    ]
  },
  coloring: {
    heading: 'Pick a page for right now',
    intro: 'Choose who’s coloring and how much time you have. We’ll suggest one printable—or queue a ready-to-print stack.',
    questions: [
      { label: 'Who’s coloring?', options: ['A young artist (3–6)', 'An older kid (7–10)', 'A grown-up minute'] },
      { label: 'How much time do you have?', options: ['Five minutes', 'Fifteen minutes', 'A long afternoon', 'Print a stack'] }
    ],
    picks: [
      [0, 'Bold outlines and big shapes make the friendly dinosaur quick to fill with crayons.', { mode: 'quick' }],
      [1, 'A cozy kitten and teacup add a little story without fussy detail.', { mode: 'single' }],
      [3, 'A mushroom house gives a young artist a whole tiny scene to color at their own pace.', { mode: 'detail' }],
      [0, 'Print a friendly dinosaur stack for a playdate or quiet table—roomy shapes suit little hands.', { mode: 'stack', stack: [0, 1, 5] }],
      [2, 'Heart-shaped wings and matching sections make the butterfly a satisfying older-kid page.', { mode: 'quick' }],
      [4, 'A rocket with open sky gives older artists room to add their own planets and shading.', { mode: 'single' }],
      [3, 'The mushroom house rewards patience with a round door, puffing chimney and stepping stones.', { mode: 'detail' }],
      [4, 'Queue the rocket, butterfly and sleepy bear for an afternoon coloring stack.', { mode: 'stack', stack: [4, 2, 5] }],
      [5, 'Gentle curves and quiet stars make the sleepy bear a calm screen-free wrap-up.', { mode: 'zero' }],
      [3, 'The mushroom house is detailed enough for a focused grown-up minute without feeling crowded.', { mode: 'detail' }],
      [2, 'Symmetrical wings are made for a slow, three-pencil color pairing.', { mode: 'detail' }],
      [5, 'Queue the dinosaur, mushroom house and rocket for a ready-to-print family stack.', { mode: 'stack', stack: [0, 3, 4] }]
    ]
  }
};

function navigatorIntentJson(s, guide, intent) {
  return JSON.stringify({ ...(intent || {}), docKey: s + '-' + guide });
}

function navigatorHtml() {
  const cfg = NAVIGATOR[site];
  if (!cfg) return '';
  const defaults = cfg.questions.map(() => 0);
  const [firstGuide, firstReason, firstIntent] = cfg.picks[0];
  const q = cfg.questions.map((group, qi) => `
    <div class="dmh-nav-q" role="group" aria-labelledby="nav-q-${qi}">
      <span class="dmh-nav-q-label" id="nav-q-${qi}">${escapeText(group.label)}</span>
      <div class="dmh-nav-options">
        ${group.options.map((label, oi) => `<button type="button" data-nav-opt="${qi}-${oi}" aria-pressed="${oi === 0}">${escapeText(label)}</button>`).join('')}
      </div>
    </div>`).join('');

  const storyRow = stories[site][firstGuide];
  return `<section id="navigator" class="dmh-nav" aria-labelledby="nav-title" data-nav-site="${site}" data-nav-values="${defaults.join('-')}">
    <div class="dmh-nav-head">
      <span class="kicker">Outcome navigator</span>
      <h2 id="nav-title">${escapeText(cfg.heading)}</h2>
      <p>${escapeText(cfg.intro)}</p>
    </div>
    <div class="dmh-nav-grid">
      <div class="dmh-nav-questions">${q}</div>
      <article class="dmh-nav-result" aria-live="polite" aria-atomic="true">
        <span class="dmh-nav-tag">${icon('<path d="M12 3l2.2 6.1L20 11l-5.8 1.9L12 19l-2.2-6.1L4 11l5.8-1.9L12 3Z"/>')} Your next guide</span>
        <small data-nav-cat>${escapeText(storyRow[0])} · Guide ${pad(firstGuide + 1)} / 06</small>
        <h3 data-nav-title>${escapeText(title(site, firstGuide))}</h3>
        <p data-nav-reason>${escapeText(firstReason)}</p>
        <div class="dmh-nav-actions">
          <a class="btn" data-nav-link href="${path(site, firstGuide)}" data-nav-intent="${escapeText(navigatorIntentJson(site, firstGuide, firstIntent))}">Open this guide ${arrowRight}</a>
          <span class="dmh-nav-meta" data-nav-meta>${READ_TIME[site][firstGuide]} min read · ${escapeText(SITE_COPY[site].toolName)} inside</span>
        </div>
      </article>
    </div>
  </section>`;
}

function updateNavigator(root) {
  const s = root.dataset.navSite;
  const cfg = NAVIGATOR[s];
  if (!cfg) return;
  const values = root.dataset.navValues.split('-').map(Number);
  const index = values[0] * cfg.questions[1].options.length + values[1];
  const [guide, reason, intent] = cfg.picks[index] || cfg.picks[0];
  const row = stories[s][guide];
  const link = root.querySelector('[data-nav-link]');
  root.querySelector('[data-nav-cat]').textContent = row[0] + ' · Guide ' + pad(guide + 1) + ' / 06';
  root.querySelector('[data-nav-title]').textContent = title(s, guide);
  root.querySelector('[data-nav-reason]').textContent = reason;
  link.href = path(s, guide);
  link.dataset.navIntent = navigatorIntentJson(s, guide, intent);
  root.querySelector('[data-nav-meta]').textContent = READ_TIME[s][guide] + ' min read · ' + SITE_COPY[s].toolName + ' inside';
}

document.addEventListener('click', e => {
  const navLink = e.target.closest('.dmh-nav [data-nav-link]');
  if (navLink) {
    const raw = navLink.dataset.navIntent;
    window.pendingIntent = raw ? safeJsonParse(raw, null) : null;
    return;
  }
  const button = e.target.closest('.dmh-nav [data-nav-opt]');
  if (!button) return;
  const root = button.closest('.dmh-nav');
  const [qi, oi] = button.dataset.navOpt.split('-').map(Number);
  const values = root.dataset.navValues.split('-').map(Number);
  values[qi] = oi;
  root.dataset.navValues = values.join('-');
  root.querySelectorAll('[data-nav-opt]').forEach(option => {
    const [oq, oo] = option.dataset.navOpt.split('-').map(Number);
    option.setAttribute('aria-pressed', String(values[oq] === oo));
  });
  updateNavigator(root);
});
