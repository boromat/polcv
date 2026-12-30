import { afterAll, describe, expect, it } from 'vitest';
import { renderCvHtml } from '../server/cv/render';
import { isShortWord } from '../server/cv/typography';
import { htmlToPdf } from '../server/cv/pdf';
import { closeBrowser, withPage } from '../server/cv/browser';
import { RODO_STANDARD } from '../server/cv/rodo';
import { checkFormat, withoutClause } from '../server/ats/formatChecks';
import { applyDecisions } from '../server/llm/prompts/common';
import { TemplateIds, type CvVersion } from '../shared/schemas';
import { blankContent, cv, profile } from './fixtures';
import { htmlText } from './html';

afterAll(() => closeBrowser());

const rodo = { include: true, text: RODO_STANDARD, reason: '' };

describe('PDF w obie strony (render → PDF → tekst jak w ATS)', () => {
  for (const template of TemplateIds) {
    it(`szablon ${template}: tekst, polskie znaki, 1 strona, komplet kontroli bez klauzuli`, async () => {
      const version = { ...cv, template, rodo, decisions: { b2: 'accepted' as const } };
      const { pdf, text: raw, pages } = await htmlToPdf(renderCvHtml(version, profile, null, 'pdf'));
      const text = raw.replace(/\s+/g, ' ');
      expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
      // Metadane CV nie zdradzają systemu ani przeglądarki autora, także w pełnym Chromium (CV_FULL_CHROMIUM=1).
      expect(pdf.toString('latin1')).toContain('/Creator (Chromium)');
      expect(pages).toBe(1);
      expect(text).toContain('Zażółć gęślą jaźń');
      expect(text).toContain('Zofia Żółkiewska');
      expect(text).toContain('zofia.zolkiewska@example.com');
      expect(text).toContain('Doświadczenie zawodowe');
      expect(text).toContain('Zwiększenie zasięgu profilu o ok. 30%');
      // Klauzula zawinięta w kilka linii PDF i tak jest wycinana w całości.
      expect(withoutClause(raw, RODO_STANDARD)).not.toMatch(/Rozporządzeniem|RODO/);

      // Kontrole liczone na samym CV: treść fixture'a musi je zaliczyć bez pomocy klauzuli.
      const fmt = checkFormat(raw, pages, applyDecisions(version), profile, version.rodo.text);
      const failed = fmt.checks.filter((c) => !c.ok).map((c) => `${c.name}: ${c.detail}`);
      expect(failed).toEqual([]);
      expect(fmt.score).toBe(fmt.max);
    });
  }

  it('prawie puste CV z długą klauzulą nie dostaje punktów za format', async () => {
    const empty = { ...cv, rodo, content: { ...blankContent, summary: { ...blankContent.summary, text: 'Student.' }, sectionOrder: cv.content.sectionOrder } };
    const { text, pages } = await htmlToPdf(renderCvHtml(empty, profile, null, 'pdf'));
    // Wcześniej sama klauzula zaliczała "Tekst da się odczytać" i "Polskie znaki".
    expect(checkFormat(text, pages, empty.content, profile).checks.find((c) => c.name === 'Tekst da się odczytać')?.ok).toBe(true);
    const fmt = checkFormat(text, pages, empty.content, profile, RODO_STANDARD);
    expect(fmt.checks.find((c) => c.name === 'Tekst da się odczytać')?.ok).toBe(false);
    expect(fmt.score).toBe(0);
  });

  it('prawdziwe błędy obniżają wynik formatu', async () => {
    const mixed = {
      ...cv,
      rodo,
      decisions: { b2: 'accepted' as const },
      content: { ...cv.content, projects: [{ sourceId: 'p', name: 'Blog', role: '', dates: '03/2025 – 05/2025', technologies: [], link: '', bullets: [] }] },
    };
    const noPhone = { ...profile, contact: { ...profile.contact, phone: '' } };
    const { text, pages } = await htmlToPdf(renderCvHtml(mixed, noPhone, null, 'pdf'));
    const fmt = checkFormat(text, pages, applyDecisions(mixed), noPhone, RODO_STANDARD);
    expect(fmt.checks.filter((c) => !c.ok).map((c) => c.name)).toEqual(['Numer telefonu', 'Spójny format dat']);
    expect(fmt.score).toBe(fmt.max - 3);
  });

  it('pusty wpis dodany w edytorze (bez stanowiska, firmy i punktów) nie zostawia w CV pustego bloku', () => {
    const content = structuredClone(cv.content);
    content.experience.push({ sourceId: 'cv-pusty', role: '', company: '', location: '', dates: '', bullets: [{ id: 'x', text: ' ', status: 'fact', reason: '', fallbackText: '', sourceIds: [] }] });
    content.education.push({ sourceId: 'cv-szkola', school: '', degree: '', field: '', dates: '', details: '' });
    const html = renderCvHtml({ ...cv, content }, profile, null, 'pdf');
    const plain = renderCvHtml(cv, profile, null, 'pdf');
    expect(html.match(/class="entry"/g)?.length).toBe(plain.match(/class="entry"/g)?.length);
  });

  it('starsza wersja z półpauzami w datach i tekście: w CV zawsze zwykły myślnik', () => {
    const content = structuredClone(cv.content);
    content.experience[0].dates = '07.2025 – 09.2025';
    content.summary.text = 'Studiuję marketing – od 2–3 lat prowadzę media społecznościowe.';
    const html = renderCvHtml({ ...cv, content }, profile, null, 'pdf');
    expect(html).not.toMatch(/[–—]/);
    expect(html).toContain('07.2025 - 09.2025');
    // Bez znaczników, bo krótkie słowa ("od") są sklejone z następnym wyrazem osobnym znacznikiem.
    expect(htmlText(html)).toContain('Studiuję marketing - od 2-3 lat');
  });

  it('podgląd podświetla oczekujące sugestie, PDF nie', () => {
    expect(renderCvHtml(cv, profile, null, 'preview')).toContain('<mark class="suggested" data-id="b2">');
    expect(renderCvHtml(cv, profile, null, 'pdf')).not.toContain('<mark');
  });

  it('odrzucona sugestia trafia do PDF jako wersja bezpieczna', async () => {
    const { text: raw } = await htmlToPdf(renderCvHtml({ ...cv, decisions: { b2: 'rejected' } }, profile, null, 'pdf'));
    const text = raw.replace(/\s+/g, ' ');
    expect(text).toContain('Rozwijanie zasięgu profilu');
    expect(text).not.toContain('o ok. 30%');
  });

  it("PDF do oceny (tryb 'ats') nie zawiera niepotwierdzonej sugestii", async () => {
    const { text: raw } = await htmlToPdf(renderCvHtml(cv, profile, null, 'ats'));
    const text = raw.replace(/\s+/g, ' ');
    expect(text).toContain('Rozwijanie zasięgu profilu');
    expect(text).not.toContain('o ok. 30%');
  });
});

describe('dopasowanie do jednej strony', () => {
  /** CV z doświadczeniem powtórzonym `n` razy: 8 to trochę za dużo na stronę, 14 to dużo za dużo. */
  const longer = (n: number) => {
    const content = structuredClone(cv.content);
    content.experience = Array.from({ length: n }, () => structuredClone(cv.content.experience)).flat();
    return renderCvHtml({ ...cv, content, decisions: { b2: 'accepted' } }, profile, null, 'pdf');
  };
  const fitIn = (html: string) =>
    withPage(async (page) => {
      await page.setContent(html, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      return page.evaluate(() => (window as any).__cvFit() as { scale: number; fill: number });
    });

  it('treść trochę dłuższa niż strona: mniejsza czcionka i jedna strona', async () => {
    const html = longer(8);
    const fit = await fitIn(html);
    expect(fit.scale).toBeLessThan(1);
    expect(fit.fill).toBeLessThanOrEqual(1);
    const { pages, fill } = await htmlToPdf(html);
    expect(pages).toBe(1);
    expect(fill).toBeLessThanOrEqual(1);
  });

  it('gdy najmniejsza czcionka nie wystarcza, węższe marginesy (nie poniżej 10 mm) i dalej jedna strona', async () => {
    const html = longer(9);
    const fit = (await fitIn(html)) as { scale: number; fill: number; margins: number[] };
    expect(fit.scale).toBeCloseTo(8.6 / 9.8, 2);
    expect(fit.margins.every((m) => m >= 10)).toBe(true);
    expect(fit.margins[0]).toBeLessThan(13); // "modern" ma zwykle 13 mm u góry
    const { pages } = await htmlToPdf(html);
    expect(pages).toBe(1);
  });

  it('czcionka nie schodzi poniżej minimum, a za długie CV zgłasza, o ile wystaje', async () => {
    const { pages, fill } = await htmlToPdf(longer(14));
    expect(pages).toBe(2);
    expect(fill).toBeGreaterThan(1);
    // Najmniejsza skala w szablonie "modern" (9,8 pt) to 8,6 pt.
    expect((await fitIn(longer(14))).scale).toBeCloseTo(8.6 / 9.8, 2);
  });

  it('krótkie CV zostaje w pełnym rozmiarze', async () => {
    const fit = await fitIn(renderCvHtml(cv, profile, null, 'pdf'));
    expect(fit.scale).toBe(1);
  });
});

describe('krótkie słowa na końcu wiersza w gotowym PDF', () => {
  const summary =
    'Studiuję marketing i od dwóch lat prowadzę profile firm w mediach społecznościowych. Zaczęłam od stażu w małej agencji, a potem przeszłam do pracy z klientami z branży spożywczej i z branży turystycznej. Lubię pracę z danymi i z ludźmi, bo to one pokazują, co działa, a co nie. Po studiach chcę pracować w zespole, w którym liczy się to, co da się zmierzyć i co da się poprawić.';
  const bullets = [
    'Prowadziłam profil firmy na Instagramie i na Facebooku: w ciągu 3 miesięcy opublikowałam 45 postów i 12 rolek, a do tego odpowiadałam na pytania klientów w komentarzach i w wiadomościach prywatnych.',
    'Przygotowywałam co tydzień raport z wynikami w Google Analytics 4 i omawiałam go z zespołem. Na jego podstawie zmienialiśmy plan publikacji na kolejny tydzień i budżet na reklamy w wyszukiwarce.',
    'Pomagałam w organizacji 2 wydarzeń dla klientów z branży spożywczej: od listy gości i zaproszeń po relację na żywo z sali i podsumowanie w newsletterze.',
    'Pisałam teksty na stronę firmy i do newslettera, który co miesiąc trafia do 800 osób. Zanim tekst poszedł do wysyłki, czytała go koordynatorka i razem poprawiałyśmy to, co było niejasne.',
    'Zebrałam w jednym arkuszu dane o klientach z 3 lat i na ich podstawie zaproponowałam, do kogo i o jakiej porze wysyłać oferty na kolejny sezon.',
  ];
  const fact = (text: string, id: string) => ({ id, text, status: 'fact' as const, reason: '', fallbackText: '', sourceIds: ['exp1'] });
  const dense = (language: 'pl' | 'en'): CvVersion => ({
    ...cv,
    content: {
      ...cv.content,
      language,
      headline: 'Studentka marketingu',
      summary: { ...cv.content.summary, text: summary },
      experience: [{ ...cv.content.experience[0], bullets: bullets.map((b, i) => fact(b, `d${i}`)) }],
      certificates: [{ name: 'Kurs analityki internetowej', issuer: 'Uczelnia Testowa', date: '2025' }],
      sectionOrder: ['summary', 'experience', 'education', 'skills', 'certificates', 'languages'],
    },
  });

  /** Wiersze tekstu z PDF, które kończą się krótkim słowem albo samotnym pierwszym wyrazem zdania. */
  const badEnds = (text: string) =>
    text
      .split('\n')
      .map((line) => line.trim().split(/\s+/))
      .filter((words) => {
        const last = words.at(-1) ?? '';
        const prev = words.at(-2);
        return isShortWord(last) || (prev !== undefined && /[.!?]$/.test(prev) && /^\p{Lu}/u.test(last));
      })
      .map((words) => words.join(' '));

  // Jeden szablon i dwa PDF-y, bo każdy to kilka sekund pracy przeglądarki. Reguły, pozostałe szablony i list
  // motywacyjny sprawdza bez przeglądarki tests/typography.test.ts.
  it('żaden wiersz nie kończy się krótkim słowem, a tekst czyta się jak wcześniej', async () => {
    const version = dense('pl');
    const { text: raw, pages } = await htmlToPdf(renderCvHtml(version, profile, null, 'pdf'));
    expect(pages).toBe(1);
    expect(badEnds(raw)).toEqual([]);

    // Zwykłe spacje, bez twardych: tekst kopiuje się i wyszukuje jak przed zmianą.
    expect(raw).not.toContain('\u00a0');
    const flat = raw.replace(/\s+/g, ' ');
    for (const sentence of [summary, ...bullets]) expect(flat).toContain(sentence);
    // Nagłówek z krótkim słowem w środku dalej jest jedną linią, więc ATS go rozpozna.
    expect(raw.split('\n').map((l) => l.trim())).toContain('Certyfikaty i kursy');
    const fmt = checkFormat(raw, pages, version.content, profile, version.rodo.text);
    expect(fmt.checks.filter((c) => !c.ok).map((c) => `${c.name}: ${c.detail}`)).toEqual([]);

    // Dla porównania ta sama treść bez sklejania (CV oznaczone jako angielskie): tam takie wiersze są.
    const { text: unbound } = await htmlToPdf(renderCvHtml(dense('en'), profile, null, 'pdf'));
    expect(badEnds(unbound).length).toBeGreaterThan(0);
  });
});
