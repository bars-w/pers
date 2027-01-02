# BEAST//BREAK — Arena of Beasts

[Первый бой, разбор и тест баланса v34](design/build-v34/README.md) · [Форма для проверки на новичках](design/build-v34/pilot.html)

[Экономика и выбор героя v33](design/build-v33/README.md)

[Дуэли событий v32](design/build-v32/README.md)

[Друзья и кубок v31](design/build-v31/README.md)

[Копия коллекции v30](design/build-v30/README.md) · [Сравнение игр v29](design/build-v29/README.md)

[Серии v28](design/build-v28/README.md) · [Эффекты дуэлей v27](design/build-v27/README.md) · [Первые шаги v26](design/build-v26/README.md) · [Темп боя и тесты v25](design/build-v25/README.md) · [План до выпуска](design/roadmap-v25-v34.md)

**[v22 · Проверка всех 80 приёмов](design/build-v22/README.md)** · **[Закрытый пилот · Проверка рейтинга и бота](design/build-v24/README.md)**

[Чек-лист готовности BEAST//BREAK](CHECKLIST.md) · [План стратегических боёв и мультиплеера](design/arena-pvp.md)

Original local-first browser game. No mandatory backend, subscription, analytics provider or remote database. All runtime libraries and assets are served locally. The game uses Three.js (MIT), original procedural 3D meshes, a Canvas projection renderer when WebGL 2 is unavailable, and a client-side rules engine.

## Run
Serve the `dist/` directory on any static HTTPS web host. Locally run `python3 -m http.server 8080 --directory dist` and open http://localhost:8080. The optional service worker caches the client after the first visit so it can also load offline. No build step, CDN, or npm install required.

## Tactical duels (v22)

[Запуск, скриншоты и проверка баланса](design/build-v21/README.md) · [Статус плана](design/arena-pvp.md#работы-и-приёмка)

Run `node server/start.mjs` with Node.js 24 and open http://127.0.0.1:8080/. Choose four heroes once in «Отряд». «В бой» enters the arena immediately, searches for an opponent at your level and starts a labelled AI duel after five seconds without a match. «С другом» creates a single-use link. Open it in a separate browser profile. «Тренировка» offers six fields, four bot styles, tactical advice and a one-round rewind. «Школа арены» contains eleven puzzles.

The static build supports offline training and the original campaign. Multiplayer requires the included server on the same origin. It stores data in `.arena/` by default. Ranked play and medals are disabled by default. The private pilot uses normalized stats and a separate server profile.

## Turn order and sound effects (v20)

[Results and screenshots in Russian](design/build-v20/README.md) · [Battle comparison](design/build-v20/balance.md) · [Sound samples](design/build-v20/effects.wav)

Faster fighters still act first. At equal speed, teams take turns in slot order. The opening side is drawn once per match and priority changes each round. Across 1,792 mirrored AI battles, the left side won 50.22% of matches, down from 92.86% in v19.

Open Settings to adjust volume, mute effects or preview seven elements and three materials. The game synthesizes short effects locally with Web Audio and stops playback when paused or hidden. No sound downloads are needed.

## Reward recovery and balance tests (v19)

[Results and reproduction steps in Russian](design/build-v19/README.md) · [84-day economy](design/build-v19/economy.md) · [Arena matchups](design/build-v19/balance.md)

The game now saves ticket and trial entry costs after the arena is ready, before the first turn. Pausing during preparation cancels entry. Completed quests, event milestones and trial rewards move to the mailbox at rollover if unclaimed. The simulations measure the growth fund, additional teams and a turn-order advantage in mirrored fights. Combat rules and prices are unchanged.

## Season pacing and treasure (v18)

[Gameplay captures, test results and walkthrough in Russian](design/build-v18/README.md) · [28-day simulation](design/build-v18/economy.md)

The reserve workshop opens up to eight overflow chests on a local timer. Combat feedback uses actual damage and restoration. Existing season terms survive upgrades. New seasons from 25 January 2027 UTC use the revised reward schedule and daily XP conversion. The balance changes are experimental.

## Sakura Valley (v17)

[Six in-game screenshots, Russian setup guide, performance measurements and platform integration](design/build-v17/README.md)

Run `node scripts/build.mjs all` to export web, VK Games, Playgama and Android WebView files under `out/`. The city shell stays under a 1 MB raw asset budget. Characters, battle geometry, animation sheets and other destinations load on demand. A full offline download is available from the web settings. The Android export contains web assets for a future native wrapper.

Run `node tests/spring-v17.mjs` and `node tests/browser-v17.cjs` after the export. For the latter, make `playwright-core` available to Node and set `CHROME_BIN` to Chromium.

## Constellations (v16)

[Russian guide and payment integration](design/build-v16/README.md) · [Jade](design/build-v16/jade.jpg) · [Eclipse](design/build-v16/eclipse.jpg) · [Offline 3D viewer](design/build-v16/showroom.html)

Open **Созвездия** in the city to inspect all 20 heroes, try the two new outfits, collect permanent bond rewards and track weekly objectives. Finishing a battle awards bond points to the whole party. The new store and season pass fit the main controls on one screen. Gold and Diamond also unlock the current week's earned bonus prizes. Real payment and ad integrations are optional and disabled by default.

Run the additional suites with `node tests/festival-v16.mjs`, `node tests/ornaments-v16.mjs` and `python3 tests/frames-v15.py`. The [guide](design/build-v16/README.md) includes the optional Chromium tests and art build commands.

## Twenty playable heroes (v15)

[Compare portraits](design/build-v15/comparison.jpg) · [Compare motion](design/build-v15/comparison.mp4) · [Portraits](design/build-v15/portraits.jpg) · [3D viewer](design/build-v15/showroom.html) · [Lineup](design/build-v15/roster.jpg) · [Silhouettes](design/build-v15/silhouettes.png) · [Arena](design/build-v15/arena.jpg) · [Motion reel](design/build-v15/heroes.mp4) · [Blender project](design/build-v15/BeastBreak.blend) · [Collection](design/build-v15/collection.jpg) · [Roadmap in Russian](design/plan.md)

The first release focuses on 20 heroes. Each role has five members. Eight common heroes are available at the start, followed by four rare, four epic and four legendary heroes. Kitsune and Inferno alternate as event-exclusive rewards. The seven elemental sets award progress at two heroes and, where possible, at three.

Use **Коллекция** to filter by role, availability and element. Open a card and press **3D**. Switch between the 20 heroes using the portrait list or arrows. **Характер** previews a gesture. **Портрет** follows the head, **Поединок** adds a training partner and **Момент удара** pauses at contact. Previewing a locked hero leaves the save unchanged. The portable viewer embeds the same code, art and license in one HTML file for modern browsers.

- `LAUNCH_IDS` in `dist/data.mjs` defines the active roster. Look up heroes with `getBeast(id)`. The original numeric keys stay stable for saves, cards and art. The legacy catalogue supports older profiles. `normalizeState` parks retired unlocks and their cards in `rosterArchive`, which is included in JSON exports. It fills affected team positions using available heroes and prefers matching roles. Sigils stay in the inventory. Already dispatched expeditions can finish.
- `cast.mjs` keeps stable character IDs, timing and initial viewing angles. `booth.mjs` fits moving silhouettes to the camera. The original four leads use `atelier.mjs` and `choreography.mjs`. For the other 16, `bestiary.mjs` builds the body and attack sockets, `heraldry.mjs` builds head ornaments and wings and `wild-motion.mjs` animates the joints. The combat role selects skill types independently of anatomy. Each GLB contains 11 in-place clips. Camera moves, contact alignment between two actors, particles and trails run in the game. The silent reel compares four rigs at a time.
- `portrait-sculpt.mjs` builds the eyes, eyelids, muzzle and ears. `visage.mjs` defines the cranial proportions, beaks, markings and secondary forms for the 16 additional heroes. `insignia.mjs` adds costume details. `brocade.mjs` generates the shared surface texture. The side-by-side video samples the in-game character gesture on two rigs with a common camera and matched animation phase.
- `node tests/visage-v15.mjs` checks expression, blinks, neck angles and loop endpoints on the 16 additional rigs. `node tests/expression-v12.mjs` tests the four starter rigs.
- `node tests/silhouettes-v14.mjs` compares 190 pairs of masks at one fixed angle and scale. It also checks stance assets, grounded feet and contact sockets. The overlap score is a regression check. Recognition by players needs playtesting.
- The Blender file has four scenes with five actors each. Select a role in the scene menu and reveal an armature in the Outliner to inspect its NLA tracks. To change the runtime, edit the procedural sources and regenerate the assets.
- Each actor uses three battle strips with 10 actions and 16 samples each, plus three double-resolution 16-frame stance strips and a 12-frame team strip. The sprite fallback loads the attack sheet on demand. The service worker caches the active set. Check the first download and memory use on target phones before release.

Rebuild from the repository root with Node 22.2 or newer and Python with Pillow. The optional renders use `@napi-rs/canvas`, FFmpeg and Blender 4.3.

```sh
node scripts/bake-occlusion.mjs
node scripts/bake-atlases.mjs
node scripts/bake-atlases.mjs --forms
node scripts/bake-booth.mjs
node scripts/export-leads.mjs
node scripts/showroom.mjs
node scripts/lineup.mjs
node scripts/portraits.mjs
node scripts/silhouettes.mjs
node scripts/lineup-motion.mjs
SCENE_ONLY=1 blender -b --python-exit-code 1 -P scripts/studio.py
for suite in tests/*.mjs; do node "$suite" || exit 1; done
python3 tests/frames-v15.py
```

Optional comparison renders require the previous runtime in a separate directory. Set `MESH_PATH` to the absolute path of its `dist` directory. Run `MESH_PATH="$MESH_PATH" FILE=/tmp/before.jpg node scripts/portraits.mjs`, then `node scripts/comparison.mjs /tmp/before.jpg` and `MESH_PATH="$MESH_PATH" node scripts/portrait-motion.mjs`.

## Character models and training room (v12, historical)

[Previous viewer](design/build-v12/showroom.html) · [Previous Blender project](design/build-v12/BeastBreak.blend) · [v12 reel](design/build-v12/heroes.mp4)

[Previous viewer](design/build-v11/showroom.html) · [v11 reel](design/build-v11/heroes.mp4) · [v11 studio render](design/build-v11/lineup.png)

## Arena leads and interface (v8, historical)

[Roadmap (RU)](design/plan.md) · [Character reel](design/build-v8/heroes.mp4) · [Screens](design/build-v8/screens.jpg) · [Before and after](design/build-v8/comparison.jpg)

The first four heroes have new proportions, fur, costumes, weapons and choreography. The remaining 52 retain their prior models. See `vanguard.mjs`, `regalia.mjs` and `choreography.mjs`. The latter solves the legs in the character's local space, composes weapon pivots with the wrists, and times anticipation and follow-through around the game's 47% hit event. Hero inspection uses WebGL2 or a live CPU raster for the four leads. The reel is separately rendered at 30 fps using the game models and skill effects. It does not measure phone performance.

In fallback battles the leads each have three directional sheets with 10 rows of 16 frames. A separate 12-frame high-resolution strip is used for each lead on the Team screen. The other 52 still have 5 frames per row in each of 3 directions, making 9,720 fallback battle frames total. Regenerate the leads with `node scripts/bake-atlases.mjs 0 1 2 3` from the repository root using Node and Python with Pillow. The City fox now opens Искра. Progression and the save format remain unchanged.

## Dawn prototype (v7, historical)

[Roadmap (RU)](design/plan.md) · [Screenshots](design/build-v7/screens.jpg)

The five destinations are Shop, Collection, City, Team and Sanctuary. The City button stays in the middle. Team displays the current roster, with direct access to both arena and campaign. Upgrade previews use the existing effective stats calculation on a temporary copy. Save version and combat rules are unchanged.

The live game is served from `dist/`. The standalone `design/screens.html` is an earlier wireframe.

## Sakura update (v4, historical)
The visual revision keeps the existing v3 save schema and progression. Open the fox on the city screen or any beast in the collection, drag the model to rotate it, and touch one of the four skill icons to preview its animation. Previews never spend resources, unlock skills or change a battle. The talent tab displays all three pairs of choices.

The city has an illustrated background and animated falling petals. Collection portraits and the five guardian portraits are separate illustrations. The 56 fighters share a procedural chibi rig. Mesh proportions, attachments, fur, costume and posture vary by species and fighter. Their four skills each draw on a set of 20 motion families including guard and team burst. Accessories, expression, class, weapon, body type and element change the motion and particles. WebGL uses a perspective camera with painted scenery mapped onto ground and upright planes. The fallback uses the same articulated fighter meshes and a software depth buffer above the painted battlefield. The scenery is viewed from the combat camera.

## Game
- 20 playable heroes in 7 elements, 4 roles and 4 rarity tiers. Eight heroes are available from the start.
- Tactical 4v4 individual turns, speed initiative, energy, basic attacks, target selection, 4 abilities (unlocks at level 3 and 6), guard, elemental weakness, stun, shields, healing, burn, haste, cleanse, energy steal, and team Break burst.
- Campaign and arena against AI. Arena trophies unlock rank tiers; not network multiplayer.
- Ten resources (gold, crystals, essence, sigil dust, keys, arena medals, event tokens, tickets, insights and sanctuary marks), plus XP, beast cards and rarity-specific universal cards. 15 beast levels, 5 skill ranks, 5 ascension stars, 3 branching talents, 3 socket slots and 6 sigil attributes. Collection mastery modifies combat stats.
- Four timed battle chest grades, 4 standard slots and a reserve, keys and crystal acceleration. Two capsule pools with explicit base probabilities and pity thresholds, daily guaranteed beast offers and limited rotating resource exchanges.
- 25 trophy milestones, 40 account milestone rewards, elemental collection sets, daily login cycle, daily/weekly missions, achievements and mailbox. 28-day season with 40 levels, free/gold/diamond tracks (120 rewards) and bonus tiers, plus unclaimed rewards forwarded to mail. Weekly rotating events with different battle modifiers, tickets, token exchange and 2 exclusive beasts.
- Five guardian characters, 61 levels and three 20-point skill branches each; guardian bonuses affect the actual combat engine. 
- Local sanctuary with 20 levels, four upgradeable buildings, contributions, permanent combat bonuses and timed reserve-beast expeditions.
- Five-stage trials, separate weekly 15-level event pass with 30 rewards, 20-milestone growth fund with 40 rewards, selectable beast contracts, and eight rotating offers.
- Optional 30-day club, 15 real-purchase SKU definitions and 4 rewarded-ad reward types (actual SDK disabled until integrated).
- Portrait-first mobile lobby with five tabs. In portrait combat each side has a single row of four beasts. Landscape uses two groups on opposing sides.
- Local save, versioned schema, manual import/export, no automatic data transmission.
- Animated original 3D creature assembly from geometry with articulated limbs, ears, tails and wings; idle, attack, cast, hit, defeat and victory motions; real-time particles and energy rings.

## Module map
`data.mjs`: roster, elements, ability descriptions, arena definitions and objectives.
`battle.mjs`: battle state, turn order, skill effects, AI, elemental damage and resolution.
`meta.mjs`: currency, upgrades, unlocks, progression, shops, missions, pass, persistence, platform integration.
`creatures.mjs`: original procedural creature geometry and rig animation.
`arena.mjs`: Three.js stage, camera, environment, animation and effects, portrait and loot rendering.
`software.mjs`: software projection for portraits and atlas generation. The fallback arena loads pre-rendered sheets.
`app.mjs`: browser screens, input, store and battle UI.
`meta-ui.mjs`, `meta.css`: progression, economy, collection detail, store, event and chest views.
`systems.mjs`, `systems-ui.mjs`: v3 guardian, sanctuary, trial, expedition, pass, growth fund and offer rules and UI.
`game-v3.css`: responsive fantasy skin, bottom navigation, portrait battle framing.
`sakura.css`, `sakura.mjs` provide the city, navigation, roster, skill preview controls, battle commands, item artwork and talent wheel.
`sculpt.mjs` builds indexed surfaces, joint batches, cel lighting and ink outlines.
`motion.mjs` maps actions to character animation. `effects.mjs` draws effects below and above actors.
`art/` contains original generated scenery, four-by-four icon sheets, the brand, portraits and local Nunito fonts. See Nunito-OFL.txt and vendor/THREE-LICENSE for the included third-party licenses.
`style.css`: responsive visual theme, layouts and animation.
`sw.js`: offline client assets.
`tests/smoke.mjs`: 100 randomized simulated battles and validations of models, progression, economy, receipts.
`tests/meta-v2.mjs`: migration, card progression, talents, sigils, inventory, combat modifiers, chest timers and reserve, all 120 pass claims, event rotation, market stock, receipts, ad limits, UI rendering and 100 additional economy-integrated battle simulations.

`tests/meta-v3.mjs`: v2 migration, guardian bonuses, sanctuary, reserve expeditions, trials, 30 event pass and 40 fund rewards, 15 SKUs, daily reset, UI and 120 additional battle simulations.

## Data boundary / real monetization
The web build is playable without payments. Download the optional offline pack in Settings for full offline play. Ads and real-money purchases are **disabled by design** until an actual distribution platform is chosen. The shop uses earned virtual currencies; no credit card or payment details are collected.

Inject a trusted SDK bridge as `window.BeastBreakPlatform` prior to loading `app.mjs`:
```js
window.BeastBreakPlatform = {
  async purchase(sku) { /* call actual platform SDK, return receipt */ },
  async verifyReceipt(receipt) { /* verify with trusted service/platform; return {id, sku} */ },
  async rewardedAd() { /* return true only after verified reward callback */ }
}
```
The platform adapter rejects duplicate receipt IDs in the local profile. Client storage is modifiable; this is only an integration seam, **not an authoritative paid wallet or anti-cheat system**. For production real-money goods, use platform/server verified entitlement and transaction ledger, verify each paid grant, and cloud-backup only the minimal permitted account state / receipts. Arena versus other people would require a separately designed trusted network service.

## Tests
```bash
node tests/smoke.mjs
node tests/meta-v2.mjs
node tests/meta-v3.mjs
node tests/motion-v4.mjs
node tests/court-v5.mjs
node tests/render-v6.mjs
node tests/dawn-v7.mjs
node tests/choreography-v8.mjs
node tests/atelier-v9.mjs
node tests/leads-v10.mjs
node tests/duel-v11.mjs
node tests/expression-v12.mjs
```
Run `node tests/roster-v13.mjs` for the curated lineup, filters, old saves, milestones, drops, enemy pools, training partners and exported clips. The full suite includes 320 simulated battles and checks animated character geometry, exported skins and all 80 skills. Browser tests cover the offline game and the training viewer. Real-device performance and commercial platform integrations still require separate testing.

## Local-first limitations
Calendar events, seasons and timers are computed on the device; they require no scheduled cloud service. The browser backup and local receipt list are not tamper-proof. Real purchases require an authoritative platform/backend ledger and trusted time to avoid checkout errors, replay, clock manipulation and save rollback. AI arena opponents are not real participants; market values and grant rates are initial tuning values, not verified live retention metrics.

## Version 5 — Spatial courtyard and signature fighters (historical)

- The arena uses a real world-space courtyard mesh with beveled individual paving
  stones, rail coping, six lanterns and a gilded circular inlay. The painted skyline
  is still a distant backdrop. Arena colors follow the existing stage palette.
  Actors, shadows, lamps and spell effects project through the same camera.
- All 56 creatures have denser, interpolated contour meshes. The showcase uses a
  higher tessellation setting. Nine fighters (starter IDs 0–7 and Kitsune) have
  authored costume/accessory changes. Tail color is applied on the actual mesh
  instead of overlapping surfaces. The CPU renderer now interpolates lighting
  and color between vertices, with the GPU shader using the same color direction.
- The eight signature fighting styles extend the existing 20 motion families
  without changing attack rules or the impact time. Claw, heavy and aerial attacks
  have separate effect accents. Every skill remains previewable in the dossier.
- Locked beast dossiers now list interactive skill previews and descriptions;
  capsule reveals have a rarity-colored highlight and an entrance animation.
- No changes to the save schema, currency and reward tables, hero IDs or server
  requirements. The old browser profile remains compatible. Real-money provider
  integration remains a separate release requirement.
- Run `node tests/court-v5.mjs` for 18 arena projection checks (all six palettes,
  three viewports) and nine higher-detail model checks, alongside the four prior
  regression suites. Visual inspection was performed on the desktop browser.
  Full real-device portrait frame-rate and art polish are still outstanding.
  The creatures remain procedural meshes with shared skeletal/motion components,
  not individually artist-sculpted and skin-weighted character assets.

## Version 6 — Three.js performance pass (historical measurements)

- Actual WebGL2 hardware is the primary renderer. Every character is converted
  to a single indexed, rigidly bone-weighted Three.js SkinnedMesh at scene load;
  the same original animation joints drive the skeleton. At most one extra
  outline pass is used in the high-detail inspection view. Terrain, characters
  and world-space shadows render together without GPU-to-Canvas readback.
- Balanced and low meshes use less subdivision, leaving the high-detail model
  available in the inspection window. Pixel budgets are capped by the graphics
  preset; Auto decreases render resolution and effects when measured CPU/GPU
  load is excessive. Settings include Eco, Balanced, High and a live FPS/CPU/GPU
  monitor (GPU time only on supported hardware).
- If hardware WebGL2 is missing or lost, a 2D fallback draws baked frames of the
  same animated models instead of software-rasterizing hundreds of thousands
  of triangles every frame. All 56 have 10 action rows, three directions and
  five frames per row (8,400 frames). The sprites are loaded on demand, use a
  bounded cache, and the service worker caches viewed atlases. At most one
  CPU raster of the static court occurs on a resize. Fallback intentionally
  trades smooth 3D rotation and detail for speed.
- Existing profile storage, economy, skill rules and IDs are unchanged.
- `node tests/render-v6.mjs`: 56 rigs, 336 sampled actions, maximum world-space
  vertex difference about 1.3e-7; 2,206 original body/outline draws vs 56 main
  GPU meshes, 2,499,316 original triangles across roster including outline
  passes vs 796,406 balanced triangles. All five existing test suites also ran.
- Browser QA fixture: copy `tests/fixtures/perf-qa.html` temporarily to
  `dist/perf-qa.html` before local preview; remove before publication.
  Same 390x650 eight-fighter scene, cloud browser without WebGL2: old software
  combat CPU frame 73.74 ms average (17 measured frames), new atlas combat
  4.34 ms (9 frames) and repeat 4.54 ms (9 frames). Actual browser scheduling
  was only ~2–3 FPS, so these CPU times do not establish device FPS improvement.
  Hardware GPU unavailable in preview; shader throughput and device FPS still
  need validation on real hardware. Runtime diagnostics expose actual FPS
  and asynchronous GPU timer results where supported.
- Atlas source generator: `node scripts/bake-atlases.mjs` (Node + Python Pillow).
