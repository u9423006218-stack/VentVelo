export type AppTab = 'services' | 'bikes' | 'rental' | 'van_fleet';

export interface RouteSeoMeta {
  path: '/' | '/serviss' | '/veikals' | '/izbraukuma-buss';
  title: string;
  description: string;
  canonical: string;
}

export const SITE_ORIGIN = 'https://www.ventvelo.lv';

export const ROUTE_SEO: Record<RouteSeoMeta['path'], RouteSeoMeta> = {
  '/': {
    path: '/',
    title: 'VentVelo – Velosipēdu serviss, izbraukuma buss un veikals Ventspilī',
    description:
      'Profesionāls velosipēdu un e-skrejriteņu serviss ar garantiju. Bezmaksas servisa busiņa izbraukums Ventspilī, Usmā, Talsos un Stendē – savācam un atvedam ričuku pie pašām durvīm. Kvalitatīvi velosipēdi un detaļas.',
    canonical: `${SITE_ORIGIN}/`,
  },
  '/serviss': {
    path: '/serviss',
    title: 'Velosipēdu apkope un remonts Ventspilī – VentVelo',
    description:
      'Profesionāla velosipēdu un e-skrejriteņu apkope, diagnostika un remonts ar garantiju Rindas ielā 44, Ventspilī. Bezmaksas servisa busa paņemšana un atvešana.',
    canonical: `${SITE_ORIGIN}/serviss`,
  },
  '/veikals': {
    path: '/veikals',
    title: 'Velosipēdi pārdošanā un katalogs – VentVelo',
    description:
      'Kalnu (MTB), Gravel, pilsētas, bērnu un E-velosipēdi ar garantiju. Pasūti oriģinālajā kastē (€0) vai pilnībā saliktus un pārbaudītus (+€35) ar piegādi Kurzemē.',
    canonical: `${SITE_ORIGIN}/veikals`,
  },
  '/izbraukuma-buss': {
    path: '/izbraukuma-buss',
    title: 'Izbraukuma servisa buss un maršruti – VentVelo',
    description:
      'Bezmaksas velosipēdu servisa busiņa izbraukums, savākšana un piegāde Ventspilī, Usmā, Talsos un Stendē. Nedēļas grafiks un apkalpošanas zonas Kurzemē.',
    canonical: `${SITE_ORIGIN}/izbraukuma-buss`,
  },
};

export const TAB_TO_PATH: Record<AppTab, string> = {
  services: '/serviss',
  bikes: '/veikals',
  rental: '/veikals',
  van_fleet: '/izbraukuma-buss',
};

export function normalizePathname(pathname: string): string {
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

export function getTabFromPath(pathname: string): AppTab {
  const normalized = normalizePathname(pathname);
  if (normalized === '/veikals') return 'bikes';
  if (normalized === '/izbraukuma-buss') return 'van_fleet';
  return 'services';
}

export function getSeoForPath(pathname: string): RouteSeoMeta {
  const normalized = normalizePathname(pathname);
  if (normalized in ROUTE_SEO) {
    return ROUTE_SEO[normalized as RouteSeoMeta['path']];
  }
  return ROUTE_SEO['/'];
}
