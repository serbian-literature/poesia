/* Extend the native Poesia parallel view. Stanza links are only the explicit
 * source_line_ids of the selected source/translation witnesses; no ordinal fallback. */
(function(root){'use strict';
const safeRead=(k,d)=>{try{return localStorage.getItem(k)||d}catch{return d}},safeWrite=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const clamp=(n,l,h)=>Math.max(l,Math.min(h,n)),range=e=>Math.max(0,e.scrollHeight-e.clientHeight);
const references=st=>new Set([...st.querySelectorAll('.verse')].flatMap(n=>[n.dataset.line,...String(n.dataset.sourceLines||'').split(' ')].filter(Boolean)));
function mount(reader,t,left,right){
 if(!reader?.classList.contains('both'))return null;const cols=[...reader.querySelectorAll(':scope > .verse-column')];if(cols.length!==2)return null;
 const groups=cols.map(c=>[...c.querySelectorAll('.stanza')]),pairs=[];
 // Explicit source identity must be shared (original/translation, or two
 // translations of that exact original). Do not infer across editions.
 const sameSource=left&&right&&(left.id===right.source_version_id||right.id===left.source_version_id||left.source_version_id&&left.source_version_id===right.source_version_id);
 if(sameSource){
  const ids=new Map();groups[0].forEach((s,i)=>references(s).forEach(id=>{if(!ids.has(id))ids.set(id,new Set());ids.get(id).add(i)}));
  const candidates=[];groups[1].forEach((s,j)=>{const matched=new Set([...references(s)].flatMap(id=>[...(ids.get(id)||[])]));if(matched.size===1)candidates.push([[...matched][0],j])});
  const multiplicity=new Map();candidates.forEach(([i])=>multiplicity.set(i,(multiplicity.get(i)||0)+1));let last=-1;for(const [i,j] of candidates){if(multiplicity.get(i)!==1||i<=last)continue;pairs.push([i,j]);last=i}
 }
 const panel=document.createElement('div');panel.className='poesia-parallel-options';panel.setAttribute('role','group');panel.setAttribute('aria-label',t('Podešavanja uporednog čitanja','Parallel reading settings'));
 const ml=document.createElement('label'),select=document.createElement('select');ml.textContent=t('Skrolovanje','Scrolling');select.className='poesia-parallel-mode';select.setAttribute('aria-label',ml.textContent);
 const opts=[['linked',t('Zaključano po povezanim strofama','Locked by linked stanzas')],['independent',t('Odvojeno','Independent')],['proportional',t('Zaključano proporcionalno','Locked proportionally')]];
 for(const [v,l] of opts){const o=document.createElement('option');o.value=v;o.textContent=l;select.append(o)}select.options[0].disabled=!pairs.length;ml.append(select);
 const wl=document.createElement('label'),wt=document.createElement('span'),width=document.createElement('input');width.className='poesia-parallel-width';width.type='range';width.step='5';width.setAttribute('aria-label',t('Širina levog panela','Left pane width'));wl.append(wt,width);
 const reset=document.createElement('button');reset.className='button poesia-parallel-reset';reset.type='button';reset.textContent='50 : 50';reset.setAttribute('aria-label',t('Jednake širine panela','Equal pane widths'));
 const status=document.createElement('p');status.className='poesia-parallel-status';status.setAttribute('aria-live','polite');panel.append(ml,wl,reset,status);reader.before(panel);
 const widthKey='poesia-parallel-width-v1',modeKey='poesia-parallel-mode-v1-'+left?.id+'-'+right?.id,media=matchMedia('(max-width:540px)');
 function limits(){width.min=media.matches?'40':'30';width.max=media.matches?'60':'70'}limits();width.value=clamp(Number(safeRead(widthKey,'50'))||50,+width.min,+width.max);
 const applyWidth=()=>{reader.classList.add('poesia-parallel-adjustable');reader.style.setProperty('--poesia-left',width.value+'fr');reader.style.setProperty('--poesia-right',(100-+width.value)+'fr');wt.textContent=t('Širina levog panela: ','Left pane width: ')+width.value+'%';width.setAttribute('aria-valuetext',width.value+'%')};applyWidth();
 let mode='proportional',active=0,disposed=false,frame=0,lastWidth=-1,hold=false;const expected=new WeakMap(),pads=cols.map((c,i)=>{const p=document.createElement('div');p.className='alignment-pad';p.setAttribute('aria-hidden','true');groups[i][0]?.before(p);return p});
 const clear=()=>{groups.flat().forEach(s=>s.style.minHeight='');pads.forEach(p=>p.style.height='0px')};
 // Existing reader alignment is retained only at source-ID-supported anchors.
 function layout(){if(disposed||!reader.isConnected||mode!=='linked')return;clear();if(!pairs.length)return;const [a,b]=pairs[0],tops=[groups[0][a].getBoundingClientRect().top,groups[1][b].getBoundingClientRect().top],gap=tops[0]-tops[1];if(Math.abs(gap)>.5)pads[gap<0?0:1].style.height=Math.abs(gap)+'px';
  for(let k=0;k+1<pairs.length;k++){const [i,j]=pairs[k],[ii,jj]=pairs[k+1],delta=(groups[0][ii].getBoundingClientRect().top-groups[0][i].getBoundingClientRect().top)-(groups[1][jj].getBoundingClientRect().top-groups[1][j].getBoundingClientRect().top);if(Math.abs(delta)<.75)continue;const short=delta<0?0:1,last=groups[short][(short?jj:ii)-1];if(last)last.style.minHeight=(last.getBoundingClientRect().height+Math.abs(delta))+'px'}
 }
 const allLines=cols.map(c=>[...c.querySelectorAll('.verse')]);
 function capture(){return cols.map((c,i)=>{const viewport=mode==='linked'?reader:c,top=viewport.getBoundingClientRect().top+12,n=allLines[i].find(x=>x.getBoundingClientRect().bottom>top);return n?{id:n.dataset.line,offset:n.getBoundingClientRect().top-viewport.getBoundingClientRect().top}:null})}
 function changeScroll(el,n){n=clamp(n,0,range(el));if(Math.abs(el.scrollTop-n)<1)return;el.scrollTop=n;expected.set(el,el.scrollTop)}
 function restore(saved){if(mode==='linked'){const a=saved[active],n=a&&allLines[active].find(x=>x.dataset.line===a.id);if(n)changeScroll(reader,reader.scrollTop+n.getBoundingClientRect().top-reader.getBoundingClientRect().top-a.offset)}else cols.forEach((c,i)=>{const a=saved[i],n=a&&allLines[i].find(x=>x.dataset.line===a.id);if(n)changeScroll(c,c.scrollTop+n.getBoundingClientRect().top-c.getBoundingClientRect().top-a.offset)})}
 function map(i){if(mode!=='proportional'||hold||disposed||!range(cols[i]))return;changeScroll(cols[1-i],cols[i].scrollTop/range(cols[i])*range(cols[1-i]))}
 const updateStatus=()=>{status.textContent=(pairs.length?t('Strofe povezane oznakama izvornog stiha: ','Stanzas linked by source-line IDs: ')+pairs.length+'.':t('Veze između izabranih verzija nisu potvrđene.','Correspondence is not verified for the selected versions.'))+(mode==='proportional'?' '+t('Proporcionalni režim prati samo položaj.','Proportional mode follows position only.'):'')};
 function choose(next,initial=false){if(next==='linked'&&!pairs.length)next='proportional';if(!['linked','proportional','independent'].includes(next))next='proportional';const saved=initial?null:capture();hold=true;clear();mode=next;select.value=next;reader.classList.toggle('poesia-parallel-separated',next!=='linked');reader.scrollTop=0;cols.forEach(c=>{c.scrollTop=0});if(mode==='linked')layout();if(saved)restore(saved);hold=false;map(active);updateStatus()}
 const onScroll=cols.map((c,i)=>()=>{const y=expected.get(c);if(y!==undefined){expected.delete(c);if(Math.abs(c.scrollTop-y)<=1.5)return}active=i;map(i)});const focus=cols.map((c,i)=>()=>{active=i});cols.forEach((c,i)=>{c.addEventListener('scroll',onScroll[i],{passive:true});c.addEventListener('pointerdown',focus[i]);c.addEventListener('focusin',focus[i])});
 function changeWidth(v,store=true){const saved=capture();hold=true;limits();width.value=clamp(Number(v)||50,+width.min,+width.max);applyWidth();if(store)safeWrite(widthKey,width.value);if(mode==='linked')layout();restore(saved);hold=false;map(active)}
 width.addEventListener('input',()=>changeWidth(width.value));reset.addEventListener('click',()=>changeWidth(50));select.addEventListener('change',()=>{safeWrite(modeKey,select.value);choose(select.value)});
 const refresh=()=>{if(frame||disposed)return;frame=requestAnimationFrame(()=>{frame=0;if(!reader.isConnected){disconnect();return}const saved=capture();layout();restore(saved);map(active)})};
 const resize=new ResizeObserver(()=>{if(Math.abs(reader.clientWidth-lastWidth)<1)return;lastWidth=reader.clientWidth;refresh()});resize.observe(reader);const onMedia=()=>changeWidth(safeRead(widthKey,'50'),false);media.addEventListener?.('change',onMedia);document.fonts?.ready?.then(refresh);
 const observer=new MutationObserver(()=>{if(!reader.isConnected)disconnect()});observer.observe(reader.closest('main')||document.body,{childList:true});
 function disconnect(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();media.removeEventListener?.('change',onMedia);cols.forEach((c,i)=>{c.removeEventListener('scroll',onScroll[i]);c.removeEventListener('pointerdown',focus[i]);c.removeEventListener('focusin',focus[i])})}
 choose(safeRead(modeKey,'proportional'),true);return {disconnect};
}
root.PoesiaParallel={mount};
})(globalThis);
