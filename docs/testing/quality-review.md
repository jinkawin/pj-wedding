# Quality review: pages and tests

Date: 2026-12-05. Commit: `daa155b` on `main`.

All nine routes render and pass their e2e specs. Finding 1, the broken unit suite and pre-commit hook, is fixed. The location map is the top open item.

## Check results

| Check | Command | Result |
| --- | --- | --- |
| Lint | `yarn lint --quiet` | Pass. Prints an `.eslintignore` deprecation warning on every run. |
| Typecheck | `yarn tsc --noEmit` | Pass after `yarn install`. Failed before it with 31 errors, because `node_modules` was missing `@mediapipe/tasks-vision` and `@playwright/test`. |
| Unit | `yarn vitest run` | Failed on Node 26.8.1: 19 of 88. Passes, 88 of 88, after the finding 1 fix. |
| E2E | `yarn playwright test` | Pass. 218 passed, 2 skipped (the desktop-only and mobile-only nav tests), 2.9 min. |
| Build and smoke | `scripts/build.sh --smoke` | Pass. Every route in the smoke list returns 200 from the production build. |
| Manual pass | Built-in browser, 1280px and 375px wide | Every page renders. No page scrolls sideways at 375px. Issues are listed below. |

## Page status

| Route | Renders | E2E spec | Manual notes |
| --- | --- | --- | --- |
| `/` | Yes | `landing.spec.ts` | None. |
| `/overview` | Yes | `overview.spec.ts` | None. |
| `/agenda` | Yes | `agenda.spec.ts` | `★ Highlight` is hardcoded English. |
| `/seating` | Yes | `seating.spec.ts` | At 375px the floral corner art covers the "Interactive Floor Plan" eyebrow. Search placeholder, `★ Found`, and the search label are hardcoded English. |
| `/gallery` | Yes | `gallery.spec.ts` | At 375px the floral corner art covers the "Our Love Story" eyebrow. |
| `/location` | Yes | `location.spec.ts` | **Map embed and "Open in Maps" point at "Bangkok, Thailand", not the venue.** See `src/configs/app.ts`. |
| `/about` | Yes | `about.spec.ts` | None. |
| `/register` | Yes | `register.spec.ts` | None. |
| `/photo-booth` | Yes | `photo-booth.spec.ts` | About ten UI strings stay in English when the locale is Thai. "1 Shots" and "take 1 shots" are not pluralized. Capture was not tried, because the browser pane blocks the camera. |
| `/landing` | Yes, with the navbar | None | Duplicate of `/`. `Navbar` hides itself only on `/`, so this route shows the envelope under the navbar. Not in the smoke list. |

## Findings

### 🔴 Critical

**1. Fixed: unit tests failed on Node 26, and the pre-commit hook ran no tests.**

Status: fixed on 2026-12-05. `scripts/test.sh unit` and the hook's Vitest command pass 88 of 88 on Node 26.8.1. Node pinning is still open.

The hook had a second bug. `scripts/pre-commit.sh` and `scripts/test.sh` ran `yarn vitest run --dir src`. With `--dir src`, Vitest resolves the `src/**` include pattern from `src/`, so it looked in `src/src/`, found no files, and exited 1 on any Node version. The fix removes `--dir src` from both scripts. The `include` pattern already limits tests to `src`.

Node 25 and later define a global `localStorage` getter. Without `--localstorage-file` the getter returns `undefined`, and Vitest's jsdom environment does not replace it. `I18nProvider` reads `localStorage` in an effect, so `I18nContext.test.tsx` (12 tests) and `Countdown.test.tsx` (7 tests) throw. `scripts/pre-commit.sh` runs these tests, so any commit that touches TS fails.

The fix adds one line to `vitest.config.mts`:

```ts
test: {
  globals: true,
  setupFiles: './setupTest.ts',
  environment: 'jsdom',
  execArgv: ['--no-experimental-webstorage'],
  include: ['src/**/*.{test,spec}.{ts,tsx}'],
},
```

Also pin Node, so that local, Docker, and Vercel builds use the same version. Add `"engines": { "node": ">=22 <27" }` to `package.json` and a `.nvmrc`.

**2. The location page shows the wrong place.**

`weddingConfig.location.mapsEmbedUrl` and `directMapsUrl` are placeholders for "Bangkok, Thailand". Guests who tap **Open in Maps** get the city, not "The Grand Ballroom". The e2e spec checks that the iframe `src` equals the config value, so it cannot catch a wrong value. Replace both URLs before launch.

### 🟡 Important

**3. Nothing runs the suites except a local pre-commit hook.**

The repo has no CI workflow. `scripts/pre-commit.sh` runs only lint, typecheck, and unit tests. `scripts/check.sh` skips e2e unless you pass `--e2e`. The 218 e2e tests run only when someone remembers to run them. The stale `node_modules` found in this review shows the cost: typecheck and e2e had both been broken locally, and nothing reported it. Add a workflow that runs `yarn install --immutable`, then `scripts/check.sh --e2e`.

**4. E2E covers Chromium only, and it runs against the dev server.**

`docs/testing/playwright-mcp-test-plan.md` calls for a `mobile-webkit` (iPhone 14) project and `webServer: yarn build && yarn start`. `playwright.config.ts` has neither. Most guests will open the invitation on an iPhone, which means Safari. Add the WebKit project and run e2e against the production build. The dev server compiles on demand and runs dev-only code paths that the production build does not.

**5. Hardcoded English strings get past the i18n leak test.**

`i18n.spec.ts` checks only that raw keys such as `nav.agenda` never appear in the page. A literal English string passes. In Thai, `/photo-booth` still shows these strings:

- `PolaroidStyleSelector.tsx`: "Choose Polaroid Style" and `({n} Shots)`.
- `FaceSunglassesSelector.tsx`: "Face AI Filters (Max 3 Faces)", "Scanning Faces...", "Glasses", and "Hat".
- `sunglassesStrategies/*.ts`: the filter names, such as "Classic Black" and "PJ Rainbow", in each class's `name` field.
- `HeartPhotoBooth.tsx`: "Show OK 👌, Victory ✌️, High 5 🖐️ or Big Heart 🫶 to take N shots!".
- `useHeartGestureDetector.ts`: "Initializing AI Models..." and "Failed to load camera or AI model...".

Other literals: `★ Highlight` (agenda), `★ Found` and "Search guest or table" (seating), "Open the wedding invitation" (landing), and "Toggle Navigation Menu" (navbar). The last two are `aria-label` values, so screen-reader users hear English in every locale.

To stop new strings from slipping in, enable `react/jsx-no-literals` for `src/app/**` and `src/components/**` in `eslint.config.mjs`. A lint rule catches the gap at edit time. A test catches it only after someone writes a test.

**6. Route files hold logic that only e2e covers.**

`seating/page.tsx` has 534 lines, `gallery/page.tsx` has 425, and `register/page.tsx` has 211. The project rule says to keep route files for composition and put logic in `usecase.ts`. Pure logic, such as the gallery wrap-around index, year and category filtering, the followers clamp, and the seating category dimming, can only be tested through a browser today. Move that logic out of the route files and unit test it. The e2e specs can then focus on wiring.

**7. The photo booth's main flow has no test.**

The specs cover only the failure paths: model load failure, no camera, and style selection. Gesture detection, the countdown, capture, the polaroid composite, and download are untested end to end. `renderPolaroidComposite` is a pure function of canvases and a style, so it can get a unit test. For e2e, the plan's fake-camera approach (`--use-fake-device-for-media-stream` in Chromium) plus a stubbed gesture hook would cover one capture-to-download run.

### 🟢 Suggestions

**Tests that pin implementation details.** Each of these fails after a refactor that leaves behavior unchanged:

- `seating.spec.ts:76-78` walks up the DOM with XPath and asserts the Tailwind classes `opacity-100` and `opacity-35`. Expose the state instead, for example `aria-pressed` on the filter or `data-dimmed` on the node, and assert that.
- `navigation.spec.ts:26-27` asserts `font-semibold` on the active link. Set `aria-current="page"` in `Navbar` and assert that. Screen readers benefit from the change too.
- `sunglassesStrategies.test.ts:35-40` asserts `toBeInstanceOf` concrete classes, and `:83-85` asserts exact canvas calls. Assert what callers use instead: each id resolves to a strategy with the right `category`. Run the `draw` smoke check over all six strategies with `it.each`. Today only the party hat is drawn.

**Assertions too loose to catch a break:**

- `I18nContext.test.tsx:95` checks only that `seating.capacity` contains `'3'`. A broken `{{max}}` would still pass. Assert the full string. The test name also promises "spaces inside the braces and repeats", but no assertion covers either.
- `data.test.ts:69-73` loops over `searchGuests('a')`. If the search returns `[]`, the test passes without checking anything. Assert that the result is not empty first.
- `photo-booth.spec.ts:40` asserts the text "take 1 shots", so it locks in the plural bug. Update the test along with the fix.

**Duplication and dead code in the specs:**

- `i18n.spec.ts:64-71` repeats the key-parity check that `src/locale/translations.test.ts` already does more thoroughly. It also runs once per browser project. Delete the e2e copy.
- The `errors` fixture already asserts `errors` is empty at teardown. The inline `expect(errors).toEqual([])` at `navigation.spec.ts:12` and `landing.spec.ts:11` is redundant.
- `navigation.spec.ts:7` calls `context.grantPermissions([])`, which does nothing.
- `landing.spec.ts:4` and `overview.spec.ts:28,44` hardcode the wedding date. Derive it from `weddingConfig.weddingDate`, as `Countdown.test.tsx` does.
- `Countdown.test.tsx` and `I18nContext.test.tsx` both repeat the `createRoot` and `act` setup and set `IS_REACT_ACT_ENVIRONMENT`. `setupTest.ts` is empty. Move the shared setup there. Add `@testing-library/react` only if more component tests are coming.

**Repo hygiene:**

- `tsconfig.tsbuildinfo` is tracked, and every typecheck rewrites it. Add it to `.gitignore` and run `git rm --cached` on it.
- `next-env.d.ts` switches between `.next/types` and `.next/dev/types` depending on whether `next build` or `next dev` ran last. That dirties the tree. Next.js documents adding it to `.gitignore`.
- `next dev` writes `AGENTS.md` and `CLAUDE.md` at the repo root. Either commit them or ignore them, so they stop showing up as untracked.
- Move the `.eslintignore` entries into `ignores` in `eslint.config.mjs` to drop the warning.
- Delete `src/app/landing/page.tsx` and keep its `components/` folder, or redirect `/landing` to `/`.
- `.claude/rules/shared-tech-stack.instructions.md` lists Jotai, React Hook Form with Yup, Axios, react-i18next, and Testing Library. None of them is installed. Agents that read the rule will write code against libraries that are not there. Update the rule to match `package.json`.

## What the suites do well

- The `errors` fixture fails any spec that logs a console error or throws on the page. That catches hydration errors and runtime crashes on every route without extra code.
- Specs import labels from `en/translations.json` and data from `src/data/*`. Copy edits do not break them.
- The countdown is tested with fake timers at real boundaries: the wedding instant, one second past it, and one second below a day.
- The gesture strategy tests build landmark fixtures and assert both positive and negative cases, including partial landmark arrays.
- The photo booth specs stub the model CDNs, so they are deterministic offline and prove that a load failure ends in a visible error, not an endless spinner.
