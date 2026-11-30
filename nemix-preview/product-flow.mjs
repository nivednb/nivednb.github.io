// Finished goods accounting is separate from raw stock: each project output unit
// is produced from consumed raw material, then carried, delivered, and consumed.
export function receiveProduct(c,f,project,agent){f.productInventory??={mind:0,pod:0};f.productInventory[project]++;f.received++;f.lastExchange=c.tick;c.exchange[project]++;c.events.push({tick:c.tick,type:'product-delivery',facility:f.id,project,agent,amount:1});}
export function consumeProduct(c,f){if(!c.operational(f)||!f.productInventory||c.tick%19!==f.id%19)return;const project=f.project==='mind'?'pod':f.project==='pod'?'mind':null;if(!project||!f.productInventory[project])return;f.productInventory[project]--;c.usedOutput[project]++;c.events.push({tick:c.tick,type:'product-consume',facility:f.id,project,amount:1});}
// In-flight output tasks represent real downstream demand, not guessed future demand.
export function demandFor(c,f){return c.agents.filter(a=>a.task?.kind==='output'&&a.task.source===f.id).length;}
