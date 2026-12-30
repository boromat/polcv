import { chromium, type Browser, type LaunchOptions, type Page } from 'playwright';
import { tr } from '../i18n';
import { APP_UA } from '../jobs/http';

let browserPromise: Promise<Browser> | null = null;

/**
 * Domyślnie Chromium w wariancie "headless shell": samo z siebie z niczym się nie łączy.
 * `CV_FULL_CHROMIUM=1` uruchamia pełną przeglądarkę (nowy tryb headless) - na komputerach, na których każdy start
 * procesu headless shell trwa ok. 1,5 s (np. przez antywirus), karta otwiera się wtedy kilka razy szybciej.
 * Tylko na życzenie, bo pełna przeglądarka przy starcie sama łączy się z serwerami Google i zajmuje więcej pamięci.
 */
export function launchOptions(env: NodeJS.ProcessEnv = process.env): LaunchOptions {
  if (env.CV_FULL_CHROMIUM !== '1') return { headless: true };
  return {
    headless: true,
    channel: 'chromium',
    args: [
      // Bez karty graficznej, jak w headless shell: zdjęcie zmniejsza się wtedy co do bajta tak samo na każdym
      // komputerze, a strona ogłoszenia nie widzi modelu karty.
      '--disable-gpu',
      // Pełna przeglądarka wpisuje swój user agent (z nazwą systemu) w pole Creator każdego PDF; headless shell
      // wpisuje tam "Chromium". Kartom i tak przedstawiamy się jako PolCV (zob. withPage).
      '--user-agent=Chromium',
    ],
  };
}

/** Jedna współdzielona instancja Chromium - start trwa ~1 s, więc trzymamy ją otwartą. */
function getBrowser(): Promise<Browser> {
  if (!browserPromise) {
    const launching: Promise<Browser> = chromium.launch(launchOptions()).then(
      (b) => {
        // Obsługa zamknięcia tylko po udanym starcie - osobny .then() bez .catch() kończył proces przy błędzie startu.
        b.on('disconnected', () => {
          if (browserPromise === launching) browserPromise = null;
        });
        return b;
      },
      (e) => {
        // Kolejna próba uruchomi Chromium od nowa (np. po doinstalowaniu przeglądarki).
        if (browserPromise === launching) browserPromise = null;
        throw new Error(
          tr('Nie udało się uruchomić przeglądarki Chromium ({error}). Uruchom w folderze programu: npx playwright install chromium', { error: e?.message ?? String(e) }),
        );
      },
    );
    browserPromise = launching;
  }
  return browserPromise;
}

export async function withPage<T>(fn: (page: Page) => Promise<T>): Promise<T> {
  const browser = await getBrowser();
  // Stronom przedstawiamy się jako PolCV, tak samo jak przy zwykłym pobieraniu, a nie jako czyjś Chrome.
  const context = await browser.newContext({ locale: 'pl-PL', userAgent: APP_UA });
  const page = await context.newPage();
  try {
    return await fn(page);
  } finally {
    await context.close();
  }
}

export async function closeBrowser(): Promise<void> {
  const p = browserPromise;
  browserPromise = null;
  if (p) await p.then((b) => b.close()).catch(() => {});
}
