// Polska typografia w CV i liście: wiersz nie kończy się krótkim słowem ("Miałam tam kontakt z" / "klientami").
// Krótkie słowo i wyraz po nim trafiają do <span class="nowrap">, więc przeglądarka nie łamie wiersza między nimi.
// W PDF zostają zwykłe spacje (bez twardych): tekst czyta się, kopiuje i przeszukuje jak wcześniej, także w ATS.

/**
 * Po tych słowach wiersz się nie kończy: jednoliterowe spójniki i przyimki, dwuliterowe przyimki i spójniki,
 * krótkie zaimki ("bez wysyłania im" / "danych") oraz "nr".
 */
const SHORT_WORDS = new Set([
  ...['a', 'i', 'o', 'u', 'w', 'z'],
  ...['we', 'ze', 'na', 'do', 'po', 'od', 'za', 'ku', 'bo', 'że', 'by', 'co', 'to', 'ni', 'aż'],
  ...['go', 'mu', 'im', 'ją', 'je', 'mi', 'ci'],
  'nr',
]);

/** Nawias albo cudzysłów otwierający przed słowem; prosty cudzysłów jest w HTML-u zapisany jako &quot;. */
const OPENERS = '(?:[(\\[„"\'«]|&quot;)';
const CLOSERS = '(?:[)\\]”"\'»]|&quot;)';
const LEADING_OPENERS = new RegExp(`^${OPENERS}+`);
const SENTENCE_END = new RegExp(`[.!?]${CLOSERS}*$`);
const CAPITALIZED = new RegExp(`^${OPENERS}*\\p{Lu}`, 'u');

/** Najdłuższa grupa bez łamania: dłuższy ciąg krótkich słów albo liczb mógłby nie zmieścić się w wierszu. */
const MAX_GROUP = 8;

/**
 * Krótkie słowo albo sama liczba ("5 lat", "1. miejsce", "+48 600 100 200").
 * Słowo z przecinkiem albo kropką na końcu nie jest krótkie: po nim jest pauza, więc wiersz może się tam skończyć.
 */
export function isShortWord(word: string): boolean {
  const core = word.replace(LEADING_OPENERS, '');
  return SHORT_WORDS.has(core.toLowerCase()) || /^\+?\d+\.?$/.test(core);
}

/** Pierwszy wyraz zdania: poprzedni kończy się kropką, wykrzyknikiem albo pytajnikiem, a ten zaczyna się wielką literą. */
function startsSentence(prev: string | undefined, word: string): boolean {
  return prev !== undefined && SENTENCE_END.test(prev) && CAPITALIZED.test(word);
}

/**
 * Jeden kawałek tekstu (już ze znakami specjalnymi jako encje): krótkie słowa i pierwszy wyraz zdania
 * trzymają się następnego wyrazu. Krótkie słowo na samym końcu kawałka zostaje, jak jest.
 */
export function bindText(text: string): string {
  // Słowa są na parzystych pozycjach, odstępy między nimi (zostają dosłownie) na nieparzystych.
  const parts = text.split(/(\s+)/);
  const count = (parts.length + 1) / 2;
  const word = (k: number): string | undefined => parts[2 * k];
  const keepsNext = (k: number) => isShortWord(word(k) ?? '') || startsSentence(word(k - 1), word(k) ?? '');
  let out = '';
  for (let i = 0; i < count; ) {
    // Grupa: słowo, po którym nie łamiemy wiersza, kolejne takie słowa i pierwszy zwykły wyraz po nich.
    let j = i;
    while (j + 1 < count && word(j + 1) !== '' && j - i + 1 < MAX_GROUP && keepsNext(j)) j++;
    const chunk = parts.slice(2 * i, 2 * j + 1).join('');
    out += j > i ? `<span class="nowrap">${chunk}</span>` : chunk;
    if (j + 1 < count) out += parts[2 * j + 1];
    i = j + 1;
  }
  return out;
}

/** Sklejanie w całym HTML-u treści: tylko w tekście między znacznikami, same znaczniki i ich atrybuty zostają. */
export function bindShortWords(html: string): string {
  return html.replace(/>([^<>]+)(?=<)/g, (_match, text: string) => `>${bindText(text)}`);
}
