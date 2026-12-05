# SECURITY.md — Kip Security Measures & Best Practices

Kip is local-first. All data stays on the device, there is no backend, and there are no accounts. The main risks are untrusted imported content, supply-chain dependencies, local data loss, and future native wrapping.

Related: [Kip.md](../Kip.md) · [Tech Stack and Architecture Plan.md](../Tech%20Stack%20and%20Architecture%20Plan.md)

## 1. Core Rules
- No network calls with user data. No analytics, trackers, or third-party scripts.
- No secrets, API keys, or tokens in code, commits, or logs.
- Never log card content or user notes.
- Ask the user before adding any dependency, permission, or network feature.

## 2. Untrusted Input (imports)
All imported content is untrusted: pasted text, CSV/TSV/JSON, Markdown, PDF text, AI Bridge paste-back, and later `.apkg` files.
- Validate and parse with strict parsers. Reject malformed data with a clear error.
- Enforce limits: file size, number of cards, field length. Fail gracefully on large files.
- Validate JSON backups against a schema (for example with `zod`) before writing to the database. Check versions and types.
- Never use `eval`, `new Function`, or dynamic code from imported content.
- Parse PDFs only with `pdf.js` in a Web Worker. Do not execute PDF scripts.
- Keep `.apkg` handling (zip) safe: limit the unzipped size, ignore paths outside the archive (zip-slip), and treat embedded media as untrusted.

## 3. XSS Prevention
- Render card text as text. Do not use `dangerouslySetInnerHTML` unless required, and then only after sanitizing with DOMPurify.
- Cloze `{{ }}` and Markdown rendering must go through a sanitizer with a strict allowlist of tags.
- Allow images only from local blobs or data URIs created by the app. Block remote URLs in card content.
- Escape user text anywhere it is placed in an attribute, URL, or CSS.

## 4. Content Security Policy
Ship a strict CSP (meta tag or host headers):
- `default-src 'self'`
- `script-src 'self'` (add `'wasm-unsafe-eval'` only if a WASM or on-device model feature needs it)
- `style-src 'self' 'unsafe-inline'` (only if Tailwind output needs it)
- `img-src 'self' blob: data:`
- `connect-src 'self'` (no external hosts)
- `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`
- Additional hosts require the user's approval.

## 5. Local Data (IndexedDB / Dexie)
- Store only what the app needs. No personal data beyond the user's own notes.
- Use versioned Dexie migrations. Never drop data in a migration. Test migrations on a copy first.
- Request persistent storage (`navigator.storage.persist()`) to reduce browser eviction, and tell the user that backup is the real safety net.
- Wrap writes in transactions so a failed import cannot leave half-written decks.
- "Clear all data" requires explicit confirmation.
- Optional encrypted sync (phase 3) must use client-side end-to-end encryption (Web Crypto, AES-GCM, key derived with PBKDF2 or Argon2). The server must never see plaintext. Needs a separate design review before implementation.

## 6. Backup & Export
- Export is user-initiated only. Include a version number and a timestamp.
- Warn that backup files are unencrypted and contain all notes.
- Sanitize CSV exports against formula injection: prefix cells starting with `=`, `+`, `-`, or `@` with a single quote.
- Import never overwrites existing data silently. Offer merge or new deck, and confirm.

## 7. Service Worker & PWA
- Serve over HTTPS only.
- Version the cache. Remove old caches on activate.
- Cache only the app shell and static assets. Never cache anything user-specific outside IndexedDB.
- Make updates predictable: tell the user when a new version is ready instead of forcing a reload mid-review.

## 8. Dependencies & Supply Chain
- Keep dependencies minimal. Prefer well-maintained packages.
- Commit the lockfile. Install with `npm ci` in CI.
- Run `npm audit` before releases and review the results.
- Pin versions for security-sensitive packages. Don't use install scripts from unknown packages.
- Enable Dependabot (or equivalent) for security updates.

## 9. Native Wrapper (Capacitor, phase 2+)
- Request only the permissions needed (for example none beyond files and notifications).
- Disable WebView debugging in release builds.
- Do not allow cleartext HTTP. Keep `allowNavigation` empty or restricted.
- Use the Capacitor file and share plugins through the platform abstraction module.
- Signing keys and keystores stay out of the repo. Store them in a password manager.

## 10. AI Bridge & On-Device Models
- AI Bridge copies text to the clipboard. The user pastes it into a third-party AI themselves. Warn clearly that the content leaves the device at that point.
- Paste-back output is untrusted input (see section 2).
- On-device models (v2) are opt-in, with an explicit download size warning. They must not send data off-device.

## 11. Git & Repository Hygiene
- Never commit `.env` files, keystores, or exported user data. Keep them in `.gitignore`.
- Never push to `main` (see [AGENT.md](../AGENT.md)).
- Review diffs for secrets before committing.

## 12. Privacy Statement (shown in Settings)
"Everything stays on your device. Kip has no account, no ads, and no tracking."

## 13. Agent Checklist (before finishing a task)
- [ ] Any new input path is validated and size-limited.
- [ ] No unsanitized HTML rendering.
- [ ] No new network calls, trackers, or dependencies without approval.
- [ ] No secrets or user content in logs or commits.
- [ ] Database changes use a versioned migration with no data loss.
