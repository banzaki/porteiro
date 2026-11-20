# Porteiro: the doorman for your focus

A browser extension (Chrome and Brave, Manifest V3) that blocks distracting sites and makes you
**write down why** before it opens the door. No AI, no account, no server: everything stays in
the browser.

*Porteiro* is Portuguese for doorman. The interface is in Brazilian Portuguese.

![The block page: the doorman stops the visit and asks for a mission](docs/screenshots/blocked.jpg)

## What it does

- **Blocks by category or by site.** 257 sites come pre-listed in 9 categories (social, news,
  video, games, shopping, betting and more), and you can add your own domains to any category.
- **Temporary pass, with friction.** To open a blocked site you state the task and the
  deliverable, wait a few seconds, and get 5, 10 or 15 minutes on that tab only. There is a
  daily limit per site.
- **Unblocking for good needs a reason.** Switching a category or a site off in the settings
  only saves with a written justification. Vague excuses are refused.
- **Every release is logged.** A log page lists what was opened, for how long and why, and
  exports it as JSON.

| Settings | A permanent release asks why | The releases log |
|---|---|---|
| ![Settings page](docs/screenshots/options.jpg) | ![Dialog asking for the reason](docs/screenshots/release-dialog.jpg) | ![Log of releases](docs/screenshots/releases.jpg) |

## How it works

- Blocking uses `declarativeNetRequest` dynamic rules, so the browser redirects the request
  before the page loads. The extension never reads page content.
- The most specific rule wins: you can block `globo.com` and still allow `g1.globo.com`.
- A temporary pass is a session rule scoped to one tab, removed by an alarm when time is up.
- The reason check is a set of plain rules (minimum length, minimum words, a list of generic
  excuses). It cannot tell whether you are being honest; it only makes you stop and write.
- The rule for permanent releases is enforced in the service worker, not only in the page, so
  the settings cannot be saved around it.

```
porteiro/
  manifest.json     permissions and version
  shared.js         site catalogue, rule matching, validation (pure functions)
  background.js     service worker: rules, passes, expiry, storage, the releases log
  options.*         settings: categories, sites, limits
  blocked.*         the block page and the temporary pass
  releases.*        the releases log and the JSON export
tests/              node tests, no dependencies
```

## Install (unpacked)

1. Download or clone this repository.
2. Open `chrome://extensions` (or `brave://extensions`) and turn on **Developer mode**.
3. Click **Load unpacked** and pick the `porteiro` folder, the one with `manifest.json`.

## Tests

```
node --test tests/rules.test.mjs tests/background.test.mjs
```

`rules.test.mjs` covers the pure rules. `background.test.mjs` loads the real service worker
against an in-memory fake of the `chrome.*` APIs and checks, for example, that a release
without a reason is refused and changes nothing. Node 20 or newer, no packages to install.

## Privacy

Settings, counters and the releases log are stored with `chrome.storage.local`. Nothing is
sent anywhere.

## License

MIT. See [LICENSE](LICENSE).
