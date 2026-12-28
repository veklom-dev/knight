# Security Policy

## Reporting a Vulnerability

Please do not publicly disclose exploitable vulnerabilities before coordinated disclosure.

To report a security issue in **The Night Knight by Veklom**, contact:
- **Email:** `security@veklom.com`

Include reproduction steps, affected component, and impact assessment.

## Scope & Limitations

- Local Express API (`server.js`) defaults to `127.0.0.1` / `0.0.0.0` on port `9100`.
- Sensitive fields submitted to `POST /api/ledger/record` are redacted via `blindSensitiveTokens` before persistence.
- No independent third-party security audit or certification has been completed yet.
