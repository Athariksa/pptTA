/* =========================================================================
   CHARTS.JS — Inisialisasi seluruh visualisasi data (Chart.js v4)
   Chart hanya dirender sekali ketika slide pertama kali aktif (lazy init)
   ========================================================================= */

const _initializedCharts = new Set();

Chart.defaults.color = "#c3d2ef";
Chart.defaults.font.family = "'Inter', 'Source Sans 3', sans-serif";
Chart.defaults.font.size = 15;
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.legend.labels.boxWidth = 9;
Chart.defaults.plugins.legend.labels.boxHeight = 9;
Chart.defaults.plugins.legend.labels.font = { size: 14, weight: "600" };
Chart.defaults.plugins.tooltip.titleFont = { size: 14, weight: "700" };
Chart.defaults.plugins.tooltip.bodyFont = { size: 13 };
Chart.defaults.plugins.tooltip.padding = 10;

const GRID_COLOR = "rgba(255,255,255,0.07)";

function commonScales(yTitle, xTitle){
  return {
    x: { title:{display:!!xTitle, text:xTitle, color:"#9fb3d1", font:{size:13,weight:"600"}}, grid:{color:GRID_COLOR}, ticks:{maxRotation:0, autoSkip:true, font:{size:12.5}} },
    y: { title:{display:!!yTitle, text:yTitle, color:"#9fb3d1", font:{size:13,weight:"600"}}, grid:{color:GRID_COLOR}, ticks:{font:{size:12.5}} }
  };
}

function sampleDatasets(dataObj, opts={}){
  return Object.keys(dataObj).map(sample => ({
    label: sample,
    data: dataObj[sample],
    borderColor: SAMPLE_COLORS[sample],
    backgroundColor: SAMPLE_COLORS[sample] + "26",
    pointBackgroundColor: SAMPLE_COLORS[sample],
    pointRadius: opts.pointRadius ?? 3,
    pointHoverRadius: 6,
    borderWidth: opts.borderWidth ?? 2.5,
    tension: opts.tension ?? 0.35,
    fill: opts.fill ?? false,
    spanGaps: true
  }));
}

/* ---------- Gambar 4.1 — Perubahan massa gabungan kalsinasi-karbonasi ---------- */
function chartMassaGabungan(canvasId){
  if(_initializedCharts.has(canvasId)) return;
  const ctx = document.getElementById(canvasId);
  if(!ctx) return;
  const data = {};
  Object.keys(MASSA_KALSINASI).forEach(s => data[s] = buildMassaGabungan(s));
  new Chart(ctx, {
    type: "line",
    data: { labels: TAHAP_LABELS, datasets: sampleDatasets(data,{pointRadius:2,tension:0.25}) },
    options: {
      responsive:true, maintainAspectRatio:false,
      interaction:{ mode:"index", intersect:false },
      plugins:{ legend:{position:"top"}, tooltip:{callbacks:{label:c=>` ${c.dataset.label}: ${c.parsed.y.toFixed(2)} g`}} },
      scales: commonScales("Massa sampel (g)", "Tahap reaksi")
    }
  });
  _initializedCharts.add(canvasId);
}

/* ---------- Gambar 4.2 — Konversi gabungan kalsinasi-karbonasi ---------- */
function chartKonversiGabungan(canvasId){
  if(_initializedCharts.has(canvasId)) return;
  const ctx = document.getElementById(canvasId);
  if(!ctx) return;
  const data = {};
  Object.keys(KONVERSI_KALSINASI).forEach(s => data[s] = buildKonversiGabungan(s));
  const labels = [];
  for(let i=1;i<=10;i++){ labels.push("Kal-"+i); labels.push("Kar-"+i); }
  new Chart(ctx, {
    type: "line",
    data: { labels, datasets: sampleDatasets(data,{pointRadius:2,tension:0.25}) },
    options: {
      responsive:true, maintainAspectRatio:false,
      interaction:{ mode:"index", intersect:false },
      plugins:{ legend:{position:"top"}, tooltip:{callbacks:{label:c=>` ${c.dataset.label}: ${c.parsed.y.toFixed(2)}%`}} },
      scales: commonScales("Konversi (%)", "Tahap reaksi")
    }
  });
  _initializedCharts.add(canvasId);
}

/* ---------- Gambar 4.3 — Daya serap CO2 per siklus (KEY CHART) ---------- */
function chartDayaSerap(canvasId){
  if(_initializedCharts.has(canvasId)) return;
  const ctx = document.getElementById(canvasId);
  if(!ctx) return;
  new Chart(ctx, {
    type: "line",
    data: { labels: SIKLUS, datasets: sampleDatasets(DAYA_SERAP,{pointRadius:4}) },
    options: {
      responsive:true, maintainAspectRatio:false,
      interaction:{ mode:"index", intersect:false },
      plugins:{ legend:{position:"top"}, tooltip:{callbacks:{label:c=>` ${c.dataset.label}: ${c.parsed.y.toFixed(4)} g CO₂/g CaCO₃`}} },
      scales: commonScales("Daya serap CO₂ (g CO₂/g CaCO₃)", "Siklus ke-")
    }
  });
  _initializedCharts.add(canvasId);
}

/* ---------- Gambar 4.4 — Rata-rata konversi kalsinasi & karbonasi ---------- */
function chartRataRata(canvasId){
  if(_initializedCharts.has(canvasId)) return;
  const ctx = document.getElementById(canvasId);
  if(!ctx) return;
  new Chart(ctx, {
    type: "line",
    data: {
      labels: SIKLUS,
      datasets: [
        { label:"Rata-rata Kalsinasi", data: RATA_KALSINASI, borderColor:"#60a5fa", backgroundColor:"#60a5fa33",
          borderWidth:3, pointRadius:5, tension:0.3, fill:true },
        { label:"Rata-rata Karbonasi", data: RATA_KARBONASI, borderColor:"#fb7185", backgroundColor:"#fb718533",
          borderWidth:3, pointRadius:5, tension:0.3, fill:true }
      ]
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{position:"top"}, tooltip:{callbacks:{label:c=>` ${c.dataset.label}: ${c.parsed.y.toFixed(2)}%`}} },
      scales: commonScales("Konversi rata-rata (%)", "Siklus ke-")
    }
  });
  _initializedCharts.add(canvasId);
}

/* ---------- Tabel 4.8 — Penurunan daya serap siklus 1 vs siklus 10 ---------- */
function chartPenurunan(canvasId){
  if(_initializedCharts.has(canvasId)) return;
  const ctx = document.getElementById(canvasId);
  if(!ctx) return;
  const labels = PENURUNAN_DAYA_SERAP.map(d=>d.sampel);
  new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [
        { label:"Siklus 1", data: PENURUNAN_DAYA_SERAP.map(d=>d.s1),
          backgroundColor:"#2dd4bfcc", borderRadius:6, maxBarThickness:38 },
        { label:"Siklus 10", data: PENURUNAN_DAYA_SERAP.map(d=>d.s10),
          backgroundColor:"#f5b942cc", borderRadius:6, maxBarThickness:38 }
      ]
    },
    options: {
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{position:"top"}, tooltip:{callbacks:{label:c=>` ${c.dataset.label}: ${c.parsed.y.toFixed(4)} g CO₂/g CaCO₃`}} },
      scales: commonScales("Daya serap CO₂ (g/g)", null)
    }
  });
  _initializedCharts.add(canvasId);
}

/* ---------- Persentase penurunan (donut kecil per sampel) ---------- */
function chartPersenPenurunan(canvasId){
  if(_initializedCharts.has(canvasId)) return;
  const ctx = document.getElementById(canvasId);
  if(!ctx) return;
  const labels = PENURUNAN_DAYA_SERAP.map(d=>d.sampel);
  new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label:"Penurunan daya serap (%)",
        data: PENURUNAN_DAYA_SERAP.map(d=>d.persen),
        backgroundColor: labels.map(s=>SAMPLE_COLORS[s]),
        borderRadius:8, maxBarThickness:46
      }]
    },
    options: {
      indexAxis:'y',
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false}, tooltip:{callbacks:{label:c=>` Penurunan: ${c.parsed.x.toFixed(2)}%`}} },
      scales: { x:{ title:{display:true,text:"Penurunan (%)",color:"#8aa0c6"}, grid:{color:GRID_COLOR}, max:80 },
                y:{ grid:{display:false} } }
    }
  });
  _initializedCharts.add(canvasId);
}

/* ---------- EDS Kalsinasi Padang (Tabel 4.10) ---------- */
function chartEDSKalsinasi(canvasId){
  if(_initializedCharts.has(canvasId)) return;
  const ctx = document.getElementById(canvasId);
  if(!ctx) return;
  new Chart(ctx, {
    type:"bar",
    data:{
      labels: EDS_KALSINASI_PADANG.labels,
      datasets:[
        { label:"Ca (mol%)", data:EDS_KALSINASI_PADANG.Ca, backgroundColor:"#60a5facc", borderRadius:6 },
        { label:"O (mol%)",  data:EDS_KALSINASI_PADANG.O,  backgroundColor:"#34d399cc", borderRadius:6 },
        { label:"C (mol%)",  data:EDS_KALSINASI_PADANG.C,  backgroundColor:"#fb7185cc", borderRadius:6 }
      ]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{position:"top"} },
      scales: commonScales("Komposisi (mol%)", null)
    }
  });
  _initializedCharts.add(canvasId);
}

/* ---------- EDS Karbonasi Padang (Tabel 4.11) ---------- */
function chartEDSKarbonasi(canvasId){
  if(_initializedCharts.has(canvasId)) return;
  const ctx = document.getElementById(canvasId);
  if(!ctx) return;
  new Chart(ctx, {
    type:"line",
    data:{
      labels: EDS_KARBONASI_PADANG.labels,
      datasets:[
        { label:"Ca (mol%)", data:EDS_KARBONASI_PADANG.Ca, borderColor:"#60a5fa", backgroundColor:"#60a5fa22", borderWidth:3, pointRadius:5, tension:.3, fill:true },
        { label:"O (mol%)",  data:EDS_KARBONASI_PADANG.O,  borderColor:"#34d399", backgroundColor:"#34d39922", borderWidth:3, pointRadius:5, tension:.3, fill:true },
        { label:"C (mol%)",  data:EDS_KARBONASI_PADANG.C,  borderColor:"#fb7185", backgroundColor:"#fb718522", borderWidth:3, pointRadius:5, tension:.3, fill:true }
      ]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{position:"top"} },
      scales: commonScales("Komposisi (mol%)", null)
    }
  });
  _initializedCharts.add(canvasId);
}

/* ---------- Radar — Perbandingan kinerja antar sumber (siklus 1 vs siklus 10) ---------- */
function chartRadar(canvasId){
  if(_initializedCharts.has(canvasId)) return;
  const ctx = document.getElementById(canvasId);
  if(!ctx) return;
  const labels = PENURUNAN_DAYA_SERAP.map(d=>d.sampel);
  new Chart(ctx, {
    type: "radar",
    data: {
      labels,
      datasets: [
        { label:"Daya serap siklus 1 (g/g)", data: PENURUNAN_DAYA_SERAP.map(d=>d.s1),
          borderColor:"#2dd4bf", backgroundColor:"rgba(45,212,191,.22)", borderWidth:2.5, pointRadius:4, pointBackgroundColor:"#2dd4bf" },
        { label:"Daya serap siklus 10 (g/g)", data: PENURUNAN_DAYA_SERAP.map(d=>d.s10),
          borderColor:"#f5b942", backgroundColor:"rgba(245,185,66,.22)", borderWidth:2.5, pointRadius:4, pointBackgroundColor:"#f5b942" }
      ]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      layout:{ padding:{ top:28, bottom:28, left:36, right:36 } },
      plugins:{ legend:{ position:"top" }, tooltip:{ callbacks:{ label:c=>` ${c.dataset.label}: ${c.parsed.r.toFixed(4)}` } } },
      scales:{
        r:{
          angleLines:{ color:GRID_COLOR }, grid:{ color:GRID_COLOR },
          pointLabels:{ color:"#dbe6ff", font:{ size:12.5, weight:"600" }, padding:14 },
          ticks:{ color:"#8aa0c6", backdropColor:"transparent", stepSize:0.05, font:{size:11} },
          suggestedMin:0, suggestedMax:0.28
        }
      }
    }
  });
  _initializedCharts.add(canvasId);
}

/* ---------- Map nama fungsi chart agar bisa dipanggil otomatis dari HTML ---------- */
const CHART_REGISTRY = {
  chartMassaGabungan, chartKonversiGabungan, chartDayaSerap, chartRataRata,
  chartPenurunan, chartPersenPenurunan, chartEDSKalsinasi, chartEDSKarbonasi, chartRadar
};

function renderChartsIn(slideEl){
  const targets = slideEl.querySelectorAll("canvas[data-chart]");
  targets.forEach(c => {
    const fn = CHART_REGISTRY[c.dataset.chart];
    if(fn) fn(c.id);
  });
}

/* ---------- Re-render sebuah chart (by name) ke canvas lain — dipakai oleh panel perbesar ---------- */
function renderChartOnCanvas(chartName, canvasId){
  const canvasEl = document.getElementById(canvasId);
  if(!canvasEl) return;
  const existing = Chart.getChart(canvasEl);
  if (existing) existing.destroy();
  _initializedCharts.delete(canvasId);
  const fn = CHART_REGISTRY[chartName];
  if (fn) fn(canvasId);
}
