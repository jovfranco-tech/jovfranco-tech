import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

const jsFiles = [
  'scripts/lint.mjs',
  'scripts/typecheck.mjs',
  'scripts/build.mjs',
  'tests/profile-integrity.test.mjs'
];

for (const rel of jsFiles) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    errors.push(`Missing ESM file: ${rel}`);
    continue;
  }
  try {
    execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`Syntax check failed for ${rel}: ${err.stderr?.toString() || err.message}`);
  }
}

// Validate package.json schema contract
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
if (pkg.private !== true) errors.push('package.json: "private" must be boolean true');
if (pkg.type !== 'module') errors.push('package.json: "type" must be "module"');
if (pkg.dependencies && Object.keys(pkg.dependencies).length > 0) {
  errors.push('package.json: must have zero runtime dependencies');
}
if (pkg.devDependencies && Object.keys(pkg.devDependencies).length > 0) {
  errors.push('package.json: must have zero devDependencies');
}
for (const scriptName of ['test', 'lint', 'typecheck', 'build', 'verify']) {
  if (typeof pkg.scripts?.[scriptName] !== 'string' || !pkg.scripts[scriptName].trim()) {
    errors.push(`package.json: missing string script "${scriptName}"`);
  }
}

// Validate vercel.json schema contract
const vercel = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
if (typeof vercel !== 'object' || vercel === null || vercel.git?.deploymentEnabled !== false) {
  errors.push('vercel.json: must specify { "git": { "deploymentEnabled": false } }');
}

// Validate ALORIA_PRODUCT_STATE.yaml required typed fields
const stateYaml = fs.readFileSync(path.join(ROOT, 'ALORIA_PRODUCT_STATE.yaml'), 'utf8');
const requiredPatterns = [
  /^schema_version:\s*1$/m,
  /^classification:\s*"SHOWCASE_PROFILE_CANONICAL"$/m,
  /^canonical_main_status:\s*"COMPLETE_LOCAL_SCOPE_VERIFIED"$/m,
  /^product_model:\s*"GitHub Profile & Executive Portfolio Entrypoint \(no standalone backend, database, or SaaS billing\)"$/m,
  /^is_commercial_target:\s*false$/m
];
for (const pattern of requiredPatterns) {
  if (!pattern.test(stateYaml)) {
    errors.push(`ALORIA_PRODUCT_STATE.yaml: missing required typed contract matching ${pattern}`);
  }
}

if (errors.length > 0) {
  console.error('TYPECHECK FAILED:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`TYPECHECK PASS: Verified ${jsFiles.length} ESM modules and 3 manifest contracts.`);
