// Chart registration for lazy loading
registerFaktChart("box-abgabe", ["I-4","I-2","I-3"], w => barChart("box-abgabe",[{label:"Grundfreibetrag",v1:w["I-4"]},{label:"Spitzensteuer 42%",v1:w["I-2"]},{label:"Reichensteuer 45%",v1:w["I-3"]}],{keys:["v1"],colors:[S.green],fmt:v=>(v/1000)+"K"}));
registerFaktChart("box-budget", ["II-1","II-5","II-2","II-6","II-3","II-7","II-4","II-8"], w => barChart("box-budget",[{label:"2014",v1:w["II-1"],v2:w["II-5"]},{label:"2020",v1:w["II-2"],v2:w["II-6"]},{label:"2024",v1:w["II-3"],v2:w["II-7"]},{label:"2025",v1:w["II-4"],v2:w["II-8"]}],{keys:["v1","v2"],colors:[S.ink,S.green],fmt:v=>komma(v)}));
registerFaktChart("box-kuerzung", ["II-11","II-12","II-21","II-13","II-14","II-15"], w => barChart("box-kuerzung",[{label:"Bürgergeld",v1:w["II-11"],v2:w["II-12"]},{label:"Grundsicherung",v1:w["II-21"],v2:w["II-13"]},{label:"BMZ",v1:w["II-14"],v2:w["II-15"]}],{keys:["v1","v2"],colors:[S.ink,S.green],fmt:v=>komma(v)}));
registerFaktChartMitFesten("box-debt", ["III-1"], ["2014","2016","2018","2020","2022","2024"], () => lineChart("box-debt",[{label:"2014 †",v:2.22},{label:"2016 †",v:2.15},{label:"2018 †",v:2.07},{label:"2020 †",v:2.35},{label:"2022 †",v:2.57},{label:"2024 †",v:2.69},{label:"2025",v:faktWertAus("III-1")/1e12}],{color:S.red,fill:S.softRed,min:1.9,max:3.0,fmt:v=>v.toFixed(2)}));
registerFaktChart("box-zinslast", ["III-4","III-5","III-16","III-17","III-18","III-19","III-20"], w => {
  const r = [["2021","III-4"],["2025","III-5"],["2026","III-16"],["2027","III-17"],["2028","III-18"],["2029","III-19"],["2030","III-20"]].map(x => ({label:x[0], v1:+(faktWertOben(x[1])/1e9).toFixed(1)}));
  barChart("box-zinslast", r, {keys:["v1"], colors:[S.red], max:90, fmt:v=>komma(v)});
});
registerFaktChartMitFesten("box-bmz", ["IV-5:2022","IV-5:2023","IV-5:2024"], [], box => { barChart("box-bmz",[{label:"2022",v1:faktWertAus("IV-5","2022")},{label:"2023",v1:faktWertAus("IV-5","2023")},{label:"2024",v1:faktWertAus("IV-5","2024")}],{keys:["v1"],colors:[S.gold],fmt:v=>v.toFixed(2).replace(".",",")+" Mrd"}); box.insertAdjacentHTML("beforeend", '<div class="chart-note">2022 und 2024: Ist · 2023: Soll. 10,3 Mrd. € sind das Soll 2025, nicht 2024.</div>'); });
registerFaktChartMitFesten("box-eu-netto", ["IV-17:DE","IV-17:FR","IV-17:IT"], ["Niederlande","Schweden","Österreich","Irland"], () => hbarChart("box-eu-netto",[{label:"Deutschland", v:faktWertAus("IV-17","DE"), hl:true, color:S.red},{label:"Frankreich", v:faktWertAus("IV-17","FR"), hl:false, color:S.ink},{label:"Italien", v:faktWertAus("IV-17","IT"), hl:false, color:S.ink},{label:"Niederlande †", v:1.5, hl:false, color:S.ink},{label:"Schweden †", v:1.0, hl:false, color:S.ink},{label:"Österreich †", v:0.85,hl:false, color:S.ink},{label:"Irland †", v:0.7, hl:false, color:S.ink}],{max:14, suffix:" Mrd € netto"}));
registerFaktChartMitFesten("box-bfv", ["VI-3:2015","VI-3:2017","VI-1:2024","VI-1:2026"], ["2019","2021","2023","2025"], () => lineChart("box-bfv",[{label:"2015",v:faktWertAus("VI-3","2015")},{label:"2017",v:faktWertAus("VI-3","2017")},{label:"2019 †",v:422.0},{label:"2021 †",v:476.5},{label:"2023 †",v:469.5},{label:"2024",v:faktWertAus("VI-1","2024")},{label:"2025 †",v:576.9},{label:"2026",v:faktWertAus("VI-1","2026")}],{color:S.red,fill:S.softRed,min:200,max:760,fmt:v=>Math.round(v)}));
registerFaktChartMitFesten("box-demokratie", ["VI-6:2015","VI-6:2023"], ["2017","2019","2021","2022"], () => barChart("box-demokratie",[{label:"2015",v1:faktWertAus("VI-6","2015")},{label:"2017 †",v1:104.5},{label:"2019 †",v1:115.5},{label:"2021 †",v1:150.5},{label:"2022 †",v1:165.5},{label:"2023",v1:faktWertAus("VI-6","2023")}],{keys:["v1"],colors:[S.gold],fmt:v=>Math.round(v)}));
registerChart("box-kipppunkt-mini", ()=>{
  const ids = ["I-8","I-9","I-10"];
  const box = document.getElementById("box-kipppunkt-mini"); if(!box) return;
  const fehlend = ids.filter(id => faktWert(id) === null);
  if(fehlend.length){
    box.innerHTML = '<div class="chart-note fact-offen">' + (FAKTEN.geladen
      ? OFFEN_TEXT + " (offen oder fehlend: " + fehlend.join(", ") + ")"
      : "Daten nicht geladen – keine Grafik") + '</div>';
    return;
  }
  const mio = id => Math.round(faktWert(id)/1e4)/100;
  hbarChart("box-kipppunkt-mini",[{label:"Bürgergeld", v:mio("I-8"), hl:true, color:S.red},{label:"Grundsicherung im Alter und bei Erwerbsminderung", v:mio("I-9")},{label:"AsylbLG", v:mio("I-10")}],{max:6, suffix:" Mio.", fmt:komma});
  box.insertAdjacentHTML("beforeend", '<div class="chart-note">Sonstige SGB-XII-Leistungen (Hilfe zum Lebensunterhalt außerhalb von Einrichtungen, 2025): ~0,13 Mio. (Destatis).</div>');
});
registerFaktChart("box-steuerlast-bpb", ["I-11"], w => hbarChart("box-steuerlast-bpb",[{label:"Obere 10 %", v:w["I-11"], hl:true, color:S.red},{label:"Übrige 90 %", v:Math.round((100-w["I-11"])*10)/10}],{max:60, suffix:" %", fmt:komma}));
registerFaktChart("box-lastverteilung", ["I-12","I-11","I-13"], w => hbarChart("box-lastverteilung",[{label:"Top 0,1 %", v:10.2, color:S.muted},{label:"Top 1 %", v:w["I-12"]},{label:"Top 5 %", v:44.6},{label:"Top 10 %", v:w["I-11"], hl:true, color:S.red},{label:"Untere 50 %", v:w["I-13"], color:S.green}],{max:60, suffix:" %", fmt:komma}));
registerFaktChart("box-fiskalbilanz", ["I-15","I-16"], w => hbarChart("box-fiskalbilanz",[{label:"Ausländer", v:w["I-15"], hl:true},{label:"Deutsche", v:w["I-16"], hl:true, color:S.green}],{max:4500, suffix:"", fmt:v=>formatGermanInteger(v)+" €/Kopf"}));
registerFaktChart("box-demografie", ["II-18","II-17"], w => lineChart("box-demografie",[{label:"1950",v:w["II-18"]},{label:"1979",v:27},{label:"1991",v:24},{label:"2024",v:w["II-17"]},{label:"2040*",v:43.4},{label:"2070*",v:50.5}],{color:S.red,fill:S.softRed,min:0,max:60,fmt:v=>Math.round(v),pointFmt:v=>{const x=Math.round(v*10)/10;return Number.isInteger(x)?String(x):x.toFixed(1).replace(".",",");}}));
registerFaktChartMitFesten("box-energy-compare", ["IV-9:LU","IV-9:AT","IV-9:DK","IV-9:CH","IV-7","IV-9:NL","IV-9:BE","IV-9:PL","IV-9:FR","IV-9:CZ"], [], () => hbarChart("box-energy-compare",[{label:"Luxemburg", v:faktWertAus("IV-9","LU"), hl:true, color:S.ink},{label:"Österreich", v:faktWertAus("IV-9","AT"), hl:true, color:S.ink},{label:"Dänemark", v:faktWertAus("IV-9","DK"), hl:true, color:S.ink},{label:"Schweiz", v:faktWertAus("IV-9","CH"), hl:true, color:S.ink},{label:"DEUTSCHLAND", v:faktWertAus("IV-7"), hl:true, color:S.red},{label:"Niederlande", v:faktWertAus("IV-9","NL"), hl:false, color:S.ink},{label:"Belgien", v:faktWertAus("IV-9","BE"), hl:false, color:S.ink},{label:"Polen", v:faktWertAus("IV-9","PL"), hl:false, color:S.ink},{label:"Frankreich", v:faktWertAus("IV-9","FR"), hl:false, color:S.ink},{label:"Tschechien", v:faktWertAus("IV-9","CZ"), hl:false, color:S.ink}],{max:100}));
registerFaktChartMitFesten("box-bka-aufklaerung", ["VI-16"], ["Nicht aufgeklärt (100 − 57,9)"], () => { const q = faktWertAus("VI-16"); doughnut("box-bka-aufklaerung",[{label:"Aufgeklärt", v:q, color:S.green},{label:"Nicht aufgeklärt †", v:Math.round((100-q)*10)/10, color:"#d7dce4"}],{centerVal:q.toFixed(1).replace(".",",")+" %", center:"Aufklärungsquote 2025"}); });
registerFaktChartMitFesten("box-bka-herkunft", [], ["alle Werte (Eintrag VI-17 enthält keine Zahlen)"], () => hbarChart("box-bka-herkunft",[{label:"Türkei †", v:79205, hl:true, color:S.red},{label:"Syrien †", v:76755, hl:true, color:S.red},{label:"Rumänien †", v:65556, hl:true, color:S.red},{label:"Ukraine †", v:56909, hl:true, color:S.red},{label:"Polen †", v:45513, hl:true, color:S.red},{label:"Afghanistan †", v:40461, hl:true, color:S.red},{label:"Bulgarien †", v:27438},{label:"Serbien †", v:21264},{label:"Irak †", v:20394},{label:"Italien †", v:18868}],{max:90000, suffix:"", fmt:v=>v.toLocaleString("de-DE")}));
registerFaktChartMitFesten("box-bka-einbuergerung", ["VI-20"], ["Türkei","Irak","Afghanistan","Ukraine","Iran","Kosovo","Bosnien","Rumänien"], () => hbarChart("box-bka-einbuergerung",[{label:"Syrien", v:faktWertAus("VI-20"), hl:true, color:S.gold},{label:"Türkei †", v:34092, hl:true, color:S.gold},{label:"Irak †", v:13750, hl:true, color:S.gold},{label:"Afghanistan †", v:10861, hl:true, color:S.gold},{label:"Ukraine †", v:10562, hl:true, color:S.gold},{label:"Iran †", v:10093},{label:"Kosovo †", v:9695},{label:"Bosnien †", v:8831},{label:"Rumänien †", v:8294}],{max:75000, suffix:"", fmt:v=>v.toLocaleString("de-DE")}));
registerChart("box-energie-aequivalent", ()=>hbarChart("box-energie-aequivalent",[{label:"Wind onshore", v:700, hl:true, color:S.green},{label:"Wind offshore", v:490, hl:true, color:S.green},{label:"Solar Freifläche", v:740, hl:true, color:S.red}],{max:1000, suffix:" Mio €"}));
registerChart("box-wohnen-fehl", ()=>hbarChart("box-wohnen-fehl",[{label:"Fehlbedarf", v:1.4, hl:true, color:S.red},{label:"Sozialwohn.", v:1.0, hl:true},{label:"Fertige 2024", v:0.25}],{max:1.6, suffix:" Mio", fmt:komma}));
registerChart("box-wohnen-pipeline", ()=>barChart("box-wohnen-pipeline",[{label:"2023",v1:260.2,v2:294.0},{label:"2024",v1:215.9,v2:251.9}],{keys:["v1","v2"],colors:[S.gold,S.green],max:320,fmt:komma}));
registerChart("box-kabinett-mandat", ()=>doughnut("box-kabinett-mandat",[{label:"Koalition 328", v:328, color:S.ink},{label:"Opposition 302", v:302, color:"#d7dce4"}],{centerVal:"328 / 630", center:"Sitze im Bundestag · Mehrheit 52,1 %"}));
registerChart("box-partei-etat", ()=>hbarChart("box-partei-etat",[{label:"SPD", v:312.6, hl:true, color:S.red},{label:"CDU", v:84.6, hl:true},{label:"CSU", v:44.6, hl:true},{label:"Kanzleramt", v:5.0, hl:false}],{max:330, suffix:" Mrd €", fmt:komma}));
registerChart("box-dunkelflaute", ()=>hbarChart("box-dunkelflaute",[{label:"Ö 2016–2025", v:13},{label:"2025 längste", v:88, hl:true, color:S.red},{label:"2023 Rekord", v:161, hl:true, color:S.red}],{max:170, suffix:" h"}));
registerChart("box-dunkelflaute-reserve", ()=>hbarChart("box-dunkelflaute-reserve",[{label:"Pumpspeicher", v:6, hl:true, color:S.green},{label:"Batterien", v:16, hl:true, color:S.green},{label:"Biomasse+Wasser", v:16, hl:true, color:S.green},{label:"Gaskraftwerke", v:38, hl:true, color:S.ink}],{max:48, suffix:" GW"}));
registerChart("box-ww-kern-betrieb", ()=>hbarChart("box-ww-kern-betrieb",[{label:"USA", v:94, hl:true, color:S.ink},{label:"China", v:61, hl:true, color:S.red},{label:"Frankreich", v:57, hl:true},{label:"Russland", v:34, hl:true},{label:"Südkorea", v:26},{label:"Indien", v:23},{label:"Kanada", v:17},{label:"Ukraine", v:15},{label:"Japan", v:14},{label:"Großbritannien", v:9},{label:"Spanien", v:7},{label:"Schweden", v:6},{label:"Tschechien", v:6},{label:"Pakistan", v:6},{label:"Finnland", v:5}],{max:100, suffix:"", fmt:komma}));
registerChart("box-ww-kern-bau", ()=>hbarChart("box-ww-kern-bau",[{label:"China", v:41, hl:true, color:S.red},{label:"Indien", v:8, hl:true},{label:"Russland", v:7, hl:true},{label:"Ägypten", v:4},{label:"Südkorea", v:4},{label:"Türkei", v:4},{label:"Bangladesch", v:1},{label:"Japan", v:2},{label:"Slowakei", v:1},{label:"Ukraine", v:2},{label:"Großbritannien", v:2},{label:"Argentinien", v:1},{label:"Brasilien", v:1},{label:"Kanada", v:1},{label:"Ungarn", v:1},{label:"Iran", v:1},{label:"Pakistan", v:1}],{max:45, suffix:"", fmt:komma}));
registerChart("box-ww-kern-plan", ()=>hbarChart("box-ww-kern-plan",[{label:"China", v:66, hl:true, color:S.red},{label:"Indien", v:24, hl:true},{label:"Russland", v:23, hl:true},{label:"Polen", v:7},{label:"USA", v:6},{label:"Frankreich", v:6},{label:"Großbritannien", v:5},{label:"Usbekistan", v:4},{label:"Tschechien", v:3},{label:"Schweden", v:3},{label:"Rumänien", v:2},{label:"Bulgarien", v:2},{label:"Iran", v:2},{label:"Kasachstan", v:2},{label:"Ukraine", v:2},{label:"Vietnam", v:2},{label:"Belarus", v:1},{label:"Kanada", v:1},{label:"Ungarn", v:1}],{max:70, suffix:"", fmt:komma}));
registerChart("box-personal-formation", ()=>doughnut("box-personal-formation",[{label:"Promotion", v:4, color:S.red},{label:"Uni-/FH-Abschluss", v:11, color:S.ink},{label:"ohne Studium", v:3, color:S.muted}],{centerVal:"18", center:"Kabinett"}));
registerChart("box-personal-doktor", ()=>doughnut("box-personal-doktor",[{label:"promoviert", v:4, color:S.red},{label:"nicht promoviert", v:14, color:"#d7dce4"}],{centerVal:"22,2 %", center:"promoviert · Bevölkerung ~1 %"}));
registerChart("box-personal-migration", ()=>hbarChart("box-personal-migration",[{label:"Bevölkerung", v:29.7},{label:"Wahlberechtigte", v:14.4},{label:"Bundestag", v:11.6},{label:"Kabinett", v:5.6, hl:true, color:S.red}],{max:32, suffix:" %", fmt:komma}));
registerChart("box-bt-migration", ()=>hbarChart("box-bt-migration",[{label:"Grüne", v:20.0, hl:true, color:S.green},{label:"Linke", v:18.8},{label:"SPD", v:17.5},{label:"CDU/CSU", v:6.3},{label:"AfD", v:5.9},{label:"Kabinett", v:5.6, hl:true, color:S.red}],{max:22, suffix:" %", fmt:komma}));
registerChart("box-bt-bildung", ()=>hbarChart("box-bt-bildung",[{label:"Grüne", v:91, hl:true},{label:"CDU/CSU", v:91, hl:true},{label:"SPD", v:88},{label:"Gesamt", v:81, hl:true, color:S.green},{label:"Linke", v:75},{label:"AfD", v:61, color:S.red}],{max:100, suffix:" %"}));
registerChart("box-bt-doktor", ()=>doughnut("box-bt-doktor",[{label:"promoviert (102)", v:102, color:S.red},{label:"übrige (528)", v:528, color:"#d7dce4"}],{centerVal:"16,2 %", center:"102 von 630 · Bevölkerung ~1 %"}));
registerChart("box-bt-beruf", ()=>hbarChart("box-bt-beruf",[{label:"Recht & Verwaltung", v:459, hl:true, color:S.ink},{label:"Sozial- & Lehrberufe", v:45},{label:"Medien · Kultur", v:44},{label:"Produktion", v:20},{label:"Vertrieb · Kaufm.", v:16},{label:"Studierende", v:5}],{max:500, suffix:""}));
registerChart("box-bt-frauen", ()=>hbarChart("box-bt-frauen",[{label:"Grüne", v:61.2, hl:true, color:S.green},{label:"Linke", v:56.2, hl:true},{label:"SPD", v:41.7},{label:"CSU", v:25.0},{label:"CDU", v:22.6},{label:"AfD", v:11.8, color:S.red}],{max:65, suffix:" %"}));
registerChart("box-personal-erfahrung", ()=>hbarChart("box-personal-erfahrung",[{label:"Rainer", v:46, hl:true, color:S.green},{label:"Bas", v:42, hl:true},{label:"Merz", v:40, hl:true},{label:"Pistorius", v:36},{label:"Wadephul", v:33},{label:"Prien", v:32},{label:"Schneider", v:32},{label:"Hubig", v:31},{label:"Dobrindt", v:30, hl:true},{label:"Klingbeil", v:30},{label:"Wildberger", v:29},{label:"Reiche", v:29},{label:"Linnemann", v:26},{label:"Bär", v:24},{label:"Bilger", v:23},{label:"Warken", v:20},{label:"Alabali-R.", v:18, hl:true, color:S.red},{label:"Hubertz", v:16, hl:true, color:S.red}],{max:50, suffix:" J."}));
registerChart("box-personal-verflechtung", ()=>hbarChart("box-personal-verflechtung",[{label:"Partei-Doppelamt", v:2, hl:true, color:S.red},{label:"Konzern-Vorstand", v:2, hl:true},{label:"Start-up", v:1},{label:"Verband · Lobby", v:1},{label:"PE · Beratung", v:1},{label:"NGO · Umwelt", v:0, color:S.red}],{max:3, suffix:" Pers."}));
registerChart("box-us-interventions", ()=>hbarChart("box-us-interventions",[{label:"1950er", v:1},{label:"1960er", v:4, hl:true, color:S.red},{label:"1970er", v:0, color:S.muted},{label:"1980er", v:3, hl:true},{label:"1990er", v:1},{label:"2000er", v:3, hl:true},{label:"2010er", v:2, hl:true},{label:"2020er", v:0, color:S.muted}],{max:5, suffix:"", fmt:v=>v+" "+(v===1?"Einsatz":"Einsätze")}));
registerChart("box-su-interventions", ()=>hbarChart("box-su-interventions",[{label:"1940er", v:1, color:S.muted},{label:"1950er", v:1},{label:"1960er", v:2, hl:true},{label:"1970er", v:2, hl:true},{label:"1980er", v:0, color:S.muted},{label:"1990er", v:2, hl:true},{label:"2000er", v:1},{label:"2010er", v:3, hl:true, color:S.red},{label:"2020er", v:1, hl:true}],{max:5, suffix:"", fmt:v=>v+" "+(v===1?"Einsatz":"Einsätze")}));
registerChart("box-interventions-vergleich", ()=>barChart("box-interventions-vergleich",[{label:"1940er", v1:0, v2:1},{label:"1950er", v1:1, v2:1},{label:"1960er", v1:4, v2:2},{label:"1970er", v1:0, v2:2},{label:"1980er", v1:3, v2:0},{label:"1990er", v1:1, v2:2},{label:"2000er", v1:3, v2:1},{label:"2010er", v1:2, v2:3},{label:"2020er", v1:0, v2:1}],{keys:["v1","v2"], colors:[S.ink, S.red], max:5, fmt:komma}));
registerChart("box-pp-topics", ()=>{/* handled by IIFE below */});
registerChart("box-kern-rechenzentren", ()=>hbarChart("box-kern-rechenzentren",[{label:"EPR-1600 Neubau", v:12, color:S.muted},{label:"Biblis A + B", v:18, hl:true},{label:"3 AKW v. 2023", v:33, hl:true, color:S.red}],{max:40, suffix:"", fmt:v=>"≈ "+v+" RZ"}));
registerChart("box-world-generation", ()=>{/* handled below */});
// Welt-Stromerzeugung
const wwGen = [
  ["China",10162,true],["USA",4393],["Indien",2052],["Russland",1160],["Japan",907],
  ["Brasilien",737],["Kanada",611],["Südkorea",578],["Frankreich",537],["Deutschland",490],
  ["Saudi-Arabien",446],["Indonesien",405],["Iran",389],["Mexiko",387],["Türkei",333]
];
registerChart("box-world-generation", ()=>hbarChart("box-world-generation", wwGen.map(r=>({label:r[0], v:r[1], hl:r[2], color:r[2]?S.red:S.ink})), {max:11000, suffix:"", fmt:v=>formatGermanInteger(v)+" TWh"}));

// Ueberproduktion mini-chart
registerChart("box-ueberproduktion", ()=>barChart("box-ueberproduktion",[{label:"Jan",v1:20},{label:"Feb",v1:25},{label:"Mär",v1:60},{label:"Apr",v1:80},{label:"Mai",v1:95},{label:"Jun",v1:70},{label:"Jul",v1:45},{label:"Aug",v1:25},{label:"Sep",v1:20},{label:"Okt",v1:10},{label:"Nov",v1:5},{label:"Dez",v1:2}],{keys:["v1"],colors:[S.gold],min:0,max:100,fmt:v=>v||""}));

// StackAreaChart für box-strommix
registerChart("box-strommix", ()=>{
  const m=["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"];
  const load=[71,70,65,60,59,61,60,58,60,63,66,70];
  const solar=[2.0,3.5,7.0,11.0,13.5,14.5,14.0,12.0,9.0,5.5,2.5,1.5];
  const windOn=[18,16,15,11,10,10,9,9,11,13,15,16];
  const windOff=[4.5,4.2,3.8,2.5,2.2,2.0,1.8,1.9,2.5,3.2,3.6,4.0];
  const biomass=Array.from({length:12},()=>4.2);
  const hydro=Array.from({length:12},()=>2.5);
  const gas=[9,8,6,4,3,3,3,3,4,5,7,9];
  const hardcoal=[4,4,3,2.5,2,2,2,2,2.5,3,3.5,4];
  const lignite=[11,11,10,8,7,7,7,7,7,8,9,10];
  stackAreaChart("box-strommix", m,[
    {name:"Wind onshore", color:"#3d7a70", data:windOn},
    {name:"Wind offshore", color:"#7fb7ae", data:windOff},
    {name:"Solar", color:"#e0a800", data:solar},
    {name:"Biomasse", color:"#6b8e4e", data:biomass},
    {name:"Wasserkraft", color:"#2f6f9f", data:hydro},
    {name:"Erdgas", color:"#c26b2b", data:gas},
    {name:"Steinkohle", color:"#3f3f46", data:hardcoal},
    {name:"Braunkohle", color:"#8a5a34", data:lignite}
  ], load, {max:84});
});

// Flächenvergleich
registerChart("box-flaechen-vergleich", ()=>flaechenVergleich("box-flaechen-vergleich"));

