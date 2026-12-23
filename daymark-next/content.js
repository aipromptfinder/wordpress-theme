/* Editorial copy, distinct author personas, proof specs, pairings, tripwires and diagnostics for Daymark Next v2.0. */

const AUTHORS = {
  bedroom: {
    name: 'Mira Lane',
    role: 'Home editor',
    initials: 'ML',
    palette: ['#96482a', '#eee3d3', '#667255'],
    bio: 'Mira has styled small rentals and family homes for twelve years. She tests every room plan in her own 1930s cottage before sharing it.'
  },
  recipe: {
    name: 'Hannah Sato',
    role: 'Recipe developer & tester',
    initials: 'HS',
    palette: ['#a3263b', '#f7e6d8', '#c98532'],
    bio: 'Hannah spent nine years developing weeknight recipes for small home kitchens. Every dish is cooked three times for two before she scales it up for a crowd.'
  },
  prompts: {
    name: 'Devon Park',
    role: 'Visual prompt director',
    initials: 'DP',
    palette: ['#4a3fd0', '#e9e7f8', '#ff8a66'],
    bio: 'Devon directs art studies and prompt workflows for editorial illustration teams, focusing on camera cues, lighting logic and repeatable structure.'
  },
  coloring: {
    name: 'Clara Bennett',
    role: 'Illustrator & former art teacher',
    initials: 'CB',
    palette: ['#b83065', '#fff0d1', '#3bb7a2'],
    bio: 'Clara taught elementary art for eleven years before illustrating printables full time. She draws thick, forgiving outlines designed for relaxed hands and home printers.'
  }
};

const READ_TIME = {
  bedroom: [5, 4, 4, 4, 4, 3],
  recipe: [6, 5, 4, 5, 4, 3],
  prompts: [4, 4, 4, 4, 4, 4],
  coloring: [3, 3, 3, 3, 3, 3]
};

const RECIPE_TIMES = [[5, 15], [10, 15], [10, 0], [10, 14], [5, 7], [5, 0]];
const RECIPE_UNITS = ['servings', 'servings', 'servings', 'cookies', 'servings', 'servings'];

const COLORING_COPY = [
  {
    deck: 'A friendly dinosaur with bold outlines, roomy shapes and a garden of flowers to color.',
    style: 'Bold outlines · large shapes',
    intro: 'This page is built for younger artists: the outlines are thick, the shapes are roomy, and the flowers add just enough detail to stay interesting without getting fussy.',
    second: 'Try a few color combinations in the studio above before you print. When one feels right, print a clean outline or save your colored version as a PNG to share.'
  },
  {
    deck: 'A cozy kitten peeking out of a teacup, with a heart on the cup and room for a story.',
    style: 'Bold outlines · medium detail',
    intro: 'The teacup gives this page a simple, sturdy shape to color first, while the kitten’s face and fur reward a little patience with a sharper pencil.',
    second: 'Warm up the cup in one color family and make the kitten a contrasting tone so the two shapes read separately. Undo is always one tap away.'
  },
  {
    deck: 'A smiling butterfly with hearts on every wing and a bold, symmetrical pattern to fill.',
    style: 'Bold outlines · matching pairs',
    intro: 'Symmetry makes this page a calm, satisfying color. Pick three shades and repeat them on matching wing sections, or go wild and make every wing its own little surprise.',
    second: 'Try coloring the matching sections at the same time so your hand keeps the same pressure and the two wings feel balanced when you stand back.'
  },
  {
    deck: 'A spotted mushroom house with a round door, puffing chimney and stepping stones.',
    style: 'Bold outlines · playful detail',
    intro: 'There is a whole tiny story on this page: a round door, a crooked chimney and a path of stepping stones. Start with the big cap, then let the details wake up.',
    second: 'Give the cap a bright color and keep the door a contrasting shade so the entrance becomes the first place your eye lands. Save the download before you leave.'
  },
  {
    deck: 'A rocket ship blasting through stars, with bold shapes and plenty of space for color.',
    style: 'Bold outlines · open spaces',
    intro: 'The rocket’s big shapes are quick to fill, and the open sky gives you room to blend, shade or add your own planets in the margins.',
    second: 'Try a cool rocket on a warm sky—or flip it around. Lightly shading around the rocket with the side of a pencil makes it look like it is glowing.'
  },
  {
    deck: 'A sleepy bear curled up on a crescent moon, surrounded by quiet stars.',
    style: 'Bold outlines · gentle curves',
    intro: 'Soft curves make this a soothing page for winding down. The bear, the moon and the wide sky each have their own space, so nothing feels crowded.',
    second: 'A pale yellow halo around the bear and a deeper blue sky can make the whole page feel like moonlight. Undo and Start over let you experiment freely.'
  }
];

/* Real editorial paragraphs for #idea — never raw comma-separated prompts and never fixed recipe weights that contradict scaled/metric cards. */
const IDEA_PROSE = {
  bedroom: [
    [
      'Warm minimalism falls flat when every surface sits in the same beige tone. Pairing washed cream linen with honeyed oak gives the eye clear temperature contrast, while one rust accent anchors the foot of the bed without stealing attention from the window light.',
      'Start with the room plan above to subtract pieces you already own before buying anything new. Most afternoon refreshes succeed by editing out visual noise first and changing only one texture per zone.'
    ],
    [
      'A single fine stripe adds rhythm to plain white bedding without committing the whole room to a busy print. Folding the top sheet generously back over a quiet solid quilt creates an intentional horizontal band right below the pillows.',
      'Keep the repeat restrained: mirror the stripe color in one pillowcase or sham, then let the remaining layers stay solid so the eye rests between patterns.'
    ],
    [
      'Harsh glare from bedside fixtures usually comes from bulb height rather than wattage. A slightly taller, deeper shade hides the bright filament from your line of sight while bouncing warm pools of light down toward your book and nightstand.',
      'Test reading posture before drilling sconces or buying a new base—sitting upright against the headboard tells you more in thirty seconds than any measurement chart.'
    ],
    [
      'Sloped attic ceilings often look lower when walls and angles are painted in contrasting tones. Wrapping the same quiet sage across both vertical wall and knee slope softens the seam where the planes meet.',
      'Treat the shortest wall as dedicated low storage rather than dead space, keeping the taller center corridor clear for dressing and daylight circulation.'
    ],
    [
      'Delicate floral quilts benefit from a structured partner. Woven rattan and cane introduce warm geometry that keeps botanical prints feeling grounded and airy rather than overly sweet.',
      'Bridge the print and the weave with a narrow cuff of solid sheeting or matching plain shams so neither pattern competes directly against the other.'
    ],
    [
      'Cluttered dressers usually fail because everyday items have no landing boundary. Grouping keys, rings and watches inside one shallow ceramic dish shrinks a scattered mess into a single deliberate shape.',
      'Anchor the opposite corner with a low vase and seasonal stems positioned just clear of the mirror sightline, then protect the open middle third as breathing room.'
    ]
  ],
  recipe: [
    [
      'Glossy citrus pasta depends on an emulsion between starch, fat and gentle residual heat rather than heavy cream. Taking the skillet off the burner before introducing finely grated cheese keeps the proteins smooth so the sauce coats every strand cleanly.',
      'Taste in stages before plating: add lemon juice gradually after tossing, loosening with warm cooking water until the sheen clings lightly to the pasta. Leftovers tighten as they chill, so rewarm gently over low heat with a splash of water.'
    ],
    [
      'Tall, tender pancakes start with restraint at the mixing bowl. Letting the batter rest while the skillet heats hydrates the flour and relaxes the gluten, leaving just enough small lumps to keep the crumb light and open.',
      'Watch surface cues instead of the clock alone—popping bubbles and a matte outer rim tell you the bottom is set enough to flip cleanly. Hold finished stacks on a wire rack inside a low oven so they never steam soggy.'
    ],
    [
      'Peak-season tomatoes need very little interference, only timing and proper moisture control. Lightly salting sliced tomatoes ahead of assembly draws out bright natural juices that turn the dressing sweeter and more cohesive without extra acid.',
      'Blot soft cheese dry before overlapping on the platter so oil and vinegar cling evenly. Save tearing the basil and scattering flaky salt until the last minute to keep leaves vibrant and crunch intact.'
    ],
    [
      'Small-batch drop cookies trade chilling marathon waits for balanced moisture and bold chocolate distribution. Rough chopping bars rather than relying only on chips leaves thin ribbons of cocoa through the dough alongside glossy melted pools on top.',
      'Pull the tray while centers still look slightly soft; carryover heat on the warm baking sheet sets the crumb into chewy centers with crisp, caramelized edges. Cool briefly on the pan before transferring to a rack.'
    ],
    [
      'Deeply browned mushrooms happen through patience and surface evaporation. Mushrooms release abundant moisture as they warm; crowding the pan drops the temperature and turns a golden sear into a pale steam.',
      'Listen for the quiet simmering phase to give way to a crisp crackle again before lowering the heat for butter, garlic and herbs. Adding aromatics at the end keeps garlic sweet and fragrant without scorching.'
    ],
    [
      'Layered yogurt parfaits balance brightness, richness and crunch by keeping each texture distinct until serving. Lightly crushing part of the berries while leaving whole pieces intact gives you glossy jammy swirls alongside fresh bursts of tartness.',
      'If prepping ahead for mornings or lunches, seal the granola separately and scatter it right before eating. Chilled glass jars keep the fruit ribbons neat overnight without softening the oat clusters.'
    ]
  ],
  prompts: [
    [
      'Floating landscape scenes read convincingly only when you establish clear spatial separation below the island. Describing atmospheric haze, warm rim light and a sliver of open sky beneath dangling roots stops generators from defaulting to an ordinary hilltop.',
      'Keep your base wording concise and test creative directions in the studio above one shift at a time. Swapping light temperature or cut-paper styling reveals which cues steer mood without rewriting the core subject.'
    ],
    [
      'Translucent glass subjects vanish into pale backgrounds unless you give them darker edge contrast and refractive cues. Pairing delicate ripples and internal base bubbles with low grazing sunrise light makes petals read unmistakably as blown glass instead of painted wax.',
      'Match your chosen aspect ratio inside the generator before iterating on backdrop tone. Macro florals reward vertical framing when stem elegance leads, or balanced square crops when a single bloom fills the center.'
    ],
    [
      'Authentic analog road-trip frames depend on consistent depth-of-field motion cues and honest palette restraint. Contrasting a sharp foreground body line against streaked roadside scrub tells the viewer the camera is moving alongside the car at highway speed.',
      'Leave open breathing room ahead of the hood to reinforce direction and let faded midday haze keep distant mountains muted. Layer one retro landmark or dust trail via the studio rather than crowding every sentence.'
    ],
    [
      'Submerged architecture flattens quickly into murky blue fog without tiered detail loss. Repeating one motif—crisp carvings up close, softer columns mid-ground, clean silhouettes in the distance—gives turquoise water believable scale and volume.',
      'Use natural light shafts cutting from above to carve bright focal arches, then drop a small shoal of fish near the nearest entrance so the mind immediately calculates how monumental the domes really are.'
    ],
    [
      'Wet-street photography feels alive when reflections are broken by pavement texture rather than rendered like a mirror canal. Anchoring pools along one curb while leaving a drier crown down the center preserves real asphalt grain and believable depth.',
      'Balance warm practical lantern amber against cool evening sky tones so highlights pop naturally. A low camera angle pulls the longest shimmering reflection bands straight into the foreground frame.'
    ],
    [
      'Paper-cut dioramas come alive through directional contact shadows and clean negative space. Planning the gap between dark foreground silhouettes creates a quiet stage behind the subject so small shapes stay legible even at thumbnail scale.',
      'Keep lighting coming consistently from one corner across every overlapping deckled edge. Subtle shifts—adding torn paper snow or pinhole golden fireflies—transform the season while leaving your carefully layered composition intact.'
    ]
  ]
};

/* Distinct weekend quick wins for Bedroom (never duplicates roomSheet(n).tasks verbatim). */
const BEDROOM_WINS = [
  [
    'Pull curtains wider by shifting the rod brackets two inches beyond the window casing so glass reads fully open.',
    'Swap harsh cool bulbs near the headboard for warm 2700K LEDs before judging how linen tones feel at dusk.',
    'Place one low tray under the bench for spare throws so extra textiles stay tidy yet within arm’s reach.'
  ],
  [
    'Press only the top folded edge of the striped sheet with a quick steam pass so the crisp band anchors the whole bed.',
    'Rotate your duvet 90 degrees if one side feels flatter—lofted corners frame crisp stripe folds much cleaner.',
    'Balance cool blue bedding with one warm wood frame or woven coaster on the nightstand so the palette stays inviting.'
  ],
  [
    'Hide trailing lamp cords behind the mattress leg using two clear adhesive cable clips along the baseboard edge.',
    'Wipe dust off paper or linen shades with a clean dry lint roller; brighter inner bounce light softens shadows instantly.',
    'Check your light angle beside a mirror—shifting the lamp three inches inward prevents glare bouncing back into bed.'
  ],
  [
    'Tape rolling-bin clearance lines under the lowest slope before buying storage so drawers never catch the knee wall.',
    'Use matte paint samples on poster board and prop them against the angle at noon and dusk to watch shadow shifts.',
    'Add a lightweight clip-on reading light directly to the shelving rail to free up narrow floor space beside the mattress.'
  ],
  [
    'Steam folded linen shams vertically while hanging on a hanger for sharp edges that complement soft floral quilting.',
    'Tuck a small grip pad under lightweight cane trays on smooth tops so cups and glassware never slide or rattle.',
    'Repeat one muted leaf or blush tone from the quilt inside a single hardcover book spine or small bedside print.'
  ],
  [
    'Line the catchall dish with a thin trimmed felt circle so watches, keys and rings land quietly at night.',
    'Swap oversized pump bottles into a small low basket inside the top drawer to reclaim clean counter sightlines.',
    'Trim stem ends on an angle every three days and pull lower leaves below the waterline to stretch bouquet freshness.'
  ]
];

const IDEA_FOLLOWUP = {
  bedroom: 'Use the room plan above to price only what you still need, then read the field note below before moving a single thing.',
  recipe: 'Use the scaling and unit toggles above before you start prepping, then read the field note below for the visual cue that protects texture.',
  prompts: 'Test one direction toggle at a time above so you see exactly which phrase shifted the image, then scan the field note below for our framing cue.'
};

const WALKTHROUGHS = {
  bedroom: {
    kicker: 'Room walkthrough',
    title: 'Three places to start',
    toc: 'Room walkthrough',
    pitch: 'Work around the room one small zone at a time. None of these changes needs a contractor or a full weekend.',
    parts: [
      ['bedroom-1', 'Layer the bed', 'Pull the duvet down about twelve inches. Fold a striped sheet back over it, then add one solid pillow from the same color family. Step into the doorway and look again. If the stripe is the first thing you see, fold it narrower.'],
      ['bedroom-2', 'Lower the light', 'Sit against the headboard with a book. If the bare bulb is visible, try a deeper shade. Move the lamp toward the back of the nightstand so your hand finds the switch without knocking over a glass of water.'],
      ['bedroom-5', 'Clear one surface', 'Leave only a throw and your current book on the bench. On a dresser, collect keys and earrings in one shallow dish, set a vase slightly off center, and leave the rest empty for a day. If something keeps landing there, give it a permanent home.']
    ]
  },
  recipe: {
    kicker: 'Step by step',
    title: 'The cook, in three photos',
    toc: 'Photo walkthrough',
    pitch: 'A quick visual pass through the technique before you tie on an apron. Exact scaled amounts and cook mode live in the recipe card above.',
    parts: [
      ['story-detail-4', 'Prep', 'Zest the lemon before cutting it. Finely grate the Parmesan. Set a mug beside the colander as a reminder to save the cooking water—it is the backbone of the sauce.'],
      ['story-detail-5', 'Cook & toss', 'Boil the spaghetti in well-salted water until al dente. Reserve starchy pasta water before draining. Off the heat, toss with butter, lemon zest and a splash of the water. Add the cheese gradually until glossy.'],
      ['recipe-0', 'Finish', 'Add lemon juice a teaspoon at a time, tasting as you go. Loosen with more pasta water if the sauce tightens. Finish with torn basil and cracked pepper and bring it to the table right away.']
    ]
  },
  prompts: {
    kicker: 'Directions to try',
    title: 'The same scene, two moods',
    toc: 'Two visual directions',
    pitch: 'Both images start from the prompt above. Each adds one direction from the studio—open the studio and tap Blue hour or Paper layers to see the exact wording.',
    parts: [
      ['story-detail-0', 'Blue hour', 'Keep the cottage and floating meadow exactly where they are. Swap the peach sunset for a deep indigo sky and light only the cottage windows. The cooler palette makes the warm windows the star.'],
      ['story-detail-1', 'Paper layers', 'Keep the horizon low and rebuild the clouds with scalloped edges. Give each paper layer a soft shadow beneath it. The cut edges add depth that painted clouds rarely match.']
    ]
  },
  coloring: {
    kicker: 'Coloring ideas',
    title: 'Two ways to color it',
    toc: 'Coloring ideas',
    pitch: 'Two finished versions of this page, each made with a small set of colors. Use them as a starting point, not a rule.',
    parts: [
      ['story-detail-2', 'Garden green', 'Mint for the body and warm orange for the spikes makes the dinosaur pop against the pink flowers. Leave a thin sliver of white along one side of the back to suggest shine.'],
      ['story-detail-3', 'Berry purple', 'Start with the big purple shapes, then repeat one warm color in the spikes and flowers so the page feels connected. Ask the artist to name their dinosaur when it is done.']
    ]
  }
};

const RECIPE_NOTES = [
  [
    'Save more pasta water than you think you need—it is the sauce, not a backup.',
    'Take the pan off the heat before adding the cheese so the sauce turns silky instead of stringy.',
    'Zest the lemon before juicing it. Any extra zest freezes well for next time.'
  ],
  [
    'Let the batter rest while the skillet heats for taller, more tender pancakes.',
    'Wipe the pan between batches so stray blueberry juice does not scorch the next stack.',
    'Keep cooked pancakes in a warm oven, uncovered, so the tops stay crisp instead of steaming.'
  ],
  [
    'Salt the tomato slices ahead and whisk the extra rosy juice straight into the dressing.',
    'Tear basil instead of chopping it—the leaves stay green and never bruise.',
    'Add flaky salt at the table so the mozzarella stays creamy and the tomatoes stay juicy.'
  ],
  [
    'Chill the dough briefly if your kitchen is warm; the cookies hold their shape better.',
    'Press a reserved chocolate chunk on top as soon as the cookies leave the oven for a glossy center.',
    'Pull them when the centers still look a touch soft. They finish setting on the hot tray.'
  ],
  [
    'Wipe mushrooms clean instead of rinsing them so they brown rather than steam.',
    'Leave space between the slices in the pan. Crowding drops the heat and turns them gray.',
    'Add the garlic and butter at the end so the garlic sweetens without burning.'
  ],
  [
    'Crush only half the raspberries so you get jammy ribbons and whole fruit in every spoonful.',
    'Sweeten the yogurt lightly first, then taste before adding honey to the berries.',
    'Keep the granola separate until the last second—or pack it in a jar for lunch.'
  ]
];

const MAKE_META = {
  bedroom: {
    kicker: 'Try it this weekend',
    title: 'Three bonus quick wins',
    intro: 'Extra finishing moves that pair with your room plan checklist above. Clip any tip straight into your takeaway sheet.',
    type: 'ordered'
  },
  recipe: {
    kicker: 'From the test kitchen',
    title: 'Cook’s notes',
    intro: 'Three small details that make the difference between a good plate and one people ask for again.',
    type: 'notes'
  },
  prompts: {
    kicker: 'Get a cleaner result',
    title: 'How to use the prompt',
    intro: 'A short routine for turning the prompt above into an image you actually want to keep.',
    type: 'ordered'
  },
  coloring: {
    kicker: 'Before you print',
    title: 'Print it clean',
    intro: 'Three little habits that make at-home coloring pages look and feel better.',
    type: 'ordered'
  }
};

const PROMPT_TIPS = [
  'Paste the prompt into your image generator, then change one phrase at a time so you know what helped.',
  'Match the generator’s aspect ratio to the format you picked in the studio before you press generate.',
  'When the composition is close but not right, add a reference image before adding more words.'
];

const COLORING_TIPS = [
  'Print before you color online for a blank outline; studio colors stay in this browser.',
  'Choose US Letter, portrait orientation and “Fit to page” so no part of the drawing is clipped.',
  'For markers, use 32 lb paper or light cardstock so colors do not bleed through.'
];

/* Compact Field-Tested Proof Strip items shown below hero metadata. */
const PROOF_SPECS = {
  bedroom: {
    badge: 'Field-tested in a lived-in home',
    summary: '1930s rental test · No contractor required',
    items: [
      ['Room test', '10 × 12 ft bedroom with north/east light'],
      ['Daylight check', 'Morning 5500K, midday 4000K & dusk 2700K'],
      ['Price check', 'Verified against Dec 2026 baseline budgets']
    ]
  },
  recipe: {
    badge: 'Triple-tested for two',
    summary: 'Home stove · Ordinary cookware · US & metric',
    items: [
      ['Test runs', 'Cooked 3× at base yield + 1× doubled'],
      ['Equipment', 'Standard 10-inch skillet & home oven'],
      ['Scale check', 'Ratios verified for both US & gram weights']
    ]
  },
  prompts: {
    badge: 'Cross-model tested',
    summary: 'Plain language · No proprietary syntax',
    items: [
      ['Workflow', 'No platform flags, seeds or hidden weights'],
      ['Aspect checks', 'Tested at 1:1, 2:3 vertical & 9:16 mobile'],
      ['Editability', 'Direction phrases swap cleanly without bloat']
    ]
  },
  coloring: {
    badge: 'Print & kid tested',
    summary: 'US Letter 8.5 × 11 · Bold marker-safe lines',
    items: [
      ['Stock check', '20 lb copy paper & 32 lb marker stock'],
      ['Line weight', 'Clean closed paths for easy bucket-fill'],
      ['Classroom use', 'Free single-copy & home printing notes']
    ]
  }
};

/* Complementary pairings for Project-Tray Continuity & Completion Bridges (never self-pairing). */
const PAIRINGS = {
  bedroom: [
    { target: 1, label: 'Pair this refresh with', reason: 'Add crisp blue striped sheets once the linen and oak base are in place.' },
    { target: 2, label: 'Finish the bedside', reason: 'Pair layered striped bedding with softer low-glare reading light.' },
    { target: 5, label: 'Complete the corner', reason: 'Balance your new bedside glow with a calm five-minute dresser reset.' },
    { target: 2, label: 'Light the low slope', reason: 'Small attic corners feel twice as warm with shaded, eye-level lamps.' },
    { target: 5, label: 'Echo the woven texture', reason: 'Tie floral quilting and rattan together with one quiet walnut catchall.' },
    { target: 0, label: 'Zoom out next', reason: 'Bring that newly cleared surface into the full sunlit afternoon refresh.' }
  ],
  recipe: [
    { target: 2, label: 'Serve alongside', reason: 'Bright, no-heat Summer Tomato & Mozzarella Salad cuts right through creamy lemon pasta.' },
    { target: 5, label: 'Round out brunch', reason: 'Add cool Raspberry Yogurt Parfaits alongside warm blueberry pancakes.' },
    { target: 4, label: 'Make it dinner', reason: 'Pair this crisp salad platter with hot Garlic Butter Skillet Mushrooms.' },
    { target: 5, label: 'Next morning idea', reason: 'Save leftover bowls and serve chilled Raspberry Yogurt Parfaits for breakfast.' },
    { target: 0, label: 'Top a bowl with it', reason: 'Spoon golden garlic mushrooms right over Creamy Lemon Parmesan Spaghetti.' },
    { target: 1, label: 'Weekend brunch match', reason: 'Serve crunchy parfaits alongside Fluffy Blueberry Pancakes straight from the griddle.' }
  ],
  prompts: [
    { target: 5, label: 'Explore another world', reason: 'Pair your floating cottage study with A Paper Forest at Dusk for tactile depth.' },
    { target: 3, label: 'Study translucent light', reason: 'Carry your glass refraction cues straight into The Palace Beneath the Waves.' },
    { target: 4, label: 'Compare camera height', reason: 'Move from desert golden-hour motion into rain-slick Tokyo After the Rain.' },
    { target: 0, label: 'Flip the elevation', reason: 'Go from submerged arches straight above the clouds in A Wildflower Cottage.' },
    { target: 2, label: 'Swap day for night', reason: 'Contrast wet neon lantern reflections with sunlit analog desert highways.' },
    { target: 0, label: 'Test the same palette', reason: 'Carry warm peach paper tones up to the floating wildflower meadow.' }
  ],
  coloring: [
    { target: 3, label: 'Add to your print stack', reason: 'Pair the friendly dinosaur with A Cozy Mushroom House for an afternoon set.' },
    { target: 5, label: 'Wind down next', reason: 'Follow the teacup kitten with Sleepy Bear on the Moon for quiet bedtime coloring.' },
    { target: 0, label: 'Build a garden stack', reason: 'Match the heart-wing butterfly with the flower-filled dinosaur page.' },
    { target: 5, label: 'Cozy story pairing', reason: 'Print the mushroom house and sleepy bear together for a bedtime storybook duo.' },
    { target: 2, label: 'Mix scale and symmetry', reason: 'Follow wide rocket skies with symmetrical heart-wing patterns.' },
    { target: 1, label: 'Sweet companion sheet', reason: 'Pair the sleepy moon bear with Kitten in a Teacup for calm rainy mornings.' }
  ]
};

/* Honest, calm $7-$15 digital kits rendered inside the post-signup Thank-You card (no hype). */
const TRIPWIRES = {
  bedroom: {
    title: 'The Room-by-Room Budget & Paint Workbook',
    price: '$12',
    subtitle: 'One-time digital PDF · Optional upgrade after your free checklist',
    cta: 'Preview workbook (demo)',
    bullets: [
      'Editable budget sheets for bedrooms, guest corners & small rentals',
      'Daylight swatch test cards for 2700K, 4000K and 5500K bulbs',
      'No subscriptions — instant offline download in the live theme'
    ],
    previews: [
      { tag: 'Page 04', title: 'Renter Budget Matrix', detail: 'Line items separated into keep, thrift & splurge tiers.' },
      { tag: 'Page 09', title: 'Cream & Oak Undertones', detail: 'Side-by-side paint testing notes for north vs. south windows.' },
      { tag: 'Page 14', title: 'Nightstand Clearance Map', detail: 'Simple shade-height and switch-reach measurements.' }
    ]
  },
  recipe: {
    title: 'Weeknight Ratio Cards — Two-Person Edition',
    price: '$9',
    subtitle: 'One-time printable deck · Optional upgrade after your free dinner plan',
    cta: 'Preview ratio cards (demo)',
    bullets: [
      '18 master ratios for pan sauces, vinaigrettes, grains & bakes',
      'Side-by-side US cups and gram weights on every card',
      'Laminate-friendly 4 × 6 cards built for small home kitchens'
    ],
    previews: [
      { tag: 'Card 02', title: 'Starch Emulsion Guide', detail: 'Pasta water ratios & off-heat cheese temperature cues.' },
      { tag: 'Card 07', title: 'Skillet Moisture Phases', detail: 'Sound & color markers for browning without crowding.' },
      { tag: 'Card 15', title: 'Half-Batch Cookie Chart', detail: 'Clean yolk splits, chill times and bake-off windows.' }
    ]
  },
  prompts: {
    title: 'Lighting, Lens & Surface Reference Deck',
    price: '$15',
    subtitle: 'One-time digital guide · Optional upgrade after your 50 free starters',
    cta: 'Preview prompt deck (demo)',
    bullets: [
      '120 plain-English phrases organized by light, camera & material',
      'Before/after breakdowns showing one phrase swap at a time',
      'Model-agnostic syntax compatible with any modern image generator'
    ],
    previews: [
      { tag: 'Sheet 03', title: 'Atmospheric Separation', detail: 'Foreground, midground & horizon cues that prevent flatness.' },
      { tag: 'Sheet 08', title: 'Refractive Materials', detail: 'Dark backing tricks for clear glass, water & wet pavement.' },
      { tag: 'Sheet 12', title: 'Cut-Paper Geometry', detail: 'Single-direction contact shadows & negative space framing.' }
    ]
  },
  coloring: {
    title: 'The 24-Page Classroom & Rainy-Day Pack',
    price: '$7',
    subtitle: 'One-time PDF bundle · Optional upgrade after your 6 free bonus pages',
    cta: 'Preview 24-page pack (demo)',
    bullets: [
      '24 bold-outline pages spanning animals, space, nature & seasons',
      'Sized cleanly for US Letter (8.5 × 11) with safe binding margins',
      'Includes home & single-classroom printing permission'
    ],
    previews: [
      { tag: 'Set A · 8 pp', title: 'Garden & Friendly Animals', detail: 'Thick forgiving lines built for ages 3–6 and fat crayons.' },
      { tag: 'Set B · 8 pp', title: 'Symmetry & Tiny Worlds', detail: 'Matching pairs & storybook houses for focused afternoons.' },
      { tag: 'Set C · 8 pp', title: 'Bedtime & Calm Skies', detail: 'Moons, rockets & cozy scenes ideal for wind-down minutes.' }
    ]
  }
};

/* Bench-Test Ledger (3 falsifiable specs per guide) + 3 interactive symptom chips per guide. */
const DIAGNOSTICS = {
  bedroom: [
    {
      bench: [
        ['Light check', 'Zero direct bulb glare', 'Seated upright against headboard'],
        ['Pathway gap', '≥ 24 in clear floor', 'Doorway to far side of mattress'],
        ['Budget cap', 'Under $150 sample', 'With 3 core pieces priced fresh']
      ],
      symptoms: [
        { label: 'Cream looks yellow', fix: 'North light or 2700K bulbs can warm beige undertones. Test the room under neutral daylight first.', patch: { type: 'daylight', kelvin: '5500K', label: 'Preview 5500K daylight' } },
        { label: 'Feels flat at dusk', fix: 'Swap down to warm evening bulbs to bring out oak grain and rust cushions.', patch: { type: 'daylight', kelvin: '2700K', label: 'Preview 2700K warm dusk' } },
        { label: 'Unsure which undertone wins', fix: 'Use balanced midday light so white pillowcases reveal warm vs. cool linen bias.', patch: { type: 'daylight', kelvin: '4000K', label: 'Preview 4000K midday' } }
      ]
    },
    {
      bench: [
        ['Stripe margin', 'Equal count left/right', 'Measured at mattress corners'],
        ['Fold cuff', '10–12 in turnover', 'Flat across solid quilt edge'],
        ['Accent count', '1 patterned sham pair', 'Remaining pillows kept solid']
      ],
      symptoms: [
        { label: 'Stripes look chilly', fix: 'Blue stripes lean stark under cool light; warm lamps mellow crisp white sheets fast.', patch: { type: 'daylight', kelvin: '2700K', label: 'Preview 2700K glow' } },
        { label: 'Stripe reads crooked', fix: 'Tuck the foot edge straight first using one continuous horizontal stripe as your level line.' },
        { label: 'Color mismatch with quilt', fix: 'Compare stripe and ivory quilt side by side in crisp 4000K midday light before washing.', patch: { type: 'daylight', kelvin: '4000K', label: 'Preview 4000K midday' } }
      ]
    },
    {
      bench: [
        ['Shade overlap', 'Bottom rim below eye level', 'Seated paperback posture'],
        ['Switch reach', 'Under 18 in from pillow', 'Without lifting shoulder'],
        ['Table clearance', '6 × 9 in open surface', 'Room for book + water glass']
      ],
      symptoms: [
        { label: 'Bulb stings eyes', fix: 'Add a deeper pleated shade or move the base 2 inches farther back toward the wall.' },
        { label: 'Pages stay dim', fix: 'Compare evening warmth vs. task brightness before changing bulb lumens.', patch: { type: 'daylight', kelvin: '4000K', label: 'Preview 4000K task light' } },
        { label: 'Too cozy / sleepy', fix: 'Morning light shows how ceramic glazes reset the corner when the lamp switches off.', patch: { type: 'daylight', kelvin: '5500K', label: 'Preview 5500K morning' } }
      ]
    },
    {
      bench: [
        ['Knee clearance', 'Tape marks stand line', 'Full adult upright clearance'],
        ['Bin pull-out', '100% open without bump', 'Under lowest attic eave'],
        ['Paint continuity', 'Same matte tone both planes', 'Eliminates harsh shadow seam']
      ],
      symptoms: [
        { label: 'Sage looks gray', fix: 'Cool attic shadows mute green undertones; test sage swatches in bright daylight.', patch: { type: 'daylight', kelvin: '5500K', label: 'Preview 5500K daylight' } },
        { label: 'Corner feels cave-like', fix: 'Warm evening bounce light pulls low eaves back into a cozy reading nook.', patch: { type: 'daylight', kelvin: '2700K', label: 'Preview 2700K evening' } },
        { label: 'Baskets snag wall', fix: 'Measure baseboard trim thickness first—subtract 1 inch from listed bin depth.' }
      ]
    },
    {
      bench: [
        ['Pattern break', '4–6 in solid sheet cuff', 'Between floral & cane weave'],
        ['Sham count', '2 plain matched cases', 'Pulled from quilt mid-tone'],
        ['Tray footprint', '≤ 1/3 nightstand width', 'Leaves room for daily water']
      ],
      symptoms: [
        { label: 'Blush looks muddy', fix: 'Balanced midday light shows whether dusty rose pulls brown or coral against cane.', patch: { type: 'daylight', kelvin: '4000K', label: 'Preview 4000K midday' } },
        { label: 'Florals fight rattan', fix: 'Fold the quilt back another hand’s width to introduce a calm buffer of plain cotton.' },
        { label: 'Too pale at night', fix: 'Soft amber lamps deepen blush accents naturally after sunset.', patch: { type: 'daylight', kelvin: '2700K', label: 'Preview 2700K dusk' } }
      ]
    },
    {
      bench: [
        ['Dish zone', '1 shallow bowl max', 'Keys, watch & rings contained'],
        ['Open surface', '≥ 50% bare walnut top', 'Prevents visual re-clutter'],
        ['Mirror line', 'Zero stem obstruction', 'Standing straight in front']
      ],
      symptoms: [
        { label: 'Clutter creeps back', fix: 'Track where you drop items for 24 hours and slide the dish directly onto that exact spot.' },
        { label: 'Wood looks orange', fix: 'Check walnut and clay pairings under neutral daylight before choosing vase glazes.', patch: { type: 'daylight', kelvin: '5500K', label: 'Preview 5500K daylight' } },
        { label: 'Feels stark at night', fix: 'Warm bedside lamps add soft highlights across glazed stoneware dishes.', patch: { type: 'daylight', kelvin: '2700K', label: 'Preview 2700K dusk' } }
      ]
    }
  ],
  recipe: [
    {
      bench: [
        ['Sauce state', 'Glossy ribbon coat', 'Zero clumping or oil pool'],
        ['Burner step', 'Off heat before cheese', 'Pan rests 30s post-drain'],
        ['Water reserve', '≥ 1/2 cup saved per serve', 'Scooped right before drain']
      ],
      symptoms: [
        { label: 'Sauce turned grainy', fix: 'Pan was too hot when Parmesan hit. Take off heat first and add finely grated cheese in small waves.' },
        { label: 'Pasta dried on plate', fix: 'Splash in 1–2 tbsp warm saved cooking water and toss briskly to wake the emulsion back up.' },
        { label: 'Tastes flat / heavy', fix: 'Add lemon juice a teaspoon at a time off heat plus a fresh crack of black pepper right before serving.' }
      ]
    },
    {
      bench: [
        ['Batter rest', '5 min minimum', 'While skillet preheats'],
        ['Flip signal', 'Popped matte bubbles', 'Edges dull, underside golden'],
        ['Batch wipe', 'Clean oil between rounds', 'Prevents burnt berry sugar']
      ],
      symptoms: [
        { label: 'Raw center, dark outside', fix: 'Skillet heat is too high—drop one notch and give the first side an extra 30 seconds.' },
        { label: 'Flat dense cakes', fix: 'Batter was likely overmixed. Stir just until streaks vanish and leave small lumps untouched.' },
        { label: 'Burnt purple smudges', fix: 'Burst berry juice scorches fast; swipe the pan with a folded damp towel between pours.' }
      ]
    },
    {
      bench: [
        ['Salt wait', '10 min on rimmed plate', 'Juices harvested for dressing'],
        ['Cheese prep', 'Blotted dry with towel', 'Oil clings instead of sliding'],
        ['Herb timing', 'Torn right at serving', 'No bruised dark edges']
      ],
      symptoms: [
        { label: 'Watery platter bottom', fix: 'Salt tomatoes ahead and tip off excess juice into your dressing bowl before layering.' },
        { label: 'Dressing slides off', fix: 'Pat mozzarella rounds dry with a clean lint-free towel before drizzling oil.' },
        { label: 'Underwhelming tomatoes', fix: 'Use room-temperature fruit—chilling mutes aroma—and finish with flaky salt right at the table.' }
      ]
    },
    {
      bench: [
        ['Oven temp', '350°F (175°C) steady', 'Preheated on center rack'],
        ['Pull window', 'Soft center, golden rim', 'Sets 5 min on hot sheet'],
        ['Portion gap', '2 in clear between balls', 'Allows even caramel spread']
      ],
      symptoms: [
        { label: 'Cookies spread thin', fix: 'Butter was too soft or warm—chill scooped dough balls for 15 minutes before baking.' },
        { label: 'Dry crumbly bite', fix: 'Likely 2 minutes overbaked. Pull while centers still look slightly underdone and rest on tray.' },
        { label: 'Uneven chocolate', fix: 'Reserve 1 flat chunk per ball and press gently onto warm tops straight out of the oven.' }
      ]
    },
    {
      bench: [
        ['Moisture prep', 'Wiped dry, never soaked', 'Prevents soggy steaming'],
        ['Pan spacing', 'Single spaced layer', 'Work in batches if doubled'],
        ['Garlic drop', 'Last 60 sec on low', 'Sweet aroma, zero scorch']
      ],
      symptoms: [
        { label: 'Gray rubbery slices', fix: 'Pan was crowded or heat dropped. Wait until bubbling turns back into a crisp sizzle before turning.' },
        { label: 'Garlic tastes bitter', fix: 'Add butter, garlic and thyme only after mushrooms already carry deep golden crust.' },
        { label: 'Dry pan halfway', fix: 'Hold extra oil until the mushrooms finish dumping moisture—they absorb early oil quickly.' }
      ]
    },
    {
      bench: [
        ['Berry split', '50% mashed / 50% whole', 'Balances swirl & bite'],
        ['Sweetness', 'Yogurt tasted first', 'Honey adjusted lightly'],
        ['Granola timing', 'Added right at table', 'Keeps oats crisp']
      ],
      symptoms: [
        { label: 'Soggy granola', fix: 'Store granola in a dry jar separately and scatter across tops just before handing out spoons.' },
        { label: 'Swirl sank straight down', fix: 'Stripe mashed berries up the glass wall first, then spoon thick yogurt down the center.' },
        { label: 'Too tart to enjoy', fix: 'Stir half a teaspoon of honey directly into the mashed berry ribbon before swirling.' }
      ]
    }
  ],
  prompts: [
    {
      bench: [
        ['Horizon separation', 'Sky gap under roots', 'No accidental mountaintop'],
        ['Scale anchor', 'Narrow path to red door', 'Establishes cottage size'],
        ['Lighting lock', 'Consistent warm rim', 'Or twilight window glow']
      ],
      symptoms: [
        { label: 'Lands on a hilltop', fix: 'Spell out the open sky gap beneath dangling soil and roots so the meadow floats cleanly.', patch: { type: 'prompt', text: 'ragged underside of dark soil and dangling roots with a clear strip of open sky beneath the lowest root', label: 'Patch sky gap' } },
        { label: 'Cottage looks giant', fix: 'Add a winding garden path narrowing toward the door and tiny trailing vines for scale.', patch: { type: 'prompt', text: 'winding narrow footpath leading to the small red door, tiny trailing vines along the cliff rim', label: 'Patch scale cue' } },
        { label: 'Flat sticker clouds', fix: 'Describe layered cloud depth fading gently toward the far horizon.', patch: { type: 'prompt', text: 'deep atmospheric haze, layered foreground and distant billowing clouds', label: 'Patch cloud depth' } }
      ]
    },
    {
      bench: [
        ['Edge contrast', 'Dark shaded backdrop', 'Shows clear glass rim'],
        ['Material cue', 'Base bubbles + rim gleam', 'Reads as blown glass'],
        ['Lens focus', 'Shallow petal plane', 'Crisp dewdrop highlight']
      ],
      symptoms: [
        { label: 'Looks like plastic', fix: 'Give the glass something dark behind it and add crisp rim highlights plus base air bubbles.', patch: { type: 'prompt', text: 'shaded dark hedge backdrop, fine white specular rim highlight, tiny air bubbles trapped in the thick glass base', label: 'Patch glass cues' } },
        { label: 'Dew melts into petal', fix: 'Call out one crisp round droplet sitting strictly outside the curved glass rim.', patch: { type: 'prompt', text: 'one crisp refracting dewdrop resting on the outside edge of the curled petal rim', label: 'Patch dewdrop' } },
        { label: 'Too busy behind bloom', fix: 'Push background greenery well out of focus for clean fine-art macro separation.', patch: { type: 'prompt', text: 'soft creamy bokeh backdrop with shallow macro depth of field', label: 'Patch bokeh' } }
      ]
    },
    {
      bench: [
        ['Speed contrast', 'Sharp door, blurred spokes', 'Chase-car camera feel'],
        ['Lead room', '1/3 sky/road ahead', 'Gives motion a runway'],
        ['Atmosphere', 'Warm muted mountains', 'Analog haze separation']
      ],
      symptoms: [
        { label: 'Car looks parked', fix: 'Contrast crisp metal body lines against horizontal motion blur on wheels and scrub.', patch: { type: 'prompt', text: 'tracking chase-car shot, sharp chrome door handle, blurred wheel spokes, roadside scrub streaking horizontally', label: 'Patch motion blur' } },
        { label: 'Hood hits frame edge', fix: 'Ask explicitly for open desert road stretching ahead of the bumper.', patch: { type: 'prompt', text: 'wide open highway leaving a third of the frame clear ahead of the hood', label: 'Patch lead room' } },
        { label: 'Colors look digital', fix: 'Pull highlights into warm vintage afternoon haze with fine film grain.', patch: { type: 'prompt', text: 'muted analog 35mm film grain, gentle warm halation and sun-faded highlights', label: 'Patch film look' } }
      ]
    },
    {
      bench: [
        ['Depth tiers', '3 distinct detail zones', 'Near crisp → far smooth'],
        ['Scale cue', 'Fish across near arch', 'Communicates city size'],
        ['Beam direction', 'Angled turquoise shafts', 'Cuts cleanly from above']
      ],
      symptoms: [
        { label: 'Submerged fog soup', fix: 'Describe crisp foreground carvings transitioning to faint silhouettes far away.', patch: { type: 'prompt', text: 'crisp shell carvings on nearest arch, softer midground columns, smooth blue silhouettes of distant spires', label: 'Patch 3 depth tiers' } },
        { label: 'Missing scale', fix: 'Float a small shoal of silver fish right across the main archway opening.', patch: { type: 'prompt', text: 'small shoal of silver fish swimming across the nearest marble archway for monumental scale', label: 'Patch fish scale' } },
        { label: 'Domes lose glow', fix: 'Balance dark deep water corners against crisp sunbeams illuminating pale marble domes.', patch: { type: 'prompt', text: 'dramatic angled sunbeams cutting diagonally through clear turquoise water onto glowing domes', label: 'Patch sunbeams' } }
      ]
    },
    {
      bench: [
        ['Road crown', 'Dry ridge + curb puddles', 'Avoids flat canal look'],
        ['Camera height', 'Low knee-level angle', 'Stretches amber reflections'],
        ['Texture cue', 'Asphalt seams intact', 'Breaks up mirror pools']
      ],
      symptoms: [
        { label: 'Looks like a river', fix: 'Specify a dry crowned road center with broken reflections hugging one curb.', patch: { type: 'prompt', text: 'dry asphalt ridge down street center, puddles hugging one curb with reflections broken by road seams', label: 'Patch curb puddles' } },
        { label: 'Reflections feel tiny', fix: 'Drop camera height down to knee level to bring warm puddles into the foreground.', patch: { type: 'prompt', text: 'low knee-height 35mm street photograph bringing foreground lantern reflections close to lens', label: 'Patch camera height' } },
        { label: 'Empty stiff street', fix: 'Add a subtle moving ripple from a bicycle tire passing through one amber puddle.', patch: { type: 'prompt', text: 'bicycle tire sending soft concentric ripples across one glowing amber puddle', label: 'Patch puddle ripple' } }
      ]
    },
    {
      bench: [
        ['Framing gap', 'Clean peach clearing', 'Both fox ears unobstructed'],
        ['Shadow logic', 'Single lower-right angle', 'Consistent cut-paper depth'],
        ['Edge craft', 'Deckled raised silhouettes', 'Separates pine layers']
      ],
      symptoms: [
        { label: 'Fox blends into pines', fix: 'Frame a pale clearing directly behind the fox head so the ears read clearly.', patch: { type: 'prompt', text: 'two dark foreground pine silhouettes framing a clean pale peach paper clearing behind both fox ears', label: 'Patch fox clearing' } },
        { label: 'Looks flat digital', fix: 'Force uniform contact shadows under every raised paper layer edge.', patch: { type: 'prompt', text: 'subtle narrow contact shadow under every raised deckled paper edge falling toward the lower right', label: 'Patch paper shadows' } },
        { label: 'Too crowded up close', fix: 'Pull layers back into three distinct overlapping depth planes only.', patch: { type: 'prompt', text: 'clean three-plane paper-cut diorama depth with uncluttered sky opening', label: 'Patch 3 layers' } }
      ]
    }
  ],
  coloring: [
    {
      bench: [
        ['Paper weight', '32 lb or light cardstock', 'Prevents wet marker bleed'],
        ['Print scale', 'US Letter · Fit to page', 'Zero clipped outer flowers'],
        ['Outline style', 'Thick closed paths', 'Clean bucket-fill regions']
      ],
      symptoms: [
        { label: 'Needs a fresh palette', fix: 'Load the Garden green pairing—mint body with warm orange spikes and pink blooms.', patch: { type: 'palette', preset: 'garden', label: 'Load Garden palette' } },
        { label: 'Wants bolder contrast', fix: 'Berry purple keeps large dinosaur shapes cohesive against warm accent flowers.', patch: { type: 'palette', preset: 'berry', label: 'Load Berry palette' } },
        { label: 'Markers bleed through', fix: 'Place a blank scrap sheet underneath and step up from 20 lb copy stock to 32 lb paper.' }
      ]
    },
    {
      bench: [
        ['Texture split', 'Short flicks vs. smooth cup', 'Creates clear material read'],
        ['Highlight stripe', 'Uncolored vertical sliver', 'Gives teacup glossy glaze'],
        ['Print scale', 'US Letter · Portrait', 'Margins intact on 4 sides']
      ],
      symptoms: [
        { label: 'Try warm cozy tones', fix: 'Load Garden tones to add warm mango and rose pops alongside mint accents.', patch: { type: 'palette', preset: 'garden', label: 'Load Garden palette' } },
        { label: 'Kitten merges into cup', fix: 'Use cool sky and iris shades from Moonlight on the cup so the kitten stays distinct.', patch: { type: 'palette', preset: 'moonlight', label: 'Load Moonlight palette' } },
        { label: 'Print clips heart rim', fix: 'Choose “Fit to page” inside the print dialog instead of “Actual size” scaling.' }
      ]
    },
    {
      bench: [
        ['Symmetry guide', '3 pencils light → dark', 'Work matching pairs together'],
        ['Smudge control', 'Rotate sheet 180°', 'Keeps palm off colored wing'],
        ['Region clarity', 'Closed heart wing shapes', 'Clean tap-fill boundaries']
      ],
      symptoms: [
        { label: 'Keep colors harmonious', fix: 'Load Moonlight tones so repeating symmetrical hearts feel cool and balanced.', patch: { type: 'palette', preset: 'moonlight', label: 'Load Moonlight palette' } },
        { label: 'Try dramatic wings', fix: 'Berry shades let darker outer tips frame bright center hearts cleanly.', patch: { type: 'palette', preset: 'berry', label: 'Load Berry palette' } },
        { label: 'Right wing smeared', fix: 'Flip the printed page upside down before coloring the opposite half with markers.' }
      ]
    },
    {
      bench: [
        ['Shadow tuck', 'Lavender band under cap', 'Softens overhang depth'],
        ['Focal door', 'High-contrast round entry', 'Draws eye straight to house'],
        ['Paper stock', '32 lb for layered pencils', 'Holds gentle shading tooth']
      ],
      symptoms: [
        { label: 'Cap feels disconnected', fix: 'Load Berry tones for classic storybook cap contrast against soft neutral walls.', patch: { type: 'palette', preset: 'berry', label: 'Load Berry palette' } },
        { label: 'Wants woodland feel', fix: 'Garden green anchors stepping stones and foliage around a warm bright door.', patch: { type: 'palette', preset: 'garden', label: 'Load Garden palette' } },
        { label: 'Small dots feel tight', fix: 'Use a sharpened colored pencil tip on tiny spots and broad crayons only on the big cap.' }
      ]
    },
    {
      bench: [
        ['Star halo', 'Pale ring before navy sky', 'Creates instant night glow'],
        ['Open margins', 'Room for custom planets', 'Encourages extra drawing'],
        ['Ink contrast', 'Crisp black hull outline', 'Holds up after heavy shading']
      ],
      symptoms: [
        { label: 'Rocket vanishes in sky', fix: 'Load bold Berry shades on the ship so it jumps brightly off open space.', patch: { type: 'palette', preset: 'berry', label: 'Load Berry palette' } },
        { label: 'Try cool retro sci-fi', fix: 'Moonlight blues let lemon stars and bright accents shine cleanly.', patch: { type: 'palette', preset: 'moonlight', label: 'Load Moonlight palette' } },
        { label: 'Dark sky looks streaky', fix: 'Shade in small overlapping ovals using the flat side of the pencil instead of hard lines.' }
      ]
    },
    {
      bench: [
        ['Moon halo', 'Pale yellow inner fur rim', 'Blends glow into bear coat'],
        ['Quiet pacing', 'Wide low-detail sky', 'Calming wind-down sheet'],
        ['Print margin', 'Full portrait framing', 'Zero clipped corner stars']
      ],
      symptoms: [
        { label: 'Bear looks flat', fix: 'Load Garden tones to separate warm yellow moonlight from fresh botanical accents.', patch: { type: 'palette', preset: 'garden', label: 'Load Garden palette' } },
        { label: 'Wants deeper night sky', fix: 'Moonlight tones create a calm midnight halo around golden stars.', patch: { type: 'palette', preset: 'moonlight', label: 'Load Moonlight palette' } },
        { label: 'Line turns too dark', fix: 'Lighten pressure along the crescent edge so yellow glows before adding brown fur.' }
      ]
    }
  ]
};

const SITE_COPY = {
  bedroom: {
    categoryLabel: 'Room ideas',
    toolName: 'Room plan',
    toolCta: 'Make my room plan',
    toolToc: 'Room plan & budget',
    ideaKicker: 'The short version',
    ideaTitle: 'Small moves, visible difference',
    homeKicker: 'Calm rooms, real budgets',
    makes: 'One afternoon',
    badge: 'Room plan inside',
    ftcNote: 'Editorial note: sample product links in the live WordPress theme may earn a small affiliate commission at no extra cost to you. Prices shown here are editable offline estimates.',
    footBlurb: 'Calm, practical room ideas you can finish in an afternoon—tested in real homes and planned around real budgets.',
    about: 'Home Bedroom Refresh publishes small, renter-friendly room makeovers with editable budgets, copyable color palettes and honest styling notes. Every guide is tested in a real home before it is published.',
    lead: {
      title: 'The 20-minute room reset',
      pitch: 'A printable checklist for bedding, lighting and surfaces, plus one new room plan in your inbox each Sunday.',
      cta: 'Send my checklist',
      points: ['A one-page plan you can print', 'One new before-and-after each week'],
      success: 'In the live theme, your checklist would be on its way now.'
    },
    promises: [
      ['Real rooms, real budgets', 'Every plan starts with a sample budget you can edit and a list of what you may already own.'],
      ['Copy colors in one tap', 'Pull the exact palette from each photograph and paste it straight into a shopping list or notes app.'],
      ['Pin it for later', 'Turn any guide into a ready-to-post Pinterest pin without downloading another tool.']
    ]
  },
  recipe: {
    categoryLabel: 'Recipes',
    toolName: 'Recipe card',
    toolCta: 'Jump to the recipe',
    toolToc: 'Recipe card & cook mode',
    ideaKicker: 'The short version',
    ideaTitle: 'Why this recipe works',
    homeKicker: 'Cooking for two, without the leftovers',
    makes: 'One skillet',
    badge: 'Cook mode inside',
    ftcNote: 'Kitchen note: in the live WordPress theme, cookware recommendations may carry affiliate links at no extra cost to you. No tracking or external links run in this offline review build.',
    footBlurb: 'Simple, generous recipes written for small kitchens, tested until they work, and scaled for however many are at the table.',
    about: 'Spoon & Skillet writes recipes for people who cook for two but often feed a few more. Each dish is tested in a home kitchen with ordinary equipment, then scaled so the measurements still make sense.',
    lead: {
      title: 'The Two-Person Dinner Plan',
      pitch: 'Seven fast dinners, one organized shopping list and our pasta-water cheat sheet—free in your inbox.',
      cta: 'Get the dinner plan',
      points: ['Seven dinners that serve two', 'US and metric measures for every recipe'],
      success: 'In the live theme, the dinner plan would be in your inbox now.'
    },
    promises: [
      ['Tested for two', 'Every recipe starts at two servings—or six cookies—and scales cleanly up to a crowd.'],
      ['Cook mode built in', 'One large step at a time, with ingredient checkboxes that stay put while your hands are busy.'],
      ['US or metric', 'Switch the whole ingredient list with one tap. No conversion math at the stove.']
    ]
  },
  prompts: {
    categoryLabel: 'Prompts',
    toolName: 'Prompt studio',
    toolCta: 'Open the prompt studio',
    toolToc: 'Prompt studio',
    ideaKicker: 'The short version',
    ideaTitle: 'What makes this scene work',
    homeKicker: 'Better images start with better words',
    makes: 'One copy-paste',
    badge: 'Prompt studio inside',
    ftcNote: '',
    footBlurb: 'Copy-ready prompts for better AI images, with plain-English direction on light, composition and mood.',
    about: 'Prompt Atelier writes and tests visual prompts for AI image tools. Each guide shows the finished image, the exact prompt and the small directional changes that give you a different mood without starting over.',
    lead: {
      title: '50 Copy-Ready Prompt Starters',
      pitch: 'A tidy PDF of scenes, direction words and format notes that work with whichever image tool you already use.',
      cta: 'Send the prompts',
      points: ['50 tested scene starters', 'A plain-English glossary of visual direction'],
      success: 'In the live theme, the prompt pack would be in your inbox now.'
    },
    promises: [
      ['Tool-agnostic prompts', 'Written in plain descriptive language that works across today’s image generators.'],
      ['Directions, not rewrites', 'Shift the light, mood or crop with one click—no need to rebuild the whole prompt.'],
      ['Copy, paste, create', 'One tap copies the prompt and your chosen format so you can get straight to making.']
    ]
  },
  coloring: {
    categoryLabel: 'Printables',
    toolName: 'Coloring studio',
    toolCta: 'Color it online',
    toolToc: 'Color online or print',
    ideaKicker: 'The short version',
    ideaTitle: 'A page made for color',
    homeKicker: 'Free pages for quiet, creative minutes',
    makes: 'One printable',
    badge: 'Free printable',
    ftcNote: '',
    footBlurb: 'Free printable coloring pages and simple coloring tips for kids, classrooms and grown-ups who need a quiet minute.',
    about: 'Coloring Club publishes free, hand-drawn coloring pages for families, teachers and anyone who likes a screen-free minute. Every page is designed to print cleanly on US Letter paper at home.',
    lead: {
      title: 'The Rainy-Day Printable Pack',
      pitch: 'Six bonus coloring pages, plus a fresh printable delivered every Friday—free in your inbox.',
      cta: 'Get the pack',
      points: ['Six bonus pages to print at home', 'A new free page every Friday'],
      success: 'In the live theme, the printable pack would be in your inbox now.'
    },
    promises: [
      ['Free to print at home', 'Every page is sized for US Letter paper with clean margins and bold outlines.'],
      ['Color it online first', 'Tap any shape to fill it with color before you print or save a PNG copy.'],
      ['Made for all ages', 'Big shapes for little hands, with enough detail for older artists and adults.']
    ]
  }
};
