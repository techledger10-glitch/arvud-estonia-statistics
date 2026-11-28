import { pageHead, sectionHead, closeSection, tiles, chartCard, indicatorOrNull, retrievalNote } from '../kit.js';
import { valueWithUnit, compact, signedChange, percent, plural } from '../format.js';
import { latest, earliest, change, extent, points, atOrBefore, sum } from '../series.js';
import { multiLineChart } from '../charts.js';
import { PEERS, PEER_NAMES, RETRIEVED } from '../data.js';

function computedSentence(indicator, template) {
  const first = earliest(indicator);
  const last = latest(indicator);
  const range = extent(indicator);
  const five = change(indicator, 5);
  return template({ first, last, range, five });
}

export function overview() {
  const population = indicatorOrNull('SP.POP.TOTL');
  const gdp = indicatorOrNull('NY.GDP.PCAP.CD');
  const deaths = indicatorOrNull('SP.DYN.CDRT.IN');
  const births = indicatorOrNull('SP.DYN.CBRT.IN');
  const migration = indicatorOrNull('SM.POP.NETM');
  const seniors = indicatorOrNull('SP.POP.65UP.TO.ZS');
  const children = indicatorOrNull('SP.POP.0014.TO.ZS');
  const euGdp = { code: 'NY.GDP.PCAP.CD', label: 'GDP per person', unit: 'current US$', decimals: 0, direction: 'up', source: 'OECD', series: PEERS.EUU['NY.GDP.PCAP.CD'] };

  const popStory = computedSentence(population, ({ last, range, five }) => {
    const lowest = range.min;
    const years = points(population).length;
    return `Estonia's population stood at ${valueWithUnit(population, last.value)} in ${last.year}, against ${valueWithUnit(population, range.max.value)} at the peak in ${range.max.year}. It fell to its lowest reading on file, ${valueWithUnit(population, lowest.value)}, in ${lowest.year}, across ${years} years of data. Over the last five years it changed by ${five ? signedChange(five.ratio * 100, 1) + '%' : '—'}.`;
  });
  const deathStory = computedSentence(deaths, ({ last }) => {
    const deathYears = points(deaths).filter(([year, death]) => {
      const birth = atOrBefore(births, year);
      return birth && death > birth.value;
    }).length;
    return `Deaths have outnumbered births in ${deathYears} of the ${points(deaths).length} years on file; the death rate was ${valueWithUnit(deaths, last.value)} in ${last.year}.`;
  });
  const migrationStory = computedSentence(migration, ({ last }) => {
    const total = sum(migration);
    const positive = points(migration).filter(([, value]) => value > 0).length;
    return `Net migration was ${valueWithUnit(migration, last.value)} in ${last.year}; over the whole file it adds to ${compact(total)} people, positive in ${positive} of ${points(migration).length} years.`;
  });
  const ageingStory = computedSentence(seniors, ({ last, first }) => `People aged 65 and over were ${percent(last.value)} of the population in ${last.year}, against ${percent(first.value)} in ${first.year}; children under 15 were ${percent(atOrBefore(children, last.year).value)} in ${last.year}.`);
  const incomeStory = computedSentence(gdp, ({ last }) => {
    const eu = atOrBefore(euGdp, last.year);
    const ratio = eu ? last.value / eu.value : null;
    const five = change(gdp, 5);
    return `GDP per person was ${valueWithUnit(gdp, last.value)} in ${last.year}, ${ratio ? percent(ratio * 100, 1) : '—'} of the European Union average of ${valueWithUnit(euGdp, eu?.value ?? null)} in ${eu?.year}. Five years earlier it was ${five ? valueWithUnit(gdp, five.from.value) : '—'} (${five ? signedChange(five.ratio * 100, 1) : '—'} since ${five?.from.year}).`;
  });

  return {
    title: 'Overview',
    html: `
      <section class="hero">
        <p class="dateline">REPUBLIC OF ESTONIA · CAPITAL TALLINN · EURO AREA SINCE 2011 · OFFICIAL FIGURES 1995–2025</p>
        <h1>Estonia in figures</h1>
        <p class="lede">Arvud is a small national statistics publication for Estonia: fifty-six indicators across population, economy, work, living standards and the environment, drawn from the World Bank's World Development Indicators and computed in this browser from data fetched on ${RETRIEVED}. No figure here is typed in by hand, and the site asks for nothing over the network when you read it.</p>
      </section>
      ${sectionHead('The six numbers', 'Where Estonia stands now', 'Latest reading, the year it belongs to, and the change since five years earlier. A level is quoted in percent; a rate, a year count or a per-1,000 count in points.')}
        ${tiles(['SP.POP.TOTL', 'NY.GDP.PCAP.CD', 'NY.GDP.MKTP.KD.ZG', 'SL.UEM.TOTL.ZS', 'FP.CPI.TOTL.ZG', 'SP.DYN.LE00.IN'])}
      ${closeSection()}
      ${sectionHead('Population', 'A small country, and getting smaller', '')}
        <div class="feature-grid">
          ${chartCard(population)}
          ${`<aside class="story"><p>${popStory}</p><div class="mini-cards"><article class="mini-card"><h3>Ageing</h3><p>${ageingStory}</p></article><article class="mini-card"><h3>Migration</h3><p>${migrationStory}</p></article></div></aside>`}
        </div>
        <div class="feature-grid">
          ${chartCard(deaths)}
          ${`<aside class="story"><p>${deathStory}</p></aside>`}
        </div>
      ${closeSection()}
      ${sectionHead('Income', 'GDP per person against the European Union', '')}
        <div class="feature-grid">
          <article class="chart-card" data-chart-card data-code="NY.GDP.PCAP.CD" data-multi="1">
            <header class="chart-head"><div><h3><a href="#/indicator/NY.GDP.PCAP.CD">GDP per person, Estonia and the European Union</a></h3><p class="chart-unit">current US$ · 1995–2025</p></div></header>
            <p class="chart-summary">Estonia against the EU average, in current US dollars per person.</p>
            <div class="chart-box">${multiLineChart([{ name: 'Estonia', indicator: gdp }, { name: PEER_NAMES.EUU, indicator: euGdp }], { from: 1995 })}</div>
            <p class="source-line">Source: OECD, via the World Bank · indicator <a href="#/indicator/NY.GDP.PCAP.CD">NY.GDP.PCAP.CD</a></p>
          </article>
          ${`<aside class="story"><p>${incomeStory}</p></aside>`}
        </div>
      ${closeSection()}
      ${retrievalNote()}
    `,
  };
}
