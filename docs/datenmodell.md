# Data model
Wächter: `extension/compat.js` `extension/background.js` `extension/options.js` `web/shared.js`

## Terms
- **Download settings** (prefs): video quality and audio format. Not: "profile", "preset".
- **Instance**: the MeTube companion address (`base`) plus optional access token. Not: "server", "account".
- **Job**: one link sent to MeTube, identified by its canonical URL. Not: "task", "download" (a download is the file).
- **Pending job**: a sent job the extension still watches to notify when it is done or failed.
- **Outbox**: the one job that is being sent right now and survives the popup closing.
- **Last video**: the URL the popup shows again when reopened.

## Rules
- Download settings have one definition: `PREF_OPTIONS`/`PREF_DEFAULTS` in `web/shared.js:89-93`; every stored value goes through `normalizePrefs` (`shared.js:95`), unknown values fall back to the defaults (`tests/datenmodell.test.mjs::normalizePrefs`). The web UI (`localStorage`, `web/app.js:879`) and the extension (`storage.local.prefs`, `extension/options.js:21`) each keep their own copy, they are not synced.
- Instance address and token live only in `storage.local` (`base`, `token`), read through `getBase`/`authHeaders` (`extension/compat.js:20,47`) and written only by the options page (`extension/options.js:68`).
- "Send cookies" is one global switch (`sendCookies`, `extension/background.js:74`), applies to every send, and only for addresses that pass `cookieSafe`.
- A job's status is never stored: `pending` holds only URLs (max 10, `background.js:169`), the status is always read from MeTube's history (`background.js:262`).
- Only one outbox entry exists (`background.js:149`); a restart sends it again only if MeTube's history has no entry for that URL (`background.js:269`).
- Popup and options talk to the background only through the messages `send` and `forget` (`background.js:132`); the background owns `pending`, `outbox`, `retried` and the `n:<id>` notification mappings, the popup only reads/writes `last`.
