/* ============================================================
   PARTIEIPROGRAMME IM VERGLEICH (neutral codiert)
   ============================================================ */
function initParteienProgramme(){
  const wrap = document.getElementById("pp-matrix-wrap");
  if(!wrap) return;
  const PL = ["Union","SPD","Grüne","FDP","AfD","Linke","BSW"];
  const T = [
    {t:"Schuldenbremse", c:["festhalten","reformieren","reformieren","festhalten","festhalten","ueberwinden","reformieren"], l:{"festhalten":"halten","reformieren":"mehr Investitionsspielraum","ueberwinden":"abschaffen"}},
    {t:"Steuerlast", c:["entlasten","umverteilen","umverteilen","entlasten","entlasten","umverteilen","zielgerichtet-beide"], l:{"entlasten":"Steuern senken","umverteilen":"hohe Einkommen stärker","zielgerichtet-beide":"Mitte/Familien entlasten"}},
    {t:"Vermögenssteuer", c:["ablehnen","einfuehren","einfuehren","ablehnen","ablehnen","einfuehren","nicht-addressiert"], l:{"ablehnen":"ablehnen","einfuehren":"wieder einführen"}},
    {t:"Mindestlohn", c:["status-quo","anheben","anheben","status-quo","nicht-addressiert","anheben","anheben"], l:{"status-quo":"Kommission, keine Eingriffe","anheben":"auf 15 €"}},
    {t:"Bürgergeld", c:["abschaffen","erhalten-ausbauen","erhalten-ausbauen","verschaerfen","verschaerfen","erhalten-ausbauen","verschaerfen"], l:{"abschaffen":"ersetzen","erhalten-ausbauen":"behalten / ausbauen","verschaerfen":"strenger, Arbeit stärken"}},
    {t:"Rente", c:["niveau-sichern","niveau-sichern","ausbauen","struktur-reform","ausbauen","ausbauen","ausbauen"], l:{"niveau-sichern":"Niveau sichern","ausbauen":"Leistungen ausbauen","struktur-reform":"Aktienrente, flexibel"}},
    {t:"Asyl & Migration", c:["strikt-begrenzen","ordnen","humanitaer","ordnen","strikt-begrenzen","humanitaer","ordnen"], l:{"strikt-begrenzen":"streng begrenzen","ordnen":"ordnen, EU-Verfahren","humanitaer":"humanitär orientieren"}},
    {t:"Rückführungen", c:["konsequent-vollziehen","konsequent-vollziehen","humanitaer-haerten","konsequent-vollziehen","konsequent-vollziehen","humanitaer-haerten","konsequent-vollziehen"], l:{"konsequent-vollziehen":"konsequent vollziehen","humanitaer-haerten":"Härten sichern"}},
    {t:"Einbürgerung", c:["verschaerfen","erleichtern","erleichtern","verschaerfen","verschaerfen","nicht-addressiert","nicht-addressiert"], l:{"verschaerfen":"verschärfen","erleichtern":"erleichten"}},
    {t:"Klimaziele", c:["technologieoffen-strecken","verbindlich-halten","verbindlich-halten","technologieoffen-strecken","ablehnen","verbindlich-halten","technologieoffen-strecken"], l:{"technologieoffen-strecken":"strecken, technologieoffen","verbindlich-halten":"verbindlich halten","ablehnen":"Ziele ablehnen"}},
    {t:"Kernenergie", c:["wieder-einstieg","kein-wiedereinstieg","kein-wiedereinstieg","wieder-einstieg","wieder-einstieg","kein-wiedereinstieg","wieder-einstieg"], l:{"wieder-einstieg":"Option halten / Wiedereinstieg","kein-wiedereinstieg":"kein Wiedereinstieg"}},
    {t:"Tempolimit", c:["nicht-addressiert","nicht-addressiert","ja-130","nein","nein","ja-130","nein"], l:{"ja-130":"130 km/h","nein":"dagegen"}},
    {t:"Ukraine-Unterstützung", c:["fortsetzen","unterstuetzen-verhandeln","fortsetzen","fortsetzen","deeskalieren-diplomatie","deeskalieren-diplomatie","deeskalieren-diplomatie"], l:{"fortsetzen":"weiter unterstützen","unterstuetzen-verhandeln":"unterstützen + verhandeln","deeskalieren-diplomatie":"Waffenstopp, Diplomatie"}},
    {t:"NATO & Bundeswehr", c:["ueber-zwei-prozent","zwei-prozent-erfuellen","ueber-zwei-prozent","zwei-prozent-erfuellen","kritisch-alternativen","kritisch-alternativen","zwei-prozent-erfuellen"], l:{"ueber-zwei-prozent":"> 2 %","zwei-prozent-erfuellen":"2 % erfüllen","kritisch-alternativen":"kritisch"}},
    {t:"EU-Integration", c:["reformieren","vertiefen","vertiefen","reformieren","souveraenitaet","reformieren","souveraenitaet"], l:{"reformieren":"reformieren, Bürokratieabbau","vertiefen":"EU stärken","souveraenitaet":"Souveränität / Stopp"}},
    {t:"Mieten & Wohnen", c:["nicht-addressiert","ausweiten-verschaerfen","ausweiten-verschaerfen","abschaffen-auslaufen","abschaffen-auslaufen","ausweiten-verschaerfen","ausweiten-verschaerfen"], l:{"ausweiten-verschaerfen":"Mieterschutz ausweiten","abschaffen-auslaufen":"Regulierung auslaufen"}},
    {t:"§ 218", c:["beibehalten","streichen","streichen","nicht-addressiert","beibehalten","streichen","streichen"], l:{"streichen":"aus StGB streichen","beibehalten":"Rechtslage behalten"}},
    {t:"Landwirtschaft", c:["wirtschaftlich-pragmatisch","agrar-oeko-wende","agrar-oeko-wende","wirtschaftlich-pragmatisch","wirtschaftlich-pragmatisch","agrar-oeko-wende","wirtschaftlich-pragmatisch"], l:{"wirtschaftlich-pragmatisch":"marktwirtschaftlich","agrar-oeko-wende":"Ökowende"}}
  ];
  function ppColor(cat){
    if(cat==="nicht-addressiert") return "#e9e7e1";
    let h=0; for(let i=0;i<cat.length;i++) h=(h*31+cat.charCodeAt(i))>>>0;
    return "hsl("+(h%360)+",52%,88%)";
  }
  const rows = [];
  T.forEach(tp=>{
    const counts = {};
    tp.c.forEach(c=>{ if(c==="nicht-addressiert") return; counts[c]=(counts[c]||0)+1; });
    const best = Object.keys(counts).map(k=>({k,v:counts[k]})).sort((a,b)=>b.v-a.v||(a.k<b.k?-1:1))[0];
    rows.push({label:tp.t, v:best?best.v:0, hl:best&&best.v>=4, color:best?ppColor(best.k):S.muted});
  });
  rows.sort((a,b)=>b.v-a.v||(a.label<b.label?-1:1));
  hbarChart("box-pp-topics", rows, {max:7, suffix:"", fmt:v=>v+" von 7"});
  // Themenmatrix
  let m = "<table><thead><tr><th>Thema</th>"+PL.map(p=>"<th>"+p+"</th>").join("")+"</tr></thead><tbody>";
  T.forEach(tp=>{
    m += "<tr><td class='em'>"+tp.t+"</td>";
    tp.c.forEach((c,i)=>{
      const na = c==="nicht-addressiert";
      const bg = ppColor(c);
      const lab = na ? "—" : (tp.l[c]||c);
      const col = na ? "#3a4a63" : "#1c2640";
      m += "<td style='background:"+bg+";color:"+col+";text-align:left' title='"+tp.t+" · "+PL[i]+" · "+(na?"nicht adressiert":tp.l[c])+"'>"+lab+"</td>";
    });
    m += "</tr>";
  });
  m += "</tbody></table>";
  document.getElementById("pp-matrix-wrap").innerHTML = m;
  const N = PL.length, pair=[]; for(let i=0;i<N;i++) pair[i]=new Array(N).fill("−");
  let max=0, best="";
  for(let i=0;i<N;i++) for(let j=i+1;j<N;j++){
    let c=0;
    T.forEach(tp=>{ const a=tp.c[i], b=tp.c[j]; if(a!=="nicht-addressiert" && a===b) c++; });
    pair[i][j]=pair[j][i]=c;
    if(c>max){ max=c; best=PL[i]+" ↔ "+PL[j]; }
  }
  let p = "<table><thead><tr><th></th>"+PL.map(x=>"<th>"+x+"</th>").join("")+"</tr></thead><tbody>";
  for(let i=0;i<N;i++){
    p += "<tr><td class='em'>"+PL[i]+"</td>";
    for(let j=0;j<N;j++){
      if(i===j){ p += "<td class='dim'>·</td>"; continue; }
      const hl = i<j && pair[i][j]===max;
      p += "<td style='background:"+(hl?"var(--gold-ink)":"transparent")+";color:"+(hl?"var(--paper)":"var(--ink)")+"'>"+pair[i][j]+"</td>";
    }
    p += "</tr>";
  }
  p += "</tbody></table>";
  document.getElementById("pp-pairs-wrap").innerHTML = p;
  const st = document.getElementById("pp-strongest");
  if(st){
    const ranked=[]; for(let i=0;i<N;i++) for(let j=i+1;j<N;j++) ranked.push({n:PL[i]+"↔"+PL[j], c:pair[i][j]});
    ranked.sort((a,b)=>b.c-a.c);
    const rest=ranked.slice(1,4).map(r=>r.n.replace("↔"," ↔ ")+" ("+r.c+")").join(", ");
    st.innerHTML = "Die stärkste Überlappung hat <strong>"+ranked[0].n.replace("↔"," ↔ ")+"</strong> ("+ranked[0].c+" von 18 Themen); es folgen "+rest+".";
  }
}

