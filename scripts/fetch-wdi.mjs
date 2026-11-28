import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const START = 1995;
const END = 2025;
const PEERS = ['LVA', 'LTU', 'FIN', 'SWE', 'EUU'];
const PEER_CODES = [
  'SP.POP.TOTL', 'NY.GDP.PCAP.CD', 'FP.CPI.TOTL.ZG', 'SL.UEM.TOTL.ZS',
  'SP.DYN.LE00.IN', 'SH.XPD.CHEX.GD.ZS', 'SE.XPD.TOTL.GD.ZS',
  'EN.GHG.CO2.PC.CE.AR5', 'SI.POV.GINI', 'IT.NET.USER.ZS',
];
const SPEC = `
NV.AGR.TOTL.ZS|Agriculture|% of GDP|economy|1|none
NY.GDP.MKTP.KD.ZG|Economic growth|% a year|economy|1|up
BX.KLT.DINV.WD.GD.ZS|Foreign direct investment, net inflows|% of GDP|economy|1|none
NY.GDP.PCAP.CD|GDP per person|current US$|economy|0|up
NY.GDP.PCAP.PP.CD|GDP per person, purchasing power|international $|economy|0|up
NE.CON.GOVT.ZS|Government consumption|% of GDP|economy|1|none
NY.GDP.MKTP.CD|Gross domestic product|current US$|economy|0|up
NY.GNP.PCAP.CD|Gross national income per person|current US$|economy|0|up
NV.IND.TOTL.ZS|Industry|% of GDP|economy|1|none
FP.CPI.TOTL.ZG|Inflation, consumer prices|% a year|economy|1|down
NV.SRV.TOTL.ZS|Services|% of GDP|economy|1|none
NE.TRD.GNFS.ZS|Trade in goods and services|% of GDP|economy|1|none
EN.GHG.CO2.PC.CE.AR5|Carbon dioxide emissions|tonnes per person|environment|2|down
EG.USE.ELEC.KH.PC|Electricity use|kWh per person|environment|0|none
AG.LND.FRST.ZS|Forest cover|% of land area|environment|1|up
EG.FEC.RNEW.ZS|Renewable energy use|% of final energy|environment|1|up
GB.XPD.RSDV.GD.ZS|Research and development spending|% of GDP|environment|2|up
SP.POP.SCIE.RD.P6|Researchers|per million people|environment|0|up
SL.AGR.EMPL.ZS|Employment in agriculture|% of employment|labour|1|none
SL.IND.EMPL.ZS|Employment in industry|% of employment|labour|1|none
SL.SRV.EMPL.ZS|Employment in services|% of employment|labour|1|none
SL.EMP.TOTL.SP.ZS|Employment to population ratio|% of people 15 and over|labour|1|up
SL.TLF.TOTL.IN|Labour force|people|labour|0|none
SL.TLF.CACT.ZS|Labour force participation|% of people 15 and over|labour|1|up
SL.UEM.TOTL.ZS|Unemployment|% of the labour force|labour|1|down
SL.UEM.1524.ZS|Unemployment, ages 15 to 24|% of that age group|labour|1|down
SL.EMP.WORK.ZS|Wage and salaried workers|% of employment|labour|1|up
SP.DYN.CBRT.IN|Birth rate|births per 1,000 people|population|2|none
SP.POP.0014.TO.ZS|Children under 15|% of population|population|1|none
SP.DYN.CDRT.IN|Death rate|deaths per 1,000 people|population|2|none
SP.DYN.TFRT.IN|Fertility rate|births per woman|population|2|none
SP.DYN.IMRT.IN|Infant mortality|deaths per 1,000 live births|population|1|down
SP.DYN.LE00.IN|Life expectancy at birth|years|population|1|up
SP.DYN.LE00.MA.IN|Life expectancy, men|years|population|1|up
SP.DYN.LE00.FE.IN|Life expectancy, women|years|population|1|up
SM.POP.NETM|Net migration|people a year|population|0|none
SP.POP.1564.TO.ZS|People aged 15 to 64|% of population|population|1|none
SP.POP.65UP.TO.ZS|People aged 65 and over|% of population|population|1|none
SP.POP.TOTL|Population|people|population|0|none
EN.POP.DNST|Population density|people per km2|population|1|none
SP.POP.GROW|Population growth|% a year|population|2|none
SP.URB.TOTL.IN.ZS|Urban population|% of population|population|1|none
IT.NET.BBND.P2|Fixed broadband subscriptions|per 100 people|society|1|up
SE.XPD.TOTL.GD.ZS|Government spending on education|% of GDP|society|1|up
SH.XPD.CHEX.GD.ZS|Health spending|% of GDP|society|1|up
SH.MED.BEDS.ZS|Hospital beds|per 1,000 people|society|2|none
NE.CON.PRVT.PC.KD|Household consumption per person|constant 2015 US$|society|0|up
SI.POV.GINI|Income inequality (Gini)|index, 0 to 100|society|1|down
ST.INT.ARVL|International tourist arrivals|people a year|society|0|up
IT.NET.USER.ZS|Internet users|% of population|society|1|up
IT.CEL.SETS.P2|Mobile subscriptions|per 100 people|society|1|none
SH.MED.PHYS.ZS|Physicians|per 1,000 people|society|2|up
SI.POV.DDAY|Poverty at $2.15 a day|% of population|society|2|down
SE.SEC.ENRR|Secondary enrolment|% of the age group|society|1|up
SE.TER.ENRR|Tertiary enrolment|% of the age group|society|1|up
SH.DYN.MORT|Under-5 mortality|deaths per 1,000 live births|society|1|down
`.trim().split('\n').map((line) => {
  const [code, label, unit, topic, decimals, direction] = line.split('|');
  return { code, label, unit, topic, decimals: Number(decimals), direction };
});

const sleep = (ms) => new Promise((wake) => setTimeout(wake, ms));

async function request(path, attempts = 5) {
  const url = `https://api.worldbank.org/v2/${path}${path.includes('?') ? '&' : '?'}format=json`;
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { 'user-agent': 'Arvud-WDI-data-fetch/1.0' } });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      const body = await response.json();
      if (!Array.isArray(body) || body[0]?.message) {
        throw new Error(body?.[0]?.message?.[0]?.value ?? 'Unexpected World Bank response');
      }
      return body;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) await sleep(700 * attempt);
    }
  }
  throw new Error(`${url}: ${lastError?.message ?? 'request failed'}`);
}

async function series(country, code) {
  const values = new Map();
  let page = 1;
  let pages = 1;
  do {
    const body = await request(`country/${country}/indicator/${code}?per_page=500&date=${START}:${END}&page=${page}`);
    pages = Number(body[0]?.pages ?? 1);
    for (const row of body[1] ?? []) values.set(Number(row.date), row.value);
    page += 1;
  } while (page <= pages);
  return Array.from({ length: END - START + 1 }, (_, index) => values.get(START + index) ?? null);
}

function rounded(values, decimals) {
  const factor = 10 ** decimals;
  return values.map((value) => value == null ? null : Math.round((value + Number.EPSILON) * factor) / factor);
}

function compact(values, decimals) {
  const readings = rounded(values, decimals);
  let from = START;
  while (from <= END && readings[from - START] == null) from += 1;
  const kept = readings.slice(from - START);
  while (kept.length && kept.at(-1) == null) kept.pop();
  return { from, values: kept };
}

function firstSentence(text) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim();
  const abbreviations = ['Rev', 'No', 'vs', 'approx', 'i.e', 'e.g', 'Dr', 'Mr', 'St'];
  const protectedText = abbreviations.reduce((value, word) => value.replace(new RegExp(`\\b${word}\\.\\s`, 'g'), `${word}\u0001 `), clean);
  const boundary = protectedText.search(/(?<!\d)\.(?=\s|$)/);
  let sentence = boundary === -1 ? protectedText : protectedText.slice(0, boundary + 1);
  if (sentence.replace(/\u0001/g, '.').length < 180 && boundary !== -1) {
    const next = protectedText.indexOf('. ', boundary + 1);
    if (next !== -1 && next + 1 < boundary + 420) sentence = protectedText.slice(0, next + 1);
  }
  sentence = sentence.replace(/\u0001/g, '.').trim();
  return sentence || 'Definition not supplied in the indicator metadata.';
}

function compiler(raw, code) {
  const text = String(raw ?? '');
  const rules = [
    [/Tourism Statistics|UN Tourism|World Tourism Organization|UNWTO/i, 'UN Tourism'],
    [/UN Population Division|Population Division, Department of Economic and Social Affairs/i, 'UN Population Division'],
    [/ILOSTAT|International Labour Organization/i, 'ILOSTAT'],
    [/Food and Agriculture Organization|\bFAO\b/i, 'FAO'],
    [/World Health Organization|\bWHO\b/i, 'World Health Organization (WHO)'],
    [/UNESCO Institute for Statistics|\bUIS\b/i, 'UNESCO Institute for Statistics (UIS)'],
    [/International Energy Agency|\bIEA\b/i, 'International Energy Agency (IEA)'],
    [/International Monetary Fund|\bIMF\b/i, 'International Monetary Fund (IMF)'],
    [/International Telecommunication Union|\bITU\b/i, 'International Telecommunication Union (ITU)'],
    [/OECD|Organisation for Economic Co-operation and Development/i, 'OECD'],
    [/Eurostat/i, 'Eurostat'],
    [/United Nations/i, 'United Nations'],
    [/World Bank/i, 'World Bank'],
  ];
  return rules.find(([pattern]) => pattern.test(text))?.[1] ?? `World Bank (${code})`;
}

async function metadata(code) {
  const body = await request(`indicator/${code}`);
  const row = body[1]?.[0];
  if (!row) throw new Error(`No metadata for ${code}`);
  return { definition: firstSentence(row.sourceNote), source: compiler(row.sourceOrganization, code) };
}

async function pool(jobs, limit = 5) {
  const results = new Array(jobs.length);
  let next = 0;
  async function worker() {
    while (next < jobs.length) {
      const index = next++;
      results[index] = await jobs[index]();
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, worker));
  return results;
}

const jobs = [];
for (const item of SPEC) {
  jobs.push(async () => {
    const [values, meta] = await Promise.all([series('EST', item.code), metadata(item.code)]);
    if (values.every((value) => value == null)) throw new Error(`${item.code}: Estonia has no readings`);
    const packed = compact(values, item.decimals);
    console.log(`EST ${item.code.padEnd(24)} ${packed.values.filter((v) => v != null).length} readings, ${packed.from}–${packed.from + packed.values.length - 1}`);
    return { ...item, ...meta, series: packed };
  });
}
for (const country of PEERS) {
  for (const code of PEER_CODES) {
    jobs.push(async () => {
      const item = SPEC.find((entry) => entry.code === code);
      const values = await series(country, code);
      const packed = compact(values, item.decimals);
      console.log(`${country} ${code.padEnd(24)} ${packed.values.filter((v) => v != null).length} readings${packed.values.length ? `, ${packed.from}–${packed.from + packed.values.length - 1}` : ''}`);
      return { code, country, series: packed };
    });
  }
}

const results = await pool(jobs);
const indicators = results.slice(0, SPEC.length);
const peerRows = results.slice(SPEC.length);
const peers = Object.fromEntries(PEERS.map((country) => [country, Object.fromEntries(
  peerRows.filter((row) => row.country === country).map((row) => [row.code, row.series]),
)]));
const names = { LVA: 'Latvia', LTU: 'Lithuania', FIN: 'Finland', SWE: 'Sweden', EUU: 'European Union' };
const retrieved = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date());
const banner = `// Generated by scripts/fetch-wdi.mjs from World Bank World Development Indicators.\n// Retrieved ${retrieved}. Values are rounded at ingestion; nulls are preserved.\n`;
const output = `${banner}export const RETRIEVED = ${JSON.stringify(retrieved)};\nexport const RANGE = {from:${START},to:${END}};\nexport const PEER_NAMES = ${JSON.stringify(names)};\nexport const INDICATORS = ${JSON.stringify(indicators)};\nexport const PEERS = ${JSON.stringify(peers)};\n`;
const destination = resolve(dirname(fileURLToPath(import.meta.url)), '../app/js/data.js');
await mkdir(dirname(destination), { recursive: true });
await writeFile(destination, output);
const peerCount = peerRows.filter((row) => row.series.values.some((value) => value != null)).length;
console.log(`Wrote ${indicators.length} Estonia series and ${peerCount}/${peerRows.length} non-empty peer series to app/js/data.js (${Buffer.byteLength(output)} bytes).`);
