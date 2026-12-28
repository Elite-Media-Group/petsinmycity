'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'dist');
const states = require('../content/geography/states.json');
const editorial=require('./editorial-data').loadEditorial(ROOT);
const stateEditorial=require('../content/geography/state-editorial.json');
const origin = 'https://petsinmycity.com';
const aeoPilot = require('./aeo-pilot');
const checked = '2026-12-08';
const updatedSearchRoutes = new Set(['/pet-insurance/', '/find-a-vet/', '/adoption/', '/grooming/', '/tools/lost-pet/', '/tools/emergency-finder/', '/cities/seattle/', '/cities/houston/', '/cities/phoenix/', '/']);
const vetForm = fs.readFileSync(path.join(ROOT,'content/geography/vet-request.html'),'utf8');
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug = value => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const legacy = new Set(['austin','chicago','denver','houston','phoenix','seattle']);
const stateRoute = s => '/states/' + s.slug + '/';
const cityRoute = (s,c) => legacy.has(slug(c.name)) ? '/cities/'+slug(c.name)+'/' : '/cities/'+s.slug+'/'+slug(c.name)+'/';
const json = x => JSON.stringify(x).replace(/</g, '\\u003c');
const link = (url,label) => `<a href="${esc(url)}">${esc(label)}</a>`;
const {renderShell,browserClient}=require('./site-shell');
const brandedShell=renderShell();
const nav='<a class="skip-link" href="#main">Skip to content</a>'+brandedShell.header;
const footer=brandedShell.footer;
const articleRoutes=new Set(require('../content/editorial/topics.json').map(t=>'/'+t.slug+'/'));
function page(route,title,description,body,crumbs,extra=[],indexable=true) {
 const breadcrumb = {'@type':'BreadcrumbList','itemListElement':crumbs.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:origin+url}))};
 const isArticle=indexable&&(articleRoutes.has(route)||(route.startsWith('/cities/')&&route!=='/cities/'));
 const article=isArticle?[{'@type':'Article','@id':origin+route+'#article',headline:title,description,mainEntityOfPage:{'@id':origin+route+'#page'},author:{'@id':origin+'/#publisher'},publisher:{'@id':origin+'/#publisher'},dateModified:aeoPilot.byRoute.has(route)?aeoPilot.date:updatedSearchRoutes.has(route)?'2026-12-10':checked,inLanguage:'en-US'}]:[];
 const schema = {'@context':'https://schema.org','@graph':[{'@type':'Organization','@id':origin+'/#publisher',name:'PetsInMyCity',url:origin+'/'},{'@type':route.startsWith('/states/')||route==='/cities/'?'CollectionPage':'WebPage','@id':origin+route+'#page',url:origin+route,name:title,description,publisher:{'@id':origin+'/#publisher'},inLanguage:'en-US'},breadcrumb,...article,...extra]};
 return `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="${indexable?'index,follow,max-image-preview:large':'noindex,follow'}"><link rel="canonical" href="${origin+route}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${origin+route}"><meta property="og:image" content="${origin}/assets/logo.png"><meta name="twitter:card" content="summary_large_image"><link rel="icon" type="image/png" href="/assets/logo.png"><link rel="stylesheet" href="/assets/style.css"><link rel="stylesheet" href="/assets/geography.css"><script type="application/ld+json">${json(schema)}</script></head><body class="geo-page">${nav}<main id="main"><div class="container"><nav class="geo-breadcrumbs" aria-label="Breadcrumb">${crumbs.map(([name,url])=>link(url,name)).join(' <span aria-hidden="true">/</span> ')}</nav></div>${body}</main>${footer}<script src="/assets/site-shell.js" defer></script><script src="/assets/vet-request-client.js" defer></script><script src="/assets/safe-markdown.js" defer></script><script src="/assets/lucy-decision-engine.js" defer></script><script src="/assets/lucy.js" defer></script><script src="/assets/geography.js" defer></script><script src="/assets/analytics.js" defer></script></body></html>\n`;
}
function write(route,html){const p=path.join(OUT,route,'index.html');fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,html);}
function cards(s){return s.cities.map(c=>`<li class="geo-card" data-place="${esc(c.name+' '+s.name+' '+s.code)}"><span class="geo-eyebrow">${esc(s.code)}</span><h3>${link(cityRoute(s,c),c.name)}</h3><p>${esc(editorial[s.code]?.[c.name]?.intro || c.resourceSummary || 'Official local contacts and service searches for '+c.name+'.')}</p><a class="geo-text-link" href="${cityRoute(s,c)}">Explore ${esc(c.name)} <span aria-hidden="true">→</span></a></li>`).join('');}
function faq(items){return `<section class="geo-section"><h2>Questions before you go</h2>${items.map(([q,a])=>`<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;}
function resourceList(resources){return `<ul class="geo-resources">${resources.map(r=>`<li><h3>${link(r.url,r.label)}</h3>${r.description?'<p>'+esc(r.description)+'</p>':''}<small>${esc(new URL(r.url).hostname)}</small></li>`).join('')}</ul>`;}
function citations(urls,record){return `<small class="editorial-citations">${[...new Set(urls||[])].map(url=>link(url,(record.sources||[]).find(x=>x.url===url)?.label||new URL(url).hostname)).join(' · ')}</small>`;}
function localSections(record){return (record.sections||[]).map(s=>`<section class="geo-section editorial-local"><h2>${esc(s.heading)}</h2><p>${esc(s.text)}</p>${citations(s.sources,record)}</section>`).join('');}
function localFaq(record){return `<section class="geo-section editorial-local"><h2>Local questions, practical answers</h2>${record.faqs.map(f=>`<details><summary>${esc(f.question)}</summary><p>${esc(f.answer)}</p>${citations(f.sources,record)}</details>`).join('')}</section>`;}
const { cityContacts, markets } = require('./search-priority-content');
const { finder } = require('./local-finder');
const { buildOceanCounty } = require('./ocean-county');
const regionalLink = '<p><a href="/ocean-county/">Ocean County &amp; LBI pet guide</a></p>';
const { renderPlacement } = require('./affiliate-placements');
const googleTag = '<script async src="https://www.googletagmanager.com/gtag/js?id=G-YVNBXJBZZ3"></script>' +
 '<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","G-YVNBXJBZZ3");</script>';
function wireMarketing(html, route) {
 if (route === '/states/new-jersey/' || route.startsWith('/cities/new-jersey/')) html = html.replace('</main>', regionalLink + '</main>');
 if (html.includes('class="local-search-form"')) html = html.replace('</body>', '<script src="/assets/local-search.js" defer></script></body>');
 if (route === '/' || html.includes('id="local-search-form"')) html = html.replace('</head>', '<link rel="stylesheet" href="/assets/local-search.css"></head>');
 const placement = renderPlacement(route);
 if (placement) {
  html = html.replace('</head>', '<link rel="stylesheet" href="/assets/affiliate-offers.css"></head>');
  const afterHero = route === '/' || ['/pet-insurance/', '/online-vet/', '/dna-testing/', '/supplies/'].includes(route);
  const hero = /(<section\b[^>]*class="[^"]*(?:geo-hero|hero)[^"]*"[^>]*>[\s\S]*?<\/section>)/;
  const vetWidget = /(<section\b[^>]*id="local-care"[^>]*>[\s\S]*?<\/section>)/;
  const anchor = route === '/find-a-vet/' ? vetWidget : afterHero ? hero : null;
  html = anchor?.test(html) ? html.replace(anchor, '$1' + placement) : html.includes('</main>') ? html.replace('</main>', placement + '</main>') : html.replace('<div id="site-footer">', placement + '<div id="site-footer">');
 }
 if (!html.includes('G-YVNBXJBZZ3')) html = html.replace('</head>', googleTag + '</head>');
 if (!html.includes('/assets/analytics.js')) html = html.replace('</body>', '<script src="/assets/analytics.js" defer></script></body>');
 return html;
}
function build(){
 fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
 // Explicit public artifact list. Research, tests, source registries and server code are not web assets.
 for(const e of fs.readdirSync(ROOT,{withFileTypes:true})){
  if(e.isFile() && (e.name==='index.html'||/^(robots\.txt|sitemap\.xml|ads\.txt|BingSiteAuth\.xml|[a-f0-9]{32}\.txt)$/.test(e.name)))fs.copyFileSync(path.join(ROOT,e.name),path.join(OUT,e.name));
  if(e.isDirectory() && !['node_modules','dist','.git','assets','cities','content'].includes(e.name) && fs.existsSync(path.join(ROOT,e.name,'index.html')))fs.cpSync(path.join(ROOT,e.name),path.join(OUT,e.name),{recursive:true,filter:p=>!p.endsWith('.md')});
 }
 fs.cpSync(path.join(ROOT,'assets'),path.join(OUT,'assets'),{recursive:true});
 fs.writeFileSync(path.join(OUT,'assets/site-shell.js'),browserClient());
 const homepage = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
 const localSearch = homepage.match(/<script id="local-search-script">([\s\S]*?)<\/script>/);
 if (!localSearch) throw new Error('Homepage local search source missing');
 fs.writeFileSync(path.join(OUT, 'assets/local-search.js'), localSearch[1]);
 const globalScript=fs.readFileSync(path.join(ROOT,'assets/script.js'),'utf8');
 const formCode=globalScript.slice(globalScript.indexOf('var VET_FORM_ENDPOINT'),globalScript.indexOf('/* Header interactions'));
 fs.writeFileSync(path.join(OUT,'assets/vet-request-client.js'),"(function(){'use strict';\n"+formCode+"\nif(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initVetForms);else initVetForms();\n})();\n");
 // Nested tools are public; the root tools index copy above includes their pages.
 const all = [];
 const njState = states.find(s => s.code === 'NJ');
 const nj = require('./new-jersey').createNewJersey({ page, write, esc, link, cities: njState.cities, routeForCity: city => cityRoute(njState, city) });
 fs.writeFileSync(path.join(OUT, 'assets/new-jersey-directory.json'), JSON.stringify(nj.searchIndex));
 const njRoutes = nj.build();
 for(const s of states){
  const sr=stateRoute(s);const title=`Pet Resources in ${s.name} | Cities, Vets & Adoption`;
  const desc=(stateEditorial[s.code]?.intro||s.intro).slice(0,157).replace(/\s+\S*$/,'')+'…';
  const focus=(stateEditorial[s.code]?.focusCities||[]).map(name=>({name,record:editorial[s.code]?.[name]})).filter(x=>x.record);
  const overviewSources=focus.length?'<section class="geo-section"><h2>Local differences behind this overview</h2><ul class="geo-inline-list">'+focus.map(x=>'<li>'+link(cityRoute(s,{name:x.name}),x.name+' guide')+'</li>').join('')+'</ul><p class="editorial-citations">'+[...new Map(focus.flatMap(x=>x.record.sources).map(x=>[x.url,x])).values()].map(r=>link(r.url,r.label)).join(' · ')+'</p></section>':'';
  const body=`<section class="geo-hero"><div class="container"><span class="geo-eyebrow">${s.code==='DC'?'District guide':'State guide'}</span><h1>Pets in ${esc(s.name)}</h1><p class="geo-lede">${esc(stateEditorial[s.code]?.intro||s.intro)}</p><a class="geo-button" href="#cities">Choose your city</a></div></section><div class="container">${s.code === 'NJ' ? nj.stateDirectory : ''}${overviewSources}<section id="cities" class="geo-section"><div class="geo-section-title"><div><span class="geo-eyebrow">Start close to home</span><h2>${esc(s.name)} city guides</h2></div><span>${s.cities.length} ${s.cities.length===1?'city':'cities'}</span></div><ul class="geo-grid">${cards(s)}</ul><p class="geo-note">This directory includes cities and New England towns with at least 50,000 residents in the Census 2025 estimates, all state capitals and additional selected communities. Resource coverage varies by city.</p></section><section class="geo-section"><h2>Official ${esc(s.name)} starting point</h2>${resourceList([{url:s.governmentSource,label:s.name+' government directory — USAGov',description:'Find the state government and its agencies. Check local city or county information for the service area attached to your address.'}])}</section><section class="geo-section"><h2>Looking beyond these cities?</h2><p>Use your exact address or ZIP code to search for care. Confirm opening hours, services and appointments with the provider before traveling.</p><div class="geo-actions">${link('/find-a-vet/','Search for a veterinarian')}${link('/adoption/','Find adoption resources')}${link('/pet-emergency-planner/','Make a pet emergency plan')}</div></section>${faq([[`Which ${s.name} cities are included?`,s.cities.map(c=>c.name).join(', ')+'. This covers the defined major-city rollout, not every municipality.'],['Are these veterinary or insurance recommendations?','These are resource guides. Public-service links and map searches do not establish provider quality, insurance coverage or current availability.']])}</div>`;
  write(sr,page(sr,title,desc,body,[['Home','/'],['States & cities','/states/'],[s.name,sr]]));
  for(let c of s.cities){
   const local=editorial[s.code]?.[c.name];
   if(local){if(!local.intro||local.sections?.length<2||!local.faqs?.length||!local.sources?.length||[...local.sections,...local.faqs].some(x=>!x.sources?.length))throw new Error('Incomplete local editorial record: '+s.code+' '+c.name);c={...c,intro:local.intro,publicationLevel:'local-resource-guide'};}
   const cr=cityRoute(s,c);if ((aeoPilot.byRoute.has(cr)||aeoPilot.controls.has(cr)) && c.publicationLevel!=='local-resource-guide') throw Error('AEO cohort route not indexable: '+cr);all.push({state:s.code,stateName:s.name,city:c.name,route:cr});
   const where=c.name+', '+s.code;
   const resources=local?local.sources:[...(c.governmentUrl?[{url:c.governmentUrl,label:c.governmentLabel||c.name+' official government',description:c.governmentDescription||'Official public-service portal. Confirm the office responsible for your address before requesting animal services.'}]:[{url:s.governmentSource,label:s.name+' government directory — USAGov',description:'Use the state agency directory to help identify the public office responsible for your community.'}]),...(c.resources||[])].filter((r,i,a)=>a.findIndex(x=>x.url===r.url)===i);
   const intro=c.intro||`${c.name} pet owners can start here for ${c.resources&&c.resources.length?c.resources.map(r=>r.label).slice(0,2).join(' and '):'public-service contacts and nearby care searches'}. Choose the resource for your task, then confirm the address it serves before visiting.`;
   const locality = c.population ? `<div class="geo-local-facts"><strong>${esc(c.name)}, ${esc(s.name)}</strong><span>${Number(c.population).toLocaleString('en-US')} residents · ${c.populationYear} Census estimate</span>${link(c.populationSource,'Population source')}${c.isCapital?'<span>State capital</span>':''}</div>` : '';
   const near = s.cities.filter(x=>x.name!==c.name).sort((a,b)=> {const dist=x=>c.latitude&&x.latitude?Math.pow(c.latitude-x.latitude,2)+Math.pow((c.longitude-x.longitude)*Math.cos(c.latitude*Math.PI/180),2):Infinity;return dist(a)-dist(b);}).slice(0,6);
   const body=`<section class="geo-hero"><div class="container"><span class="geo-eyebrow">${esc(s.name)} · ${c.publicationLevel==='local-resource-guide'?'Local resource guide':'City finder'}</span><h1>Pet resources in ${esc(c.name)}</h1><p class="geo-lede">${esc(intro)}</p>${locality}<div class="geo-actions"><a class="geo-button" href="#local">Local contacts</a><a class="geo-button geo-button-outline" href="#local-care">Search nearby vets</a></div></div></section><div class="container"><section id="local" class="geo-section">${c.publicationLevel!=='local-resource-guide'?'<p class="geo-note">Local animal-service contacts are still being researched for this entry. Use the official agency directory and location-specific searches below as starting points.</p>':''}<span class="geo-eyebrow">Go to the source</span><h2>${esc(c.name)} public resources</h2>${resourceList(resources)}<p class="geo-note">Sources reviewed ${local?.reviewedAt||checked}. Government identity and place records are starting points; external services maintain their own information. Confirm service area, intake arrangements and hours directly.</p></section>${aeoPilot.render(cr, 'geo-section')}${local?localSections(local):''}${!local&&c.localNote?`<section class="geo-section geo-callout"><h2>Planning care around ${esc(c.name)}</h2><p>${esc(c.localNote)}</p></section>`:''}${finder('veterinarian', 'Find care around '+where, '', where)}${cityContacts(markets[c.name]?.state === s.code ? c.name : '', esc, link)}<section class="geo-section"><h2>Before booking or adopting</h2><div class="geo-actions">${link('/boarding/','Boarding questions')}${link('/grooming/','Grooming checklist')}${link('/training/','Choosing a trainer')}${link('/adoption/','Adoption resources')}${link('/pet-insurance/','Understanding pet insurance')}</div></section>${local?localFaq(local):faq([[`Where do I start for animal services in ${c.name}?`,`Use the official ${c.name} government and local-resource links above. Ask the office to confirm that it handles your address and request before visiting.`],[`How do I find an emergency vet near ${c.name}?`,`Choose Emergency veterinary care in the local finder above, then call the clinic directly to confirm its location and current availability. Contact a veterinarian promptly for an urgent problem.`]])}<section class="geo-section"><h2>More in ${esc(s.name)}</h2><ul class="geo-inline-list">${near.map(x=>`<li>${link(cityRoute(s,x),x.name)}</li>`).join('')}<li>${link(sr,'All '+s.name+' resources')}</li></ul></section><section class="geo-section"><details><summary>Request help finding veterinary care</summary><p>This is a non-emergency contact request. It does not book an appointment or guarantee a provider match. Use the direct searches above when you need to contact a clinic now.</p><div class="lead-form-section">${vetForm}</div></details></section><section class="geo-section geo-provenance"><h2>About this guide</h2><p>Edited by PetsInMyCity. This guide connects you to public resources and local service searches; it does not claim that a provider has been clinically reviewed or a service is available today. ${link('/editorial-standards/','Read our editorial standards')} or ${link('mailto:help@elitemediagroup.io','report a correction')}.</p></section></div>`;
   write(cr,page(cr,`Pet Resources in ${where} | Vets, Adoption & Local Contacts`,local?local.intro.slice(0,157).replace(/\s+\S*$/,'')+'…':`Find ${c.name}, ${s.name} pet resources: official public-service contacts, nearby vet and shelter searches, grooming, boarding and care checklists.`,s.code === 'NJ' ? body.replace('<section id="local"', nj.cityContacts(c.name) + '<section id="local"') : body,[['Home','/'],['States & cities','/states/'],[s.name,sr],[c.name,cr]],[],c.publicationLevel==='local-resource-guide'));
  }
 }
 for (const row of aeoPilot.rows) { if (!all.some(c=>c.route===row.route)||!all.some(c=>c.route===row.control)) throw Error('Missing AEO cohort route: '+row.route); const treated=fs.readFileSync(path.join(OUT,row.route,'index.html'),'utf8'); const control=fs.readFileSync(path.join(OUT,row.control,'index.html'),'utf8'); if ((treated.match(/id="aeo-local-answer"/g)||[]).length!==1 || control.includes('id="aeo-local-answer"')) throw Error('AEO content scope mismatch: '+row.route); }
 const directory=`<section class="geo-hero"><div class="container"><span class="geo-eyebrow">Across the United States</span><h1>Your city. Your pet's next step.</h1><p class="geo-lede">Explore pet resources in all 50 states and Washington, D.C. Start with a state, or find one of our ${all.length} city guides.</p><label class="geo-search-label" for="place-search">Find a state or city</label><input id="place-search" class="geo-search" type="search" placeholder="Try Seattle, NJ, or an Ocean County ZIP" autocomplete="off"><p id="place-status" role="status" aria-live="polite"></p><p id="ocean-county-zip" hidden><a href="/ocean-county/">Open the Ocean County &amp; LBI pet guide</a></p></div></section><div class="container"><section id="city-results" class="geo-section" hidden><h2>Matching cities</h2><ul class="geo-city-results">${states.flatMap(st=>st.cities.map(c=>`<li data-city="${esc(c.name+' '+st.name+' '+st.code)}">${link(cityRoute(st,c),c.name+', '+st.code)}</li>`)).join('')}</ul></section><section class="geo-section" id="states"><h2>Browse by state</h2><ul class="geo-grid geo-state-grid">${states.map(s=>`<li class="geo-card" data-place="${esc(s.name+' '+s.code+' '+s.cities.map(c=>c.name).join(' '))}"><span class="geo-eyebrow">${s.code}</span><h3>${link(stateRoute(s),s.name)}</h3><p>${s.cities.slice(0,4).map(c=>link(cityRoute(s,c),c.name)).join(' · ')+(s.cities.length>4?' · '+(s.cities.length-4)+' more '+(s.cities.length===5?'city':'cities'):'')}</p></li>`).join('')}</ul><p class="geo-note">Cities with the same name appear under their state. Coverage includes cities and New England towns with at least 50,000 residents in Census 2025 estimates, all state capitals and selected additional communities. It does not include every unincorporated place.</p><p id="place-empty" hidden>No matching guide yet. Try the state name, or ${link('/find-a-vet/','search by ZIP code')}.</p></section></div>`;
 write('/states/',page('/states/','Pet Resources by State & City | All 50 States | PetsInMyCity','Browse pet resources across all 50 states and Washington, D.C. Find official local contacts and vet, adoption, grooming and boarding starting points.',directory,[['Home','/'],['States & cities','/states/']]));
 write('/cities/',page('/cities/','Browse U.S. City Pet Resources | PetsInMyCity','Find a city pet resource guide by state, including official local contacts and searches for vets, shelters, grooming and boarding.',`<section class="geo-hero"><div class="container"><h1>Find your city</h1><p class="geo-lede">${all.length} local starting points across all 50 states and D.C.</p><a class="geo-button" href="/states/">Search states & cities</a></div></section><div class="container">${regionalLink}<ul class="geo-inline-list">${states.map(s=>'<li>'+link(stateRoute(s),s.name)+'</li>').join('')}</ul></div>`,[['Home','/'],['Cities','/cities/']]));
 const topicRoutes=require('./build-editorial').buildTopics({page,write,esc,link,finder,root:ROOT});
 const { buildResources, resourceDates } = require('./build-resources');
 const resourceRoutes = buildResources({page,write,esc,link});
 const regionalRoutes = buildOceanCounty({ page, write, esc, link, finder });
 fs.writeFileSync(path.join(OUT,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
 require("./pawlywood")(OUT);
 const urls=[];function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(e.name==='index.html'){const h=fs.readFileSync(p,'utf8');if(!/<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(h))urls.push('/'+path.relative(OUT,p).split(path.sep).join('/').replace(/index\.html$/,''));}}}walk(OUT);
 const old=fs.readFileSync(path.join(ROOT,'sitemap.xml'),'utf8');const oldDates=new Map([...old.matchAll(/<url>\s*<loc>(.*?)<\/loc>\s*<lastmod>(.*?)<\/lastmod>/gs)].map(x=>[x[1],x[2]]));
 const updatedNewJersey = new Set(['/states/new-jersey/', ...njRoutes, ...nj.searchIndex.map(town => town[2])]);
 const generated=new Set(['/states/','/cities/',...states.map(stateRoute),...all.map(c=>c.route),...topicRoutes,...resourceRoutes,...regionalRoutes,...njRoutes,'/']);
 fs.writeFileSync(path.join(OUT,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.sort().map(u=>`  <url><loc>${origin+u}</loc>${(generated.has(u)||updatedSearchRoutes.has(u))?'<lastmod>'+((aeoPilot.byRoute.has(u)?aeoPilot.date:null)||resourceDates.get(u)|| (updatedNewJersey.has(u)?nj.reviewed:updatedSearchRoutes.has(u)?'2026-12-10':checked))+'</lastmod>':oldDates.has(origin+u)?'<lastmod>'+oldDates.get(origin+u)+'</lastmod>':''}</url>`).join('\n')+'\n</urlset>\n');
 const counts={};for(const c of all)counts[c.city.toLowerCase()]=(counts[c.city.toLowerCase()]||0)+1;
 const routes={};for(const c of all){routes[(c.city+', '+c.state).toLowerCase()]=c.route;if(counts[c.city.toLowerCase()]===1)routes[c.city.toLowerCase()]=c.route;}
 fs.writeFileSync(path.join(OUT,'assets/city-routes.js'),'window.PIMC_CITY_ROUTES='+json(routes)+';\n');
 function wire(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())wire(f);else if(e.name==='index.html'){const h=fs.readFileSync(f,'utf8').replace('<div id="site-header"></div>','<div id="site-header">'+brandedShell.header+'</div>').replace('<div id="site-footer"></div>','<div id="site-footer">'+brandedShell.footer+'</div>').replace(/<script src="\/assets\/script.js"/g,'<script src="/assets/city-routes.js"></script><script src="/assets/script.js"');const route = "/"+path.relative(OUT,f).split(path.sep).join("/").replace(/index\.html$/,"");fs.writeFileSync(f,wireMarketing(h,route));}}}wire(OUT);
 fs.writeFileSync(path.join(OUT,'geography-manifest.json'),json({version:1,checked,states:states.length,cities:all.length,routes:all}));
 console.log(`Public site built: ${urls.length} indexable routes, ${states.length} state/D.C. hubs, ${all.length} city guides.`);
 return {states,all,urls};
}
if(require.main===module)build();
module.exports={build,stateRoute,cityRoute};
