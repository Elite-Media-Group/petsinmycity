'use strict';
const fs=require('fs');const path=require('path');const vm=require('vm');const {spawnSync}=require('child_process');const {JSDOM}=require('jsdom');
const ROOT=path.resolve(__dirname,'..');const OUT=path.join(ROOT,'dist');
const states=require('../content/geography/states.json');const {cityRoute,stateRoute}=require('./build-site');
const errors=[];
const legacyMarketing = /(?:hubspot\.com|hubspotusercontent\.net|hsforms\.(?:com|net)|hs-scripts\.com|hs-analytics\.net|hbspt\.forms|hs-form-frame)/i;
for(const asset of ['vet-request-client.js','city-routes.js','geography.js','site-shell.js']){try{new vm.Script(fs.readFileSync(path.join(OUT,'assets',asset),'utf8'));}catch(e){errors.push('Generated browser asset failed parsing: '+asset+' '+e.message);}}const pages=[];const titles=new Set();const descriptions=new Set();const canonicals=new Set();
function check(ok,message){if(!ok)errors.push(message);}
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else if(e.name==='index.html')pages.push(p);}}walk(OUT);
check(states.length===51,'Expected 50 states and D.C.');check(new Set(states.map(s=>s.code)).size===51,'Duplicate states');
for(const s of states){check(s.cities.length>0,'Empty state '+s.name);check(s.cities.some(c=>c.isCapital),'Missing capital '+s.name);check(fs.existsSync(path.join(OUT,stateRoute(s),'index.html')),'Missing state route '+s.name);
 for(const c of s.cities){check(fs.existsSync(path.join(OUT,cityRoute(s,c),'index.html')),'Missing city '+c.name);check(c.governmentUrl||s.governmentSource,'No official starting point '+c.name);for(const r of c.resources||[])check(r.url.startsWith('https://'),'Non-HTTPS local resource '+c.name);}}
// Keep DOM validation bounded: each worker exits after a small page batch.
if(!process.env.PIMC_PUBLIC_CHECK_CHILD){
 const combined=[];let indexable=0;
 for(const asset of ['script.js','analytics.js','vet-request-client.js']){
  check(!legacyMarketing.test(fs.readFileSync(path.join(OUT,'assets',asset),'utf8')),
   'Legacy marketing integration in '+asset);
 }
 for(let start=0;start<pages.length;start+=20){
  const result=spawnSync(process.execPath,[__filename],{env:{...process.env,PIMC_PUBLIC_CHECK_CHILD:'1',PIMC_PUBLIC_CHECK_START:String(start)},encoding:'utf8',maxBuffer:4*1024*1024});
  if(result.status!==0){console.error(result.stderr||result.stdout||'Public validation worker failed');process.exit(1);}
  const data=JSON.parse(result.stdout);combined.push(...data.metadata);indexable+=data.indexable;
 }
 for(const field of ['title','description','canonical']){const seen=new Set();for(const item of combined){if(field==='canonical'&&item.noindex)continue;const value=item[field];if(!value||seen.has(value))errors.push('Missing/duplicate '+field+' '+item.route);seen.add(value);}}
 if(errors.length){console.error(errors.join('\n'));process.exit(1);}
 console.log(`Public-site checks passed: ${pages.length} pages, ${indexable} indexable; all state/city routes, metadata, schema, consent, shared branding and local links checked.`);process.exit(0);
}
const start=Number(process.env.PIMC_PUBLIC_CHECK_START||0);pages.splice(0,start);pages.splice(20);const metadata=[];
const siteMap=fs.readFileSync(path.join(OUT,'sitemap.xml'),'utf8');let indexed=0;
for(const file of pages){const rel=path.relative(OUT,file);const route='/'+rel.replace(/index\.html$/,'').split(path.sep).join('/');const html=fs.readFileSync(file,'utf8');const dom=new JSDOM(html);const d=dom.window.document;
 check(!legacyMarketing.test(html),'Legacy marketing integration in '+rel);
 check(d.querySelectorAll('h1').length===1,'H1 count '+rel);const title=d.title;check(title&&!titles.has(title),'Missing/duplicate title '+rel);titles.add(title);
 const desc=d.querySelector('meta[name="description"]')?.content;check(desc&&!descriptions.has(desc),'Missing/duplicate description '+rel);descriptions.add(desc);
 const noindex=d.querySelector('meta[name="robots"]')?.content.includes('noindex');
 if(!noindex){indexed++;const canonical=d.querySelector('link[rel="canonical"]')?.href;check(canonical==='https://petsinmycity.com'+route,'Canonical mismatch '+rel);check(!canonicals.has(canonical),'Duplicate canonical '+rel);canonicals.add(canonical);check(siteMap.includes('<loc>'+canonical+'</loc>'),'Sitemap omission '+rel);}
 for(const script of d.querySelectorAll('script[type="application/ld+json"]')){try{const schema=JSON.parse(script.textContent);check(!script.textContent.includes('"LocalBusiness"'),'Unsubstantiated local business '+rel);check(!script.textContent.includes('/search/?q='),'Missing search action '+rel);check(schema!==null,'Empty schema '+rel);}catch(e){errors.push('Invalid JSON-LD '+rel);}}
 for(const a of d.querySelectorAll('a[href]')){const href=a.getAttribute('href');if(!href.startsWith('/')||href.startsWith('//')||href.startsWith('/.netlify/'))continue;const target=new URL(href,'https://petsinmycity.com');const disk=path.join(OUT,decodeURIComponent(target.pathname));check(fs.existsSync(disk)||fs.existsSync(disk+'.html'),'Broken internal path '+rel+' → '+href);}
 if(route.startsWith('/cities/')||route.startsWith('/states/')){check(!!d.querySelector('header .pimc-nav-logo img[src="/assets/logo.png"]'),'Missing established header branding '+rel);check(!!d.querySelector('footer.pimc-footer a[href="/privacy/"]'),'Missing established footer '+rel);}
 if(route.startsWith('/cities/')&&route!='/cities/'){check(html.includes('data-vet-lead'),'Missing consent-gated request form '+rel);check(!/Enroll within 14 days|founded in Seattle|most accident and illness pet insurance plans cover heartworm/i.test(html),'Unsupported legacy claim '+rel);check(!d.querySelector('#vet-consent')?.checked,'Consent checked '+rel);}
 metadata.push({route,title,description:desc,canonical:d.querySelector('link[rel="canonical"]')?.href,noindex:!!noindex});dom.window.close();}
check(fs.readFileSync(path.join(OUT,'robots.txt'),'utf8').includes('\nSitemap:'),'Invalid robots newlines');
for(const dir of ['research','docs','services','production','delivery','content','test','node_modules'])check(!fs.existsSync(path.join(OUT,dir)),'Internal directory published '+dir);
if(errors.length){console.error(errors.slice(0,80).join('\n'));console.error(errors.length+' public-site failures');process.exit(1);}console.log(JSON.stringify({indexable:indexed,metadata}));
