<div align="center">

<img src="./assets/veklom-logo.svg" alt="VEKLOM" width="240">

# The Night Knight by Veklom

### Adversarial premortem, physical cliff simulator, and 6-stage Semmelweis Eliminative Sieve workbench

A VEKLOM Technology Product

[Website](https://veklom.com/) | [Manifest](./veklom.yaml) | [Security](./SECURITY.md) | [Licensing](./LICENSE)

</div>

---

# 01. Corporate & Product Identity

| Field | Value |
|---|---|
| Legal Entity | Veklom Inc. |
| Jurisdiction | Canada |
| Corporate Statute | Canada Business Corporations Act |
| Product | The Night Knight by Veklom |
| Product ID | VKLM-KNIGHT-001 |
| Division | Verification & Adversarial Engineering |
| Repository Type | Source |
| Product Version | 1.0.0 |
| Documentation Version | 1.0.0-draft |
| Development Status | EXPERIMENTAL |
| Verification Status | PENDING |
| Ownership Status | PENDING |
| License | NOT DISCLOSED |
| Maintainer | PENDING |
| Last Reviewed | 2026-12-28 |

Corporate identity verification:
- Legal name: Veklom Inc.
- Incorporation number: NOT DISCLOSED
- Corporate record reference: INTERNAL
- Verification date: PENDING

Corporate identity does not establish ownership of every asset contained in this repository.

---

# 02. Executive Overview

## What is The Night Knight by Veklom?
The Night Knight by Veklom (`Knight`) is an adversarial premortem workbench, physical cliff simulator, and 6-stage Semmelweis Eliminative Sieve interface built with React 19, Vite 8, TypeScript, Tailwind CSS v4, Three.js, and Recharts. It is served by a lightweight Express backend (`server.js`) integrated with `@veklom/core-crypto-bridge` to redact sensitive tokens (`blindSensitiveTokens`), canonicalize JSON records per RFC 8785 (`canonicalJsonRfc8785`), compute SHA-256 hash chains (`sha256Hex`), and calculate Merkle roots (`computeMerkleRootHex`). The backend supports a `KNIGHT_PROFILE=core | web3` profile switch and defaults to port `9100`.

## Who is it for?
- Distributed systems and reliability engineers
- Security reviewers and adversarial premortem facilitators
- VEKLOM internal evaluation and tooling teams

## Who is it not for?
- Production custody or regulated compliance certification without independent audit.
- Offensive security or unauthorized testing against third-party systems.

---

# 03. Capabilities & Maturity

| ID | Capability | Status | Evidence |
|---|---|---|---|
| VKLM-CAP-001 | Interactive premortem workbench, cliff simulator & 6-stage Semmelweis sieve UI | IMPLEMENTED | `src/components/` |
| VKLM-CAP-002 | Browser-side memory ring-buffer & loopback RTT probe | IMPLEMENTED | `src/engine/liveTelemetryProbe.ts` |
| VKLM-CAP-003 | Fail-closed hash-chained audit ledger API (`/api/health`, `/api/ledger`, `/api/ledger/verify`, `/api/ledger/record`) | IMPLEMENTED | `server.js` |
| VKLM-CAP-004 | `KNIGHT_PROFILE=core \| web3` runtime profile split | IMPLEMENTED | `server.js` |
| VKLM-CAP-005 | Automated production Vite bundle on Linux CI | PLANNED | N/A |

A `VERIFIED` designation is withheld until independently reproduced on a clean host.

---

# 04. System Architecture

| Component | Responsibility | Interface |
|---|---|---|
| React 19 Frontend (`src/`) | Workbench UI, 3D viewport, cliff simulator, ledger view | HTTP SPA |
| Express Backend (`server.js`) | Static serving & fail-closed ledger API | `GET /api/health`, `GET /api/ledger`, `GET /api/ledger/verify`, `POST /api/ledger/record` |
| `@veklom/core-crypto-bridge` | RFC 8785 canonical JSON, secret blinding, SHA-256, Merkle root | Local Node.js import |

---

# 05. Known Limitations

| ID | Limitation | Impact | Mitigation |
|---|---|---|---|
| VKLM-LIM-001 | Local Windows Application Control blocks the native Rolldown `.node` binary during `vite build` | Local production bundle build blocked on restricted Windows hosts | Build on Linux CI / Cloudflare Pages |
| VKLM-LIM-002 | `@veklom/core-crypto-bridge` is currently imported via a relative local path in `server.js` | Standalone deployments require bundling or publishing the package | Vendor or publish package to registry |

---

# 06. Installation & Quick Start

```bash
npm install
npm run lint
npm start
```

Default port: `9100` (override with `PORT=<port>`). Profile switch: `KNIGHT_PROFILE=core` (default) or `KNIGHT_PROFILE=web3`.

Health check:
```bash
curl http://127.0.0.1:9100/api/health
```

---

# 07. Federal Incorporation Disclaimer

Veklom Inc. is identified as a Canadian corporation incorporated under the Canada Business Corporations Act. Federal incorporation does not constitute Government of Canada endorsement, regulatory certification, approval of software or security claims, patent protection, trademark registration, automatic transfer of intellectual property, or a guarantee of technical or commercial performance.

---

# 08. Corporate Footer

**VEKLOM**  
Where Cloud Meets Its Private Side.  
Canadian Technology · Governed Execution · Sovereign Infrastructure  
https://veklom.com  

Standard: VGS-004 (`1.0.0-draft`) · Last Reviewed: 2026-12-28
