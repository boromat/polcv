import { load } from 'cheerio';

// Tekst z HTML-a czyta parser, nie wyrażenie regularne na znacznikach.

/** Sam tekst dokumentu, bez znaczników, z zamienionymi encjami. */
export const htmlText = (html: string) => load(html).root().text();

/**
 * Tekst jak z gotowego PDF: bez stylów i skryptów, każdy kawałek między znacznikami w osobnym wierszu.
 * Krótkie słowa sklejone z następnym wyrazem (span.nowrap) zostają w wierszu z resztą zdania.
 */
export function pdfLikeText(html: string): string {
  const $ = load(html);
  $('style, script').remove();
  $('span.nowrap').each((_, el) => void $(el).replaceWith($(el).contents()));
  // Ponowne wczytanie łączy sąsiednie kawałki tekstu, które zostały po spanach.
  const $$ = load($.html());
  return $$('*')
    .contents()
    .toArray()
    .flatMap((n) => (n.type === 'text' ? [n.data] : []))
    .join('\n');
}
