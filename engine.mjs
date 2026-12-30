import {classify} from './classifier.mjs';
export const terminal=s=>['done','blocked'].includes(s);
const copy=x=>structuredClone(x);
export function fresh({fault=false}={}){
 return {version:1,revision:0,tick:0,toolCalls:0,effects:0,receipts:{'op-previous':{itemId:'parcel-old'}},outbox:[],faultRemaining:fault?1:0,trace:[],jobs:[
 {id:'J-101',op:'op-network',error:'temporary upstream timeout during dispatch',payload:{itemId:'parcel-A'},health:'ready'},
 {id:'J-102',op:'op-legacy',error:'payload schema invalid missing itemId field',payload:{item_id:'parcel-B'},health:'ready'},
 {id:'J-103',op:'op-previous',error:'duplicate operation already processed receipt exists',payload:{itemId:'parcel-old'},health:'ready'},
 {id:'J-104',op:'op-auth',error:'authorization denied missing permission',payload:{itemId:'parcel-C'},health:'ready'},
 {id:'J-105',op:'op-unknown',error:'the lavender hedgehog sings backwards',payload:{itemId:'parcel-D'},health:'ready'},
 {id:'J-106',op:'op-outage',error:'connection timed out while delivering a task',payload:{itemId:'parcel-E'},health:'down'}
 ].map(j=>({...j,phase:'observe',attempts:0,proof:null,plan:null,reason:''}))};
}
function validPayload(p){return p&&Object.keys(p).length===1&&typeof p.itemId==='string'&&/^[a-zA-Z0-9-]{1,50}$/.test(p.itemId);}
export function policy(job,state){
 if(!job.proof)return {allowed:false,reason:'No tool evidence'};
 if(job.plan==='acknowledge')return {allowed:!!state.receipts[job.op]&&state.receipts[job.op].itemId===(job.payload.itemId||job.payload.item_id),reason:'Existing receipt must match payload identity'};
 if(job.plan==='migrate')return {allowed:job.proof.legacy&&Object.keys(job.payload).length===1&&job.health==='ready'&&job.proof.health==='ready'&&validPayload({itemId:job.payload.item_id}),reason:'Exact legacy shape and healthy dependency required'};
 if(job.plan==='retry')return {allowed:job.health==='ready'&&job.proof.health==='ready'&&validPayload(job.payload),reason:'Healthy dependency and current schema required'};
 return {allowed:false,reason:'No allowlisted repair'};
}
export function apply(job,state){
 const permission=policy(job,state);if(!permission.allowed)throw Error(permission.reason);
 if(state.receipts[job.op]){
  if(state.receipts[job.op].itemId!==(job.payload.itemId||job.payload.item_id))throw Error('Operation receipt identity conflict');
  return {deduplicated:true};
 }
 if(job.plan==='migrate')job.payload={itemId:job.payload.item_id};
 // Sandbox effect and receipt are committed in the same state document.
 state.outbox.push({op:job.op,itemId:job.payload.itemId});state.receipts[job.op]={itemId:job.payload.itemId};state.effects++;
 return {deduplicated:false};
}
export function step(previous,{budget=80}={}){
 const s=copy(previous);const j=s.jobs.find(j=>!terminal(j.phase));if(!j)return s;
 const record=(tool,result)=>s.trace.push({tick:s.tick,job:j.id,phase:j.phase,tool,result});
 s.tick++;s.revision++;
 if(s.tick>budget){j.phase='blocked';j.reason='Run budget exhausted';record('budget_guard',j.reason);return s;}
 switch(j.phase){
 case 'observe':j.prediction=classify(j.error);record('classify',`${j.prediction.label}; cosine=${j.prediction.ranked[0].score.toFixed(3)}`);if(['auth','unknown'].includes(j.prediction.label)){j.phase='blocked';j.reason=j.prediction.label==='auth'?'Operator must resolve credentials; no credential tool exists.':'Unfamiliar incident; human review required.';}else j.phase='inspect';break;
 case 'inspect':s.toolCalls++;j.attempts++;
  if(s.faultRemaining>0){s.faultRemaining--;j.reason='Injected inspection timeout';record('inspect_queue','timeout; retry with bounded backoff');j.phase='backoff';break;}
  j.proof={health:j.health,receipt:!!s.receipts[j.op],legacy:Object.keys(j.payload).length===1&&typeof j.payload.item_id==='string',schema:validPayload(j.payload)};
  record('inspect_queue',JSON.stringify(j.proof));j.phase='plan';break;
 case 'backoff':record('wait_one_tick','Logical backoff tick, not measured network latency');if(j.attempts>=3){j.phase='blocked';j.reason='Inspection retry limit';}else j.phase='inspect';break;
 case 'plan':j.plan=j.proof.receipt?'acknowledge':j.prediction.label==='schema'?'migrate':'retry';record('plan',j.plan);j.phase='validate';break;
 case 'validate':{const p=policy(j,s);record('policy',p.allowed?'allow':p.reason);j.phase=p.allowed?'apply':'blocked';j.reason=p.allowed?'':p.reason;break;}
 case 'apply':{try{const r=apply(j,s);s.toolCalls++;record('execute',JSON.stringify(r));j.phase='verify';}catch(e){j.phase='blocked';j.reason=e.message;record('execute_rejected',j.reason);}break;}
 case 'verify':s.toolCalls++;if(!s.receipts[j.op]||s.receipts[j.op].itemId!==(j.payload.itemId||j.payload.item_id)||s.outbox.filter(e=>e.op===j.op).length>1){j.phase='blocked';j.reason='Receipt/effect invariant failed';}else{j.phase='done';j.reason=j.plan==='acknowledge'?'Acknowledged existing receipt; no new effect.':'Verified receipt and sandbox effect.';}record('verify_receipt',j.reason);break;
 default:throw Error('Unknown phase');
 }
 return s;
}
export function run(s,options={}){for(let n=0;n<200&&!s.jobs.every(j=>terminal(j.phase));n++)s=step(s,options);return s;}
export function summary(s){return {done:s.jobs.filter(j=>j.phase==='done').length,blocked:s.jobs.filter(j=>j.phase==='blocked').length,effects:s.effects,toolCalls:s.toolCalls,ticks:s.tick};}
