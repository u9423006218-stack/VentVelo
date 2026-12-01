// Shared B.A.P. ("fix") catalog parser & enricher for VentVelo
// Used both for initial import from bap_2.txt and nightly 24h sync updates.

const VAT_MULTIPLIER = 1.21;

export function calcRetailEurWithVat(retPriceNoVat) {
  const num = Number(retPriceNoVat);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.round(num * VAT_MULTIPLIER);
}

export function parseAvailCount(availStr) {
  const s = String(availStr ?? '').trim();
  if (!s || s === '0') return 0;
  if (s.endsWith('+')) {
    const n = parseInt(s.slice(0, -1), 10);
    return Number.isFinite(n) ? n + 1 : 6; // e.g. "5+" -> 6
  }
  const n = parseFloat(s);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.max(1, Math.round(n));
}

export function isBicycleOrScooterRow(code, rawName = '') {
  if (!code || !code.startsWith('01-')) return false;
  if (code === '01-BBIP-PARTS' || code === '01-XLB08I55KW') return false;
  if (/remontkomplekt|^rāmis\b|^#|\b#remont/i.test(rawName.trim())) return false;
  return true;
}

export function detectBrand(supplierId, code, rawName) {
  if (supplierId === '9803' || /\bdrag\b/i.test(rawName)) return 'DRAG';
  if (supplierId === '9806' || /^01-B[A-Z]{3}/.test(code)) return 'Cicli Adriatica';
  if (supplierId === '9805' || /b-bip/i.test(rawName)) return 'Bellelli';
  if (supplierId === '9802' || /sempre/i.test(rawName)) return 'Bianchi';
  if (supplierId === '9852' || /abeni/i.test(rawName)) return 'Abeni';
  return 'DRAG';
}

export function detectYear(rawName) {
  if (/^N26-/i.test(rawName)) return '2026';
  if (/^N25-/i.test(rawName)) return '2025';
  if (/^N24-/i.test(rawName)) return '2024';
  return '2025';
}

export function cleanDisplayName(rawName, brand) {
  let s = rawName
    .replace(/^(?:N\d{2}-)+/i, '')
    .replace(/^Velosiēds\b/i, 'Velosipēds')
    .replace(/^Velosipeds\b/i, 'Velosipēds')
    .replace(/^Velo\.\s*/i, 'Velosipēds ')
    .replace(/^Velo\s+/i, 'Velosipēds ')
    .replace(/\bSt(?:re|er)r?ato\b/gi, 'Sterrato')
    .replace(/\bBudger\b/gi, 'Badger')
    .replace(/\bGrandCanyonLady\b/gi, 'Grand Canyon Lady')
    .replace(/\bGrandCanyon\b/gi, 'Grand Canyon')
    .replace(/\bNewAge\b/gi, 'New Age')
    .replace(/\bzdeltens\b/gi, 'dzeltens')
    .replace(/\bpelēls\b/gi, 'pelēks')
    .replace(/\bSEMPRE\b/g, 'Sempre Pro')
    .replace(/\s+/g, ' ')
    .trim();

  // Fix truncated color words / formatting at the end of BAO 30-char field
  s = s
    .replace(/\(zaļš\/t\.pel$/i, '(zaļš/tumši pelēks)')
    .replace(/\(dzeltens\/t$/i, '(dzeltens/tumši pelēks)')
    .replace(/\(zaļš\/g\.pel$/i, '(zaļš/gaiši pelēks)')
    .replace(/\(dzeltens\/g$/i, '(dzeltens/gaiši pelēks)')
    .replace(/\bpe\/za$/i, 'pelēks/zaļš')
    .replace(/\bpe\/z$/i, 'pelēks/zaļš')
    .replace(/\bsarkans\/meln$/i, 'sarkans/melns')
    .replace(/\bsarkans\/zi$/i, 'sarkans/zils')
    .replace(/\bzaļ\/o$/i, 'zaļš/oranžs')
    .replace(/\bzils\/$/i, 'zils')
    .replace(/\bsarka$/i, 'sarkans')
    .replace(/\b1-atr z$/i, '1-ātr. zils')
    .replace(/\b46cm\.\s*me$/i, '46cm melns')
    .replace(/\b(\d+)cm\./gi, '$1 cm')
    .replace(/\bt\.pel$/i, 'tumši pelēks')
    .replace(/\bg\.pel$/i, 'gaiši pelēks')
    .replace(/\bmel$/i, 'melns')
    .replace(/\bme$/i, 'melns')
    .replace(/\boran$/i, 'oranžs')
    .replace(/\bzaļ$/i, 'zaļš')
    .replace(/\bsark$/i, 'sarkans')
    .replace(/\bpel\.?$/i, 'pelēks')
    .replace(/\b11SP C$/i, '11SP Carbon')
    .replace(/\bORA$/i, 'oranžs')
    .replace(/\s+R$/i, '');

  s = s.replace(/\s+/g, ' ').trim();

  const brandLower = brand.toLowerCase();
  if (!s.toLowerCase().includes(brandLower)) {
    if (/^Velosipēds\s+/i.test(s)) {
      s = s.replace(/^Velosipēds\s+/i, `Velosipēds ${brand} `);
    } else if (/^Skrejritenis\s+/i.test(s)) {
      s = s.replace(/^Skrejritenis\s+/i, `Skrejritenis ${brand} `);
    } else {
      s = `${brand} ${s}`;
    }
  }
  return s;
}

export function detectCategory(rawName) {
  const n = rawName.toLowerCase();
  if (/new\s*age|newage|e-retro|e-sense|elektr/i.test(n)) return 'E-Velosipēdi';
  if (/st(?:re|er)r?ato|gravel/i.test(n)) return 'GRAVEL VELOSIPĒDI';
  if (/storm|sempre|ultegra/i.test(n)) return 'ŠOSEJAS VELOSIPĒDI';
  if (/\bbmx\b|decade/i.test(n)) return 'BMX VELOSIPĒDI';
  if (/fold|saliek/i.test(n)) return 'SALIEKAMIE VELOSIPĒDI';
  if (/fatbike/i.test(n)) return 'FATBIKE VELOSIPĒDI';
  if (
    /b-bip|kick|rush\s*1[2468]|alpha\s*1[2468]|\bcub\b|badger\s*lite\s*(?:16|20|24)|budger\s*lite\s*16|hardy\s*jr|bimba|ctb\s*24|rock\s*24/i.test(
      n
    )
  ) {
    return 'BĒRNU VELOSIPĒDI';
  }
  if (/grand\s*canyon|grandcanyon|glide/i.test(n)) return 'HIBRĪDA UN TŪRISMA VELOSIPĒDI';
  if (/caprice|hacker\s*lady|cruiser|panda|panarea|sity|weekend|abeni/i.test(n)) {
    return 'PILSĒTAS VELOSIPĒDI';
  }
  return 'KALNU VELOSIPĒDI (MTB)';
}

function detectColor(name) {
  const n = name.toLowerCase();
  const map = [
    [/black-cream/, 'Melns / Krēmkrāsas'],
    [/sarkans\/melns/, 'Sarkans / Melns'],
    [/sarkans\/zils/, 'Sarkans / Zils'],
    [/zils\/zaļš/, 'Zils / Zaļš'],
    [/zils\/rozā/, 'Zils / Rozā'],
    [/melns\/zils/, 'Melns / Zils'],
    [/melns\/oran/, 'Melns / Oranžs'],
    [/zaļš\/neon/, 'Zaļš / Neona'],
    [/pelēks\/zaļš|pe\/za|pe\/z/, 'Pelēks / Zaļš'],
    [/aqua\s*zaļš/, 'Aqua zaļš'],
    [/tumši\s*pelēks/, 'Tumši pelēks'],
    [/gaiši\s*pelēks/, 'Gaiši pelēks'],
    [/dzeltens/, 'Dzeltens'],
    [/brūns/, 'Brūns'],
    [/violet/, 'Violets'],
    [/bēš/, 'Bēšs'],
    [/cream|krēm/, 'Krēmkrāsas'],
    [/pink|roz/, 'Rozā'],
    [/orange|oran/, 'Oranžs'],
    [/zaļ|green/, 'Zaļš'],
    [/zils|blue/, 'Zils'],
    [/sark|red/, 'Sarkans'],
    [/pelēk|gray|grey/, 'Pelēks'],
    [/meln|black/, 'Melns'],
  ];
  for (const [re, label] of map) {
    if (re.test(n)) return label;
  }
  return 'Standarta';
}

function detectRiderType(rawName, category) {
  if (category === 'BĒRNU VELOSIPĒDI') return 'Unisex';
  if (/lady|grace|caprice|cruiser|panda|panarea|sity|weekend|bimba/i.test(rawName)) {
    return 'Sieviešu';
  }
  if (/hardy|trigger|zx|storm|sterrato|streato|sterato|wing\s*rs|rc-k|sempre|c1/i.test(rawName)) {
    return 'Vīriešu';
  }
  return 'Unisex';
}

function detectSizes(rawName, wheelSizeCategory) {
  const n = rawName;
  const matched = [];
  // Use ASCII/space-delimited boundary so Unicode Latvian letters (like "bēšs") don't split before "s"
  const sizeMatch = n.match(/(?:^|[\s\-(])(XS|XL|S|M|L)(?=$|[\s\-),.])/) || n.match(/(?:^|[\s\-(])(xs|xl|s|m|l)(?=$|[\s\-),.])/) ;
  const cmMatch = n.match(/(?:^|[\s\-(])(4[5-9]|5[0-9])\s*cm/i);
  const inchFrameMatch = n.match(/(?:^|[\s\-(])(13\.5|14[,.]5|15|17|18[,.]5|19|20|21\.5|21)(?=$|[\s\-),"])/);

  // Explicit kids wheel sizes take priority when wheelSizeCategory is '12" / 16"' or '20"'
  if (/b-bip|kick/i.test(n)) return ['One Size (2–5 gadi)'];
  if (wheelSizeCategory === '12" / 16"') {
    if (/(?:^|\s)18(?=$|\s|")/.test(n)) return ['18"'];
    if (/(?:^|\s)16(?=$|\s|")/.test(n)) return ['16"'];
    if (/(?:^|\s)14(?=$|\s|")/.test(n)) return ['14"'];
    return ['12"'];
  }

  if (sizeMatch && cmMatch) {
    matched.push(`${sizeMatch[1].toUpperCase()} (${cmMatch[1]} cm)`);
  } else if (sizeMatch && inchFrameMatch) {
    matched.push(`${inchFrameMatch[1].replace(',', '.')}" / ${sizeMatch[1].toUpperCase()}`);
  } else if (sizeMatch) {
    matched.push(sizeMatch[1].toUpperCase());
  } else if (cmMatch) {
    matched.push(`${cmMatch[1]} cm`);
  } else if (inchFrameMatch) {
    matched.push(`${inchFrameMatch[1].replace(',', '.')}"`);
  }

  if (matched.length > 0) return matched;
  if (wheelSizeCategory === '20"') return ['20"'];
  if (wheelSizeCategory === '24"') return ['24"'];
  if (wheelSizeCategory === '26"') return ['26"'];
  return ['M / L (Universāls)'];
}

function detectWheelInfo(rawName, category) {
  const n = rawName.toLowerCase();
  if (/b-bip|kick/.test(n)) return { wheelSize: '12" EVA / Pneimatiskie rati', wheelSizeCategory: '12" / 16"' };
  // Check larger wheel diameters first so frame sizes like "29 ... 20" or "26 ... 14,5" don't override wheel size
  if (/(?:^|\s)29(?=$|\s|zx)/.test(n) || /hardy(?!\s*jr)|trigger|rc-k|wing\s*rs|29zx|zx\s*2\.5|zx2/.test(n)) {
    return { wheelSize: '29"', wheelSizeCategory: '29"' };
  }
  if (/27[,.]5/.test(n)) return { wheelSize: '27.5"', wheelSizeCategory: '27.5"' };
  if (
    /(?:^|\s)28(?=$|\s)/.test(n) ||
    /sterrato|streato|sterato|storm|grand\s*canyon|grandcanyon|glide|caprice|panarea|sity|e-retro|newage|sempre/.test(
      n
    ) ||
    category === 'GRAVEL VELOSIPĒDI' ||
    category === 'ŠOSEJAS VELOSIPĒDI' ||
    category === 'HIBRĪDA UN TŪRISMA VELOSIPĒDI'
  ) {
    return { wheelSize: '28" / 700c', wheelSizeCategory: '28" / 700c' };
  }
  if (/(?:^|\s)26(?=$|\s)/.test(n) || /cruiser|panda\s*26|weekend|hacker\s*lady|\bc1\b|abeni/.test(n)) {
    return { wheelSize: '26"', wheelSizeCategory: '26"' };
  }
  if (/(?:^|\s)24(?=$|\s)/.test(n) || /hardy\s*jr\s*24|badger\s*lite\s*24|ctb\s*24|rock\s*24/.test(n)) {
    return { wheelSize: '24"', wheelSizeCategory: '24"' };
  }
  if (/(?:^|\s)20(?=$|\s)/.test(n) || /decade\s*bmx|\bcub\b|bimba\s*20/.test(n)) {
    return { wheelSize: '20"', wheelSizeCategory: '20"' };
  }
  if (/(?:^|\s)18(?=$|\s)/.test(n)) return { wheelSize: '18"', wheelSizeCategory: '12" / 16"' };
  if (/(?:^|\s)16(?=$|\s)/.test(n)) return { wheelSize: '16"', wheelSizeCategory: '12" / 16"' };
  if (/(?:^|\s)14(?=$|\s)/.test(n)) return { wheelSize: '14"', wheelSizeCategory: '12" / 16"' };
  if (/(?:^|\s)12(?=$|\s)/.test(n)) return { wheelSize: '12"', wheelSizeCategory: '12" / 16"' };
  return { wheelSize: '26"', wheelSizeCategory: '26"' };
}

function getModelSpecs(rawName, brand, category, wheelInfo) {
  const n = rawName.toLowerCase();

  // DRAG Gravel
  if (/st(?:re|er)r?ato\s*7\.0/i.test(n)) {
    return {
      frameMaterial: 'DRAG Sterrato Alloy 6061 Triple-Butted · Karbona dakša',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'Hidrauliskās disku',
      groupset: 'Shimano GRX RX400 2x10 (20 ātr.)',
      brakes: 'Shimano GRX BR-RX400 hidrauliskās disku',
      gears: 20,
      descriptionText: 'DRAG Sterrato 7.0 — augstas klases alumīnija gravel velosipēds ar karbona dakšu, Shimano GRX 2x10 transmisiju un hidrauliskajām disku bremzēm gariem grants un asfalta braucieniem.',
    };
  }
  if (/st(?:re|er)r?ato\s*5\.0/i.test(n)) {
    return {
      frameMaterial: 'DRAG Sterrato Alloy 6061 Triple-Butted · Karbona dakša',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'Mehāniskās disku',
      groupset: 'Shimano Sora R3000 2x9 (18 ātr.)',
      brakes: 'Shimano BR-RS305 mehāniskās disku',
      gears: 18,
      descriptionText: 'DRAG Sterrato 5.0 — universāls gravel velosipēds ar karbona dakšu, Shimano Sora 18 ātrumu sistēmu un plašu riepu klīrensu grants ceļiem un ikdienai.',
    };
  }
  if (/st(?:re|er)r?ato\s*3\.0/i.test(n)) {
    return {
      frameMaterial: 'DRAG Sterrato Alloy 6061 Triple-Butted',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'Mehāniskās disku',
      groupset: 'Shimano Claris R2000 2x8 (16 ātr.)',
      brakes: 'Tektro MD-C550 mehāniskās disku',
      gears: 16,
      descriptionText: 'DRAG Sterrato 3.0 — uzticams grants (gravel) un piedzīvojumu velosipēds ar vieglu 6061 alumīnija rāmi, Shimano Claris 2x8 pārnesumiem un disku bremzēm.',
    };
  }

  // DRAG Road Storm 7.0
  if (/storm\s*7[,.]0/i.test(n)) {
    return {
      frameMaterial: 'DRAG Storm Alloy / Karbona dakša',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'Hidrauliskās disku',
      groupset: 'Shimano 105 / GRX 2x10 (20 ātr.)',
      brakes: 'Shimano hidrauliskās disku',
      gears: 20,
      descriptionText: 'DRAG Storm 7.0 — dinamisks šosejas un all-road velosipēds ar vieglu alumīnija rāmi un hidrauliskajām disku bremzēm ātriem asfalta treniņiem.',
    };
  }

  // Bianchi Sempre Pro Ultegra
  if (/sempre/i.test(n)) {
    return {
      frameMaterial: 'Bianchi Sempre Pro Carbon Monocoque',
      frameMaterialShort: 'Oglekļa šķiedra (Carbon)',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'Šosejas / BMX bremzes',
      groupset: 'Shimano Ultegra 2x11 (22 ātr.)',
      brakes: 'Shimano Ultegra / Reparto Corse šosejas',
      gears: 22,
      descriptionText: 'Bianchi Sempre Pro Ultegra — sacīkšu līmeņa karbona šosejas velosipēds no leģendārā itāļu ražotāja Bianchi ar Shimano Ultegra 11-speed grupu.',
    };
  }

  // DRAG Trigger MTB
  if (/trigger\s*7[,.]1/i.test(n)) {
    return {
      frameMaterial: 'DRAG Trigger Alloy 6061 Hydroformed',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: 'Hidrauliskās disku',
      groupset: 'Shimano Deore 1x11 / 2x11 (11 ātr.)',
      brakes: 'Shimano MT200 hidrauliskās disku',
      gears: 11,
      descriptionText: 'DRAG Trigger 7.1 — sportisks 29" MTB kalnu velosipēds ar gaisa/hidraulisko amortizāciju un Shimano Deore transmisiju meža takām un sacensībām.',
    };
  }
  if (/trigger\s*[35][,.]1/i.test(n)) {
    return {
      frameMaterial: 'DRAG Trigger Alloy 6061 Hydroformed',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: 'Hidrauliskās disku',
      groupset: 'Shimano Alivio / Altus 2x9 (18 ātr.)',
      brakes: 'Shimano BR-MT200 hidrauliskās disku',
      gears: 18,
      descriptionText: 'DRAG Trigger — moderns 29" MTB kalnu velosipēds ar amortizācijas dakšu un Shimano hidrauliskajām disku bremzēm.',
    };
  }

  // DRAG Hardy MTB
  if (/hardy.*9\.0/i.test(n)) {
    return {
      frameMaterial: 'DRAG Hardy Alloy 6061 Double Butted',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: 'Hidrauliskās disku',
      groupset: 'Shimano Deore / Alivio 2x9 (18 ātr.)',
      brakes: 'Shimano BR-MT200 hidrauliskās disku',
      gears: 18,
      descriptionText: 'DRAG Hardy 9.0 — izturīgs 29" kalnu velosipēds ar dubulto butēto alumīnija rāmi, slēdzamu dakšu un Shimano hidrauliskajām disku bremzēm.',
    };
  }
  if (/hardy.*7\.0/i.test(n)) {
    return {
      frameMaterial: 'DRAG Hardy Alloy 6061 Double Butted',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: 'Hidrauliskās disku',
      groupset: 'Shimano Altus / Alivio 3x9 (27 ātr.)',
      brakes: 'Shimano BR-MT200 hidrauliskās disku',
      gears: 27,
      descriptionText: 'DRAG Hardy 7.0 — populārais DRAG 29" kalnu velosipēds ar Suntour amortizācijas dakšu, 27 ātrumiem un Shimano hidrauliskajām disku bremzēm.',
    };
  }
  if (/hardy.*5\.0/i.test(n)) {
    return {
      frameMaterial: 'DRAG Hardy Alloy 6061 Hydroformed',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: 'Hidrauliskās disku',
      groupset: 'Shimano Tourney / Altus 3x8 (24 ātr.)',
      brakes: 'Shimano / Tektro hidrauliskās disku',
      gears: 24,
      descriptionText: 'DRAG Hardy 5.0 — universāls 29" kalnu velosipēds ikdienas braukšanai pa meža takām un grants ceļiem.',
    };
  }
  if (/hardy.*3\.0/i.test(n)) {
    return {
      frameMaterial: 'DRAG Hardy Alloy 6061 Hydroformed',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: 'Mehāniskās disku',
      groupset: 'Shimano Tourney 3x7 (21 ātr.)',
      brakes: 'Mehāniskās disku bremzes 160mm',
      gears: 21,
      descriptionText: 'DRAG Hardy 3.0 — viegls alumīnija 29" kalnu velosipēds ar amortizācijas dakšu un 21 ātruma Shimano pārnesumiem.',
    };
  }

  // DRAG Grace (Women's MTB)
  if (/grace\s*7[,.]0/i.test(n)) {
    return {
      frameMaterial: 'DRAG Grace Lady Alloy 6061 Hydroformed',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: 'Hidrauliskās disku',
      groupset: 'Shimano Alivio / Altus 3x9 (27 ātr.)',
      brakes: 'Shimano BR-MT200 hidrauliskās disku',
      gears: 27,
      descriptionText: 'DRAG Grace 7.0 — sieviešu ģeometrijas kalnu velosipēds ar 27.5" ratiem, ērtu sēdpozīciju un Shimano hidrauliskajām disku bremzēm.',
    };
  }
  if (/grace\s*5[,.]0/i.test(n)) {
    return {
      frameMaterial: 'DRAG Grace Lady Alloy 6061 Hydroformed',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: 'Hidrauliskās disku',
      groupset: 'Shimano Altus 3x8 (24 ātr.)',
      brakes: 'Shimano hidrauliskās disku',
      gears: 24,
      descriptionText: 'DRAG Grace 5.0 — komfortabls sieviešu MTB velosipēds ar pielāgotu rāmja ģeometriju un hidrauliskajām disku bremzēm.',
    };
  }
  if (/grace\s*[13][,.]0/i.test(n)) {
    return {
      frameMaterial: 'DRAG Grace Lady Alloy 6061',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: /3[,.]0/.test(n) ? 'Mehāniskās disku' : 'V-veida un kājas bremze',
      groupset: 'Shimano Tourney 3x7 (21 ātr.)',
      brakes: /3[,.]0/.test(n) ? 'Mehāniskās disku bremzes' : 'Alumīnija V-brake',
      gears: 21,
      descriptionText: 'DRAG Grace — viegls sieviešu kalnu un brīvā laika velosipēds ar zemu rāmja pārkāpšanu un Shimano 21 ātruma sistēmu.',
    };
  }

  // DRAG C1 (Dirt Jump / Freeride)
  if (/\bc1\b/i.test(n)) {
    return {
      frameMaterial: 'DRAG C1 Alloy 6061 Dirt/Street pastiprināts',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: /pump/i.test(n) ? 'Hidrauliskās disku' : 'Mehāniskās disku',
      groupset: /pump/i.test(n) ? '1 ātrums (Single Speed Dirt)' : 'Shimano 8 ātrumi',
      brakes: /pump/i.test(n) ? 'Hidrauliskās disku bremzes' : 'Mehāniskās disku bremzes',
      gears: /pump/i.test(n) ? 1 : 8,
      descriptionText: 'DRAG C1 — leģendārais pump-track, dirt jump un ielas triku velosipēds ar īpaši izturīgu alumīnija rāmi.',
    };
  }

  // DRAG ZX / Hacker / Grand Canyon / Glide / Caprice
  if (/grand\s*canyon|grandcanyon/i.test(n)) {
    const isTeOr7 = /\bte\b|7\.0/i.test(n);
    return {
      frameMaterial: 'DRAG Grand Canyon Alloy 6061 Hydroformed',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: isTeOr7 ? 'Hidrauliskās disku' : 'V-veida un kājas bremze',
      groupset: isTeOr7 ? 'Shimano Altus / Alivio 3x9 (27 ātr.)' : 'Shimano Tourney 3x7 (21 ātr.)',
      brakes: isTeOr7 ? 'Shimano / Tektro hidrauliskās disku' : 'Alhonga alumīnija V-brake',
      gears: isTeOr7 ? 27 : 21,
      descriptionText: 'DRAG Grand Canyon — ātrs un ērts 28" hibrīda un tūrisma velosipēds pilsētas ielām, veloceliņiem un grants ceļiem.',
    };
  }
  if (/glide/i.test(n)) {
    return {
      frameMaterial: 'DRAG Glide Alloy 6061',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: 'V-veida un kājas bremze',
      groupset: 'Shimano Tourney 3x7 (21 ātr.)',
      brakes: 'Alumīnija V-brake',
      gears: 21,
      descriptionText: 'DRAG Glide Lady — ērts sieviešu tūrisma un pilsētas hibrīda velosipēds ar 28" ratiem.',
    };
  }
  if (/caprice/i.test(n)) {
    return {
      frameMaterial: 'DRAG Caprice Alumīnijs',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'V-veida un kājas bremze',
      groupset: 'Shimano Nexus 3 ātrumi rumbā (I-3)',
      brakes: 'V-brake + kājas bremze',
      gears: 3,
      descriptionText: 'DRAG Caprice 28" — elegants pilsētas velosipēds ar Shimano Nexus 3 iekšējiem ātrumiem rumbā un zemu rāmi.',
    };
  }
  if (/hacker\s*lady/i.test(n)) {
    return {
      frameMaterial: 'Tērauds Hi-Ten',
      frameMaterialShort: 'Tērauds (Hi-Ten / Cr-Mo)',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'V-veida un kājas bremze',
      groupset: 'Shimano Tourney 3x6 (18 ātr.)',
      brakes: 'Alumīnija V-brake',
      gears: 18,
      descriptionText: 'DRAG Hacker Lady 26" — vienkāršs un izturīgs ikdienas velosipēds par draudzīgu cenu.',
    };
  }
  if (/29\s*zx|zx1|zx2|zx\s*2\.5/i.test(n)) {
    return {
      frameMaterial: 'DRAG ZX Alloy 6061',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: /zx\s*2\.5|zx2/i.test(n) ? 'Mehāniskās disku' : 'V-veida un kājas bremze',
      groupset: 'Shimano Tourney 3x7 (21 ātr.)',
      brakes: /zx\s*2\.5|zx2/i.test(n) ? 'Mehāniskās disku bremzes' : 'Alumīnija V-brake',
      gears: 21,
      descriptionText: 'DRAG ZX — pārbaudīts ikdienas un meža taku kalnu velosipēds ar vieglu alumīnija rāmi un 21 ātruma Shimano sistēmu.',
    };
  }

  // DRAG Decade BMX
  if (/decade\s*bmx/i.test(n)) {
    return {
      frameMaterial: 'Tērauds Hi-Ten / Cr-Mo BMX',
      frameMaterialShort: 'Tērauds (Hi-Ten / Cr-Mo)',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'Šosejas / BMX bremzes',
      groupset: '1 ātrums (Single Speed BMX)',
      brakes: 'U-brake BMX',
      gears: 1,
      descriptionText: 'DRAG Decade BMX — izturīgs 20" triku un skeitparka BMX velosipēds.',
    };
  }

  // DRAG Kids / Badger / Hardy Jr / Rush / Alpha / Cub / Kick / B-BIP
  if (/b-bip|kick/i.test(n)) {
    return {
      frameMaterial: brand === 'DRAG' ? 'Viegls alumīnijs / Tērauds' : 'Triecienizturīgs polimērs / kompozīts',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'V-veida un kājas bremze',
      groupset: '1 ātrums (Balansa / Līdzsvara)',
      brakes: 'Kāju bremzēšana (balansa)',
      gears: 1,
      descriptionText: `${brand} līdzsvara velosipēds mazākajiem braucējiem (2–5 gadi) — palīdz viegli un droši apgūt līdzsvaru pirms pirmā pedāļu velosipēda.`,
    };
  }
  if (/badger\s*lite|budger\s*lite/i.test(n)) {
    const isDisc = /disc/i.test(n);
    const is16 = /16\b/.test(n);
    return {
      frameMaterial: 'DRAG Badger SL Ultra-Light Alloy 6061',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: isDisc ? 'Hidrauliskās disku' : 'V-veida un kājas bremze',
      groupset: is16 ? '1 ātrums (Single Speed KidFit)' : 'Shimano Tourney / Altus 1x7 (7 ātr.)',
      brakes: isDisc ? 'Hidrauliskās disku bremzes (bērnu rokturi)' : 'KidFit alumīnija V-brake',
      gears: is16 ? 1 : 7,
      descriptionText: 'DRAG Badger Lite — īpaši viegls bērnu un jauniešu velosipēds ar DRAG KidFit ergonomiku, kas pielāgota bērnu roku izmēram un svaram.',
    };
  }
  if (/hardy\s*jr|cub/i.test(n)) {
    return {
      frameMaterial: 'DRAG KidFit Alloy 6061',
      frameMaterialShort: 'Alumīnijs',
      suspension: /hardy\s*jr/i.test(n) ? 'Priekšējais amortizators (Hardtail)' : 'Cietā dakša (Rigid)',
      brakeType: 'V-veida un kājas bremze',
      groupset: 'Shimano Tourney 1x6 / 3x6 (6–18 ātr.)',
      brakes: 'Alumīnija V-brake',
      gears: /cub/i.test(n) ? 6 : 18,
      descriptionText: 'Viegls un drošs DRAG bērnu un pusaudžu velosipēds ar pielāgotu rāmja ģeometriju un Shimano pārnesumiem.',
    };
  }
  if (/rush|alpha/i.test(n)) {
    return {
      frameMaterial: 'Tērauds Hi-Ten ar pazeminātu rāmi',
      frameMaterialShort: 'Tērauds (Hi-Ten / Cr-Mo)',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'V-veida un kājas bremze',
      groupset: '1 ātrums (Single Speed)',
      brakes: 'Priekšējā V-brake + aizmugurējā kājas bremze',
      gears: 1,
      descriptionText: 'DRAG bērnu velosipēds ar ķēdes sargu, ērtiem bremžu rokturiem un izturīgu rāmi drošai braukšanai.',
    };
  }

  // Cicli Adriatica E-Bikes
  if (/new\s*age|newage/i.test(n)) {
    return {
      frameMaterial: 'Cicli Adriatica Alloy 6061 E-City',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: 'Hidrauliskās disku',
      groupset: 'Bafang / Shimano 7–8 ātrumi · Litija baterija',
      brakes: 'Hidrauliskās disku bremzes',
      gears: 8,
      descriptionText: 'Cicli Adriatica New Age Lady — elegants Itālijā ražots elektrovelosipēds pilsētai un tūrismam ar ērtu zemu rāmi, dubļusargiem un bagāžnieku.',
    };
  }
  if (/e-retro/i.test(n)) {
    return {
      frameMaterial: 'Cicli Adriatica Alloy 6061 Vintage E-City',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'V-veida un kājas bremze',
      groupset: 'Elektropiedziņa + Shimano Tourney 7 ātr.',
      brakes: 'Alumīnija V-brake',
      gears: 7,
      descriptionText: 'Cicli Adriatica E-Retrò 28" Lady — klasiskā itāļu dizaina elektriskais pilsētas velosipēds ar pilnu aprīkojumu.',
    };
  }

  // Cicli Adriatica MTB
  if (/wing\s*rs|rc-k/i.test(n)) {
    return {
      frameMaterial: 'Cicli Adriatica Alloy 6061 Hydroformed',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: /wing\s*rs/i.test(n) ? 'Hidrauliskās disku' : 'Mehāniskās disku',
      groupset: /wing\s*rs/i.test(n) ? 'Shimano Altus / Acera 3x8 (24 ātr.)' : 'Shimano Tourney 3x7 (21 ātr.)',
      brakes: /wing\s*rs/i.test(n) ? 'Shimano hidrauliskās disku' : 'Mehāniskās disku bremzes',
      gears: /wing\s*rs/i.test(n) ? 24 : 21,
      descriptionText: 'Cicli Adriatica 29" kalnu velosipēds ar Itālijā komplektētu alumīnija rāmi, amortizācijas dakšu un disku bremzēm.',
    };
  }
  if (/rock\s*24/i.test(n)) {
    return {
      frameMaterial: 'Cicli Adriatica Alloy / Steel MTB 24"',
      frameMaterialShort: 'Alumīnijs',
      suspension: 'Priekšējais amortizators (Hardtail)',
      brakeType: 'V-veida un kājas bremze',
      groupset: 'Shimano Tourney 3x6 (18 ātr.)',
      brakes: 'Alumīnija V-brake',
      gears: 18,
      descriptionText: 'Cicli Adriatica Rock 24" — pusaudžu MTB velosipēds ar 18 Shimano ātrumiem un priekšējo amortizatoru.',
    };
  }

  // Cicli Adriatica City / Kids
  if (/cruiser|panda|panarea|sity|weekend|ctb\s*24|bimba/i.test(n)) {
    const is6 = /6\s*ātr|panda|cruiser|panarea|weekend/i.test(n);
    const isAlu = /panarea|sity|weekend/i.test(n);
    return {
      frameMaterial: isAlu ? 'Cicli Adriatica Alumīnijs' : 'Cicli Adriatica Hi-Ten Tērauds',
      frameMaterialShort: isAlu ? 'Alumīnijs' : 'Tērauds (Hi-Ten / Cr-Mo)',
      suspension: 'Cietā dakša (Rigid)',
      brakeType: 'V-veida un kājas bremze',
      groupset: /sity\s*3/i.test(n)
        ? 'Shimano Nexus 3 ātrumi rumbā'
        : is6
        ? 'Shimano Tourney 6 ātrumi'
        : '1 ātrums (Single Speed)',
      brakes: 'Alumīnija V-brake',
      gears: /sity\s*3/i.test(n) ? 3 : is6 ? 6 : 1,
      descriptionText: 'Itālijā ražots Cicli Adriatica pilsētas vai bērnu velosipēds ar klasisku dizainu, ērtu sēdpozīciju un dubļusargiem.',
    };
  }

  // Abeni
  return {
    frameMaterial: 'Tērauds Hi-Ten',
    frameMaterialShort: 'Tērauds (Hi-Ten / Cr-Mo)',
    suspension: 'Cietā dakša (Rigid)',
    brakeType: 'V-veida un kājas bremze',
    groupset: '1 ātrums (Single Speed)',
    brakes: 'Kājas bremze + priekšējā V-brake',
    gears: 1,
    descriptionText: `${brand} klasiskais 1-ātruma velosipēds vienkāršiem ikdienas pārbraucieniem.`,
  };
}

export function buildBapEntry(fields, existingEntry = null, nowIso = new Date().toISOString()) {
  const [code, rawName, weightStr, groupId, supplierId, retPriceStr, custPriceStr, availRaw, sku] = fields;
  const retPriceNoVat = Math.round(parseFloat(retPriceStr) * 100) / 100;
  const custPriceNoVat = Math.round(parseFloat(custPriceStr) * 100) / 100;
  const priceEur = calcRetailEurWithVat(retPriceNoVat);
  const inStockCount = parseAvailCount(availRaw);
  const brand = existingEntry?.brand || detectBrand(supplierId, code, rawName);
  const category = existingEntry?.category || detectCategory(rawName);
  const name = existingEntry?.name || cleanDisplayName(rawName, brand);
  const wheelInfo = detectWheelInfo(rawName, category);
  const modelSpecs = getModelSpecs(rawName, brand, category, wheelInfo);
  const parsedWeight = parseFloat(weightStr);
  const weightKg = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : existingEntry?.specs?.weightKg || 13.5;
  const color = existingEntry?.specs?.color || detectColor(name);
  const sizesAvailable = existingEntry?.sizesAvailable || detectSizes(rawName, wheelInfo.wheelSizeCategory);
  const riderType = existingEntry?.riderType || detectRiderType(rawName, category);
  const year = existingEntry?.year || detectYear(rawName);

  // Preserve custom/downloaded image if present
  const image = existingEntry?.image || `cat:${category}`;

  return {
    baoCode: code,
    sku: (sku || code).trim(),
    rawName,
    name,
    brand,
    category,
    retPriceNoVat,
    custPriceNoVat,
    priceEur,
    inStockCount,
    availRaw: String(availRaw ?? '').trim(),
    availabilityStatus: existingEntry?.availabilityStatus || 'Piegāde 2–3 d.d.',
    image,
    frameMaterial: existingEntry?.frameMaterial || modelSpecs.frameMaterial,
    frameMaterialShort: existingEntry?.frameMaterialShort || modelSpecs.frameMaterialShort,
    suspension: existingEntry?.suspension || modelSpecs.suspension,
    brakeType: existingEntry?.brakeType || modelSpecs.brakeType,
    groupset: existingEntry?.groupset || modelSpecs.groupset,
    brakes: existingEntry?.brakes || modelSpecs.brakes,
    sizesAvailable,
    specs: {
      weightKg,
      wheelSize: existingEntry?.specs?.wheelSize || wheelInfo.wheelSize,
      wheelSizeCategory: existingEntry?.specs?.wheelSizeCategory || wheelInfo.wheelSizeCategory,
      gears: existingEntry?.specs?.gears || modelSpecs.gears,
      color,
    },
    specsList: existingEntry?.specsList || [
      { label: 'BAO kods', value: code },
      { label: 'Ražotāja artikuls', value: (sku || code).trim() },
      { label: 'Rāmis', value: modelSpecs.frameMaterial },
      { label: 'Pārnesumu sistēma', value: modelSpecs.groupset },
      { label: 'Bremzes', value: modelSpecs.brakes },
      { label: 'Ratu izmērs', value: wheelInfo.wheelSize },
      { label: 'Krāsa', value: color },
      { label: 'Svars (iepakojumā)', value: `${weightKg} kg` },
    ],
    year,
    riderType,
    descriptionText: existingEntry?.descriptionText || modelSpecs.descriptionText,
    lastSyncedAt: nowIso,
  };
}

export function parseBap2Text(text) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  const items = [];
  for (const line of lines) {
    const fields = line.split('\t');
    if (fields.length < 8) continue;
    if (!isBicycleOrScooterRow(fields[0], fields[1])) continue;
    items.push(fields);
  }
  return items;
}

export function parseBaoQueryResponseXml(xmlText) {
  const trimmed = String(xmlText || '').trim();
  // Check short error codes documented in query_help.txt
  if (!trimmed.startsWith('<')) {
    const errMap = {
      IF: 'Incorrect format of query XML (IF)',
      NA: 'Not authorized / IP or API key rejected (NA)',
      NE: 'Type of query not enabled (NE)',
      QL: 'Daily query limit reached (QL)',
      '.': 'Missing custno/apikey or malformed XML (.)',
    };
    throw new Error(errMap[trimmed] || `BAO API error response: ${trimmed}`);
  }

  const statusMatch = trimmed.match(/<Status>\s*([^<]+)\s*<\/Status>/i);
  const status = statusMatch ? statusMatch[1].trim() : '';
  if (status.toLowerCase() !== 'ok') {
    throw new Error(`BAO API status is not ok: ${status}`);
  }

  const results = new Map();
  for (const itemMatch of trimmed.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const block = itemMatch[1];
    const code = (block.match(/<code>\s*([^<]+)\s*<\/code>/i) || [])[1]?.trim();
    if (!code) continue;

    if (/<notfound\s*\/>/i.test(block)) {
      results.set(code, { code, notFound: true, retPriceNoVat: null, custPriceNoVat: null, totalAvail: 0, availRaw: '0' });
      continue;
    }

    const retStr = (block.match(/<ret_price>\s*([^<]+)\s*<\/ret_price>/i) || [])[1]?.trim();
    const retPriceNoVat = retStr ? parseFloat(retStr) : null;

    let totalAvail = 0;
    let hasPlus = false;
    let riAvail = null;
    let bestCustPrice = null;

    for (const stockMatch of block.matchAll(/<stock>([\s\S]*?)<\/stock>/gi)) {
      const sb = stockMatch[1];
      const stockId = (sb.match(/<id>\s*([^<]+)\s*<\/id>/i) || [])[1]?.trim().toLowerCase();
      const availStr = (sb.match(/<avail>\s*([^<]+)\s*<\/avail>/i) || [])[1]?.trim() || '0';
      const priceStr = (sb.match(/<price>\s*([^<]+)\s*<\/price>/i) || [])[1]?.trim();

      if (availStr.endsWith('+')) hasPlus = true;
      const cnt = parseAvailCount(availStr);
      totalAvail += cnt;
      if (stockId === 'ri') riAvail = { cnt, raw: availStr };

      if (priceStr) {
        const p = parseFloat(priceStr);
        if (Number.isFinite(p) && (bestCustPrice === null || (cnt > 0 && stockId === 'ri'))) {
          bestCustPrice = p;
        }
      }
    }

    // Prefer Riga main warehouse ('ri') if stocked, otherwise total available across BAO warehouses ('ri', 'fi', 'ee')
    const effectiveAvail = riAvail && riAvail.cnt > 0 ? riAvail.cnt : totalAvail;
    const availRaw = riAvail && riAvail.cnt > 0 ? riAvail.raw : hasPlus ? `${effectiveAvail}+` : String(effectiveAvail);

    results.set(code, {
      code,
      notFound: false,
      retPriceNoVat,
      custPriceNoVat: bestCustPrice,
      totalAvail: effectiveAvail,
      availRaw,
    });
  }

  return results;
}
