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
    const videos = c.videos.map(([id,title,description]) => {
      if (!/^[A-Za-z0-9_-]{11}$/.test(id)) throw Error('Invalid video ID');
      return `<figure><iframe title="${esc(title)}" src="https://www.youtube-nocookie.com/embed/${id}?playsinline=1&amp;rel=0" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
      <figcaption>${esc(title)}${description ? '<span class="synopsis">'+esc(description)+'</span>' : ''}<a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a></figcaption></figure>`;
    }).join('\n');
    const shorts = (c.tiktoks || []).map(([id,title,description]) => {
      if (!/^\d{18,20}$/.test(id)) throw Error('Invalid TikTok post ID');
      return `<figure><iframe title="TikTok: ${esc(title)}" src="https://www.tiktok.com/player/v1/${id}?autoplay=0&amp;controls=1&amp;rel=0" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen; picture-in-picture" allowfullscreen></iframe>
      <figcaption>${esc(title)}${description ? '<span class="synopsis">'+esc(description)+'</span>' : ''}<a href="${esc(c.tiktok.replace(/\/$/,''))}/video/${id}" target="_blank" rel="noopener noreferrer">Open on TikTok ↗</a></figcaption></figure>`;
    }).join('\n');
    const profile = template.replace(/<title>.*?<\/title>/,'<title>'+esc(c.stars)+' | Pawlywood | Pets In My City</title>')
      .replace(/<meta name="description".*?>/,'<meta name="description" content="'+esc(c.intro)+'">')
      .replace('https://petsinmycity.com/pawlywood/"','https://petsinmycity.com'+route+'"')
      .replace('/pawlywood/trio.webp',esc(c.image))
      .replace(/<main[\s\S]*?<\/main>/, `<main id="screen" class="profile">
        <a class="back" href="/pawlywood/">← All of Pawlywood</a>
        <h1>${esc(c.stars)}</h1>
        <article>${photo}<section><small>${esc(c.heading)} · @${esc(c.handle)}</small>
        <h2>${esc(c.storyTitle)}</h2>${c.story.map(p=>'<p>'+esc(p)+'</p>').join('')}</section></article>
        <div class="films"><p>Press play to watch right here on Pets In My City.</p><h2>YouTube picks</h2><div class="reels">${videos}</div>
        ${shorts ? '<h2>TikTok picks</h2><div class="reels tiktoks">'+shorts+'</div>' : ''}</div>
        <div class="follow"><h2>Follow @${esc(c.handle)}</h2>${social}</div>
      </main>`);
    const dir = path.join(root,c.slug);
    fs.mkdirSync(dir,{recursive:true});
    fs.writeFileSync(path.join(dir,'index.html'),profile);
    return `<article>${photo}<section><small>★ &nbsp; IN THE SPOTLIGHT</small>
      <h2>${esc(c.heading)}<br>${esc(c.stars)}</h2>
      <p>${esc(c.intro).replace('@'+c.handle,'<strong>@'+esc(c.handle)+'</strong>')}</p>
      <a class="visit" href="${route}" aria-label="Meet ${esc(c.stars)} and watch videos">Meet the stars &amp; watch videos →</a>
      ${social}</section></article>`;
  });
  fs.writeFileSync(home,template.replace('<!-- creator cards -->',cards.join('\n')));
};
