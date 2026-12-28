/* ============================================================
   DIAGRAMM ALS BILD — SVG wird zu PNG (ohne Server)
   ============================================================ */
function chartBildDateiname(titel){
  const slug = String(titel || "diagramm")
    .toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return "bilanz-" + (slug || "diagramm") + ".png";
}

function chartSvgZuPng(svg, titel){
  return new Promise(function(resolve, reject){
    if(!svg) return reject(new Error("Kein Diagramm"));
    const clone = svg.cloneNode(true);
    const viewBox = String(svg.getAttribute("viewBox") || "").trim().split(/[\s,]+/).map(Number);
    const hasViewBox = viewBox.length === 4 && viewBox.every(Number.isFinite) && viewBox[2] > 0 && viewBox[3] > 0;
    const vbX = hasViewBox ? viewBox[0] : 0;
    const vbY = hasViewBox ? viewBox[1] : 0;
    const vbW = hasViewBox ? viewBox[2] : 560;
    const vbH = hasViewBox ? viewBox[3] : 360;

    const originals = [svg].concat(Array.from(svg.querySelectorAll("*")));
    const clones = [clone].concat(Array.from(clone.querySelectorAll("*")));
    const props = ["fill", "stroke", "stroke-width", "stroke-dasharray", "opacity", "fill-opacity", "stroke-opacity",
      "font-family", "font-size", "font-weight", "font-style", "text-anchor", "letter-spacing"];
    for(let i = 0; i < originals.length && i < clones.length; i++){
      const cs = getComputedStyle(originals[i]);
      let css = "";
      for(let p = 0; p < props.length; p++){
        const name = props[p];
        const value = cs.getPropertyValue(name);
        if(value) css += name + ":" + value + ";";
      }
      clones[i].setAttribute("style", css);
    }

    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("width", String(vbW));
    clone.setAttribute("height", String(vbH));
    if(hasViewBox) clone.setAttribute("viewBox", vbX + " " + vbY + " " + vbW + " " + vbH);
    const paper = (getComputedStyle(document.documentElement).getPropertyValue("--paper") || "").trim() || "#faf8f2";
    const bg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    bg.setAttribute("x", String(vbX));
    bg.setAttribute("y", String(vbY));
    bg.setAttribute("width", String(vbW));
    bg.setAttribute("height", String(vbH));
    bg.setAttribute("fill", paper);
    clone.insertBefore(bg, clone.firstChild);

    let svgText = "";
    try{ svgText = new XMLSerializer().serializeToString(clone); }
    catch(e){ return reject(e); }
    const img = new Image();
    img.onload = function(){
      try{
        const scale = 2;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(vbW * scale);
        canvas.height = Math.round(vbH * scale);
        const ctx = canvas.getContext("2d");
        if(!ctx) return reject(new Error("Canvas nicht verfügbar"));
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.drawImage(img, 0, 0, vbW, vbH);
        canvas.toBlob(function(blob){
          if(!blob) return reject(new Error("PNG leer"));
          resolve({ blob: blob, filename: chartBildDateiname(titel) });
        }, "image/png");
      }catch(e){ reject(e); }
    };
    img.onerror = function(){ reject(new Error("SVG nicht lesbar")); };
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgText);
  });
}

function blobZuBase64(blob){
  return new Promise(function(resolve, reject){
    const reader = new FileReader();
    reader.onload = function(){
      const text = String(reader.result || "");
      const i = text.indexOf(",");
      if(i < 0) return reject(new Error("Bild nicht lesbar"));
      resolve(text.slice(i + 1));
    };
    reader.onerror = function(){ reject(new Error("Bild nicht lesbar")); };
    reader.readAsDataURL(blob);
  });
}

async function chartBildSpeichern(svg, titel, statusEl){
  const status = function(text){ if(statusEl) statusEl.textContent = text || ""; };
  status("Bild wird erzeugt …");
  try{
    const result = await chartSvgZuPng(svg, titel);
    if(window.BilanzAndroid && typeof window.BilanzAndroid.sharePng === "function"){
      const base64 = await blobZuBase64(result.blob);
      window.BilanzAndroid.sharePng(base64, result.filename, titel || "Diagramm");
      status("Bild zum Teilen geöffnet: " + result.filename);
      return;
    }
    const file = new File([result.blob], result.filename, { type: "image/png" });
    if(navigator.canShare && navigator.share && navigator.canShare({ files: [file] })){
      try{
        await navigator.share({ files: [file], title: titel });
        status("Bild geteilt.");
        return;
      }catch(shareError){
        if(shareError && shareError.name === "AbortError"){ status(""); return; }
      }
    }
    const url = URL.createObjectURL(result.blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = result.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
    status("Bild gespeichert: " + result.filename);
  }catch(e){
    status("Bild konnte nicht erzeugt werden.");
  }
}
