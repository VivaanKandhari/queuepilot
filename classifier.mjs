import {classes,corpus,holdout} from './corpus.mjs';
const words=s=>s.toLowerCase().match(/[a-z_]+/g)||[];
const dot=(a,b)=>Object.entries(a).reduce((sum,[k,v])=>sum+v*(b[k]||0),0);
const unit=v=>{const n=Math.sqrt(dot(v,v));return n?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,x/n])):{};};
export function fit(){
 const rows=classes.flatMap(label=>corpus[label].map(text=>({label,text}))),df={};
 for(const r of rows)for(const w of new Set(words(r.text)))df[w]=(df[w]||0)+1;
 const idf=Object.fromEntries(Object.entries(df).map(([w,n])=>[w,Math.log((rows.length+1)/(n+1))+1]));
 const vector=text=>{const v={};for(const w of words(text))if(idf[w])v[w]=(v[w]||0)+idf[w];return unit(v);};
 const centers=Object.fromEntries(classes.map(c=>[c,{}]));
 for(const r of rows)for(const [w,x] of Object.entries(vector(r.text)))centers[r.label][w]=(centers[r.label][w]||0)+x;
 for(const c of classes)centers[c]=unit(centers[c]);
 return {idf,centers,vector};
}
const model=fit();
export function classify(text){
 if(typeof text!=='string'||text.length>4000)throw Error('Incident must be text of at most 4,000 characters.');
 const v=model.vector(text),ranked=classes.map(label=>({label,score:dot(v,model.centers[label])})).sort((a,b)=>b.score-a.score);
 const known=words(text).filter(w=>model.idf[w]).length/Math.max(1,words(text).length);
 const margin=ranked[0].score-ranked[1].score;
 // Thresholds are fixed heuristics, not calibrated correctness probabilities.
 return {label:known>=.3&&ranked[0].score>=.18&&margin>=.035?ranked[0].label:'unknown',ranked,known,margin};
}
export function evaluate(){const rows=holdout.map(r=>({...r,predicted:classify(r.text).label}));return {training:32,test:rows.length,correct:rows.filter(r=>r.predicted===r.label).length,rows};}
