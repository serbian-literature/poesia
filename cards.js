'use strict';
let historyEvents=[];
const gallery=[
 ['sumanovic-pastirica','Sava Šumanović — Pastirica','The Shepherdess'],
 ['petrovic-ostrvo','Nadežda Petrović — Ostrvo ljubavi','Island of Love'],
 ['murat-proljece','Marko Murat — Proljeće','Spring'],
 ['petrovic-suncobran','Nadežda Petrović — Suncobran','Parasol'],
 ['petrovic-breza','Nadežda Petrović — Breza','Birch'],
 ['petrovic-put','Nadežda Petrović — Put','Road'],
 ['petrovic-kosutnjak','Nadežda Petrović — Košutnjak','Košutnjak'],
 ['ivanovic-vinogradar','Katarina Ivanović — Vinogradar','Vine grower']
];
const artBase='/theoria/art/design/gallery/';
function hashNum(s){let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return h}
function painting(id){let g=gallery[hashNum(id)%gallery.length];return '<div class="pcrop"><img loading="lazy" decoding="async" alt="" src="'+artBase+g[0]+'.jpg" style="object-position:50% '+(25+hashNum(id+'crop')%55)+'%" title="'+e(g[1])+'"></div>'}
function poesiaHero(){return '<section class="hero poetry-hero"><div><div class="hero-kicker">'+e(t('Digitalna čitaonica','Digital reading room'))+'</div><h1>Poesia</h1><p class="lede">'+e(t('Otkrijte srpsku autorsku poeziju, njene oblike, stihove i prevode.','Discover Serbian poetry, its forms, verses and translations.'))+'</p></div>'+art()+'</section>'}
const editorialOrder=["PW-ws-1592", "PW-ws-1771", "PW-exp-7b0b48b0ebb2", "PW-ws-1671", "PW-exp-af2b75f59072", "PW-ws-2037", "PW-ws-1673", "PW-exp-3b47011b351e", "PW-ws-1657", "PW-ws-1670", "PW-exp-2402ff3389d9", "PW-ws-12650", "PW-ws-11498", "PW-ws-8869", "PW-ws-20775", "PW-ws-8628", "PW-ws-13006", "PW-ws-60964", "PW-exp-45f24eff7862", "PW-exp-69fe3d7a485c", "PW-exp-d39a34105a18", "PW-ws-20777", "PW-ws-60867", "PW-ws-11492", "PW-exp-e438293180f5", "PW-exp-edfbe3f053fe", "PW-exp-79fbd95a5ff7", "PW-exp-58a313cf8bbb", "PW-exp-07768fc68920", "PW-exp-83a6065cc7b9", "PW-exp-6c388953c35f", "PW-ws-2035", "PW-ws-2038"];
const editorialRank=new Map(editorialOrder.map((id,i)=>[id,i]));
function priority(p){return editorialRank.get(p.id)??editorialOrder.length}
// Chronology presents publication evidence, never composition dates, bare source
// headings, author-index dates or an unverified modern reprint as first publication.
const publicationCache=new WeakMap();
const strictYear=v=>/^(?:[1-9]\d{3}|[1-9]\d{2})$/.test(String(v??''))&&+v<=2100?+v:null;
function publicationDate(p){
 if(publicationCache.has(p))return publicationCache.get(p);
 const cands=[],sv=sourceVersions(p),year=strictYear(p.first_publication_year),add=(y,k,url)=>{y=strictYear(y);if(y)cands.push({year:y,kind:k,url:url||''})};
 if(year)add(year,'first',sv.find(v=>v.year===year)?.source_url||sv[0]?.source_url);
 const dateKind=String(p.source_date_kind||'');
 if(['periodical_publication','print_edition_date'].includes(dateKind))add(p.source_dated_year,dateKind==='periodical_publication'?'periodical':'edition',sv.find(v=>strictYear(v.year)===strictYear(p.source_dated_year))?.source_url||sv[0]?.source_url);
 for(const v of sv){
  if(v.source_section==='Acta'||v.source_date_kind==='periodical_publication')add(v.year,'periodical',v.source_url);
  else if(v.source_date_kind==='print_edition_date')add(v.year||v.edition_year,'edition',v.source_url);
  else if(v.edition_date_basis&&/historical.*edition|historical.*collection|printed edition/i.test(v.edition_date_basis))add(v.edition_year||v.year,'edition',v.source_url);
 }
 // Only a dated edition/collection explicitly linked to this poem qualifies.
 // An author index is not an edition. A later collection whose year is unknown
 // cannot borrow the date of a first edition with different contents.
 for(const o of occurrences(p)){
  const c=collection(o.edition_id),cy=strictYear(c.year);
  if(!cy||!['collection','periodical','periodical_selection','standalone'].includes(c.type)||!c.contents?.some(x=>x.poem_id===p.id))continue;
  const witness=sv.find(v=>v.id===o.version_id)||sv.find(v=>v.edition_id===c.id);
  if(c.type==='periodical'||c.type==='periodical_selection')add(cy,'periodical',witness?.source_url||c.source_url);
  else if(witness&&strictYear(witness.year)===cy&&witness.source_date_kind!=='source_heading')add(cy,'edition',witness.source_url||c.source_url);
  else add(cy,'collection',o.source_occurrence_url||c.source_url);
 }
 const rank={first:0,periodical:1,edition:2,collection:3};
 const result=cands.sort((a,b)=>a.year-b.year||rank[a.kind]-rank[b.kind])[0]||null;
 publicationCache.set(p,result);return result;
}
function dateYear(p){return publicationDate(p)?.year||0}
const yearText=y=>String(y)+(lang==='en'?'':'.');
function yearKind(p){const kind=publicationDate(p)?.kind;return kind==='first'?t('Prvo objavljivanje','First publication'):kind==='periodical'?t('Objavljeno u periodici','Periodical publication'):kind==='edition'?t('Godina izdanja','Edition year'):kind==='collection'?t('Godina navedene zbirke','Cited collection year'):t('Godina objavljivanja nije utvrđena','Publication year not established')}
const alpha=(p,q)=>textTitle(p).localeCompare(textTitle(q),lang==='en'?'en':lang==='sr-Latn'?'sr-Latn':'sr-Cyrl');
function orderedPoems(ps,sort){return [...ps].sort((a,b)=>{let n=sort==='alpha'?alpha(a,b):sort==='date'?(dateYear(a)||9999)-(dateYear(b)||9999):sort==='author'?authorName(author(a.author_id)).localeCompare(authorName(author(b.author_id)),lang==='en'?'en':'sr-Cyrl'):priority(a)-priority(b);return n||alpha(a,b)||a.id.localeCompare(b.id)})}
const timelineView=r=>r.params.get('view')==='timeline';
function viewTools(r){return '<div class="work-view-toggle" role="group" aria-label="'+e(t('Prikaz pesama','Poem view'))+'">'+[['list',t('Spisak pesama','List of poems')],['timeline',t('Hronologija','Chronology')]].map(([id,label])=>{const q=new URLSearchParams(r.params);q.delete('p');q.delete('cyear');if(id==='timeline')q.set('view','timeline');else q.delete('view');const active=(id==='timeline')===timelineView(r);return '<a class="view-option'+(active?' active':'')+'" data-view="'+id+'" aria-current="'+(active?'true':'false')+'" href="'+e(hash(r.page,null,q))+'">'+e(label)+'</a>'}).join('')+'</div>'}
function sortTools(r){return '<div class="psort">'+(!timelineView(r)?'<label>'+e(t('Redosled','Sort'))+' <select id="sort-order">'+opts([['importance',t('Po važnosti (urednički izbor)','Editorial priority')],['alpha',t('Azbučno','Alphabetical')],['author',t('Po pesniku','Poet')],['date',t('Po godini objavljivanja','Publication year')]],r.params.get('sort')||'importance')+'</select></label>':'')+'<a class="compare-link" href="'+hash('pocetna',null,{translation:'two'})+'">'+e(t('Uporedi prevode','Compare translations'))+'</a></div>'}
function bindSort(r){const el=$('#sort-order');if(!el)return;el.onchange=ev=>{let q=new URLSearchParams(r.params);q.set('sort',ev.target.value);q.delete('p');change(r.page,null,q)}}
function timelineYearTools(rows,r){
 const groups=new Map();for(const [p] of rows){const y=dateYear(p);groups.set(y,(groups.get(y)||0)+1)}
 const sorted=[...groups].sort((a,b)=>(a[0]||9999)-(b[0]||9999)),known=rows.length-(groups.get(0)||0);
 const choices=sorted.map(([year,n])=>[String(year||'unknown'),(year?yearText(year):t('Godina nije utvrđena','Undated'))+' ('+number(n)+')']);
 return '<div class="chronology-tools"><div><p class="chronology-explainer">'+e(t('Pesme su poređane prema najranijoj zabeleženoj godini objavljivanja, izdanja ili navedene zbirke. Godina zbirke nije nužno godina prvog objavljivanja pesme. Datumi nastanka i neprovereni datumi iz indeksa nisu korišćeni kao datumi objavljivanja.','Poems are ordered by the earliest recorded publication, edition or cited collection year. A collection year is not necessarily a poem’s first publication. Composition dates and unverified index dates are not treated as publication dates.'))+'</p><p class="small chronology-count">'+e(t('Datovane prema objavljivanju ili izdanju','Dated by publication or edition'))+': '+number(known)+' · '+e(t('Godina nije utvrđena','Undated'))+': '+number(groups.get(0)||0)+'</p></div><label><span>'+e(t('Izaberite godinu','Choose a year'))+'</span><select id="chronology-year">'+opts([['',t('Sve godine','All years')],...choices],r.params.get('cyear')||'')+'</select></label></div>'
}
const slPoemAvailability=(p,id)=>{const all=sourceVersions(p),v=id&&all.some(x=>x.id===id)?all.filter(x=>x.id===id):all;if(v.some(full))return 'local';if(v.some(x=>x.stanzas?.length||x.text_path||x.text||x.lines?.length))return 'partial';return v.some(x=>x.source_url)?'external':'bibliographic'};
function poemCard(p,hit){
 const oc=occurrences(p)[0],co=collection(oc?.edition_id),a=author(p.author_id),params={};if(hit?.version)params.version=hit.version;if(hit?.line)params.line=hit.line;if(hit?.q)params.q=hit.q;if(oc)params.edition=oc.edition_id;if(!hit?.version&&route().params.get('translation')==='two'&&localEn(p).length>=2)params.mode='compare-en';
 const k=verseType(p),vt=k&&k!=='unknown'?verseLabel(k):'';
 return '<a data-sl-availability="'+slPoemAvailability(p,hit?.version)+'" class="pcard poem-card" href="'+e(hash('pesma',p.id,params))+'">'+painting(p.id)+'<div class="pbody"><small>'+e([vt,dateYear(p)?yearKind(p)+' · '+yearText(dateYear(p)):''].filter(Boolean).join(' · '))+'</small><h3>'+e(textTitle(p))+'</h3><p class="pby">'+e(authorName(a))+'</p>'+(p.incipit&&!p.untitled?'<p class="incipit">'+e(sn(p.incipit))+'</p>':'')+(hit?.text?'<div class="small">'+highlight(hit.text,hit.q)+'</div>':'')+'<div class="pfoot"><span>'+e(co.title?sn(co.title):'')+'</span><span class="tag">'+e(langLabels(p))+(localEn(p).length>=2?' · '+localEn(p).length+' EN':'')+'</span></div></div></a>'
}
function poemResults(rows,r){
 if(!timelineView(r))return '<div class="grid poem-grid">'+rows.map(([p,h])=>rowPoem(p,h)).join('')+'</div>';
 const gs=new Map();for(const [p,h] of rows){const y=dateYear(p);if(!gs.has(y))gs.set(y,[]);gs.get(y).push([p,h])}
 const historical=y=>Array.isArray(historyEvents)?historyEvents.filter(ev=>ev.year===y&&ev.source_url&&ev.event_sr&&ev.event_en).sort((a,b)=>(a.scope==='sr'?0:1)-(b.scope==='sr'?0:1)):[];
 return [...gs.entries()].sort((a,b)=>(a[0]||9999)-(b[0]||9999)).map(([y,arr])=>'<section class="ptimeline'+(!y?' undated':'')+'" aria-label="'+e(y?yearText(y):t('Godina nije utvrđena','Undated'))+'"><div class="ptimeline-marker"><h3>'+e(y?yearText(y):t('Godina nije utvrđena','Undated'))+'</h3>'+historical(y).map(ev=>'<p class="phistory"><span class="history-icon" role="img" aria-label="'+e(t(ev.scope==='sr'?'Srpska istorija':'Svetska istorija',ev.scope==='sr'?'Serbian history':'World history'))+'">'+(ev.scope==='sr'?'<img src="/theoria/art/icons/serbia.svg" alt="">':'🌍')+'</span>'+openLink(ev.source_url,t(ev.event_sr,ev.event_en))+'</p>').join('')+'</div><div class="grid poem-grid">'+arr.map(([p,h])=>rowPoem(p,h)).join('')+'</div></section>').join('')
}
// Authentic portrait is substantive content, never a decorative-card strip.
const safePoetPortrait=a=>typeof a.portrait==='string'&&(/^https:\/\//i.test(a.portrait)||/^\/?[\w-]+(?:\/[\w.%()-]+)+\.(?:jpe?g|png|webp|avif)$/i.test(a.portrait))&&/^https:\/\//i.test(a.portrait_source||a.portrait_source_url||'')?a.portrait:'';
const poetPortraitSource=a=>a.portrait_source||a.portrait_source_url||'';
function poetPortraitCredit(a){const src=safePoetPortrait(a);if(!src)return '';const credit=String(lang==='en'?(a.portrait_credit_en||a.portrait_credit||''):(a.portrait_credit_sr||a.portrait_credit||''));const kind=a.portrait_kind==='document_facsimile'?t('Izvor faksimila','Facsimile source'):t('Izvor portreta','Portrait source');return '<p class="poet-portrait-credit">'+(credit?e(credit)+' · ':'')+openLink(poetPortraitSource(a),kind)+'</p>'}
function poetPic(a){
 const src=safePoetPortrait(a),name=authorName(a),initials=String(name).trim().split(/\s+/).filter(Boolean).slice(0,2).map(x=>Array.from(x)[0]).join(''),missing=t('Portret nije dostupan','Portrait unavailable');
 const alt=a.portrait_kind==='document_facsimile'?t('Faksimil dela: ','Facsimile of a work by '):a.portrait_kind==='group_photo'?t('Grupna fotografija: ','Group photograph featuring '):a.portrait_kind==='stamp'?t('Poštanska marka: ','Postage stamp featuring '):t('Portret: ','Portrait of ');
 return '<div class="poet-portrait"><div class="poet-portrait-placeholder" '+(src?'aria-hidden="true"':'role="img" aria-label="'+e(missing)+'"')+'><span aria-hidden="true">'+e(initials)+'</span><small aria-hidden="true">'+e(missing)+'</small></div>'+(src?'<img class="poet-authentic-image" loading="lazy" decoding="async" alt="'+e(alt+name)+'" src="'+e(src)+'">':'')+'</div>';
}
function bindPoetPortraits(root){
 for(const img of root.querySelectorAll('.poet-authentic-image')){const unavailable=()=>{img.hidden=true;const placeholder=img.parentElement.querySelector('.poet-portrait-placeholder');placeholder?.removeAttribute('aria-hidden');placeholder?.setAttribute('role','img');placeholder?.setAttribute('aria-label',t('Portret nije dostupan','Portrait unavailable'));const shell=img.closest('.poet-card-shell,.profile');shell?.querySelector('.poet-portrait-credit')?.setAttribute('hidden','');shell?.classList.remove('has-credit');};img.addEventListener('error',unavailable,{once:true});if(img.complete&&!img.naturalWidth)unavailable()}
 for(const shell of root.querySelectorAll('.poet-card-shell'))shell.addEventListener('click',ev=>{if(!ev.defaultPrevented&&ev.button===0&&!ev.target.closest('a,button,input,select,textarea')&&!String(window.getSelection?.()||'').trim())shell.querySelector('.poet-card-link')?.click()})
}

const verseCache=new Map(),countsCache=new Map();
function syllables(s){let n=0;for(let word of toLatin(s).toLowerCase().match(/[a-zčćđšž]+/g)||[]){n+=(word.match(/[aeiou]/g)||[]).length;let re=/(?<![aeiou])r(?![aeiou])/g;for(const m of word.matchAll(re))if(word.length>1)n++}return n}
function sourceLines(p){if(verseCache.has(p.id))return verseCache.get(p.id);const v=sourceVersions(p).find(full);if(v?.prose_poem){verseCache.set(p.id,[]);return []}const lines=PoesiaVerseLayout.apply(v,data.verseLayout).stanzas.flatMap(s=>s.lines||[]).filter(l=>l.text?.trim()&&l.kind!=='paratext'&&!l.paratext);const rows=lines.map(l=>({p,v,l,n:syllables(l.text)}));verseCache.set(p.id,rows);return rows}
function verseType(p){if(countsCache.has(p.id))return countsCache.get(p.id);const counts=new Map(),a=sourceLines(p).filter(x=>x.n>0);a.forEach(x=>counts.set(x.n,(counts.get(x.n)||0)+1));let best=[...counts].sort((a,b)=>b[1]-a[1])[0],k=!best?'unknown':best[1]===a.length?String(best[0]):best[1]/a.length>=.8?'mostly-'+best[0]:'mixed';countsCache.set(p.id,k);return k}
const verseLabel=k=>k==='unknown'?t('Neutvrđeno','Unknown'):k==='mixed'?t('Mešovita dužina','Mixed lengths'):k.startsWith('mostly-')?t('Pretežno','Predominantly')+' '+k.slice(7)+' '+t('slogova','syllables'):k+' '+t('slogova','syllables');
function verseOptions(){let keys=[...new Set(data.poems.map(verseType))];return keys.sort((a,b)=>(parseInt(a.replace('mostly-',''))||99)-(parseInt(b.replace('mostly-',''))||99)||a.localeCompare(b)).map(k=>[k,verseLabel(k)])}
function versePage(r){const q=r.params,ps=data.poems.filter(p=>!q.get('author')||p.author_id===q.get('author')),rows=ps.flatMap(sourceLines).filter(x=>x.n>0),counts=new Map();rows.forEach(x=>counts.set(x.n,(counts.get(x.n)||0)+1));const sorted=[...counts].sort((a,b)=>a[0]-b[0]),max=Math.max(1,...counts.values()),length=q.get('n'),s=q.get('q')||'',hits=rows.filter(x=>(!length||+length===x.n)&&(!s||norm(x.l.text).includes(norm(s)))),pg=Math.max(1,Math.min(Math.ceil(hits.length/80)||1,Number(q.get('p'))||1));const examples=({p,v,l,n})=>'<a target="_blank" rel="noopener" href="'+hash('pesma',p.id,{version:v.id,line:l.id})+'"><b>'+e(sn(l.text))+'</b><small>'+e(textTitle(p))+' · '+e(authorName(author(p.author_id)))+' · '+n+'</small></a>';const pageLink=i=>{const p=new URLSearchParams(q);p.set('p',i);return hash('stihovi',null,p)};main.innerHTML='<h1>'+e(t('Stihovi','Verses'))+'</h1><p class="lede">'+e(t('Raspodela dužine stihova u digitalizovanim pesmama. Broj slogova je automatska procena i nije proveren metrički opis.','Verse length distribution in digitised poems. Syllable counts are automatic estimates, not verified metrical descriptions.'))+'</p><div class="stats"><div class="stat poesia-stat-card">'+painting('poesia-stat')+'<div class="poesia-stat-body"><strong>'+rows.length.toLocaleString('sr-Latn')+'</strong>'+e(t('Stihovi','Verses'))+'</div></div><div class="stat poesia-stat-card">'+painting('poesia-stat')+'<div class="poesia-stat-body"><strong>'+sorted.length+'</strong>'+e(t('Različite dužine','Distinct lengths'))+'</div></div></div><div class="poesia-verse-layout'+(length?' verse-split-open':'')+'"><div><div class="verse-bars">'+sorted.map(([n,c])=>'<button data-n="'+n+'" aria-pressed="'+(String(n)===length)+'"><span>'+n+'</span><i style="width:'+100*c/max+'%"></i><small>'+c.toLocaleString('sr-Latn')+'</small></button>').join('')+'</div><form id="verse-filter" class="search-form"><select name="author">'+opts([['',t('Svi pesnici','All poets')],...data.authors.map(a=>[a.id,authorName(a)])],q.get('author'))+'</select><select name="n">'+opts([['',t('Sve dužine','All lengths')],...sorted.map(([n])=>[n,n+' '+t('slogova','syllables')])],length)+'</select><input name="q" value="'+e(s)+'" placeholder="'+e(t('Pretraži stih','Find a verse'))+'"><button class="button primary">'+e(t('Traži','Search'))+'</button></form></div><section class="verse-examples-pane" aria-label="'+e(t('Primeri stihova','Verse examples'))+'">'+(length?'<div class="verse-examples-head"><h2>'+e(length+' '+t('slogova','syllables'))+'</h2><button class="button" id="verse-close" aria-label="'+e(t('Zatvori primere','Close examples'))+'">×</button></div>':'')+'<h2>'+hits.length.toLocaleString('sr-Latn')+' '+e(t('stihova','verses'))+'</h2><div class="verse-list">'+hits.slice((pg-1)*80,pg*80).map(examples).join('')+'</div><div class="paginator">'+(pg>1?link(pageLink(pg-1),'← '+t('Prethodna','Previous')):'')+'<span>'+pg+' / '+(Math.ceil(hits.length/80)||1)+'</span>'+(pg*80<hits.length?link(pageLink(pg+1),t('Sledeća','Next')+' →'):'')+'</div></section></div>';const close=$('#verse-close');if(close)close.onclick=()=>{const p=new URLSearchParams(q);p.delete('n');p.delete('p');change('stihovi',null,p)};$('#verse-filter').onsubmit=ev=>{ev.preventDefault();change('stihovi',null,new URLSearchParams([...new FormData(ev.currentTarget)].filter(([k,v])=>v)))};$$('[data-n]').forEach(b=>b.onclick=()=>{const p=new URLSearchParams(q);String(b.dataset.n)===length?p.delete('n'):p.set('n',b.dataset.n);p.delete('p');change('stihovi',null,p)})}
