'use strict';
const resources = require('../content/editorial/weekly-resources.json');

const resourceRoute = article => '/resources/' + article.slug + '/';
const fmtDate = value => new Intl.DateTimeFormat('en-US', {
  month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC'
}).format(new Date(value + 'T00:00:00Z'));
const dates = new Map([['/resources/', resources.map(a => a.datePublished).sort().at(-1)],
  ...resources.map(a => [resourceRoute(a), a.reviewedAt])]);

function buildResources({ page, write, esc, link }) {
  const sorted = [...resources].sort((a,b) => b.datePublished.localeCompare(a.datePublished));
  const slugs = new Set();
  for (const a of sorted) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(a.slug) || slugs.has(a.slug)) throw Error('Invalid or duplicate resource slug: ' + a.slug);
    slugs.add(a.slug);
    if (!a.title || !a.description || !a.intro || !a.sections.length ||
      !/^\d{4}-\d{2}-\d{2}$/.test(a.datePublished) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(a.reviewedAt) ||
      a.reviewedAt < a.datePublished) throw Error('Incomplete weekly resource: ' + a.slug);
    const sourceLabels = new Map(a.sources.map(s => [s.url,s.label]));
    const sections = a.sections.map(s => {
      if (!s.heading || !s.paragraphs.length || !s.sources.length ||
        s.sources.some(url => !sourceLabels.has(url) || new URL(url).protocol !== 'https:')) throw Error('Resource citation missing: ' + a.slug);
      const related = (s.links || []).map(([url,label]) => '<li>' + link(url,label) + '</li>').join('');
      return '<section class="geo-section editorial-topic"><h2>' + esc(s.heading) + '</h2>' +
        s.paragraphs.map(p => '<p>' + esc(p) + '</p>').join('') +
        (related ? '<ul class="geo-inline-list">' + related + '</ul>' : '') +
        '<p class="editorial-citations">' + s.sources.map(url => link(url,sourceLabels.get(url))).join(' · ') + '</p></section>';
    }).join('');
    const route = resourceRoute(a);
    const body = '<article><section class="geo-hero"><div class="container"><span class="geo-eyebrow">Practical pet guidance</span><h1>' +
      esc(a.title) + '</h1><p class="geo-lede">' + esc(a.intro) +
      '</p><p>By PetsInMyCity · Published <time datetime="' + esc(a.datePublished) + '">' + esc(fmtDate(a.datePublished)) +
      '</time></p></div></section><div class="container">' + sections +
      '<section class="geo-section geo-provenance"><h2>Sources and editorial approach</h2><p>Written by PetsInMyCity. Sources checked <time datetime="' +
      esc(a.reviewedAt) + '">' + esc(fmtDate(a.reviewedAt)) +
      '</time>. This guide is educational, not a veterinary assessment or legal determination. Confirm current local instructions directly.</p><ul>' +
      a.sources.map(s => '<li>' + link(s.url,s.label) + '</li>').join('') +
      '</ul><p>' + link('/editorial-standards/','Our editorial standards and corrections') + ' · ' +
      link('/resources/','More pet-owner guides') + '</p></section></div></article>';
    const origin = 'https://petsinmycity.com';
    const schema = {'@type':'Article','@id':origin+route+'#article',headline:a.title,description:a.description,
      mainEntityOfPage:{'@id':origin+route+'#page'},author:{'@id':origin+'/#publisher'},
      publisher:{'@id':origin+'/#publisher'},datePublished:a.datePublished,dateModified:a.reviewedAt,inLanguage:'en-US'};
    const html = page(route,a.title+' | PetsInMyCity',a.description,body,
      [['Home','/'],['Pet-owner guides','/resources/'],[a.title,route]],[schema]);
    write(route,html.replace('property="og:type" content="website"','property="og:type" content="article"'));
  }
  const cards = sorted.map(a => '<li class="geo-card"><p class="geo-eyebrow"><time datetime="' +
    esc(a.datePublished) + '">' + esc(fmtDate(a.datePublished)) + '</time></p><h2>' +
    link(resourceRoute(a),a.title) + '</h2><p>' + esc(a.description) + '</p></li>').join('');
  const indexBody = '<section class="geo-hero"><div class="container"><h1>Pet-owner guides</h1><p class="geo-lede">Practical, sourced answers for everyday pet decisions, seasonal concerns and local animal services.</p></div></section><div class="container"><section class="geo-section"><ul class="geo-resources">' + cards +
    '</ul><p>' + link('/states/','Browse local animal-service contacts') + ' · ' + link('/editorial-standards/','Editorial standards') + '</p></section></div>';
  write('/resources/',page('/resources/','Pet-Owner Guides & Practical Resources | PetsInMyCity',
    'Explore original, sourced PetsInMyCity guides to pet care, seasonal needs, and finding local animal services.',indexBody,[['Home','/'],['Pet-owner guides','/resources/']]));
  return [...dates.keys()];
}
module.exports = { buildResources, resourceDates: dates };
