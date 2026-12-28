# Changelog

## 1.0.0 (2026-12-28)
- Initial VGS-004 (`1.0.0-draft`) repository structure, `README.md`, `veklom.yaml`, and `assets/veklom-logo.svg`.
- Wired `@veklom/core-crypto-bridge` into `server.js` for fail-closed, hash-chained audit ledger endpoints (`/api/health`, `/api/ledger`, `/api/ledger/verify`, `/api/ledger/record`).
- Added `KNIGHT_PROFILE=core | web3` split and wired `SavedLedgerView.tsx` to live API endpoints.
- Moved default port from `3000` to `9100` to avoid colliding with CapabilityOS VLink (`3000–3099`).
