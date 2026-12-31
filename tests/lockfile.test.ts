import { exec } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

/** Wynik `npm ls` z samego package-lock.json: bez sieci i bez zaglądania do node_modules. */
const lockProblems = () =>
  new Promise<string[]>((resolve, reject) => {
    exec('npm ls --all --package-lock-only --json --offline', { cwd: ROOT, maxBuffer: 64 * 1024 * 1024 }, (_error, stdout) => {
      try {
        resolve((JSON.parse(stdout) as { problems?: string[] }).problems ?? []);
      } catch (e) {
        reject(e);
      }
    });
  });

describe('package-lock.json', () => {
  // Paczka w wersji, której inna paczka nie przyjmuje (także w opcjonalnym peerDependencies), sprawia, że `npm install`
  // sam ją podnosi i przepisuje lockfile, a potem `git pull --ff-only` z przycisku aktualizacji odmawia.
  it('wersje zgadzają się ze sobą, więc npm install nie przepisuje pliku', async () => {
    expect(await lockProblems()).toEqual([]);
  });
});
