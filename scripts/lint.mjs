import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const TEXT_EXTENSIONS = new Set(['.md', '.json', '.yaml', '.yml', '.mjs']);
const SECRET_PATTERNS = [
  { name: 'GitHub classic PAT', regex: /\bghp_[A-Za-z0-9]{20,}\b/ },
  { name: 'GitHub fine-grained PAT', regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { name: 'AWS access key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Private key block', regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'Generic OpenAI/Stripe key', regex: /\bsk-[A-Za-z0-9]{24,}\b/ },
  { name: 'Bearer token', regex: /\bBearer\s+[A-Za-z0-9._-]{24,}\b/ }
];

function walkFiles(dir, result = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, result);
    } else {
      result.push(full);
    }
  }
  return result;
}

function validateMarkdownTables(relPath, content, errors) {
  const lines = content.split(/\r?\n/);
  let inCodeFence = false;
  let tableHeaderCols = null;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (line.startsWith('```')) {
      inCodeFence = !inCodeFence;
      tableHeaderCols = null;
      continue;
    }
    if (inCodeFence) continue;

    if (line.startsWith('|') && line.endsWith('|')) {
      const cols = line.slice(1, -1).split('|').length;
      if (tableHeaderCols === null) {
        tableHeaderCols = cols;
      } else if (cols !== tableHeaderCols) {
        errors.push(`${relPath}:${i + 1}: Markdown table column mismatch (expected ${tableHeaderCols}, got ${cols})`);
      }
    } else {
      tableHeaderCols = null;
    }
  }
}

function validateMarkdownLinks(relPath, filePath, content, errors) {
  const withoutCode = content.replace(/```[\s\S]*?```/g, '');
  const mdLinkRegex = /\[([^\]]+)\]\(([^)]*)\)/g;
  for (const match of withoutCode.matchAll(mdLinkRegex)) {
    const target = match[2].trim();
    if (!target) {
      errors.push(`${relPath}: Empty markdown link target for [${match[1]}]`);
      continue;
    }
    if (target.startsWith('#')) continue;
    if (/^https?:\/\//i.test(target)) {
      if (!target.startsWith('https://')) {
        errors.push(`${relPath}: Insecure external link (must use https://): ${target}`);
      }
      continue;
    }
    if (/^(javascript|data):/i.test(target)) {
      errors.push(`${relPath}: Disallowed link scheme: ${target}`);
      continue;
    }
    const cleanTarget = target.split('#')[0];
    const resolved = path.resolve(path.dirname(filePath), cleanTarget);
    if (!fs.existsSync(resolved)) {
      errors.push(`${relPath}: Broken relative link target: ${target}`);
    }
  }

  const htmlHrefRegex = /(?:href|src)="([^"]*)"/g;
  for (const match of withoutCode.matchAll(htmlHrefRegex)) {
    const target = match[1].trim();
    if (!target) {
      errors.push(`${relPath}: Empty HTML href/src attribute`);
      continue;
    }
    if (/^https?:\/\//i.test(target)) {
      if (!target.startsWith('https://')) {
        errors.push(`${relPath}: Insecure HTML URL (must use https://): ${target}`);
      }
      continue;
    }
    const cleanTarget = target.split('#')[0];
    const resolved = path.resolve(path.dirname(filePath), cleanTarget);
    if (!fs.existsSync(resolved)) {
      errors.push(`${relPath}: Broken HTML relative asset/link target: ${target}`);
    }
  }
}

const files = walkFiles(ROOT);
const errors = [];

for (const filePath of files) {
  const relPath = path.relative(ROOT, filePath).replaceAll('\\', '/');
  const ext = path.extname(filePath).toLowerCase();
  if (!TEXT_EXTENSIONS.has(ext)) continue;

  const raw = fs.readFileSync(filePath);
  if (raw.includes(0)) {
    errors.push(`${relPath}: Unexpected NUL byte in text file`);
    continue;
  }

  const content = raw.toString('utf8');

  if (ext === '.json') {
    try {
      JSON.parse(content);
    } catch (err) {
      errors.push(`${relPath}: Invalid JSON (${err.message})`);
    }
  }

  if (ext === '.md') {
    validateMarkdownTables(relPath, content, errors);
    validateMarkdownLinks(relPath, filePath, content, errors);
  }

  // Skip self-definition of secret regexes inside lint/test source files.
  const isScannerSource = relPath === 'scripts/lint.mjs' || relPath === 'tests/profile-integrity.test.mjs';
  if (!isScannerSource) {
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.regex.test(content)) {
        errors.push(`${relPath}: Potential secret detected (${pattern.name})`);
      }
    }
  }
}

const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
if (/^##\s+Estado verificado 2026-11-25/m.test(readme)) {
  errors.push('README.md: Raw consolidation footer must live in docs/governance/CONSOLIDATION_RECORD_20261125.md');
}

if (errors.length > 0) {
  console.error('LINT FAILED:');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`LINT PASS: Checked ${files.length} repository files with 0 issues.`);
