// Bounded explicit-state exploration of the actual engine, not a second simulator.
import {fresh, step, terminal} from './engine.mjs';
import {pathToFileURL} from 'node:url';
export function invariant(s){
 const counts=new Map();
 for(const e of s.outbox){counts.set(e.op,(counts.get(e.op)||0)+1);if(counts.get(e.op)>1)throw Error('Duplicate effect');if(s.receipts[e.op]?.itemId!==e.itemId)throw Error('Effect/receipt mismatch');}
 if(s.effects!==s.outbox.length)throw Error('Effect count mismatch');
 for(const j of s.jobs)if(j.phase==='done'&&s.receipts[j.op]?.itemId!==(j.payload.itemId||j.payload.item_id))throw Error('False successful completion');
}
export function explore({transition=step,budget=28}={}){
 let states=0,edges=0,crashChecks=0,terminalStates=0;const failures=[];
 for(let fixture=0;fixture<6;fixture++){
  const initial=fresh();initial.jobs=[initial.jobs[fixture]];
  const pending=[{s:initial,changed:false,path:[]}],seen=new Set();
  while(pending.length){
   const {s,changed,path}=pending.pop();
   // Trace is observational; retaining it would distinguish equivalent states.
   const key=JSON.stringify({...s,trace:[],changed});if(seen.has(key))continue;seen.add(key);states++;
   try{invariant(s);}catch(e){failures.push({fixture,path,error:e.message});continue;}
   if(s.jobs.every(j=>terminal(j.phase))){terminalStates++;continue;}
   // One environment interference per path keeps the explored model finite and explicit.
   if(!changed){for(const mode of ['outage','recovery','timeout','receipt-match','receipt-conflict']){
    const e=structuredClone(s),j=e.jobs[0];
    if(mode==='outage')j.health='down';if(mode==='recovery')j.health='ready';if(mode==='timeout')e.faultRemaining=2;
    if(mode.startsWith('receipt-')){
     // Do not overwrite a committed receipt: that is store corruption, outside this model.
     if(e.receipts[j.op])continue;
     e.receipts[j.op]={itemId:mode==='receipt-match'?(j.payload.itemId||j.payload.item_id):'conflicting-parcel'};
    }
    edges++;pending.push({s:e,changed:true,path:[...path,mode]});
   }}
   try{
    const next=transition(s,{budget});edges++;
    // Crash before atomic commit retains s; crash after commit reloads next.
    // The former is a self-loop. Check both JSON reloads without unbounded looping.
    invariant(JSON.parse(JSON.stringify(s)));invariant(JSON.parse(JSON.stringify(next)));crashChecks+=2;
    pending.push({s:JSON.parse(JSON.stringify(next)),changed,path:[...path,`${s.jobs[0].phase}->${next.jobs[0].phase}`]});
   }catch(e){failures.push({fixture,path,error:e.message});}
  }
 }
 return {model:'six single-job fixtures; at most one environment interference; atomic JSON checkpoint; logical budget',budget,states,edges,crashChecks,terminalStates,failures};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const r=explore();console.log(JSON.stringify(r,null,2));if(r.failures.length)process.exitCode=1;}
