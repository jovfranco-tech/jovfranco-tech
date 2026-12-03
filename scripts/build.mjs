import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const CANONICAL_SURFACES = [
  'README.md',
  'assets/jovan-franco-profile.webp',
  'GLOBAL_DEVELOPMENT_RULES.md',
  'ALORIA_PRODUCT_STATE.yaml',
  'vercel.json',
  'package.json',
  'docs/README.md',
  'docs/OPERATIONAL_RUNBOOK.md',
  'docs/governance/BRANCH_CONSOLIDATION_PLAN_20261125.md',
  'docs/governance/CONSOLIDATION_RECORD_20261125.md'
];

const artifacts = [];
for (const rel of CANONICAL_SURFACES) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    console.error(`BUILD FAILED: Missing canonical surface ${rel}`);
    process.exit(1);
  }
  const buf = fs.readFileSync(full);
  const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
  artifacts.push({ path: rel, bytes: buf.length, sha256 });
}

const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
if (vercel.git?.deploymentEnabled !== false) {
  console.error('BUILD FAILED: vercel.json must keep git.deploymentEnabled === false');
  process.exit(1);
}

const manifest = {
  application_id: 'jovfranco-tech',
  classification: 'SHOWCASE_PROFILE_CANONICAL',
  canonical_main_status: 'COMPLETE_LOCAL_SCOPE_VERIFIED',
  build_mode: 'static-profile-verification',
  deployment_enabled: false,
  runtime_dependencies: 0,
  surface_count: artifacts.length,
  artifacts
};

console.log(`BUILD PASS: Verified ${manifest.surface_count} canonical profile & governance surfaces (deploymentEnabled=false).`);
console.log(JSON.stringify(manifest, null, 2));
