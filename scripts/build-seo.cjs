// Generate static SEO pages from posts.json; no external dependencies.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2] || '.');
function buildSEO(files){
 const base="https://subinpartners.github.io/an-myungsook-website/";
 const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const json=x=>JSON.stringify(x).replace(/</g,"\\u003c");
 const date=x=>/^\d{4}-\d{2}-\d{2}$/.test(x||"");
 const fmt=x=>date(x)?x.split("-").map((v,i)=>i?Number(v):v).join(". ")+".":x||"";
 const posts=JSON.parse(files["story/posts.json"]);
 if(!Array.isArray(posts))throw Error("posts.json must be an array");
 const ids=new Set;for(const p of posts){if(!p||!/^[A-Za-z0-9_-]+$/.test(p.id||"")||ids.has(p.id)||["index","post","admin"].includes(p.id)||!p.title||!date(p.date)||typeof p.body!=="string")throw Error("Invalid or duplicate post ID: "+p?.id);ids.add(p.id);}
 posts.sort((a,b)=>b.date.localeCompare(a.date));
 const legacy=new Set(["market-four-signals-20261111","first-story-20260829"]);
 const out={};const href=p=>p.id+".html";const url=p=>base+"story/"+href(p);
 const tags=p=>Array.isArray(p.tags)&&p.tags.length?`<div class="tags">${p.tags.map(t=>`<span class="tag">${esc(t)}</span>`).join("")}</div>`:"";
 const safeHref=x=>{try{const u=new URL(x,base+"story/");return ["https:","http:"].includes(u.protocol)?u.href:null}catch{return null}};
 const ld=x=>`<script type="application/ld+json">${json(x)}</script>`;
 const desc=p=>String(p.description||p.summary||p.body.replace(/\s+/g," ").slice(0,160)).slice(0,160);
 const image=p=>p.image&&/^assets\/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)$/.test(p.image.src)?p.image:null;
 function renderBody(p){
  const blocks=p.body.replace(/\r\n/g,"\n").split(/\n\s*\n/).map(b=>b.trim()).filter(Boolean).map(b=>b.split("\n").every(l=>/^- /.test(l.trim()))?`<ul>${b.split("\n").map(l=>`<li>${esc(l.trim().slice(2))}</li>`).join("")}</ul>`:/^## /.test(b)?`<h2>${esc(b.slice(3).trim())}</h2>`:`<p>${esc(b)}</p>`);
  const im=image(p);if(im){const after=Number.isInteger(im.afterBlock)&&im.afterBlock>0?im.afterBlock:1;blocks.splice(after,0,`<img src="${esc(im.src)}" alt="${esc(im.alt)}" decoding="async" style="max-width:100%;height:auto;display:block">`)}
  return `<div class="body">${blocks.join("\n")}</div>`;
 }
 const template=files["story/post.html"];
 for(const [i,p] of posts.entries()){
  if(legacy.has(p.id)&&files["story/"+href(p)])continue;
  const title=p.title+" — 안명숙의 이야기", author=p.author||"안명숙", im=image(p), imageUrl=base+(im?"story/"+im.src:"portrait.jpg");
  const faq=(Array.isArray(p.faq)?p.faq:[]).filter(f=>f&&f.q&&f.a);
  const sources=(Array.isArray(p.sources)?p.sources:[]);
  const schema={"@context":"https://schema.org","@type":"BlogPosting",headline:p.title,description:desc(p),datePublished:p.date,dateModified:date(p.updated)?p.updated:p.date,mainEntityOfPage:url(p),url:url(p),inLanguage:"ko",author:{"@type":"Person",name:author,...(author==="안명숙"?{"@id":base+"#person",url:base+"about.html"}:{})},image:[imageUrl],keywords:(p.tags||[]).join(", ")};
  const meta=`<title>${esc(title)}</title>\n<meta name="description" content="${esc(desc(p))}">\n<meta name="author" content="${esc(author)}">\n<meta property="og:type" content="article">\n<meta property="og:title" content="${esc(title)}">\n<meta property="og:description" content="${esc(desc(p))}">\n<meta property="og:url" content="${esc(url(p))}">\n<meta property="og:image" content="${esc(imageUrl)}">\n<meta name="twitter:card" content="summary_large_image">\n<link rel="canonical" href="${esc(url(p))}">\n${ld(schema)}\n${ld({"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"이야기",item:base+"story/"},{"@type":"ListItem",position:2,name:p.title,item:url(p)}]})}`;
  const head=`<header class="post-head"><time datetime="${esc(p.date)}">${esc(fmt(p.date))}</time><h1>${esc(p.title)}</h1>${p.author||p.updated&&p.updated!==p.date?`<div class="meta">${p.author?`<span>${esc(p.author)}</span>`:""}${p.updated&&p.updated!==p.date?`<span>수정 ${esc(fmt(p.updated))}</span>`:""}</div>`:""}${tags(p)}</header>`;
  const f=faq.length?`<section class="faq"><h2>자주 묻는 질문</h2>${faq.map(o=>`<details><summary>${esc(o.q)}</summary><p>${esc(o.a)}</p></details>`).join("")}</section>`:"";
  const refs=sources.length?`<section class="sources"><h2>참고·출처</h2><ol>${sources.map(o=>{const u=o?.url&&safeHref(o.url);return `<li>${u?`<a href="${esc(u)}" rel="noopener" target="_blank">${esc(o.title||o.url)}</a>`:esc(o?.title||o)}</li>`}).join("")}</ol></section>`:"";
  const cell=(p,cls,label)=>p?`<a class="${cls}" href="${href(p)}"><div class="dir">${label}</div><div class="pn-title">${esc(p.title)}</div></a>`:"<span></span>";
  const pn=posts.length>1?`<nav class="pn">${cell(posts[i+1],"prev","이전 글")}${cell(posts[i-1],"next","다음 글")}</nav>`:"";
  let h=template.replace(/<meta name="generated-posts"[^>]*>\s*/,"").replace(/<title>[\s\S]*?<\/title>\s*<meta name="description"[\s\S]*?<meta property="og:url"[^>]*>/,meta).replace(/<link rel="canonical" href="[^"]*post\.html">\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/,"");
  h=h.replace('<main id="main"></main>',`<main id="main"><article>${head}<hr class="rule">${renderBody(p)}${f}${refs}${pn}</article></main>`).replace(/<script>\s*\(function\(\)\{[\s\S]*?<\/script>/,"");
  if(!h.includes(`<h1>${esc(p.title)}</h1>`)||!h.includes(`href="${url(p)}"`))throw Error("Template mismatch "+p.id);
  out["story/"+href(p)]="<!-- Generated by scripts/build-seo.cjs; do not edit directly -->\n"+h;
 }
 const generated=esc(posts.map(p=>p.id).join(" "));
 const list=posts.map(p=>`<li class="card"><a href="${href(p)}"><time datetime="${esc(p.date)}">${esc(fmt(p.date))}</time><h2>${esc(p.title)}</h2>${p.summary?`<p class="summary">${esc(p.summary)}</p>`:""}${tags(p)}</a></li>`).join("");
 const latest=posts.slice(0,3).map(p=>`<a class="story-card latest-card" href="story/${href(p)}"><time class="category" datetime="${esc(p.date)}">${esc(p.date)}</time><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p><span class="read">이야기 읽기 ↗</span></a>`).join("");
 let archive=files["story/index.html"].replace(/<ul class="list" id="list"[^>]*>[\s\S]*?<\/ul>/,`<ul class="list" id="list" data-generated="${generated}">${list}</ul>`);
 archive=archive.replace(/p\.url \? String\(p\.url\) : \(\["market-four-signals-20261111","first-story-20260829"\]\.includes\(p\.id\) \? encodeURIComponent\(p\.id\) \+ '\.html' : 'post\.html\?id=' \+ encodeURIComponent\(p\.id \|\| ''\)\)/,"(list.dataset.generated || '').split(' ').includes(p.id) ? encodeURIComponent(p.id) + '.html' : 'post.html?id=' + encodeURIComponent(p.id || '')");
 archive=archive.replace(/if \(!list\.children\.length\) (?=list\.replaceWith)/g,"").replace("list.replaceWith(el('div','error','글 목록을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.'));","if (!list.children.length) list.replaceWith(el('div','error','글 목록을 불러오지 못했습니다. 잠시 후 새로고침해 주세요.'));");
 out["story/index.html"]=archive;
 out["index.html"]=files["index.html"].replace(/<div class="story-grid" id="latest-posts"[^>]*>[\s\S]*?<\/div>/,`<div class="story-grid" id="latest-posts" aria-live="polite" data-generated="${generated}">${latest}</div>`);
 out["script.js"]=files["script.js"].replace(/post\.url \? new URL\(String\(post\.url\), new URL\('story\/', location\.href\)\)\.href\s*: \(\["market-four-signals-20261111","first-story-20260829"\]\.includes\(post\.id\) \? 'story\/' \+ encodeURIComponent\(post\.id\) \+ '\.html' : 'story\/post\.html\?id=' \+ encodeURIComponent\(post\.id \|\| ''\)\)/,"(latestPosts.dataset.generated || '').split(' ').includes(post.id) ? 'story/' + encodeURIComponent(post.id) + '.html' : 'story/post.html?id=' + encodeURIComponent(post.id || '')").replace(/if \(!latestPosts\.children\.length\) (?=latestPosts\.replaceChildren)/g,"").replace("latestPosts.replaceChildren(textElement('p', 'muted', '이야기를 불러오지 못했습니다. 잠시 후 다시 방문해주세요.'));","if (!latestPosts.children.length) latestPosts.replaceChildren(textElement('p', 'muted', '이야기를 불러오지 못했습니다. 잠시 후 다시 방문해주세요.'));");
 // Keep old query-string URLs working. Use the static counterpart only if the manifest confirms it exists.
 out["story/post.html"]=template.replace("var post = posts[idx];\n    setMeta(post);","var post = posts[idx];\n    var generated = document.querySelector('meta[name=\"generated-posts\"]');\n    if (generated && generated.content.split(' ').includes(post.id)) {\n      location.replace(encodeURIComponent(post.id) + '.html' + location.hash);\n      return;\n    }\n    setMeta(post);").replace(/<meta name="generated-posts"[^>]*>\s*/,"").replace("</head>",`<meta name="generated-posts" content="${generated}">\n</head>`);
 // Idempotent: rebuild from previous generated versions without adding duplicate redirect code.
 if((out["story/post.html"].match(/var generated = document.querySelector/g)||[]).length>1)throw Error("duplicate redirect");
 out["sitemap.xml"]=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${["","about.html","contact.html","story/"].map(p=>`  <url><loc>${base+p}</loc></url>`).concat(posts.map(p=>`  <url><loc>${url(p)}</loc><lastmod>${date(p.updated)?p.updated:p.date}</lastmod></url>`)).join("\n")}\n</urlset>\n`;
 return out;
}
const names = ['index.html','script.js','story/index.html','story/post.html','story/posts.json','story/market-four-signals-20261111.html','story/first-story-20260829.html'];
const files = Object.fromEntries(names.filter(n=>fs.existsSync(path.join(root,n))).map(n=>[n,fs.readFileSync(path.join(root,n),'utf8')]));
const output = buildSEO(files);
for (const name of fs.readdirSync(path.join(root,'story'))) {
  const rel = 'story/' + name;
  if (name.endsWith('.html') && !Object.hasOwn(output,rel) && fs.readFileSync(path.join(root,rel),'utf8').startsWith('<!-- Generated by scripts/build-seo.cjs;')) fs.unlinkSync(path.join(root,rel));
}
for (const [name, content] of Object.entries(output)) fs.writeFileSync(path.join(root,name),content,'utf8');
const posts=JSON.parse(files['story/posts.json']);
for (const p of posts) {
  if (!fs.existsSync(path.join(root,'story',p.id+'.html'))) throw Error('Missing article: '+p.id);
  if (p.image && /^assets\\/[A-Za-z0-9_-]+\\.(?:jpg|jpeg|png|webp)$/.test(p.image.src) && !fs.existsSync(path.join(root,'story',p.image.src))) throw Error('Missing image: '+p.image.src);
}
console.log('SEO: '+posts.length+' articles, '+(posts.length+4)+' sitemap URLs');
