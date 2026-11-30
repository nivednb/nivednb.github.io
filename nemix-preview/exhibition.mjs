// Exhibition elements are released only by recorded construction deliveries.
export const exhibits=[{id:'foundation',type:'storage',parts:['shell','heading','description']},{id:'mind',type:'research',project:'mind',parts:['shell','heading','description']},{id:'pod',type:'manufacturing',project:'pod',parts:['shell','heading','description']},{id:'overview',type:'relay',parts:['shell','heading','description']}];
export function exhibitionState(c,spec){return c.events.filter(e=>e.type==='exhibit-build'&&e.exhibit===spec.id).map(e=>({...e,part:spec.parts[e.unit-1]}));}
