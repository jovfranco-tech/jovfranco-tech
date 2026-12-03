import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const EXPECTED_PORTRAIT_SHA256 = 'e62f901a0aa2589f43a537cd03f00eca61dd403b493682e4b8a66a1c162dceb8';

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function walkFiles(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, acc);
    } else {
      acc.push(full);
    }
  }
  return acc;
}

const readme = readText('README.md');
const markdownFiles = walkFiles(ROOT).filter((f) => f.toLowerCase().endsWith('.md'));

test('01. README.md exists and is non-empty UTF-8 profile content', () => {
  assert.ok(readme.length > 1500, 'README.md should contain full executive profile content');
  assert.match(readme, /^# Jovan Franco$/m);
});

test('02. README.md contains all required English executive profile sections', () => {
  const requiredSections = [
    '## Executive Snapshot',
    '## Primary Portfolio Entry',
    '## Executive Profile',
    '## Selected Public Work',
    '## Leadership & Architecture Domains',
    '## Selected Credentials',
    '## Responsible Portfolio Boundaries',
    '## Repository Governance & Documentation'
  ];
  for (const heading of requiredSections) {
    assert.ok(readme.includes(heading), `Missing English section heading: ${heading}`);
  }
});

test('03. README.md contains Spanish executive summary section with bilingual links', () => {
  assert.ok(readme.includes('## Resumen en Español'), 'Missing Spanish summary section');
  const esSection = readme.split('## Resumen en Español')[1];
  assert.ok(esSection, 'Spanish summary section must have body content');
  assert.match(esSection, /https:\/\/github\.com\/jovfranco-tech\/executive-ai-it-leadership-suite-showcase/);
  assert.match(esSection, /https:\/\/www\.jovanfranco\.(com|mx)/);
  assert.match(esSection, /https:\/\/www\.linkedin\.com\/in\/jovan-franco-6467871b\//);
  assert.match(esSection, /GLOBAL_DEVELOPMENT_RULES\.md/);
});

test('04. README.md does not expose raw machine consolidation footer', () => {
  assert.doesNotMatch(readme, /##\s+Estado verificado 2026-11-25/i);
  assert.doesNotMatch(readme, /No hay `package\.json` en la raíz de `main`/i);
});

test('05. README.md clearly discloses author-declared career history vs static repository scope', () => {
  assert.match(readme, /author-declared professional history/i);
  assert.match(readme, /synthetic or representative data/i);
  assert.match(readme, /no standalone backend, database, or SaaS billing/i);
});

test('06. README.md embeds portrait image with valid relative path and alt text', () => {
  assert.match(readme, /<img\s+src="assets\/jovan-franco-profile\.webp"\s+alt="[^"]{10,}"/);
});

test('07. README.md includes all six verified public showcase links and live demo links', () => {
  const expectedLinks = [
    'https://github.com/jovfranco-tech/executive-ai-it-leadership-suite-showcase',
    'https://github.com/jovfranco-tech/ai-governance-control-tower-showcase',
    'https://github.com/jovfranco-tech/ai-agent-governance-registry-showcase',
    'https://github.com/jovfranco-tech/Agent-Office-World',
    'https://github.com/jovfranco-tech/floreria-paola-taste-lab',
    'https://github.com/jovfranco-tech/caribbean-asteroid-twin',
    'https://ai-governance-control-tower.vercel.app/',
    'https://ai-governance-registry.vercel.app/',
    'https://agent-office-world.vercel.app/',
    'https://floreria-paola-taste-lab.vercel.app/',
    'https://caribbean-asteroid-twin.vercel.app/'
  ];
  for (const url of expectedLinks) {
    assert.ok(readme.includes(url), `README.md missing verified showcase URL: ${url}`);
  }
});

test('08. README.md includes verified personal website and LinkedIn links', () => {
  assert.ok(readme.includes('https://www.jovanfranco.com'));
  assert.ok(readme.includes('https://www.jovanfranco.mx'));
  assert.ok(readme.includes('https://www.linkedin.com/in/jovan-franco-6467871b/'));
});

test('09. All Markdown tables across repository have balanced columns and valid separators', () => {
  for (const filePath of markdownFiles) {
    const rel = path.relative(ROOT, filePath);
    const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
    let inFence = false;
    let tableRows = [];

    const flushTable = () => {
      if (tableRows.length === 0) return;
      assert.ok(tableRows.length >= 2, `${rel}: Markdown table must have header and separator row`);
      const headerCols = tableRows[0].slice(1, -1).split('|').length;
      const sepCells = tableRows[1].slice(1, -1).split('|').map((c) => c.trim());
      assert.equal(sepCells.length, headerCols, `${rel}: Table separator column count mismatch`);
      for (const cell of sepCells) {
        assert.match(cell, /^:?-{3,}:?$/, `${rel}: Invalid Markdown table separator cell "${cell}"`);
      }
      for (const row of tableRows) {
        assert.equal(row.slice(1, -1).split('|').length, headerCols, `${rel}: Inconsistent table row columns`);
      }
      tableRows = [];
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (line.startsWith('```')) {
        flushTable();
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      if (line.startsWith('|') && line.endsWith('|')) {
        tableRows.push(line);
      } else {
        flushTable();
      }
    }
    flushTable();
  }
});

test('10. All Markdown links across repository are well-formed with non-empty targets', () => {
  for (const filePath of markdownFiles) {
    const rel = path.relative(ROOT, filePath);
    const stripped = fs.readFileSync(filePath, 'utf8').replace(/```[\s\S]*?```/g, '');
    for (const match of stripped.matchAll(/\[([^\]]+)\]\(([^)]*)\)/g)) {
      const target = match[2].trim();
      assert.ok(target.length > 0, `${rel}: Empty markdown link target for [${match[1]}]`);
      assert.doesNotMatch(target, /\s/, `${rel}: Link target should not contain whitespace: "${target}"`);
    }
  }
});

test('11. All external links across Markdown files use HTTPS exclusively', () => {
  for (const filePath of markdownFiles) {
    const rel = path.relative(ROOT, filePath);
    const stripped = fs
      .readFileSync(filePath, 'utf8')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/`[^`]*`/g, '');
    assert.doesNotMatch(stripped, /\bhttp:\/\//i, `${rel}: Plain http:// link detected`);
    assert.doesNotMatch(stripped, /href="javascript:/i, `${rel}: javascript: URI detected`);
    const httpsUrls = stripped.match(/https:\/\/[^\s)"'>]+/g) || [];
    if (rel === 'README.md') {
      assert.ok(httpsUrls.length >= 14, 'README.md should contain verified https:// URLs');
    }
  }
});

test('12. README.md contains no placeholder domains or unfinished markers', () => {
  assert.doesNotMatch(readme, /example\.com|localhost|127\.0\.0\.1|\bTODO\b|\bTBD\b|\bFIXME\b/i);
});

test('13. Every internal relative file path referenced in Markdown resolves on disk', () => {
  for (const filePath of markdownFiles) {
    const rel = path.relative(ROOT, filePath);
    const stripped = fs.readFileSync(filePath, 'utf8').replace(/```[\s\S]*?```/g, '');
    const targets = [
      ...[...stripped.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map((m) => m[1].trim()),
      ...[...stripped.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1].trim())
    ];
    for (const target of targets) {
      if (target.startsWith('https://') || target.startsWith('#')) continue;
      const cleanPath = target.split('#')[0];
      const resolved = path.resolve(path.dirname(filePath), cleanPath);
      assert.ok(fs.existsSync(resolved), `${rel}: Relative path does not exist: ${target}`);
    }
  }
});

test('14. Portrait asset exists and stays within optimized web size limits', () => {
  const assetPath = path.join(ROOT, 'assets/jovan-franco-profile.webp');
  assert.ok(fs.existsSync(assetPath), 'Missing assets/jovan-franco-profile.webp');
  const stats = fs.statSync(assetPath);
  assert.ok(stats.size > 1024, 'Portrait WebP file is unexpectedly small');
  assert.ok(stats.size < 250 * 1024, 'Portrait WebP file exceeds 250 KB optimization ceiling');
});

test('15. Portrait asset has valid RIFF/WEBP binary container magic bytes', () => {
  const buf = fs.readFileSync(path.join(ROOT, 'assets/jovan-franco-profile.webp'));
  assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', 'Expected RIFF header at offset 0..3');
  assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', 'Expected WEBP FourCC at offset 8..11');
  const declaredRiffSize = buf.readUInt32LE(4) + 8;
  assert.equal(declaredRiffSize, buf.length, 'RIFF chunk size must match exact file length');
});

test('16. Portrait asset matches pinned SHA-256 cryptographic digest', () => {
  const buf = fs.readFileSync(path.join(ROOT, 'assets/jovan-franco-profile.webp'));
  const actualHash = crypto.createHash('sha256').update(buf).digest('hex');
  assert.equal(actualHash, EXPECTED_PORTRAIT_SHA256);
});

test('17. vercel.json enforces zero-deployment guardrail (git.deploymentEnabled === false)', () => {
  const vercelPath = path.join(ROOT, 'vercel.json');
  assert.ok(fs.existsSync(vercelPath), 'Missing vercel.json');
  const vercelConfig = JSON.parse(fs.readFileSync(vercelPath, 'utf8'));
  assert.deepEqual(vercelConfig, { git: { deploymentEnabled: false } });
});

test('18. ALORIA_PRODUCT_STATE.yaml exists with canonical profile classification', () => {
  const statePath = path.join(ROOT, 'ALORIA_PRODUCT_STATE.yaml');
  assert.ok(fs.existsSync(statePath), 'Missing ALORIA_PRODUCT_STATE.yaml');
  const yaml = fs.readFileSync(statePath, 'utf8');
  assert.match(yaml, /^classification:\s*"SHOWCASE_PROFILE_CANONICAL"$/m);
  assert.match(yaml, /^canonical_main_status:\s*"COMPLETE_LOCAL_SCOPE_VERIFIED"$/m);
  assert.match(yaml, /^is_commercial_target:\s*false$/m);
  assert.match(
    yaml,
    /^product_model:\s*"GitHub Profile & Executive Portfolio Entrypoint \(no standalone backend, database, or SaaS billing\)"$/m
  );
  assert.ok(yaml.includes(EXPECTED_PORTRAIT_SHA256), 'ALORIA_PRODUCT_STATE.yaml must pin portrait SHA-256');
});

test('19. docs/OPERATIONAL_RUNBOOK.md exists and covers maintenance, asset verification, and link governance', () => {
  const runbook = readText('docs/OPERATIONAL_RUNBOOK.md');
  assert.match(runbook, /Profile Maintenance/i);
  assert.match(runbook, /Portrait Asset Verification/i);
  assert.match(runbook, /RIFF\/WEBP/i);
  assert.ok(runbook.includes(EXPECTED_PORTRAIT_SHA256));
  assert.match(runbook, /Link & Content Governance/i);
  assert.match(runbook, /deploymentEnabled": false/);
});

test('20. docs/governance/CONSOLIDATION_RECORD_20261125.md preserves consolidation history and PR #5 reconciliation', () => {
  const record = readText('docs/governance/CONSOLIDATION_RECORD_20261125.md');
  assert.match(record, /Estado verificado 2026-11-25/i);
  assert.match(record, /docs\/readme-reconciliation-001/);
  assert.match(record, /ebd323dc/);
  assert.match(record, /BRANCH_CONSOLIDATION_PLAN_20261125\.md/);
});

test('21. docs/README.md and BRANCH_CONSOLIDATION_PLAN_20261125.md exist as governance pointers', () => {
  const docsIndex = readText('docs/README.md');
  assert.match(docsIndex, /OPERATIONAL_RUNBOOK\.md/);
  assert.match(docsIndex, /CONSOLIDATION_RECORD_20261125\.md/);
  assert.match(docsIndex, /BRANCH_CONSOLIDATION_PLAN_20261125\.md/);
  assert.ok(fs.existsSync(path.join(ROOT, 'docs/governance/BRANCH_CONSOLIDATION_PLAN_20261125.md')));
});

test('22. GLOBAL_DEVELOPMENT_RULES.md remains intact with LOCAL-CERT and CI governance controls', () => {
  const rules = readText('GLOBAL_DEVELOPMENT_RULES.md');
  assert.match(rules, /Actions budget-lock mode/i);
  assert.match(rules, /LOCAL-CERT/);
  assert.match(rules, /90%/);
});

test('23. package.json enforces private ESM zero-dependency verification contract', () => {
  const pkg = JSON.parse(readText('package.json'));
  assert.equal(pkg.private, true);
  assert.equal(pkg.type, 'module');
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  for (const script of ['test', 'lint', 'typecheck', 'build', 'verify']) {
    assert.equal(typeof pkg.scripts?.[script], 'string', `Missing npm script: ${script}`);
  }
});

test('24. Zero secrets, tokens, or private keys exist across repository files', () => {
  const secretRegexes = [
    /\bghp_[A-Za-z0-9]{20,}\b/,
    /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
    /\bAKIA[0-9A-Z]{16}\b/,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
    /\bsk-[A-Za-z0-9]{24,}\b/,
    /\bBearer\s+[A-Za-z0-9._-]{24,}\b/
  ];
  const textExts = new Set(['.md', '.json', '.yaml', '.yml', '.mjs', '.txt']);
  for (const filePath of walkFiles(ROOT)) {
    const rel = path.relative(ROOT, filePath).replaceAll('\\', '/');
    if (rel === 'tests/profile-integrity.test.mjs' || rel === 'scripts/lint.mjs') continue;
    if (!textExts.has(path.extname(filePath).toLowerCase())) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    for (const rx of secretRegexes) {
      assert.doesNotMatch(content, rx, `Potential secret matched in ${rel}`);
    }
  }
});

test('25. Zero GitHub Actions workflows exist to guarantee zero unbudgeted CI executions', () => {
  const workflowsDir = path.join(ROOT, '.github', 'workflows');
  if (fs.existsSync(workflowsDir)) {
    const entries = fs.readdirSync(workflowsDir);
    assert.equal(entries.length, 0, 'Repository must not contain active GitHub Actions workflows');
  } else {
    assert.equal(fs.existsSync(workflowsDir), false);
  }
});
