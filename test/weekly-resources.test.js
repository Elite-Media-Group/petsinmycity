'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildResources, resourceDates } = require('../scripts/build-resources');
const resources = require('../content/editorial/weekly-resources.json');

test('weekly resources generate one canonical article per record and a linked dated index', () => {
  const pages = new Map();
  const output = new Map();
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const link = (url,label) => '<a href="' + esc(url) + '">' + esc(label) + '</a>';
  const routes = buildResources({
    esc, link,
    page(route,title,description,body,crumbs,extra=[]) {
      assert.ok(!pages.has(route), 'duplicate route');
      pages.set(route,{title,description,body,crumbs,extra});
      return body;
    },
    write: (route,html) => output.set(route,html)
  });
  assert.equal(routes.length, resources.length + 1);
  assert.equal(pages.size, routes.length);
  assert.ok(pages.has('/resources/'));
  assert.equal(pages.get('/resources/').extra.length, 0);
  for (const item of resources) {
    const route = '/resources/' + item.slug + '/';
    const page = pages.get(route);
    assert.equal(page.extra.length, 1);
    assert.equal(page.extra[0]['@type'], 'Article');
    assert.equal(page.extra[0].headline, item.title);
    assert.equal(page.extra[0].datePublished, item.datePublished);
    assert.equal(page.extra[0].dateModified, item.reviewedAt);
    assert.equal(resourceDates.get(route), item.reviewedAt);
    assert.equal(page.crumbs.at(-1)[1], route);
    assert.match(page.body, /By PetsInMyCity/);
    assert.match(page.body, /Sources checked/);
    assert.equal((page.body.match(/<h1>/g)||[]).length,1);
    assert.ok(pages.get('/resources/').body.includes('href="' + route + '"'));
    assert.ok(output.get(route).includes('href="/resources/"'));
    assert.ok(!/<form\b/i.test(page.body),'editorial page should not require a form');
  }
});
