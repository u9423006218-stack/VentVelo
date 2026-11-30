import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT_DIR, 'src', 'data');
const PUBLIC_BIKES_DIR = path.join(ROOT_DIR, 'public', 'bikes');

const DEFAULT_FEED_URL =
  'http://jwtrade.lt/api-data/EArbfXFa89qszQe6/xml/D55JHutRx43DrfTSW11KiPYTRRDGsdtrDEgE/D55JHutRx43DrfTSW11KiPYTRRDGsdtrDEgE.xml';

const BIKE_CATEGORY_IDS = new Set([
  '282', // Dviračiai
  '284', // Kalnų (MTB) 26"
  '366', // 29er
  '367', // 27,5"
  '369', // Paaugliški
  '370', // Hibridiniai (Cross)
  '371', // Miesto
  '372', // Turistiniai
  '373', // Sulankstomi
  '374', // BMX
  '375', // Race / Fitness
  '376', // E-bikes
  '387', // Fat Bike
  '399', // Vaikiški
  '517', // Cyclo Cross / Gravel
  '522', // Paspirtukai-balansiniai
  '616', // 29er e-dviračiai
  '617', // 27,5 e-dviračiai
  '618', // Speed Pedelec
  '619', // Urban e-dviračiai
  '620', // ATB e-dviračiai
  '621', // Cross e-dviračiai
  '622', // Kids e-dviračiai
  '623', // Gravel e-dviračiai
  '624', // Road e-dviračiai
  '625', // Folding e-dviračiai
  '626', // Cargo e-dviračiai
  '916', // Gravel dviračiai
  '917', // Cyclo Cross dviračiai
]);

const EBIKE_CATS = new Set(['376', '616', '617', '618', '619', '620', '621', '622', '623', '624', '625', '626']);
const GRAVEL_CATS = new Set(['517', '916', '917']);
const KIDS_CATS = new Set(['399', '369', '522']);
const MTB_CATS = new Set(['284', '366', '367', '387']);
const HYBRID_CATS = new Set(['370', '372', '375']);

function decodeXml(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function getTag(xml, tag) {
  const re = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`);
  const m = xml.match(re);
  return m ? decodeXml(m[1]).trim() : '';
}

function parseQty(raw) {
  const cleaned = decodeXml(raw).trim();
  if (!cleaned) return 0;
  if (cleaned.startsWith('>')) {
    const n = parseFloat(cleaned.slice(1).trim());
    return Number.isFinite(n) ? Math.max(5, Math.round(n)) : 5;
  }
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
}

function stripSizeSuffix(name, frameSize) {
  if (!frameSize) return name;
  const suffix = `-${frameSize}`;
  if (name.endsWith(suffix)) {
    return name.slice(0, name.length - suffix.length).trim();
  }
  return name;
}

function formatBrand(rawBrand) {
  const b = (rawBrand || '').trim();
  if (!b) return 'VentVelo';
  const preserve = {
    "S'COOL": "S'COOL",
    PUKY: 'PUKY',
    BMX: 'BMX',
    KROSS: 'Kross',
    ROMET: 'Romet',
    AZIMUT: 'Azimut',
    KARBON: 'Karbon',
    UNIBIKE: 'Unibike',
    RAYMON: 'Raymon',
    ECOBIKE: 'Ecobike',
    TABOU: 'Tabou',
    DRAG: 'DRAG',
    CTM: 'CTM',
    NS: 'NS Bikes',
  };
  const upper = b.toUpperCase();
  if (preserve[upper]) return preserve[upper];
  if (b === upper) return b.charAt(0) + b.slice(1).toLowerCase();
  return b;
}

function detectCategoryIdx(catIds, name) {
  if (catIds.some((c) => EBIKE_CATS.has(c)) || /e-bike|ebike|elektro|bosch|steps|bafang/i.test(name)) return 6;
  if (catIds.includes('374') || /\bbmx\b/i.test(name)) return 7;
  if (catIds.includes('373') || /saliekam|folding/i.test(name)) return 5;
  if (catIds.some((c) => GRAVEL_CATS.has(c)) || /gravel|cyclocross/i.test(name)) return 4;
  if (catIds.some((c) => KIDS_CATS.has(c)) || /bērnu|balans|skrejriten|kid/i.test(name)) return 1;
  if (catIds.some((c) => MTB_CATS.has(c)) || /\bmtb\b|rambler|scale|aspect/i.test(name)) return 2;
  if (catIds.some((c) => HYBRID_CATS.has(c)) || /orkan|cross|hybrid|treking|tūrisma/i.test(name)) return 3;
  if (catIds.includes('371')) return 0;
  return 0;
}

function parseSpecsListFromHtml(htmlRaw) {
  const html = decodeXml(htmlRaw || '');
  const list = [];
  const liMatches = html.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi);
  for (const m of liMatches) {
    const inner = m[1];
    const strongMatch = inner.match(/<strong[^>]*>([\s\S]*?)<\/strong>([\s\S]*)/i);
    if (strongMatch) {
      const label = strongMatch[1].replace(/<[^>]+>/g, '').replace(/:+\s*$/, '').trim();
      const val = strongMatch[2].replace(/<[^>]+>/g, '').trim();
      if (label && val) {
        list.push([label, val]);
      }
    }
  }
  return list.slice(0, 14);
}

function detectWheelCategory(name, specsList) {
  const joined = `${name} ${specsList.map((p) => p.join(' ')).join(' ')}`;
  if (/29\s*["”]|29er/i.test(joined)) return '29"';
  if (/27[.,]5\s*["”]/i.test(joined)) return '27.5"';
  if (/28\s*["”]|700[xc]/i.test(joined)) return '28" / 700c';
  if (/26\s*["”]/i.test(joined)) return '26"';
  if (/24\s*["”]/i.test(joined)) return '24"';
  if (/20\s*["”]/i.test(joined)) return '20"';
  if (/1[2468]\s*["”]/i.test(joined)) return '12" / 16"';
  return '28" / 700c';
}

function detectSizeFallback(name, wheelCat) {
  const sizeFromName = name.match(/\b(12|14|16|18|20|24|26|27\.5|28|29)["”]/);
  if (sizeFromName) return [`${sizeFromName[1]}"`];
  if (wheelCat.startsWith('24')) return ['24"'];
  if (wheelCat.startsWith('20')) return ['20"'];
  return ['One Size'];
}

function loadExistingCatalog() {
  const existing = new Map();
  for (let i = 1; i <= 4; i++) {
    const filePath = path.join(DATA_DIR, `partnerCatalog${i}.ts`);
    if (!fs.existsSync(filePath)) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (trimmed.startsWith('[')) {
        const tuple = JSON.parse(trimmed.replace(/,$/, ''));
        existing.set(String(tuple[0]), tuple);
      }
    }
  }
  return existing;
}

async function downloadBikeImage(mainId, imageUrl) {
  if (!imageUrl) return false;
  fs.mkdirSync(PUBLIC_BIKES_DIR, { recursive: true });
  const targetPath = path.join(PUBLIC_BIKES_DIR, `${mainId}.jpg`);
  if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 1000) {
    return true;
  }
  try {
    const res = await fetch(imageUrl, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 1000) return false;
    fs.writeFileSync(targetPath, buf);
    return true;
  } catch {
    return false;
  }
}

function buildNewBikeTuple(group, hasLocalJpg) {
  const p = group.primary;
  const name = stripSizeSuffix(p.name, p.frameSize);
  const brand = formatBrand(p.brand);
  const catIdx = detectCategoryIdx(p.catIds, name);
  const specsList = parseSpecsListFromHtml(p.name2);

  const frameAttr = p.frameMaterial.toUpperCase();
  const frameShortIdx = frameAttr.includes('CARBON')
    ? 2
    : frameAttr.includes('ALLOY') || frameAttr.includes('ALUM')
      ? 1
      : 0;
  const frameDefault =
    frameShortIdx === 2
      ? 'Oglekļa šķiedra (Carbon)'
      : frameShortIdx === 1
        ? 'Alumīnijs 6061'
        : 'Tērauds (Hi-Ten / Cr-Mo)';
  const frameMaterial = specsList.find(([k]) => /rāmis|frame/i.test(k))?.[1] || frameDefault;

  const suspIdx = p.frontShock === 'YES' ? 1 : 0;

  const brakesSpec = specsList.find(([k]) => /bremz|brake/i.test(k))?.[1] || '';
  let brakeTypeIdx = 0;
  if (/hidraul|hydr/i.test(brakesSpec)) {
    brakeTypeIdx = 2;
  } else if (p.discBrake === 'YES' || /disk|disc/i.test(brakesSpec)) {
    brakeTypeIdx = /mech/i.test(brakesSpec) ? 1 : 2;
  }
  const brakes =
    brakesSpec ||
    (brakeTypeIdx === 2
      ? 'Hidrauliskās disku bremzes'
      : brakeTypeIdx === 1
        ? 'Mehāniskās disku bremzes'
        : 'V-veida un kājas bremze');

  const rearDer = specsList.find(([k]) => /aizmugurējais pārslēdzējs|rear derailleur/i.test(k))?.[1] || '';
  const speedsSpec = specsList.find(([k]) => /ātrumu|speed|gears/i.test(k))?.[1] || '';
  const gearsMatch = speedsSpec.match(/(\d+)/);
  const gears = gearsMatch ? parseInt(gearsMatch[1], 10) : 1;
  const groupset = rearDer ? `${rearDer} (${gears} ātr.)` : gears > 1 ? `${gears} ātrumi` : '1 ātrums (Single Speed)';

  const wheelCat = detectWheelCategory(name, specsList);
  const sizesAvailable =
    group.inStockSizes.length > 0 ? group.inStockSizes : detectSizeFallback(name, wheelCat);
  const inStockCount = Math.max(1, group.totalQty);
  const availIdx = inStockCount >= 3 ? 1 : 0;

  const weightKg = Number((p.weightNet > 0 ? p.weightNet : 13.5).toFixed(1));
  const colorMatch = name.match(
    /\b(black|white|blue|red|green|pink|grey|gray|silver|gold|orange|yellow|cream|turquoise|violet|purple|brown|beige)([-/\s][a-z]+)?$/i
  );
  const color = colorMatch ? colorMatch[0].toLowerCase() : 'standarta';

  const riderIdx =
    p.riderType === 'GENT' ? 1 : p.riderType === 'LADY' ? 2 : p.riderType === 'UNISEX' ? 3 : 3;

  const extraFeatures = [
    `Rāmis: ${frameMaterial}`,
    `Bremžu sistēma: ${brakes}`,
  ];

  const imgRef = hasLocalJpg ? 'j' : p.images[0] || '';

  return [
    group.mainId,
    name,
    brand,
    catIdx,
    group.priceEur,
    imgRef,
    frameMaterial,
    frameShortIdx,
    suspIdx,
    brakeTypeIdx,
    groupset,
    brakes,
    sizesAvailable,
    inStockCount,
    availIdx,
    {
      weightKg,
      wheelSize: wheelCat,
      wheelSizeCategory: wheelCat,
      gears,
      color,
    },
    specsList,
    p.year || null,
    riderIdx,
    p.sku || null,
    null,
    extraFeatures,
  ];
}

function writeCatalogFiles(tuples) {
  const partCount = 4;
  const perPart = Math.ceil(tuples.length / partCount);
  let changedFiles = 0;

  for (let i = 0; i < partCount; i++) {
    const chunk = tuples.slice(i * perPart, (i + 1) * perPart);
    const partNum = i + 1;
    const filePath = path.join(DATA_DIR, `partnerCatalog${partNum}.ts`);
    const lines = [
      `import { CompactBikeTuple } from './partnerHydrate';`,
      '',
      `export const PARTNER_PART_${partNum}: CompactBikeTuple[] = [`,
      ...chunk.map((item) => `  ${JSON.stringify(item)},`),
      `];`,
      '',
    ];
    const nextContent = lines.join('\n');
    const prevContent = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : '';
    if (nextContent !== prevContent) {
      fs.writeFileSync(filePath, nextContent, 'utf8');
      changedFiles++;
    }
  }
  return changedFiles;
}

async function main() {
  const localFileArg = process.argv.find((a) => a.startsWith('--file='));
  let xmlText = '';

  if (localFileArg) {
    const localPath = localFileArg.slice('--file='.length);
    console.log(`Reading XML from local file: ${localPath}`);
    xmlText = fs.readFileSync(localPath, 'utf8');
  } else {
    const feedUrl = process.env.PARTNER_XML_URL || DEFAULT_FEED_URL;
    console.log('Downloading supplier XML feed...');
    const res = await fetch(feedUrl, { signal: AbortSignal.timeout(120000) });
    if (!res.ok) {
      throw new Error(`XML feed HTTP error: ${res.status} ${res.statusText}`);
    }
    xmlText = await res.text();
  }

  const updateDate = getTag(xmlText, 'update') || 'unknown';
  const productBlocks = xmlText.match(/<product>[\s\S]*?<\/product>/g) || [];
  console.log(`Parsed XML (${updateDate}): ${productBlocks.length} total product variants.`);

  const bikeGroups = new Map();

  for (const block of productBlocks) {
    const catIds = [...block.matchAll(/<category_id>(.*?)<\/category_id>/g)].map((m) => m[1].trim());
    if (!catIds.some((c) => BIKE_CATEGORY_IDS.has(c))) continue;

    const status = getTag(block, 'Status');
    const productId = getTag(block, 'Product_ID');
    const mainId = getTag(block, 'MainProduct_ID') || productId;
    if (!mainId) continue;

    const qty = status === 'ON' ? parseQty(getTag(block, 'Qty')) : 0;
    const recPrice = parseFloat(getTag(block, 'Recommended_price')) || 0;
    const basePrice = parseFloat(getTag(block, 'price')) || 0;
    const priceEur = recPrice > 0 ? Math.round(recPrice) : basePrice > 0 ? Math.round(basePrice * 1.45) : 0;

    const frameSize = getTag(block, 'Frame_Size');
    const variant = {
      productId,
      mainId,
      sku: getTag(block, 'sku'),
      name: getTag(block, 'Name'),
      name2: getTag(block, 'Name2'),
      brand: getTag(block, 'Brand'),
      status,
      qty,
      priceEur,
      frameSize,
      year: getTag(block, 'Year'),
      riderType: getTag(block, 'Type'),
      frameMaterial: getTag(block, 'Frame_Material'),
      frontShock: getTag(block, 'Front_Shock'),
      discBrake: getTag(block, 'Disc_Brake'),
      weightNet: parseFloat(getTag(block, 'Weight_Net')) || 0,
      images: [...block.matchAll(/<Image>(.*?)<\/Image>/g)].map((m) => decodeXml(m[1]).trim()),
      catIds,
    };

    let group = bikeGroups.get(mainId);
    if (!group) {
      group = {
        mainId,
        primary: variant,
        variants: [],
        totalQty: 0,
        priceEur,
        inStockSizes: [],
      };
      bikeGroups.set(mainId, group);
    }

    group.variants.push(variant);
    group.totalQty += qty;

    if (priceEur > 0 && group.priceEur <= 0) {
      group.priceEur = priceEur;
    }
    if (productId === mainId) {
      group.primary = variant;
      if (priceEur > 0) group.priceEur = priceEur;
    }
    if (qty > 0 && frameSize && !group.inStockSizes.includes(frameSize)) {
      group.inStockSizes.push(frameSize);
    }
  }

  const existingMap = loadExistingCatalog();
  const nextCatalog = [];
  let updatedExisting = 0;
  let removedOutOfStock = 0;
  let addedNew = 0;

  // 1. Update all existing bikes in their original order
  for (const [mainId, prevTuple] of existingMap) {
    const group = bikeGroups.get(mainId);
    if (!group) {
      removedOutOfStock++;
      continue;
    }

    if (group.totalQty <= 0) {
      removedOutOfStock++;
      continue;
    }

    const nextTuple = [...prevTuple];
    const nextPrice = group.priceEur > 0 ? group.priceEur : prevTuple[4];
    const nextStock = group.totalQty;
    const nextAvail = nextStock >= 3 ? 1 : 0;
    const nextSizes = group.inStockSizes.length > 0 ? group.inStockSizes : prevTuple[12];

    if (
      nextTuple[4] !== nextPrice ||
      nextTuple[13] !== nextStock ||
      nextTuple[14] !== nextAvail ||
      JSON.stringify(nextTuple[12]) !== JSON.stringify(nextSizes)
    ) {
      updatedExisting++;
    }

    nextTuple[4] = nextPrice;
    nextTuple[12] = nextSizes;
    nextTuple[13] = nextStock;
    nextTuple[14] = nextAvail;

    nextCatalog.push(nextTuple);
  }

  // 2. Add newly available in-stock bikes from XML
  for (const [mainId, group] of bikeGroups) {
    if (existingMap.has(mainId)) continue;
    if (group.totalQty <= 0 || group.priceEur <= 0) continue;

    const hasImg = await downloadBikeImage(mainId, group.primary.images[0]);
    if (!hasImg) continue;

    nextCatalog.push(buildNewBikeTuple(group, true));
    addedNew++;
  }

  const changedFiles = writeCatalogFiles(nextCatalog);

  console.log(
    JSON.stringify(
      {
        xmlUpdateDate: updateDate,
        totalCatalogBikes: nextCatalog.length,
        updatedExisting,
        removedOutOfStock,
        addedNew,
        changedCatalogFiles: changedFiles,
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error('Catalog sync failed:', err);
  process.exit(1);
});
