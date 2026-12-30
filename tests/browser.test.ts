import { EventEmitter } from 'node:events';
import { afterEach, describe, expect, it, vi } from 'vitest';

// Atrapa Playwright: test sprawdza tylko, co serwer robi, gdy Chromium nie startuje albo się rozłącza.
vi.mock('playwright', () => ({ chromium: { launch: vi.fn() } }));

const { chromium } = await import('playwright');
const { withPage, closeBrowser } = await import('../server/cv/browser');
const { APP_UA } = await import('../server/jobs/http');
const launch = vi.mocked(chromium.launch);

function fakeBrowser() {
  const b = Object.assign(new EventEmitter(), {
    newContext: vi.fn(async () => ({ newPage: async () => ({}), close: async () => {} })),
    close: vi.fn(async () => {}),
  });
  return b;
}

afterEach(async () => {
  await closeBrowser();
  launch.mockReset();
  vi.unstubAllEnvs();
});

describe('współdzielona przeglądarka Chromium', () => {
  it('błąd startu daje czytelny komunikat, nie kończy procesu i pozwala spróbować ponownie', async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (e: unknown) => unhandled.push(e);
    process.on('unhandledRejection', onUnhandled);
    try {
      launch.mockRejectedValue(new Error("Executable doesn't exist"));
      await expect(withPage(async () => 'x')).rejects.toThrow(/npx playwright install chromium/);
      await expect(withPage(async () => 'x')).rejects.toThrow(/Executable doesn't exist/);
      // Każde zapytanie po błędzie próbuje uruchomić Chromium od nowa (np. po doinstalowaniu).
      expect(launch).toHaveBeenCalledTimes(2);
      launch.mockResolvedValue(fakeBrowser() as any);
      expect(await withPage(async () => 'działa')).toBe('działa');
      // Daj czas na ewentualne "unhandled rejection" z osieroconej obietnicy.
      await new Promise((r) => setTimeout(r, 20));
      expect(unhandled).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('po rozłączeniu przeglądarki kolejne zapytanie uruchamia nową', async () => {
    const first = fakeBrowser();
    const second = fakeBrowser();
    launch.mockResolvedValueOnce(first as any).mockResolvedValueOnce(second as any);
    await withPage(async () => null);
    await withPage(async () => null);
    expect(launch).toHaveBeenCalledTimes(1);
    first.emit('disconnected');
    await withPage(async () => null);
    expect(launch).toHaveBeenCalledTimes(2);
    expect(second.newContext).toHaveBeenCalledTimes(1);
  });

  it('domyślnie startuje headless shell, który sam z niczym się nie łączy', async () => {
    vi.stubEnv('CV_FULL_CHROMIUM', '');
    launch.mockResolvedValue(fakeBrowser() as any);
    await withPage(async () => null);
    expect(launch).toHaveBeenCalledWith({ headless: true });
  });

  it('CV_FULL_CHROMIUM=1 uruchamia pełną przeglądarkę bez karty graficznej i z polem Creator jak dotąd', async () => {
    vi.stubEnv('CV_FULL_CHROMIUM', '1');
    const b = fakeBrowser();
    launch.mockResolvedValue(b as any);
    await withPage(async () => null);
    expect(launch).toHaveBeenCalledWith({ headless: true, channel: 'chromium', args: ['--disable-gpu', '--user-agent=Chromium'] });
    // Karty dalej przedstawiają się jako PolCV: user agent z flagi trafia tylko do metadanych PDF.
    expect(b.newContext).toHaveBeenCalledWith({ locale: 'pl-PL', userAgent: APP_UA });
  });

  it('inna wartość niż 1 nie włącza pełnej przeglądarki', async () => {
    vi.stubEnv('CV_FULL_CHROMIUM', 'true');
    launch.mockResolvedValue(fakeBrowser() as any);
    await withPage(async () => null);
    expect(launch).toHaveBeenCalledWith({ headless: true });
  });

  it('przedstawia się stronom jako PolCV, a nie jako Chrome', async () => {
    const b = fakeBrowser();
    launch.mockResolvedValue(b as any);
    await withPage(async () => null);
    expect(b.newContext).toHaveBeenCalledWith({ locale: 'pl-PL', userAgent: APP_UA });
    expect(APP_UA).toMatch(/^PolCV\//);
    expect(APP_UA).not.toMatch(/Mozilla|Chrome|Safari/);
  });
});
