export const money = value => new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(Number(value)||0);
export const number = value => new Intl.NumberFormat("id-ID").format(Number(value)||0);
export const unitLabel = {pax:"/ peserta",group:"/ kelompok",vehicle:"/ kendaraan",trip:"/ trip",day:"/ hari",night:"/ malam"};
export function costUnits(item,ctx){
 const q=Number(item.estimated_quantity)||0;
 switch(item.unit_type){
  case "pax": return ctx.pax;
  case "group": return ctx.groups;
  case "vehicle": return item.fleet_id ? (ctx.fleet.find(f=>f.id===item.fleet_id)?.quantity||0) : ctx.fleet.reduce((s,f)=>s+Number(f.quantity||0),0);
  case "day": return ctx.days;
  case "night": return ctx.nights;
  default:return 1;
 }
}
export function calculate(items,ctx){
 const rows=items.map(item=>{const units=costUnits(item,ctx);const total=(Number(item.estimated_rate)||0)*(Number(item.estimated_quantity)||0)*units;return {...item,units,total};});
 const total=rows.reduce((s,r)=>s+r.total,0);
 const hpp=ctx.pax>0?total/ctx.pax:null;
 const price=hpp===null?0:(ctx.margin>=1?0:hpp/(1-ctx.margin));
 const seats=ctx.fleet.reduce((s,f)=>s+Number(f.seat_capacity||0)*Number(f.quantity||0),0);
 return {rows,total,hpp,price,groups:ctx.groups,seats,seatGap:Math.max(0,ctx.pax-seats)};
}
export function actualTotal(item,ctx){
 if(item.actual_mode==="manual")return Number(item.actual_total_override)||0;
 const rate=item.actual_rate==null?Number(item.estimated_rate)||0:Number(item.actual_rate);
 const qty=item.actual_quantity==null?Number(item.estimated_quantity)||0:Number(item.actual_quantity);
 return rate*qty*costUnits(item,ctx);
}