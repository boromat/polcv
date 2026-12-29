import { describe, expect, it } from 'vitest';
import { bindShortWords, bindText, isShortWord } from '../server/cv/typography';
import { renderCvHtml, renderLetterHtml } from '../server/cv/render';
import { TemplateIds, type CoverLetter } from '../shared/schemas';
import { cv, profile } from './fixtures';
import { htmlText } from './html';

// Reguły i HTML, bez przeglądarki. Gotowy PDF (łamanie wierszy w Chromium) sprawdza tests/pdf.test.ts.

const nb = (s: string) => `<span class="nowrap">${s}</span>`;

describe('krótkie słowa na końcu wiersza: reguły', () => {
  it('rozpoznaje krótkie słowa i same liczby, a słowa z pauzą po nich zostawia', () => {
    for (const w of ['z', 'w', 'i', 'a', 'o', 'u', 'we', 'ze', 'na', 'do', 'po', 'od', 'za', 'ku', 'bo', 'że', 'by', 'co', 'to', 'ni', 'aż', 'nr']) expect(isShortWord(w), w).toBe(true);
    for (const w of ['go', 'mu', 'im', 'ją', 'je', 'mi', 'ci']) expect(isShortWord(w), w).toBe(true);
    for (const w of ['W', 'Że', '(w', '„z', '&quot;do', '5', '2027', '3.', '+48', '(+48']) expect(isShortWord(w), w).toBe(true);
    for (const w of ['to,', 'co.', 'ok.', '30%', '2-3', '07.2025', '0.5.2', 'AI', 'ds.', 'jak', '']) expect(isShortWord(w), w).toBe(false);
  });

  it('krótkie słowo trzyma się następnego wyrazu', () => {
    expect(bindText('Miałam tam kontakt z klientami')).toBe(`Miałam tam kontakt ${nb('z klientami')}`);
    expect(bindText('W pracy prowadzę profil')).toBe(`${nb('W pracy')} prowadzę profil`);
    expect(bindText('narzędzia (w tym Excel)')).toBe(`narzędzia ${nb('(w tym')} Excel)`);
    // Krótki zaimek też nie zostaje na końcu wiersza.
    expect(bindText('bez wysyłania im danych osobowych')).toBe(`bez wysyłania ${nb('im danych')} osobowych`);
    expect(bindText('czytam go przed wysyłką')).toBe(`czytam ${nb('go przed')} wysyłką`);
  });

  it('kilka krótkich słów z rzędu to jedna grupa, do pierwszego zwykłego wyrazu', () => {
    expect(bindText('pismo i w sprawie zwrotu')).toBe(`pismo ${nb('i w sprawie')} zwrotu`);
    expect(bindText('w domu i w pracy')).toBe(`${nb('w domu')} ${nb('i w pracy')}`);
  });

  it('liczba trzyma się wyrazu po niej, numer telefonu zostaje w całości', () => {
    expect(bindText('ponad 5 lat i 20 osób')).toBe(`ponad ${nb('5 lat')} ${nb('i 20 osób')}`);
    expect(bindText('1. miejsce w konkursie nr 3 w regionie')).toBe(`${nb('1. miejsce')} ${nb('w konkursie')} ${nb('nr 3 w regionie')}`);
    expect(bindText('+48 600 100 200')).toBe(nb('+48 600 100 200'));
    // Liczba z procentem, zakresem albo kropką w środku to już nie "sama liczba".
    expect(bindText('wzrost 30% rocznie, wersja 0.5.2 gotowa')).toBe('wzrost 30% rocznie, wersja 0.5.2 gotowa');
  });

  it('pierwszy wyraz zdania trzyma się drugiego', () => {
    expect(bindText('Buduję narzędzia. Lubię wiedzieć, jak działają.')).toBe(`Buduję narzędzia. ${nb('Lubię wiedzieć,')} jak działają.`);
    expect(bindText('Skończyłam staż! Potem w agencji prowadziłam profil.')).toBe(`Skończyłam staż! ${nb('Potem w agencji')} prowadziłam profil.`);
    expect(bindText('Zaczęłam w 2024. Potem przyszły kampanie.')).toBe(`Zaczęłam ${nb('w 2024. Potem przyszły')} kampanie.`);
    // Mała litera po kropce to nie nowe zdanie (skrót w środku zdania).
    expect(bindText('specjalistka ds. marketingu')).toBe('specjalistka ds. marketingu');
  });

  it('słowo z przecinkiem nie zaczyna grupy, a krótkie słowo na końcu tekstu zostaje', () => {
    expect(bindText('to, co sam zatwierdzę')).toBe(`to, ${nb('co sam')} zatwierdzę`);
    expect(bindText('Miałam tam kontakt z')).toBe('Miałam tam kontakt z');
    expect(bindText('Miałam tam kontakt z ')).toBe('Miałam tam kontakt z ');
    expect(bindText('Python, Git, SQL')).toBe('Python, Git, SQL');
    expect(bindText('')).toBe('');
  });

  it('odstępy zostają dosłownie, także nowy wiersz w środku grupy', () => {
    expect(bindText(' raport z\nbadań  i  wniosków ')).toBe(` raport ${nb('z\nbadań')}  ${nb('i  wniosków')} `);
  });

  it('długi rząd liczb dzieli na grupy po najwyżej 8 słów, żeby zmieścił się w wierszu', () => {
    const row = Array.from({ length: 20 }, (_, i) => String(i + 1)).join(' ');
    const groups = [...bindText(row).matchAll(/<span class="nowrap">([^<]+)<\/span>/g)].map((m) => m[1].split(' ').length);
    expect(groups).toEqual([8, 8, 4]);
    expect(htmlText(bindText(row))).toBe(row);
  });
});

describe('krótkie słowa na końcu wiersza: HTML', () => {
  it('zmienia tylko tekst między znacznikami: atrybuty i encje zostają', () => {
    expect(bindShortWords('<a href="https://example.com/a i b" title="w domu">w domu</a>')).toBe(`<a href="https://example.com/a i b" title="w domu">${nb('w domu')}</a>`);
    expect(bindShortWords('<p>Dział R&amp;D i sprzedaż &lt;B2B&gt; z &quot;planem&quot;</p>')).toBe(`<p>Dział R&amp;D ${nb('i sprzedaż')} &lt;B2B&gt; ${nb('z &quot;planem&quot;')}</p>`);
    expect(bindShortWords('<li><mark class="suggested" data-id="b2">Wzrost o ok. 30%</mark></li>')).toBe(`<li><mark class="suggested" data-id="b2">Wzrost ${nb('o ok.')} 30%</mark></li>`);
  });

  it('krótkie słowo przed znacznikiem zostaje, jak jest', () => {
    expect(bindShortWords('<p>kontakt z <b>klientami</b> i z zespołem</p>')).toBe(`<p>kontakt z <b>klientami</b> ${nb('i z zespołem')}</p>`);
  });
});

describe('krótkie słowa na końcu wiersza: CV i list', () => {
  const letter: CoverLetter = {
    language: 'pl',
    greeting: 'Szanowni Państwo,',
    paragraphs: ['Piszę w sprawie stażu w dziale marketingu. Od dwóch lat prowadzę profile firm w mediach społecznościowych.'],
    closing: 'Z poważaniem',
  };
  const job = { company: 'Przykład S.A.', title: 'Młodszy Specjalista ds. Marketingu' };

  it('polskie CV ma sklejone krótkie słowa w każdym trybie, a tekst zostaje ten sam', () => {
    for (const mode of ['preview', 'pdf', 'ats'] as const) {
      const html = renderCvHtml(cv, profile, null, mode);
      expect(html).toContain(`Studiuję marketing ${nb('i mam')} doświadczenie ${nb('w social')} media`);
      expect(html).toContain(nb('+48 600 100 200'));
      expect(htmlText(html)).toContain(cv.content.summary.text);
    }
    // Podświetlona sugestia w podglądzie dalej jest jednym znacznikiem, ze sklejaniem w środku.
    expect(renderCvHtml(cv, profile, null, 'preview')).toContain(`<mark class="suggested" data-id="b2">Zwiększenie zasięgu profilu ${nb('o ok.')} 30%</mark>`);
  });

  it('każdy szablon ma regułę CSS, która trzyma sklejone słowa w jednym wierszu', () => {
    for (const template of TemplateIds) {
      const html = renderCvHtml({ ...cv, template }, profile, null, 'pdf');
      expect(html, template).toContain('.nowrap { white-space: nowrap; }');
      expect(html, template).toContain(nb('i mam'));
    }
  });

  it('angielskie CV zostaje bez zmian', () => {
    const en = { ...cv, content: { ...cv.content, language: 'en' as const, summary: { ...cv.content.summary, text: 'I work in a team of 5 people and I report to the manager.' } } };
    const html = renderCvHtml(en, profile, null, 'pdf');
    expect(html).not.toContain('<span class="nowrap">');
    expect(html).toContain('I work in a team of 5 people and I report to the manager.');
  });

  it('list motywacyjny po polsku ma sklejone krótkie słowa, po angielsku nie', () => {
    const html = renderLetterHtml(letter, profile, 'modern', job, 'pdf');
    expect(html).toContain(`Piszę ${nb('w sprawie')} stażu ${nb('w dziale')} marketingu. ${nb('Od dwóch')} lat prowadzę profile firm ${nb('w mediach')} społecznościowych.`);
    expect(html).toContain(nb('Z poważaniem'));
    const en = renderLetterHtml({ ...letter, language: 'en', paragraphs: ['I am writing to apply for the internship.'] }, profile, 'modern', job, 'pdf');
    expect(en).not.toContain('<span class="nowrap">');
  });
});
