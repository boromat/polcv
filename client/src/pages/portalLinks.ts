import type { CareerPrefs, JobLead, RoleProposal } from '../../../shared/schemas';

export const PORTAL_NAMES: Record<JobLead['portal'], string> = { pracuj: 'pracuj.pl', justjoin: 'justjoin.it', nofluff: 'nofluffjobs', smartjobs: 'Smart Jobs' };

// pracuj.pl: 1 praktykant, 3 asystent, 17 junior, 4 mid. Kod 2 ("pracownik fizyczny") jest przy każdym poziomie,
// bo tak portal oznacza oferty dla mechaników, spawaczy czy magazynierów, bez podziału na junior i mid.
// Stanowisko junior ma w linkach także poziom mid, bo takie oferty często mają te same wymagania.
// justjoin.it zostaje przy samym juniorze: zapis dwóch poziomów w jego adresie nie jest sprawdzony.
const LEVELS: Record<RoleProposal['seniority'], { pracuj: string; justjoin: string; nofluff: string; theprotocol: string }> = {
  staż: { pracuj: '1,2,3', justjoin: 'junior', nofluff: 'trainee,junior', theprotocol: 'trainee,assistant,junior' },
  junior: { pracuj: '1,2,3,17,4', justjoin: 'junior', nofluff: 'trainee,junior,mid', theprotocol: 'trainee,assistant,junior,mid' },
  mid: { pracuj: '2,17,4', justjoin: 'mid', nofluff: 'junior,mid', theprotocol: 'junior,mid' },
};

/**
 * Linki do wyszukiwarek portali z frazą, miastem i poziomem - otwiera je kandydat, program niczego nie pobiera.
 * Smart Jobs nie ma w adresie filtra poziomu, a miasto podaje numerem z OpenStreetMap (zna go tylko serwer),
 * więc jego link ma frazę i tryb pracy.
 */
export function portalLinks(role: RoleProposal, prefs: CareerPrefs) {
  const phrase = role.keywords[0] || role.title;
  const q = encodeURIComponent(phrase);
  const city = prefs.city.trim();
  const local = !!city && (prefs.onsite || prefs.hybrid);
  const remoteOnly = !local && prefs.remote;
  const citySlug = city.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, '-');
  const lv = LEVELS[role.seniority];

  const pracuj = new URLSearchParams({ et: lv.pracuj });
  if (remoteOnly) pracuj.set('wm', 'home-office');
  if (local) pracuj.set('rd', String(prefs.radiusKm));
  const nofluff = [`keyword=${phrase}`, `seniority=${lv.nofluff}`, remoteOnly ? 'city=remote' : local ? `city=${citySlug}` : ''].filter(Boolean).join(' ');
  const smart = new URLSearchParams({ query: phrase });
  const modes = remoteOnly ? ['remote'] : local ? [prefs.onsite && 'onSite', prefs.hybrid && 'hybrid'].filter(Boolean) : [];
  if (modes.length) smart.set('workModes', modes.join(','));
  // theprotocol.it: filtry w ścieżce (poziom, tryb pracy, miasto), bez promienia.
  const tpModes = remoteOnly ? ['zdalna'] : local ? [prefs.onsite && 'stacjonarna', prefs.hybrid && 'hybrydowa'].filter(Boolean) : [];
  const tp = [`${lv.theprotocol};p`, tpModes.length ? `${tpModes.join(',')};rw` : '', local ? `${citySlug};wp` : ''].filter(Boolean).join('/');
  return [
    { name: 'pracuj.pl', url: `https://www.pracuj.pl/praca/${q};kw${local ? `/${encodeURIComponent(city.toLowerCase())};wp` : ''}?${pracuj}` },
    { name: 'justjoin.it', url: `https://justjoin.it/job-offers/${remoteOnly ? 'remote' : local ? citySlug : 'all-locations'}?keyword=${q}&experience-level=${lv.justjoin}` },
    { name: 'nofluffjobs', url: `https://nofluffjobs.com/pl/?criteria=${encodeURIComponent(nofluff)}` },
    { name: 'Smart Jobs', url: `https://thesmartjobs.com/pl/praca?${smart}` },
    { name: 'theprotocol.it', url: `https://theprotocol.it/filtry/${tp}?${new URLSearchParams({ kw: phrase })}` },
  ];
}
