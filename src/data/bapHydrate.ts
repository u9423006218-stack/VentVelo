import { BikeCategory, BikeProduct } from '../types';
import { ENABLE_INCREDIT_LEASING } from '../config/features';
import catMtbImg from '../assets/images/cat_mtb_bike_1795451175318.jpg';
import catGravelImg from '../assets/images/cat_gravel_bike_1795451176389.jpg';
import catCityImg from '../assets/images/cat_city_bike_1795451176543.jpg';
import catKidsImg from '../assets/images/cat_kids_bike_1795451176116.jpg';
import storeGravelImg from '../assets/images/store_curated_gravel_bike_1794340032744.jpg';
import heroWorkshopImg from '../assets/images/hero_bicycle_workshop_1794340029993.jpg';

const BASE = import.meta.env.BASE_URL || '/';

const CATEGORY_FALLBACK_IMAGES: Record<BikeCategory, string> = {
  'KALNU VELOSIPĒDI (MTB)': catMtbImg,
  'GRAVEL VELOSIPĒDI': catGravelImg,
  'ŠOSEJAS VELOSIPĒDI': storeGravelImg,
  'PILSĒTAS VELOSIPĒDI': catCityImg,
  'HIBRĪDA UN TŪRISMA VELOSIPĒDI': catCityImg,
  'BĒRNU VELOSIPĒDI': catKidsImg,
  'BMX VELOSIPĒDI': heroWorkshopImg,
  'FATBIKE VELOSIPĒDI': catMtbImg,
  'SALIEKAMIE VELOSIPĒDI': catCityImg,
  'E-Velosipēdi': storeGravelImg,
  'Pārbaudīti lietotie': heroWorkshopImg,
};

const DEFAULT_FEATURES = [
  'Pasūti kastē pašmontāžai (€0, bez garantijas) vai par +€35 saņem pilnībā meistara saliktu ar garantiju',
  ENABLE_INCREDIT_LEASING
    ? 'Vecā velosipēda nodošana kā pirmā iemaksa tikai klātienē Rindas ielā 44, vai pērc ar Incredit nomaksu (6–36 mēn.)'
    : 'Vecā velosipēda nodošana kā pirmā iemaksa tikai klātienē Rindas ielā 44',
];

export interface BapCatalogEntry {
  baoCode: string;
  sku: string;
  rawName: string;
  name: string;
  brand: string;
  category: BikeCategory;
  retPriceNoVat: number;
  custPriceNoVat: number;
  priceEur: number;
  inStockCount: number;
  availRaw: string;
  availabilityStatus: 'Noliktavā Rindas 44' | 'Piegāde 2–3 d.d.';
  image: string;
  frameMaterial: string;
  frameMaterialShort: BikeProduct['frameMaterialShort'];
  suspension: BikeProduct['suspension'];
  brakeType: BikeProduct['brakeType'];
  groupset: string;
  brakes: string;
  sizesAvailable: string[];
  specs: BikeProduct['specs'];
  specsList?: { label: string; value: string }[];
  year?: string;
  riderType?: BikeProduct['riderType'];
  descriptionText?: string;
  lastSyncedAt: string;
}

function resolveBapImage(imageRef: string, category: BikeCategory): string {
  if (!imageRef || imageRef.startsWith('cat:')) {
    return CATEGORY_FALLBACK_IMAGES[category] || catMtbImg;
  }
  if (/^https?:\/\//i.test(imageRef)) {
    return imageRef;
  }
  const cleanRel = imageRef.replace(/^\/+/, '');
  return `${BASE}${cleanRel}`;
}

export function hydrateBapBikes(entries: BapCatalogEntry[]): BikeProduct[] {
  return entries
    .filter((entry) => entry.inStockCount > 0 && entry.priceEur > 0)
    .map((entry) => {
      const safeId = entry.baoCode.replace(/[^a-zA-Z0-9_-]/g, '_');
      return {
        id: `bike_bap_${safeId}`,
        name: entry.name,
        brand: entry.brand,
        category: entry.category,
        priceEur: entry.priceEur,
        image: resolveBapImage(entry.image, entry.category),
        frameMaterial: entry.frameMaterial,
        frameMaterialShort: entry.frameMaterialShort,
        suspension: entry.suspension,
        brakeType: entry.brakeType,
        groupset: entry.groupset,
        brakes: entry.brakes,
        sizesAvailable: entry.sizesAvailable,
        inStockCount: entry.inStockCount,
        availabilityStatus: entry.availabilityStatus,
        guaranteeMonths: 24,
        condition: 'Brand New',
        specs: entry.specs,
        specsList: entry.specsList,
        ...(entry.year ? { year: entry.year } : {}),
        ...(entry.riderType ? { riderType: entry.riderType } : {}),
        sku: entry.baoCode,
        ...(entry.descriptionText ? { descriptionText: entry.descriptionText } : {}),
        features: [
          `Rāmis: ${entry.frameMaterial}`,
          `Bremzes: ${entry.brakes}`,
          ...DEFAULT_FEATURES,
        ],
        inspectionPassed: true,
      };
    });
}
