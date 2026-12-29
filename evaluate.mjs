import {evaluate} from './classifier.mjs';import {fresh,run,summary} from './engine.mjs';
console.log(JSON.stringify({scope:'Authored synthetic fixtures; not production measurements',classifier:evaluate(),normalRun:summary(run(fresh())),faultRun:summary(run(fresh({fault:true})))},null,2));
