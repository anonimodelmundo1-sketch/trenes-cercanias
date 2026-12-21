// Convierte los horarios oficiales de Cercanías (GTFS de Renfe) en archivos pequeños: uno por zona y día.
// Uso: node generar.mjs <carpeta GTFS> <salida>
import fs from "node:fs";import readline from "node:readline";
const [,,I,O]=process.argv;
async function each(f,cb){const r=readline.createInterface({input:fs.createReadStream(`${I}/${f}`),crlfDelay:Infinity});let h;for await(const l of r){if(!l.trim())continue;const a=l.split(",").map(x=>x.trim());if(!h){h=Object.fromEntries(a.map((x,i)=>[x.replace(/^\ufeff/,""),i]));continue}cb(a,h)}}
const day=k=>new Date(Date.now()+k*864e5).toLocaleDateString("sv-SE",{timeZone:"Europe/Madrid"}).replaceAll("-","");
const days=[-1,0,1,2].map(day),svc=new Map();
const wd=["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
await each("calendar.txt",(a,h)=>{for(const d of days){if(d<a[h.start_date]||d>a[h.end_date])continue;const w=wd[new Date(Date.UTC(+d.slice(0,4),+d.slice(4,6)-1,+d.slice(6))).getUTCDay()];if(a[h[w]]==="1"){const s=a[h.service_id];svc.set(s,[...(svc.get(s)||[]),d])}}});
const R={},S={},T=new Map(),shp={};
await each("routes.txt",(a,h)=>{R[a[h.route_id]]=[a[h.route_short_name],a[h.route_color]||"666666",+a[h.route_type]]});
await each("stops.txt",(a,h)=>{S[a[h.stop_id]]=[a[h.stop_id],a[h.stop_name],+(+a[h.stop_lat]).toFixed(5),+(+a[h.stop_lon]).toFixed(5),a[h.wheelchair_boarding]==="1"?1:0]});
await each("trips.txt",(a,h)=>{const s=a[h.service_id];if(svc.has(s))T.set(a[h.trip_id],{r:a[h.route_id],s,g:a[h.shape_id],q:[]})});
const sec=x=>{const[a,b,c]=x.split(":").map(Number);return a*60+b};
await each("stop_times.txt",(a,h)=>{const t=T.get(a[h.trip_id]);if(t&&S[a[h.stop_id]])t.q.push([+a[h.stop_sequence],a[h.stop_id],sec(a[h.arrival_time]),sec(a[h.departure_time])])});
const Z={};const zone=z=>Z[z]??={st:[],si:{},rt:[],ri:{},pt:[],pk:new Map(),g:new Set(),tr:{}};
for(const[id,t]of T){if(t.q.length<2||!R[t.r])continue;t.q.sort((x,y)=>x[0]-y[0]);const z=zone(t.r.slice(0,2)),b=t.q[0][3];
 const si=i=>{if(!(i in z.si)){z.si[i]=z.st.length;z.st.push(S[i])}return z.si[i]};
 const rn=R[t.r].join("|")+"|"+t.g;if(!(rn in z.ri)){z.ri[rn]=z.rt.length;z.rt.push([...R[t.r],t.g])}
 z.ri2??={};(z.ri2[t.r]??=new Set()).add(z.ri[rn]);if(t.g)z.g.add(t.g);
 const s=t.q.map(x=>si(x[1])),m=t.q.flatMap(x=>[x[2]-b,x[3]-b]),k=z.ri[rn]+"|"+s+"|"+m;let p=z.pk.get(k);if(p===undefined){p=z.pt.length;z.pk.set(k,p);z.pt.push([z.ri[rn],s,m])}
 for(const d of svc.get(t.s)){const D=z.tr[d]??={};(D[t.s]??=[]).push([id.startsWith(t.s)?id.slice(t.s.length):"="+id,p,b])}}
await each("shapes.txt",(a,h)=>{(shp[a[h.shape_id]]??=[]).push([+a[h.shape_pt_sequence],+a[h.shape_pt_lat],+a[h.shape_pt_lon]])});
const rdp=(p,e)=>{const keep=new Uint8Array(p.length);keep[0]=keep[p.length-1]=1;const st=[[0,p.length-1]];while(st.length){const[i,j]=st.pop(),a=p[i],b=p[j],X=(b[2]-a[2])*85000,Y=(b[1]-a[1])*111320,L=Math.hypot(X,Y);let m=0,k=0;for(let n=i+1;n<j;n++){const x=(p[n][2]-a[2])*85000,y=(p[n][1]-a[1])*111320,d=L?Math.abs(X*y-Y*x)/L:Math.hypot(x,y);if(d>m){m=d;k=n}}if(m>e){keep[k]=1;st.push([i,k],[k,j])}}return p.filter((_,i)=>keep[i])};
fs.mkdirSync(O,{recursive:true});const idx={};let tot=0;
for(const z in Z){const o=Z[z],g={};for(const s of o.g)if(shp[s])g[s]=rdp(shp[s].sort((a,b)=>a[0]-b[0]),15).flatMap(x=>[+x[1].toFixed(5),+x[2].toFixed(5)]);
 const rr={};for(const k in o.ri2)rr[k]=[...o.ri2[k]];const n=days.map(d=>Object.values(o.tr[d]||{}).reduce((a,x)=>a+x.length,0));tot+=n[1];
 fs.writeFileSync(`${O}/${z}.json`,JSON.stringify({z,s:o.st,r:o.rt,rr,p:o.pt,g,d:o.tr}));idx[z]={n,s:o.st.map(s=>[s[0],s[1],s[2],s[3]]),l:[...new Set(o.rt.map(r=>r[0]))]}}
if(tot<1500)throw new Error("Pocos trenes para hoy: "+tot);
fs.writeFileSync(`${O}/indice.json`,JSON.stringify({f:days,z:idx,t:new Date().toISOString()}));
for(const f of fs.readdirSync(O))console.log(f,fs.statSync(`${O}/${f}`).size);console.log("trenes hoy",tot);
