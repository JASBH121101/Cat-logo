# JB Manager Android signing identity

**Purpose:** preserve one Android signing certificate across every future JB Manager APK release. Do not generate a new key for routine updates.

## Fixed signing identity

The original signing cache was unavailable. The replacement identity is authorized for one-time generation in recovery run **#438** (workflow run ID `45898484032`). The resulting keystore is expected at `~/.android/debug.keystore` on the GitHub Actions runner.

Verified public certificate SHA-256: `e9989b346307ad1789a6146d9f746dfe0aab5780901f6a5e38077bf6ad787c6a` (keystore fingerprint and APK signer matched in run #438).

It is intentionally **not committed to this public repository**. The cache was successfully saved by run #438.

## Where it is preserved

- Workflow: [Build JB Manager Collections APK](.github/workflows/build-jb-manager-android.yml)
- Status marker: [.github/android-signing-key-persisted](.github/android-signing-key-persisted)
- Exact Actions cache key: `jb-manager-collections-debug-signing-v2-Linux`
- Keepalive: scheduled every four days at 06:31 UTC. It restores and validates the cached certificate to reduce normal cache expiration risk.

The build workflow is fail-closed: only recovery run #438 may generate the replacement identity. Every later run must restore the exact same cache. If the cache is missing, the workflow stops rather than creating a different certificate that would break installed-app updates.

## How to find it next time

In GitHub, open **JASBH121101/Cat-logo → Actions → Build JB Manager Collections APK**. For a routine update, use **Run workflow** on the `main` branch. The workflow automatically restores the fixed signing key; no new key should be created.

Do not change the cache key/version, delete the Actions cache, or alter the signing file path.

## Important limitation and recovery

GitHub Actions caches are not immutable archival storage. The four-day keepalive reduces normal expiration risk, but an owner or GitHub storage cleanup could still remove the cache. The Actions cache is the active preserved copy; this repository does not contain a separate encrypted offline backup. If the cache is removed, the workflow intentionally fails instead of changing the certificate. Restore the same keystore from a secure backup; do **not** generate another one unless you deliberately accept another app-signature migration.

The replacement-signed release cannot update an installation signed by the old certificate. The first install of the replacement release requires uninstalling the old APK, which may erase its local app data. Future APKs must all use this same replacement identity.
