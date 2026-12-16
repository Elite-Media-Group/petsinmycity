'use strict';
const fs = require('fs');
const path = require('path');
const creators = require('../content/pawlywood.json');
const esc = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
module.exports = function buildPawlywood(out) {
  const root = path.join(out, 'pawlywood');
  const home = path.join(root,'index.html');
  const template = fs.readFileSync(home,'utf8');
  const used = new Set();
  const cards = creators.map(c => {
    if (!/^[a-z0-9-]+$/.test(c.slug) || used.has(c.slug)) throw Error('Invalid Pawlywood slug');
    used.add(c.slug);
    const route = '/pawlywood/' + c.slug + '/';
    const photo = `<img src="${esc(c.image)}" width="590" height="466" alt="${esc(c.alt)}">`;
    const social = `<div class="watch">
      <a href="${esc(c.tiktok)}" target="_blank" rel="noopener noreferrer" aria-label="Watch ${esc(c.stars)} on TikTok (opens in new tab)">▶ TikTok ↗</a>
      <a href="${esc(c.instagram)}" target="_blank" rel="noopener noreferrer" aria-label="Watch ${esc(c.stars)} on Instagram (opens in new tab)">◎ Instagram ↗</a>
    </div>`;
    const origin='https://petsinmycity.com';
    const creator=c.creator||c.heading;
    const canonical=origin+route;
    const identity={'@type':'Person','@id':canonical+'#creator',name:creator,alternateName:'@'+c.handle,url:canonical,image:origin+c.image,sameAs:[c.instagram,c.tiktok,c.youtube].filter(Boolean)};
    const entries=[];
    for(const [network,items] of [['YouTube',c.videos],['TikTok',c.tiktoks||[]]]){
      for(const [id,title,description] of items){
        const yt=network==='YouTube';
        if(!(yt?/^[A-Za-z0-9_-]{11}$/:/^\d{18,20}$/).test(id))throw Error('Invalid post ID');
        const f=c.features?.[id];
        const slug=f?.slug||id;
        if(!/^[a-z0-9_-]+$/i.test(slug)||entries.some(v=>v.slug===slug))throw Error('Invalid or duplicate story slug');
        const link=route+slug+'/';
        const original=yt?'https://www.youtube.com/watch?v='+id:c.tiktok.replace(/\/$/,'')+'/video/'+id;
        const embed=yt?'https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1&rel=0':'https://www.tiktok.com/player/v1/'+id+'?autoplay=0&controls=1&rel=0';
        const image=yt?'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg':origin+c.image;
        const player=loading=>`<iframe title="${network}: ${esc(title)}" src="${esc(embed)}" loading="${loading}" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
        const external=yt ? '' : `<a href="${esc(original)}" target="_blank" rel="noopener noreferrer">Open on ${network} ↗</a>`;
        const card=`<figure>${player('lazy')}<figcaption>${f?'<a class="read" href="'+link+'">'+esc(title)+' →</a>':esc(title)}<span class="synopsis">${esc(description)}</span>${f?'<a class="storyLink" href="'+link+'">Read the story &amp; watch →</a>':''}${external}</figcaption></figure>`;
        entries.push({id,title,description,network,link,slug,f,original,embed,image,player,external,card});
      }
    }
    const stories=entries.filter(x=>x.f);
    const crumbs=v=>({'@type':'BreadcrumbList',itemListElement:[['Pawlywood',origin+'/pawlywood/'],[c.stars,canonical],...(v?[[v.title,origin+v.link]]:[])].map(([name,item],i)=>({'@type':'ListItem',position:i+1,name,item}))});
    function publish(url,title,description,image,main,graph,type){
      const meta=`<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-video-preview:-1">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')}</script>`;
      const html=template.replace(/<title>[\s\S]*?<meta property="og:image"[^>]*>/,()=>meta).replace(/<main[\s\S]*?<\/main>/,()=>main);
      const dir=path.join(out,new URL(url).pathname);
      fs.mkdirSync(dir,{recursive:true});
      fs.writeFileSync(path.join(dir,'index.html'),html);
    }
    const profileTitle=c.stars+' Videos with '+creator+' | Pawlywood';
    const profileDesc=c.profileDescription||c.intro;
    const gallery=(network,cls)=>entries.some(x=>x.network===network)?`<h2>${network} picks</h2><div class="reels ${cls}">${entries.filter(x=>x.network===network).map(x=>x.card).join('')}</div>`:'';
    const answers=(c.answers||[]).map(([q,a])=>'<h3>'+esc(q)+'</h3><p>'+esc(a)+'</p>').join('');
    const profile=`<main id="screen" class="profile">
      <a class="back" href="/pawlywood/">← All of Pawlywood</a>
      <h1>${esc(c.stars)}</h1>
      <article>${photo}<section><small>${esc(c.heading)} · @${esc(c.handle)}</small>
      <h2>${esc(c.storyTitle)}</h2>${c.story.map(p=>'<p>'+esc(p)+'</p>').join('')}</section></article>
      <div class="films"><p>Press play here or open a story for a closer look.</p>${gallery('YouTube','')}${gallery('TikTok','tiktoks')}</div>
      ${answers?'<section class="notes"><h2>Meet '+esc(c.stars)+'</h2>'+answers+(c.source?'<a href="'+esc(c.source)+'">Read the adoption story at Cole &amp; Marmalade ↗</a>':'')+'</section>':''}
      <div class="follow"><h2>Follow @${esc(c.handle)}</h2>${social}${c.youtube?'<p><a href="'+esc(c.youtube)+'">More on YouTube ↗</a></p>':''}</div>
    </main>`;
    publish(canonical,profileTitle,profileDesc,origin+c.image,profile,[crumbs(),identity,{'@type':'ProfilePage',url:canonical,name:profileTitle,description:profileDesc,mainEntity:{'@id':identity['@id']},hasPart:stories.map(x=>({'@id':origin+x.link+'#video'}))},{'@type':'ItemList',itemListElement:stories.map((x,i)=>({'@type':'ListItem',position:i+1,url:origin+x.link,name:x.f.title}))}],'profile');
    for(const v of stories){
      const {f,link,network,description}=v, url=origin+link;
      const related=f.related.map(id=>stories.find(x=>x.id===id));
      if(related.some(x=>!x||x===v))throw Error('Invalid related video');
      const video={'@type':'VideoObject','@id':url+'#video',name:f.title,description,embedUrl:v.embed,uploadDate:f.date,thumbnailUrl:f.thumbnail||v.image,sameAs:v.original,url,creator:{'@id':identity['@id']},inLanguage:'en',mainEntityOfPage:url};
      const story=`<main id="screen" class="profile story">
        <nav aria-label="Breadcrumb"><a class="back" href="/pawlywood/">Pawlywood</a> / <a class="back" href="${route}">${esc(c.stars)}</a></nav>
        <h1>${esc(f.title)}</h1>
        <article><div class="player">${v.player('eager')}</div><section>
        <small>${network} · <time datetime="${f.date}">${new Date(f.date+'T00:00:00Z').toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'})}</time></small>
        <p>By <a href="${route}">${esc(creator)} · @${esc(c.handle)}</a></p>
        <h2>${esc(f.question)}</h2><p>${esc(f.answer)}</p>${v.external}
        </section></article>
        <section class="notes"><h2>What to notice</h2><p>${esc(f.notice)}</p>
        <h2>${esc(f.question2)}</h2><p>${esc(f.answer2)}</p>
        <h2>Watch next</h2><ul>${related.map(x=>'<li><a href="'+x.link+'">'+esc(x.f.title)+'</a></li>').join('')}</ul>
        <a href="${route}">All ${esc(c.stars)} videos →</a></section>
      </main>`;
      publish(url,f.title+' | Pawlywood',description,v.image,story,[crumbs(v),identity,video,{'@type':'WebPage',name:f.title,url,description,mainEntity:{'@id':video['@id']},isPartOf:{'@id':canonical}}],'video.other');
    }
    return `<article>${photo}<section><small>★ &nbsp; IN THE SPOTLIGHT</small>
      <h2>${esc(c.heading)}<br>${esc(c.stars)}</h2>
      <p>${esc(c.intro).replace('@'+c.handle,'<strong>@'+esc(c.handle)+'</strong>')}</p>
      <a class="visit" href="${route}" aria-label="Meet ${esc(c.stars)} and watch videos">Meet the stars &amp; watch videos →</a>
      ${social}</section></article>`;
  });
  fs.writeFileSync(home,template.replace('<!-- creator cards -->',cards.join('\n')));
};
