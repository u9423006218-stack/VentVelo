import { BikeProduct } from '../types';
import bapCatalog from './bapCatalog.json';
import { BapCatalogEntry, hydrateBapBikes } from './bapHydrate';

export const BAP_BIKES: BikeProduct[] = hydrateBapBikes(bapCatalog as BapCatalogEntry[]);
