/* ---------- Bar chart ---------- */
function barChart(boxId, rows, opts){
  const box = document.getElementById(boxId); if(!box) return;
  box.innerHTML = "";
  const W = 520, H = 240, padL = 46, padR = 10, padT = 18, padB = 30;
  const gx = W - padL - padR, gy = H - padT - padB;
  const max = opts.max || Math.max.apply(null, rows.map(r => Math.max(r.v1||0, r.v2||0, r.v3||0))) * 1.12;
  const n = rows.length, bw = gx / n * .62;
  const svg = el("svg",{viewBox:`0 0 ${W} ${H}`}, box);
  svgAccessible(svg, boxId, rows.map(r=>r.label+": "+(r.v1||0)+", "+(r.v2||0)+", "+(r.v3||0)+", "+(r.v4||0)).join("; "));
  el("rect",{x:0,y:0,width:W,height:H,fill:"transparent"}, svg);
  [0, .25, .5, .75, 1].forEach(t=>{
    const y = padT + gy - t*gy, v = +(max*t).toFixed(0);
    const g = el("line",{x1:padL,y1:y,x2:W-padR,y2:y,"class":"gridline"}, svg);
    g.setAttribute("data-v", v);
    el("text",{x:padL-6,y:y+3,"text-anchor":"end","font-size":10.5}, svg).textContent = v;
  });
  if(opts.hline!=null){
    const y = padT + gy - (opts.hline/max)*gy;
    el("line",{x1:padL,y1:y,x2:W-padR,y2:y,stroke:S.red,"stroke-width":1.5,"stroke-dasharray":"6 4"}, svg);
    el("text",{x:W-padR,y:y-5,"text-anchor":"end","font-size":9,fill:S.red}, svg).textContent = "Ziel "+opts.hline+" %";
  }
  const cols = opts.colors || [S.ink, S.green, S.gold, S.red];
  rows.forEach((r,i)=>{
    const cx = padL + (gx/n)*i + (gx/n)*.5;
    const keys = (opts.keys && opts.keys.length)? opts.keys : ["v1","v2","v3","v4"].filter(k=>r[k]!=null);
    keys.forEach((k,ki)=>{
      const v = r[k]; if(v==null) return;
      const h = v/max*gy, x = cx - (bw*keys.length)/2 + ki*bw;
      const rect = el("rect",{x:x, y:padT+gy-h, width:bw, height:Math.max(h,1), fill:cols[ki], "rx":1.5}, svg);
      const t = ns("title"); t.textContent = r.label+" · "+(opts.fmt?opts.fmt(v):v); rect.appendChild(t);
      el("text",{x:x+bw/2, y:padT+gy-h-4, "text-anchor":"middle","font-size":10, fill:cols[ki], "class":"lbl"}, svg).textContent = (opts.fmt?opts.fmt(v):v);
    });
    el("text",{x:cx, y:H-8, "text-anchor":"middle","font-size":11.5}, svg).textContent = r.label;
  });
}

/* ---------- Line chart ---------- */
function lineChart(boxId, rows, opts){
  const box = document.getElementById(boxId); if(!box) return;
  box.innerHTML = "";
  const W = 520, H = 230, padL = 42, padR = 12, padT = 16, padB = 26;
  const gx = W - padL - padR, gy = H - padT - padB;
  const vals = rows.map(r=>r.v), min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
  const lo = opts.min!=null? opts.min : Math.floor((min - (max-min)*.15)/5)*5;
  const hi = opts.max!=null? opts.max : Math.ceil((max + (max-min)*.15)/5)*5;
  const maxX = rows.length-1;
  const X = i => padL + gx * i/maxX;
  const Y = v => padT + gy - (v-lo)/(hi-lo)*gy;
  const svg = el("svg",{viewBox:`0 0 ${W} ${H}`}, box);
  svgAccessible(svg, boxId, rows.map(r=>r.label+": "+(r.v||0)).join("; "));
  el("rect",{x:0,y:0,width:W,height:H,fill:"transparent"}, svg);
  const steps=5;
  for(let s=0;s<=steps;s++){
    const v = lo + (hi-lo)*s/steps, y = Y(v);
    el("line",{x1:padL,y1:y,x2:W-padR,y2:y,"class":"gridline"}, svg);
    el("text",{x:padL-6,y:y+3,"text-anchor":"end","font-size":9}, svg).textContent = (opts.fmt?opts.fmt(v):Math.round(v));
  }
  let d = `M${X(0)},${Y(rows[0].v)}`;
  rows.forEach((r,i)=>{ d += ` L${X(i)},${Y(r.v)}`; });
  d += ` L${X(maxX)},${Y(rows[maxX].v)} L${X(maxX)},${padT+gy} L${X(0)},${padT+gy} Z`;
  el("path",{d, fill:opts.fill||S.softRed, opacity:.5}, svg);
  let dl = `M${X(0)},${Y(rows[0].v)}`;
  rows.forEach((r,i)=>{ dl += ` L${X(i)},${Y(r.v)}`; });
  el("path",{d:dl, fill:"none", stroke:opts.color||S.red, "stroke-width":2.4}, svg);
  rows.forEach((r,i)=>{
    const cx=X(i), cy=Y(r.v);
    const c = el("circle",{cx,cy,r:3,fill:"var(--paper)",stroke:opts.color||S.red,"stroke-width":2}, svg);
    const pfmt = opts.pointFmt || opts.fmt;
    const t = ns("title"); t.textContent = r.label+" · "+(pfmt?pfmt(r.v):r.v); c.appendChild(t);
    el("text",{x:cx,y:cy-8,"text-anchor":"middle","font-size":8,"class":"lbl"}, svg).textContent=(pfmt?pfmt(r.v):r.v);
  });
  rows.forEach((r,i)=>{
    const edgeRight = i === rows.length - 1 && rows.length > 1;
    el("text",{x:edgeRight ? X(i)+2 : X(i), y:H-8, "text-anchor":edgeRight ? "end" : "middle","font-size":9}, svg).textContent = r.label;
  });
}

/* ---------- Doughnut ---------- */
function doughnut(boxId, parts, opts){
  const box = document.getElementById(boxId); if(!box) return;
  box.innerHTML = "";
  const W=340, H=250, cx=W/2, cy=H/2-8, R=78, r0=46;
  const svg = el("svg",{viewBox:`0 0 ${W} ${H}`}, box);
  svgAccessible(svg, boxId, parts.map(p=>p.label+": "+Math.round(p.v/total*100)+"%").join("; "));
  el("rect",{x:0,y:0,width:W,height:H,fill:"transparent"},svg);
  const total = parts.reduce((s,p)=>s+p.v,0);
  let a0 = -Math.PI/2;
  const labels=[];
  parts.forEach(p=>{
    const a1 = a0 + (p.v/total)*Math.PI*2;
    const large = (a1-a0)>Math.PI?1:0;
    const x0=cx+R*Math.cos(a0), y0=cy+R*Math.sin(a0);
    const x1=cx+R*Math.cos(a1), y1=cy+R*Math.sin(a1);
    const ix0=cx+r0*Math.cos(a1), iy0=cy+r0*Math.sin(a1);
    const ix1=cx+r0*Math.cos(a0), iy1=cy+r0*Math.sin(a0);
    const d=`M${x0},${y0} A${R},${R} 0 ${large} 1 ${x1},${y1} L${ix0},${iy0} A${r0},${r0} 0 ${large} 0 ${ix1},${iy1} Z`;
    const path = el("path",{d,fill:p.color},svg);
    const t = ns("title"); t.textContent = p.label+" · "+Math.round(p.v/total*100)+"%"; path.appendChild(t);
    const am=(a0+a1)/2;
    const lx=cx+(R+r0)/2*1.18*Math.cos(am), ly=cy+(R+r0)/2*1.18*Math.sin(am);
    labels.push({x:lx,y:ly,t:p.label,pct:Math.round(p.v/total*100)});
    a0=a1;
  });
  el("text",{x:cx,y:cy+4,"text-anchor":"middle","font-size":opts&&opts.center>9?16:20,"font-weight":"700","font-family":"var(--mono)",fill:S.ink},svg).textContent=(opts&&opts.centerVal!=null)?opts.centerVal:total+"%";
  el("text",{x:cx,y:cy+20,"text-anchor":"middle","font-size":8,fill:S.muted,"font-family":"var(--mono)"},svg).textContent=(opts&&opts.center)||"Bevölkerung gesamt";
  // Legende so hoch setzen, dass auch drei Einträge im viewBox bleiben.
  const legendTop = H - 34 - Math.max(0, parts.length - 2) * 16;
  parts.forEach((p,i)=>{
    const y=legendTop + i*16;
    el("rect",{x:16,y:y,rx:2,width:9,height:9,fill:p.color},svg);
    const t=el("text",{x:30,y:y+8,"font-size":10},svg);
    t.textContent = p.label + " · " + Math.round(p.v/total*100)+"%";
  });
}

/* ---------- Horizontal-Balken (Ranking) ---------- */
function hbarChart(boxId, rows, opts){
  const box = document.getElementById(boxId); if(!box) return;
  box.innerHTML = "";
  const W = 560, H = 34 + rows.length*28;
  const labelChars = Math.max.apply(null, rows.map(r=>String(r.label).length));
  const padL = opts.padL || Math.min(400, Math.max(100, Math.round(labelChars*7.7 + 18)));
  const padR = 88;
  const max = opts.max || Math.max.apply(null, rows.map(r=>r.v)) * 1.08;
  const gx = W - padL - padR;
  const svg = el("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":"Diagramm "+boxId}, box);
  svgAccessible(svg, boxId, rows.map(r=>r.label+": "+(r.v||0)+". "+(r.hl?"hervorgehoben":"")).join("; "));
  el("rect",{x:0,y:0,width:W,height:H,fill:"transparent"},svg);
  rows.forEach((r,i)=>{
    const y = 20 + i*28;
    el("text",{x:padL-8,y:y+4,"text-anchor":"end","font-size":11,"class":"lbl hcat"},svg).textContent = r.label;
    const w = r.v/max*gx;
    const color = r.hl ? (r.color||S.ink) : S.ink;
    const rect = el("rect",{x:padL,y:y-8,width:Math.max(w,1),height:14,fill:color,opacity:r.hl?1:.82,"rx":2},svg);
    const t = ns("title"); const tx = opts.fmt ? opts.fmt(r.v) : r.v; t.textContent = r.label+" · "+tx+(opts.suffix!=null?opts.suffix:"%"); rect.appendChild(t);
    el("text",{x:padL+w+6,y:y+4,"font-size":10.5,"fill":r.hl?S.ink:S.muted},svg).textContent = tx+(opts.suffix!=null?opts.suffix:"%");
  });
}
/* ---------- Gestapelter 24-Stunden-Strommix ---------- */
function stackAreaChart(boxId, hours, series, load, opts){
  const box = document.getElementById(boxId); if(!box) return;
  box.innerHTML = "";
  const W=820, H=380, padL=54, padR=14, padT=34, padB=36;
  const gx=W-padL-padR, gy=H-padT-padB, n=hours.length;
  const hi=(opts.max||80), lo=opts.min||0;
  const X=i=>padL+gx*i/(n-1);
  const Y=v=>padT+gy-(v-lo)/(hi-lo)*gy;
  const stack = series.map(()=>new Array(n).fill(0));
  series.forEach((s,si)=>{
    let cum=0;
    for(let i=0;i<n;i++){ cum+=s.data[i]; stack[si][i]=cum; }
  });
  const top = stack[stack.length-1];
  const svg=el("svg",{viewBox:`0 0 ${W} ${H}`},box);
  svgAccessible(svg, boxId, series.map(s=>s.name).join(", ") + " vs Last");
  el("rect",{x:0,y:0,width:W,height:H,fill:"transparent"},svg);
  el("text",{x:padL,y:padT-12,"font-size":11.5,"font-weight":"700","class":"lbl"},svg).textContent = "Leistung in GW (Monatsmittel 2024)";
  const steps=4;
  for(let s=0;s<=steps;s++){
    const v=lo+(hi-lo)*s/steps, y=Y(v);
    el("line",{x1:padL,y1:y,x2:W-padR,y2:y,"class":"gridline"},svg);
    el("text",{x:padL-8,y:y+4,"text-anchor":"end","font-size":11},svg).textContent=Math.round(v)+" GW";
  }
  for(let i=0;i<n;i++){
    if(top[i]>load[i]){
      el("rect",{x:X(i)- (gx/n)/2, y:Y(top[i]), width:gx/n, height:Y(load[i])-Y(top[i]), fill:"rgba(46,110,94,.25)"},svg);
    } else if(load[i]>top[i]){
      el("rect",{x:X(i)- (gx/n)/2, y:Y(load[i]), width:gx/n, height:Y(top[i])-Y(load[i]), fill:"rgba(192,57,43,.22)"},svg);
    }
  }
  series.forEach((s,si)=>{
    let d=`M${X(0)},${Y(si?stack[si-1][0]:0)}`;
    for(let i=0;i<n;i++) d+=" L"+X(i)+","+Y(stack[si][i]);
    for(let i=n-1;i>=0;i--) d+=" L"+X(i)+","+Y(si?stack[si-1][i]:0);
    d+=" Z";
    el("path",{d,fill:s.color,opacity:.95,"stroke":"rgba(250,248,242,.7)","stroke-width":.6},svg);
  });
  let ld=`M${X(0)},${Y(load[0])}`;
  load.forEach((l,i)=>{ if(i) ld+=" L"+X(i)+","+Y(l); });
  el("path",{d:ld,fill:"none",stroke:S.ink,"stroke-width":3},svg);
  for(let i=0;i<n;i++){
    const lbl=(typeof hours[i]==="number")? (hours[i]+":00") : hours[i];
    el("text",{x:X(i),y:H-10,"text-anchor":"middle","font-size":11.5},svg).textContent=lbl;
  }
  for(let i=0;i<n;i++){
    const w=gx/(n-1), x0=X(i)-w/2;
    const hit=el("rect",{x:Math.max(padL,x0),y:padT,width:w,height:gy,fill:"transparent"},svg);
    const lines=series.map(s=>s.name+": "+String(s.data[i]).replace(".",",")+" GW");
    lines.push("Verbrauch (Last): "+String(load[i]).replace(".",",")+" GW");
    const tt=ns("title"); tt.textContent=hours[i]+" 2024\n"+lines.join("\n"); hit.appendChild(tt);
  }
  const leg=document.createElement("div"); leg.className="chart-legend";
  series.forEach(s=>{ const sp=document.createElement("span"); const ic=document.createElement("i"); ic.style.background=s.color; sp.appendChild(ic); sp.appendChild(document.createTextNode(s.name)); leg.appendChild(sp); });
  const addLine=(cls,txt)=>{ const sp=document.createElement("span"); const ic=document.createElement("i"); ic.className=cls; sp.appendChild(ic); sp.appendChild(document.createTextNode(txt)); leg.appendChild(sp); };
  addLine("line","Verbrauch (Last)"); addLine("imp","Import (Last über Erzeugung)"); addLine("ueb","Überproduktion (Erzeugung über Last)");
  box.appendChild(leg);
}

/* ---------- Stromerzeugung 2024 nach Stromart (lesbare Balken) ---------- */
function stromArtenChart(boxId, w){
  const box=document.getElementById(boxId); if(!box) return;
  box.innerHTML="";
  const v24 = k => Array.isArray(w[k]) ? w[k][w[k].length-1] : w[k];
  const vals = { wind_onshore:v24("wind_onshore"), wind_offshore:v24("wind_offshore"), pv:v24("pv"), biomasse:v24("biomasse"), wasser:v24("wasser"), gas:v24("gas"), braunkohle:v24("braunkohle"), steinkohle:v24("steinkohle"), kernkraft:v24("kernkraft") };
  const ges=v24("gesamt");
  const summe=vals.wind_onshore+vals.wind_offshore+vals.pv+vals.biomasse+vals.wasser+vals.gas+vals.braunkohle+vals.steinkohle+vals.kernkraft;
  const posten=[
    {n:"Wind onshore", v:vals.wind_onshore, g:"ee"},
    {n:"Braunkohle", v:vals.braunkohle, g:"fossil"},
    {n:"Solar (PV)", v:vals.pv, g:"ee"},
    {n:"Erdgas (öffentlich)", v:vals.gas, g:"fossil"},
    {n:"Biomasse", v:vals.biomasse, g:"ee"},
    {n:"Sonstige (Öl, Abfälle u. a.)", v:Math.round((ges-summe)*10)/10, g:"fossil"},
    {n:"Wind offshore", v:vals.wind_offshore, g:"ee"},
    {n:"Steinkohle", v:vals.steinkohle, g:"fossil"},
    {n:"Wasserkraft", v:vals.wasser, g:"ee"},
    {n:"Kernenergie", v:vals.kernkraft, g:"other"}
  ].sort((a,b)=>b.v-a.v);
  const W=780, padL=242, padR=140, rowH=31, padT=8, H=padT+posten.length*rowH+10;
  const gx=W-padL-padR;
  const max=Math.max.apply(null, posten.map(p=>p.v))*1.05;
  const colors={ee:"#3d7a70", fossil:"#8a5a34", other:"#9aa3b2"};
  const svg=el("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":"Stromerzeugung 2024 nach Stromart"}, box);
  svgAccessible(svg, boxId, "Nettostromerzeugung 2024 in Deutschland nach Stromart in Terawattstunden");
  el("rect",{x:0,y:0,width:W,height:H,fill:"transparent"},svg);
  posten.forEach((p,i)=>{
    const y=padT+i*rowH;
    el("text",{x:padL-10,y:y+19,"text-anchor":"end","font-size":12.5,"class":"lbl"},svg).textContent=p.n;
    const bw=Math.max(p.v/max*gx, 1);
    const rect=el("rect",{x:padL,y:y+6,width:bw,height:16,rx:2,fill:colors[p.g]},svg);
    const share=p.v/ges*100;
    const tt=ns("title"); tt.textContent=p.n+": "+komma(p.v)+" TWh ("+share.toFixed(1).replace(".",",")+" %)"; rect.appendChild(tt);
    el("text",{x:padL+bw+8,y:y+19,"font-size":12,"fill":S.ink},svg).textContent=komma(p.v)+" TWh · "+share.toFixed(1).replace(".",",")+" %";
  });
  const leg=document.createElement("div"); leg.className="chart-legend";
  [["#3d7a70","Erneuerbare"],["#8a5a34","Kohle, Gas, Sonstige"],["#9aa3b2","Kernenergie"]].forEach(([c,t])=>{ const sp=document.createElement("span"); const ic=document.createElement("i"); ic.style.background=c; sp.appendChild(ic); sp.appendChild(document.createTextNode(t)); leg.appendChild(sp); });
  box.appendChild(leg);
}
registerChart("box-strom-arten", () => {
  const box=document.getElementById("box-strom-arten"); if(!box) return;
  if(!FAKTEN.geladen){ box.innerHTML='<div class="chart-note fact-offen">Daten nicht geladen – keine Grafik</div>'; return; }
  const f=fakt("VII-A-17");
  if(!f || !f.werte){ box.innerHTML='<div class="chart-note fact-offen">'+OFFEN_TEXT+' (VII-A-17)</div>'; return; }
  stromArtenChart("box-strom-arten", f.werte);
});

/* ---------- Flächenvergleich Solarfeld vs. Stadt Wiesbaden ---------- */
function flaechenVergleich(boxId){
  const box=document.getElementById(boxId); if(!box) return;
  box.innerHTML = "";
  const W=1120,H=400;
  const svg=el("svg",{viewBox:`0 0 ${W} ${H}`},box);
  svgAccessible(svg, boxId, "Flächenvergleich: 1,05 GWp Solarfeld vs. Wiesbaden");
  el("rect",{x:0,y:0,width:W,height:H,fill:"transparent"},svg);
  const sc=11;
  const cW=19.7*sc, cH=17.6*sc;
  const ox=70, oy=46;
  el("rect",{x:ox,y:oy,width:cW,height:cH,fill:"#f6f1e5","stroke":S.ink,"stroke-width":1.6},svg);
  el("line",{x1:ox,y1:oy+cH,x2:ox+cW,y2:oy+cH,"stroke":"#5b8fb0","stroke-width":7,opacity:.65},svg);
  el("text",{x:ox+cW/2,y:oy+cH+18,"text-anchor":"middle","font-size":10,"fill":"#5b8fb0"},svg).textContent="Rhein (zu Mainz)";
  el("text",{x:ox+cW/2,y:oy-8,"text-anchor":"middle","font-size":10,fill:S.muted},svg).textContent="Taunus";
  const fs=3.24*sc, fx=ox+cW-fs-20, fy=oy+9;
  el("rect",{x:fx,y:fy,width:fs,height:fs,fill:S.gold,opacity:.7,stroke:S.red,"stroke-width":2},svg);
  for(let g=1;g<6;g++){ const p=fx+fs*g/6; el("line",{x1:p,y1:fy,x2:p,y2:fy+fs,stroke:S.red,"stroke-width":.5,opacity:.6},svg); el("line",{x1:fx,y1:fy+fs*g/6,x2:fx+fs,y2:fy+fs*g/6,stroke:S.red,"stroke-width":.5,opacity:.6},svg); }
  el("text",{x:fx+fs/2,y:fy+fs/2,"text-anchor":"middle","font-size":12,fill:S.ink},svg).textContent="~1.050 ha = 1,05 GWp";
  el("text",{x:fx+fs/2,y:fy+fs/2+15,"text-anchor":"middle","font-size":10,fill:S.ink,opacity:.85},svg).textContent="3,24 km × 3,24 km";
  el("line",{x1:ox+6,y1:oy+18,x2:ox+52,y2:oy+18,"stroke":S.ink,"stroke-width":1},svg);
  el("text",{x:ox+6,y:oy+12,"font-size":16,"font-weight":"bold",fill:S.ink},svg).textContent="WIESBADEN";
  el("text",{x:ox+6,y:oy+30,"font-size":10,fill:S.muted},svg).textContent="~204 km² · 17,6×19,7 km";
  el("circle",{cx:ox+cW+38,cy:oy+cH-178,r:44,fill:S.gold,opacity:.18,stroke:S.gold,"stroke-width":2},svg);
  el("text",{x:ox+cW+38,y:oy+cH-168,"text-anchor":"middle","font-size":24,"font-weight":"bold",fill:S.ink},svg).textContent="~5,1%";
  el("text",{x:ox+cW+38,y:oy+cH-152,"text-anchor":"middle","font-size":10,fill:S.ink},svg).textContent="der Stadtfläche";
  const px0=ox+cW+110, py0=oy+40;
  el("text",{x:px0,y:py0+10,"font-size":11,"font-weight":"bold",fill:S.ink},svg).textContent="Die Einheit: 1 MWp ≈ 1 ha (100 × 100 m)";
  const tile=120, th=120;
  el("rect",{x:px0,y:py0+26,width:tile,height:th,fill:S.gold,opacity:.7,stroke:S.red,"stroke-width":2},svg);
  const ffx=px0+((tile-105/100*tile)/2), ffy=py0+26+((th-68/100*th)/2);
  el("rect",{x:ffx,y:ffy,width:105/100*tile,height:68/100*th,fill:"none",stroke:S.green,"stroke-width":2},svg);
  el("text",{x:px0+tile/2,y:py0+26+th/2+6,"text-anchor":"middle","font-size":9,fill:S.green},svg).textContent="≈ 2 Fußballfelder";
  el("text",{x:px0, y:py0+26+th+16,"font-size":9.5,fill:S.muted},svg).textContent="1.050 MWp → ~1.050 ha";
  el("text",{x:px0, y:py0+26+th+30,"font-size":9.5,fill:S.muted},svg).textContent="≈ 1.500 Fußballfelder (0,7 ha je Feld)";
  el("text",{x:px0,y:py0+26+th+62,"font-size":10,fill:S.ink},svg).textContent="Zum Vergleich:";
  el("text",{x:px0,y:py0+26+th+78,"font-size":10,fill:S.muted},svg).textContent="~1.050 ha entsprechen rund";
  el("text",{x:px0,y:py0+26+th+92,"font-size":10,fill:S.muted},svg).textContent="1.500 Fußballfeldern.";
}

/* ---------- Organigramm (HTML-Baum, lesbar auf allen Größen) ---------- */
function organigram(boxId, tree){
  const box = document.getElementById(boxId); if(!box) return;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c]));
  function nodeHtml(n, cls){
    const c = ["org-node", cls||"", n.top?"top":"", n.hl?"hl":""].join(" ").trim();
    return '<div class="'+c+'"><span class="nm">'+esc(n.name)+'</span>'+(n.sub?'<span class="sub">'+esc(n.sub)+'</span>':'')+'</div>';
  }
  function branchHtml(n){
    const kids = n.children || [];
    let h = nodeHtml(n, "min");
    if(kids.length){
      h += '<div class="org-link"></div><div class="org-children">';
      kids.forEach(k => { h += '<div class="org-child">'+nodeHtml(k, "mini")+'</div>'; });
      h += '</div>';
    }
    return h;
  }
  let h = '<div class="org-tree" role="img" aria-label="Organigramm: Bundesregierung, Bundesministerium des Innern mit nachgeordneten Behörden, Bundeskanzleramt mit BND">'+nodeHtml(tree, "");
  if(tree.children && tree.children.length){
    h += '<div class="org-link"></div><div class="org-level">';
    tree.children.forEach(c => { h += '<div class="org-branch">'+branchHtml(c)+'</div>'; });
    h += '</div>';
  }
  h += '</div>';
  h += '<div class="org-legend"><span><i class="top"></i>Kopf / politische Ebene</span><span><i></i>Ministerium / Behörde (nachgeordnet)</span><span><i class="hl"></i>fachlich unterstellt</span></div>';
  box.innerHTML = h;
}

// Organigramm initialisierung
organigram("box-organigram", {
  name:"Bundesregierung",
  sub:"Kabinett Merz · CDU/CSU + SPD",
  top:true,
  children:[
    { name:"BMI — Bundesministerium des Innern und für Heimat", sub:"Alexander Dobrindt · CSU", hl:true, children:[
      { name:"BfV · Bundesamt für Verfassungsschutz", sub:"nachgeordnete Behörde", hl:true, bw:240 },
      { name:"BKA · Bundeskriminalamt", sub:"nachgeordnete Behörde", bw:240 },
      { name:"Bundespolizei", sub:"nachgeordnete Behörde", bw:200 },
      { name:"BSI · Cyber-Sicherheit", sub:"nachgeordnete Behörde", bw:220 },
      { name:"THW", sub:"nachgeordnete Behörde", bw:150 },
      { name:"BAMF · Migration", sub:"nachgeordnete Behörde", bw:200 },
    ]},
    { name:"Bundeskanzleramt", sub:"Merz / Thorsten Frei", children:[
      { name:"BND", sub:"Auslandsgeheimdienst", bw:150 }
    ]}
  ]
});

// NATO chart
function natoChart(mode){
  const box = document.getElementById("box-nato-ausgaben"); if(!box) return;
  box.innerHTML="";
  if(mode==="mrd"){
    const nv = ["IV-12","IV-11","IV-10"].map(faktWert);
    if(nv.some(x => x === null)){ box.innerHTML = '<div class="chart-note fact-offen">' + OFFEN_TEXT + '</div>'; return; }
    barChart("box-nato-ausgaben",[{label:"2024",v1:nv[0]/1e9},{label:"2025",v1:nv[1]/1e9},{label:"2026",v1:nv[2]/1e9}],{keys:["v1"],colors:[S.red],max:140,fmt:v=>v.toFixed(1).replace(".",",")});
  } else {
    const pv = ["IV-12","IV-11","IV-10"].map(faktPct);
    if(pv.some(x => x === null)){ box.innerHTML = '<div class="chart-note fact-offen">' + OFFEN_TEXT + '</div>'; return; }
    barChart("box-nato-ausgaben",[{label:"2024",v1:pv[0]},{label:"2025",v1:pv[1]},{label:"2026",v1:pv[2]}],{keys:["v1"],colors:[S.red],max:4,fmt:v=>v.toFixed(2).replace(".",",")+"%",hline:3.5});
  }
}
function natoMode(mode){
  document.querySelectorAll("#natMrd,#natPct").forEach(b=>b.classList.remove("on"));
  document.getElementById(mode==="mrd"?"natMrd":"natPct").classList.add("on");
  natoChart(mode);
}

