#!/usr/bin/env node
import { execFileSync } from 'node:child_process';

function run(cmd, args, { allowFail = false } = {}) {
  try {
    return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (error) {
    if (allowFail) return '';
    const stderr = error?.stderr?.toString?.() || error.message;
    throw new Error(`${cmd} ${args.join(' ')} failed:\n${stderr}`);
  }
}

function parseArgs(argv) {
  let tag = '';
  let notes = '';
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--notes' || arg === '-n') {
      notes = argv[i + 1] ?? '';
      i += 1;
    } else if (!arg.startsWith('-') && !tag) {
      tag = arg;
    }
  }
  return { tag, notes };
}

function bumpPatch(tag) {
  const match = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(tag);
  if (!match) return null;
  return `v${match[1]}.${match[2]}.${Number(match[3]) + 1}`;
}

function buildNotes(prevTag) {
  const range = prevTag ? `${prevTag}..HEAD` : '-n 10';
  const args = prevTag
    ? ['log', range, '--no-merges', '--pretty=format:- %s']
    : ['log', '-n', '10', '--no-merges', '--pretty=format:- %s'];
  const raw = run('git', args, { allowFail: true });
  const lines = raw
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && line !== '- chore: update iOS sideloading sources');
  return lines.length ? lines.join('\n') : '- Bug fixes and improvements.';
}

async function main() {
  const { tag: requestedTag, notes: requestedNotes } = parseArgs(process.argv.slice(2));

  run('gh', ['auth', 'status']);
  run('git', ['fetch', 'origin', '--tags', '--quiet']);

  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
  if (branch !== 'main') {
    throw new Error(`Switch to 'main' before releasing (currently on '${branch}').`);
  }

  const dirty = run('git', ['status', '--porcelain']);
  if (dirty) {
    throw new Error('Working tree has uncommitted changes. Commit or stash them first.');
  }

  const localSha = run('git', ['rev-parse', 'HEAD']);
  const remoteSha = run('git', ['rev-parse', 'origin/main']);
  if (localSha !== remoteSha) {
    throw new Error('Local main differs from origin/main. Pull/push first.');
  }

  const releasesRaw = run('gh', ['release', 'list', '--limit', '20', '--json', 'tagName,isDraft']);
  const releases = JSON.parse(releasesRaw || '[]');
  const existingDraft = releases.find((r) => r.isDraft);
  if (existingDraft) {
    throw new Error(`A draft release already exists (${existingDraft.tagName}). Finish or delete it first.`);
  }

  const latestPublished = releases.find((r) => !r.isDraft && /^v?\d+\.\d+\.\d+$/.test(r.tagName));
  const nextTag = requestedTag || (latestPublished ? bumpPatch(latestPublished.tagName) : 'v1.0.1');
  if (!nextTag || !/^v\d+\.\d+\.\d+$/.test(nextTag)) {
    throw new Error(`Invalid release tag '${nextTag}'. Expected format: v1.0.20`);
  }

  if (releases.some((r) => r.tagName === nextTag)) {
    throw new Error(`Release ${nextTag} already exists.`);
  }

  const version = nextTag.slice(1);
  const notes = requestedNotes || buildNotes(latestPublished?.tagName);

  console.log(`Creating draft release ${nextTag} (Merre ${version}) at ${localSha.slice(0, 7)}...`);
  const draftUrl = run('gh', [
    'release',
    'create',
    nextTag,
    '--draft',
    '--title',
    `Merre ${version}`,
    '--target',
    'main',
    '--notes',
    notes,
  ]);
  console.log(`Draft created: ${draftUrl}`);

  console.log('Triggering release-drafts.yml...');
  run('gh', ['workflow', 'run', 'release-drafts.yml']);

  // Wait briefly for release-drafts.yml to dispatch mobile-build.yml
  let runUrl = '';
  for (let attempt = 0; attempt < 8; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 3000));
    const runsRaw = run('gh', [
      'run',
      'list',
      '--workflow=mobile-build.yml',
      '--limit',
      '5',
      '--json',
      'displayTitle,status,url',
    ]);
    const runs = JSON.parse(runsRaw || '[]');
    const match = runs.find((r) => r.displayTitle?.startsWith(`Release ${nextTag} (`));
    if (match) {
      runUrl = match.url;
      console.log(`Queued build (${match.status}): ${runUrl}`);
      break;
    }
  }

  if (!runUrl) {
    console.log('Queued via release-drafts.yml. Check Actions with: gh run list --limit 3');
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
