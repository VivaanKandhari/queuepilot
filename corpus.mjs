// Authored synthetic queue incidents. Not production logs or benchmark data.
export const classes=['transient','schema','duplicate','auth'];
export const corpus={
 transient:['connection timed out while delivering a task','temporary upstream timeout during dispatch','service unavailable retry after network recovery','socket reset by a downstream service','gateway timeout while sending work','upstream endpoint temporarily unavailable','connection refused during service outage','transient network failure delivery interrupted'],
 schema:['payload schema invalid missing itemId field','legacy item_id key rejected by validator','old payload version needs field migration','validation error expected itemId got item_id','schema mismatch payload has obsolete key','missing required itemId in legacy job','invalid payload shape from older producer','legacy record field names not compatible'],
 duplicate:['duplicate operation already processed receipt exists','replayed message id has existing completion','idempotency key conflict prior receipt found','same operation delivered twice already complete','duplicate task shares a completed operation','repeated delivery detected by receipt ledger','operation identifier already committed','processed message arrived again duplicate delivery'],
 auth:['authorization denied missing permission','access forbidden credential not authorized','authentication failed token expired','unauthorized service account requires operator','permission denied for task dispatcher','invalid credentials rejected access attempt','expired token authorization cannot proceed','service account missing required access']
};
export const holdout=[
 {text:'network timeout connecting to upstream service',label:'transient'},
 {text:'temporary connection outage retry delivery',label:'transient'},
 {text:'downstream socket unavailable during dispatch',label:'transient'},
 {text:'old payload rejected missing itemId',label:'schema'},
 {text:'legacy schema key item_id needs migration',label:'schema'},
 {text:'validator found incompatible payload version',label:'schema'},
 {text:'already processed operation with receipt',label:'duplicate'},
 {text:'repeated message delivery idempotency conflict',label:'duplicate'},
 {text:'completed operation identifier delivered again',label:'duplicate'},
 {text:'token expired access forbidden',label:'auth'},
 {text:'service account authorization permission denied',label:'auth'},
 {text:'credentials invalid authentication rejected',label:'auth'}
];
