# Operational Runbook — jovfranco-tech

## 1. Repository Scope & Classification

`jovfranco-tech/jovfranco-tech` is the canonical **GitHub Profile & Executive Portfolio Entrypoint** and account-wide engineering governance hub (`GLOBAL_DEVELOPMENT_RULES.md`).

- **Classification**: `SHOWCASE_PROFILE_CANONICAL` (`ALORIA_PRODUCT_STATE.yaml`)
- **Canonical Main Status**: `COMPLETE_LOCAL_SCOPE_VERIFIED`
- **Commercial Target**: `false` (no standalone backend, database, authentication service, or SaaS billing)
- **Deployment Policy**: Static GitHub profile rendering only. `vercel.json` enforces `{ "git": { "deploymentEnabled": false } }` and `.github/workflows/` is intentionally absent (`0` workflows, `0` Vercel deployments).

---

## 2. Profile Maintenance Workflow

All changes to `README.md`, assets, or governance documents must follow [`GLOBAL_DEVELOPMENT_RULES.md`](../GLOBAL_DEVELOPMENT_RULES.md):

1. **Branch isolation**: Create a descriptive branch off `origin/main` (never commit directly to `main`).
2. **Bilingual parity**: Keep both the English profile sections and the Spanish summary (`## Resumen en Español`) aligned whenever roles, credentials, website URLs, or primary showcase links change.
3. **Truthfulness & scope boundaries**:
   - Clearly distinguish author-declared career history/experience from static artifacts verified inside this repository.
   - Keep raw technical consolidation or audit logs under `docs/governance/` rather than appending machine footers to the public `README.md`.
   - Never fabricate telemetry, client metrics, or unverified third-party claims.
4. **Local verification (`LOCAL-CERT`)**: Run the full zero-dependency verification suite before committing or opening a PR:
   ```bash
   npm run verify
   ```
   This executes `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build` using built-in Node.js modules only (`0` third-party dependencies, `0` production vulnerabilities).
5. **Commit hygiene**: Include `[skip ci] [vercel skip]` in commit messages when operating under budget-lock / zero-deployment governance.
6. **Review & merge**: Open a Pull Request and verify `deployments_delta == 0` before and after merge. Never force-push `main`.

---

## 3. Portrait Asset Verification

The profile portrait is stored at [`assets/jovan-franco-profile.webp`](../assets/jovan-franco-profile.webp).

### Integrity Controls
- **Format**: Valid `RIFF/WEBP` binary container (`RIFF` magic bytes at offset `0..3` and `WEBP` magic bytes at offset `8..11`).
- **Expected SHA-256**: `e62f901a0aa2589f43a537cd03f00eca61dd403b493682e4b8a66a1c162dceb8`
- **Size ceiling**: Keep portrait assets optimized (`< 250 KB`) for fast GitHub profile rendering.

### Rotating the Portrait Asset
1. Replace `assets/jovan-franco-profile.webp` with an optimized WebP image (recommended width `560px–800px` for crisp Retina display at `width="280"`).
2. Compute the new SHA-256 hash:
   ```bash
   node -e "const fs=require('fs'),c=require('crypto');console.log(c.createHash('sha256').update(fs.readFileSync('assets/jovan-franco-profile.webp')).digest('hex'))"
   ```
3. Update the expected SHA-256 in `ALORIA_PRODUCT_STATE.yaml`, `docs/OPERATIONAL_RUNBOOK.md`, and `tests/profile-integrity.test.mjs`.
4. Re-run `npm run verify` to confirm magic bytes, hash match, and README image reference validity.

---

## 4. Link & Content Governance

### Mandatory Link Rules
- **HTTPS only**: Every external hyperlink in `README.md` and `docs/` must use `https://` (no plain `http://`, `javascript:`, or placeholder links such as `example.com` / `localhost`).
- **Relative paths verified**: Every internal relative link (`assets/...`, `docs/...`, `GLOBAL_DEVELOPMENT_RULES.md`, `ALORIA_PRODUCT_STATE.yaml`) must resolve to an existing file in the repository.
- **No broken tables**: Every Markdown table must have balanced pipe columns and a valid separator row.
- **Zero secrets**: Repository files must never contain API keys, GitHub PATs (`ghp_`, `github_pat_`), AWS keys (`AKIA`), private keys (`BEGIN ... PRIVATE KEY`), or bearer tokens.

### Periodic Link Audit Procedure
Quarterly (or before executive outreach campaigns):
1. Verify all external URLs in `README.md` return HTTP `200`/`301`/`302` (or valid LinkedIn/GitHub responses) and point to active public showcases or the canonical personal website.
2. Confirm every linked GitHub repository remains public and aligned with the portfolio positioning.
3. Confirm `vercel.json` still contains `"deploymentEnabled": false` and `gh api repos/jovfranco-tech/jovfranco-tech/deployments --jq 'length'` remains `0`.

---

## 5. Verification Reference

| Command | Purpose | Runtime |
| :--- | :--- | :--- |
| `npm test` | Runs `tests/profile-integrity.test.mjs` via `node --test` (20+ integrity, bilingual, link, asset, governance & secret assertions) | Node.js built-in |
| `npm run lint` | Validates JSON syntax, UTF-8 cleanliness, Markdown link/table structure, and secret-free hygiene across all tracked text files | Node.js built-in |
| `npm run typecheck` | Validates ESM syntax (`node --check`) and structural schema invariants for `ALORIA_PRODUCT_STATE.yaml`, `vercel.json`, and `package.json` | Node.js built-in |
| `npm run build` | Generates deterministic static verification manifest in memory / validates zero-deployment build readiness without writing dirty tracked files | Node.js built-in |
| `npm run verify` | Runs `lint`, `typecheck`, `test`, and `build` sequentially | Node.js built-in |
