/* Exact-witness editorial line segmentation. Raw source, text hash, alignment and glossary stay unchanged. */
(function(root){
'use strict';
const flat=ss=>ss.flatMap(s=>s.lines||[]);
function apply(v,ledger,ss=v?.stanzas||[]){
 const result={stanzas:ss,paratext:v?.paratext||[],aliases:{}};
 if(!v)return result;
 const isTranslation=!!v.source_version_id;
 const item=ledger?.versions?.[isTranslation?v.source_version_id:v.id];
 if(!item||(!isTranslation&&(item.source_sha256!==v.source_sha256||(item.text_sha256||null)!==(v.text_sha256||null))))return result;
 let stanzas=ss.map(s=>({...s,lines:(s.lines||[]).map(l=>({...l}))})),par=result.paratext.map(x=>({...x})),aliases={};
 for(const edit of item.edits){
  const raw=edit.raw_ids,all=flat(stanzas);
  let found=isTranslation?raw.map(id=>all.find(l=>Array.isArray(l.source_line_ids)&&l.source_line_ids.length===1&&l.source_line_ids[0]===id)):raw.map(id=>all.find(l=>l.id===id));
  if(found.some(l=>!l)||(!isTranslation&&found.some((l,i)=>l.text!==edit.texts[i])))continue;
  if(edit.type==='paratext'){
   const l=found[0],idx=all.indexOf(l),next=all[idx+1];
   // Keep the editorial text visible but never number it as a verse.
   if(!par.some(x=>x.text===l.text&&x.role===edit.role))par.push({role:edit.role,text:l.text,source_line_id:l.id,before_line_id:next?.id||null,source_markup:[{source_structure:edit.evidence}]});
   for(const s of stanzas)s.lines=s.lines.filter(q=>q.id!==l.id);
   if(next)aliases[l.id]=next.id;
  }else if(edit.type==='join'){
   const [first,last]=found,st=stanzas.find(s=>s.lines.includes(first)&&s.lines.includes(last));
   if(!st||st.lines.indexOf(last)!==st.lines.indexOf(first)+1)continue;
   const merged={...first,text:first.text+' '+last.text,layout_source_ids:[...(first.layout_source_ids||[first.id]),last.id]};
   for(const k of ['gloss','word_gloss','source_line_ids','notes'])if(Array.isArray(first[k])&&Array.isArray(last[k]))merged[k]=first[k].concat(last[k]);
   const i=st.lines.indexOf(first);st.lines.splice(i,2,merged);aliases[last.id]=first.id;
  }
 }
 stanzas=stanzas.filter(s=>s.lines.length);
 for(const p of par)if(aliases[p.before_line_id])p.before_line_id=aliases[p.before_line_id];
 return {stanzas,paratext:par,aliases};
}
root.PoesiaVerseLayout={apply};if(typeof module==='object')module.exports=root.PoesiaVerseLayout;
})(typeof globalThis==='object'?globalThis:this);
