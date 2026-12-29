// Inspectable command-line runner. Only writes its explicitly named sandbox checkpoint.
import {readFile,writeFile,rename} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fresh,step,summary,terminal} from './engine.mjs';
const args=process.argv.slice(2),value=k=>{const i=args.indexOf(k);return i<0?undefined:args[i+1];};
if(args.includes('--help')||!value('--checkpoint')){
 console.log('node cli.mjs --checkpoint PATH [--resume] [--fault] [--steps N]\nWrites a synthetic local queue checkpoint and prints executed tool traces.');process.exit(0);
}
const path=resolve(value('--checkpoint')),limit=Number(value('--steps')||200);
if(!Number.isInteger(limit)||limit<1||limit>200)throw Error('Steps must be an integer from 1 to 200.');
let state;
if(args.includes('--resume'))state=JSON.parse(await readFile(path,'utf8'));
else{try{await readFile(path);throw Error('Checkpoint already exists. Use --resume or a new filename.');}catch(e){if(e.code!=='ENOENT')throw e;}state=fresh({fault:args.includes('--fault')});}
if(state.version!==1||!Array.isArray(state.jobs)||!Array.isArray(state.trace))throw Error('Invalid checkpoint.');
console.log('QueuePilot | Synthetic sandbox only | No production connection');
console.log('Starting checkpoint',state.revision);
for(let i=0;i<limit&&!state.jobs.every(j=>terminal(j.phase));i++){
 const previous=state.trace.length;state=step(state);
 await writeFile(path+'.tmp',JSON.stringify(state,null,2));await rename(path+'.tmp',path);
 for(const t of state.trace.slice(previous))console.log(`${String(t.tick).padStart(2)} ${t.job} ${t.tool.padEnd(16)} ${t.result}`);
}
console.log('SAVED',JSON.stringify(summary(state)));
console.log('OUTBOX',JSON.stringify(state.outbox));
