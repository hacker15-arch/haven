/*
  Cross-platform preinstall hook.

  Original hook tried to run: sh -c 'rm -f package-lock.json yarn.lock; ...'
  On Windows, `sh` may not exist, causing pnpm install to fail.

  This script:
  - removes package-lock.json and yarn.lock (if present)
  - enforces that the install is being run via pnpm (best-effort)
*/

const fs = require('fs');
const path = require('path');

const root = process.cwd();

function removeIfExists(p) {
  try {
    fs.rmSync(p, { force: true });
  } catch {
    // ignore
  }
}

removeIfExists(path.join(root, 'package-lock.json'));
removeIfExists(path.join(root, 'yarn.lock'));

// Best-effort pnpm guard.
// npm_config_user_agent is typically set by package managers.
const ua = process.env.npm_config_user_agent || '';
if (ua && !ua.startsWith('pnpm/')) {
  console.error('Use pnpm instead');
  process.exit(1);
}

