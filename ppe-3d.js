/* =====================================================================
   Bahagian 4 (PPE) — mekanik 3D yang boleh diputar.
   Menggantikan avatar SVG di dalam pentas .psx dengan model three.js
   bergaya sama seperti Bahagian 3 (Imbas Bengkel): bahan PBR, bayang
   lembut, tiada fail luar.

   Pemarkahan, maklum balas dan logik tugasan KEKAL dikendalikan oleh
   skrip asal. Lapisan ini hanya mencerminkan keadaan avatar SVG — ia
   memerhati atribut style pada setiap <g data-layer> — jadi tiada
   markah yang berubah. Jika WebGL tiada atau pentas tidak dibina,
   modul ini berundur diam-diam dan avatar SVG kekal digunakan.
   ===================================================================== */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const SEK    = document.getElementById("m4");
const ORANG  = document.querySelector("#m4 .psx-orang");
const MODEL  = document.querySelector("#m4 .psx-model");
const AVATAR = document.getElementById("m4-avatar");
const KURANG_GERAK = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function adaWebGL(){
  try{
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
  }catch(e){ return false; }
}

if(SEK && ORANG && MODEL && AVATAR && adaWebGL()) bina();

function bina(){

/* ---------- warna (sepadan dengan palet modul) ---------- */
const W = {
  kuning:0xFFC72C, hitam:0x1A1D21, oren:0xC2410C, orenGelap:0x9A3412,
  merah:0xB91C1C, hijau:0x15803D, biru:0x1D4ED8, biruMuda:0xBFDBFE,
  kelabu:0x9CA3AF, kelabuGelap:0x4B5563, logam:0x8A93A0, kulit:0xE8B48A,
  sarungKulit:0xA9703F,
  navy:0x1F2D3D, putih:0xF8FAFC, rambut:0x2B2118, kayu:0xD4A373,
  hijauNyala:0xBEF264, biruKimia:0x2563EB, kelabuMuda:0xCBD5E1
};

/* ---------- bahan: logam memantul, cat sederhana, kain tumpul ---------- */
const LOGAM = new Set([W.logam, W.kelabu, W.kelabuGelap, W.kelabuMuda]);
const CAT   = new Set([W.oren, W.orenGelap, W.merah, W.biru, W.hijau, W.kuning, W.biruKimia]);
const cache = new Map();
function bahan(warna){
  if(!cache.has(warna)){
    const logam = LOGAM.has(warna), cat = CAT.has(warna);
    cache.set(warna, new THREE.MeshStandardMaterial({
      color: warna,
      roughness: logam ? 0.38 : cat ? 0.45 : 0.82,
      metalness: logam ? 0.82 : cat ? 0.12 : 0.03
    }));
  }
  return cache.get(warna);
}
function kaca(warna, lut){
  return new THREE.MeshStandardMaterial({
    color: warna, roughness:0.12, metalness:0.1, transparent:true, opacity:lut
  });
}

/* ---------- alat membina bentuk ---------- */
function jasad(geo, warna, mat){
  const m = new THREE.Mesh(geo, mat || bahan(warna));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
const KOTAK    = (w,h,d,c,m) => jasad(new THREE.BoxGeometry(w,h,d), c, m);
const SILINDER = (rt,rb,h,s,c,m) => jasad(new THREE.CylinderGeometry(rt,rb,h,s||20), c, m);
const BOLA     = (r,c,m) => jasad(new THREE.SphereGeometry(r,22,16), c, m);
const KAPSUL   = (r,h,c,m) => jasad(new THREE.CapsuleGeometry(r,h,5,16), c, m);
function letak(o,x,y,z){ o.position.set(x,y,z); return o; }
function kump(...anak){ const g = new THREE.Group(); anak.forEach(a => a && g.add(a)); return g; }

/* =====================================================================
   MODEL: badan asas sentiasa kelihatan, setiap PPE satu kumpulan
   ===================================================================== */
const mekanik = new THREE.Group();
const lapisan = {};               /* id PPE -> THREE.Group */
const putarZ = (o, a) => { o.rotation.z = a; return o; };
/* Setiap lapisan dibungkus pada pusatnya sendiri, jadi animasi skala
   "timbul" mengembang dari tengah bahagian itu, bukan dari lantai. */
function lapis(id, ...anak){
  const dalam = kump(...anak);
  const pusat = new THREE.Box3().setFromObject(dalam).getCenter(new THREE.Vector3());
  dalam.position.sub(pusat);
  const luar = new THREE.Group();
  luar.position.copy(pusat);
  luar.add(dalam);
  luar.visible = false;
  lapisan[id] = luar;
  mekanik.add(luar);
  return luar;
}

/* --- badan asas: seluar, kasut biasa, baju-T, lengan, kepala --- */
const kakiKiri = new THREE.Group(), kakiKanan = new THREE.Group();
[[kakiKiri,-0.17],[kakiKanan,0.17]].forEach(([p,x]) => {
  p.position.set(x, 0.78, 0);
  p.add(letak(KOTAK(0.25, 0.74, 0.27, W.navy), 0, -0.37, 0));
  p.add(letak(KOTAK(0.27, 0.16, 0.40, W.hitam), 0, -0.70, 0.06));
  mekanik.add(p);
});
mekanik.add(letak(KOTAK(0.66, 0.78, 0.40, W.kelabuMuda), 0, 1.17, 0));

const tanganKiri = new THREE.Group(), tanganKanan = new THREE.Group();
[[tanganKiri,-0.45],[tanganKanan,0.45]].forEach(([p,x]) => {
  p.position.set(x, 1.50, 0);
  p.add(letak(KOTAK(0.20, 0.64, 0.22, W.kelabuMuda), 0, -0.32, 0));
  p.add(letak(BOLA(0.125, W.kulit), 0, -0.68, 0));
  mekanik.add(p);
});
mekanik.add(letak(KOTAK(0.20, 0.14, 0.20, W.kulit), 0, 1.62, 0));
mekanik.add(letak(BOLA(0.27, W.kulit), 0, 1.90, 0));
mekanik.add(letak(KOTAK(0.50, 0.17, 0.50, W.rambut), 0, 2.04, -0.02));
/* mata, supaya jelas arah hadapan */
[-0.095, 0.095].forEach(x => mekanik.add(letak(BOLA(0.028, W.hitam), x, 1.93, 0.255)));

/* --- 1. baju kerja (overall oren) --- */
lapis("baju",
  letak(KOTAK(0.70, 0.82, 0.44, W.oren), 0, 1.17, 0),
  letak(KOTAK(0.72, 0.07, 0.46, W.kuning), 0, 0.98, 0),
  letak(KOTAK(0.24, 0.66, 0.26, W.oren), -0.45, 1.18, 0),
  letak(KOTAK(0.24, 0.66, 0.26, W.oren),  0.45, 1.18, 0),
  letak(KOTAK(0.29, 0.78, 0.31, W.oren), -0.17, 0.41, 0),
  letak(KOTAK(0.29, 0.78, 0.31, W.oren),  0.17, 0.41, 0),
  letak(KOTAK(0.16, 0.14, 0.03, W.orenGelap), -0.16, 1.30, 0.23)
);

/* --- 2. jaket keselamatan reflektif --- */
lapis("jaket",
  letak(KOTAK(0.74, 0.62, 0.48, W.hijauNyala), 0, 1.22, 0),
  letak(KOTAK(0.76, 0.08, 0.50, W.kelabuMuda), 0, 1.34, 0),
  letak(KOTAK(0.76, 0.08, 0.50, W.kelabuMuda), 0, 1.12, 0),
  letak(KOTAK(0.14, 0.08, 0.50, W.kelabuMuda), -0.30, 1.50, 0),
  letak(KOTAK(0.14, 0.08, 0.50, W.kelabuMuda),  0.30, 1.50, 0)
);

/* --- 3. kasut keselamatan (hujung keluli kuning) --- */
lapis("kasut",
  letak(KOTAK(0.31, 0.24, 0.48, W.navy), -0.17, 0.12, 0.06),
  letak(KOTAK(0.31, 0.24, 0.48, W.navy),  0.17, 0.12, 0.06),
  letak(KOTAK(0.32, 0.13, 0.16, W.kuning), -0.17, 0.14, 0.23),
  letak(KOTAK(0.32, 0.13, 0.16, W.kuning),  0.17, 0.14, 0.23),
  letak(KOTAK(0.33, 0.06, 0.50, W.hitam), -0.17, 0.03, 0.06),
  letak(KOTAK(0.33, 0.06, 0.50, W.hitam),  0.17, 0.03, 0.06)
);

/* --- 4. sarung tangan kalis kimia (biru, kole panjang) --- */
lapis("kimia",
  letak(BOLA(0.145, W.biruKimia), -0.45, 0.82, 0),
  letak(BOLA(0.145, W.biruKimia),  0.45, 0.82, 0),
  letak(SILINDER(0.125, 0.135, 0.30, 16, W.biruKimia), -0.45, 1.02, 0),
  letak(SILINDER(0.125, 0.135, 0.30, 16, W.biruKimia),  0.45, 1.02, 0)
);

/* --- 5. sarung tangan kerja (kulit) --- */
lapis("kerja",
  letak(BOLA(0.155, W.sarungKulit), -0.45, 0.82, 0),
  letak(BOLA(0.155, W.sarungKulit),  0.45, 0.82, 0),
  letak(SILINDER(0.135, 0.15, 0.22, 16, W.sarungKulit), -0.45, 0.98, 0),
  letak(SILINDER(0.135, 0.15, 0.22, 16, W.sarungKulit),  0.45, 0.98, 0)
);

/* --- 6. cermin mata keselamatan --- */
const lensa = kaca(W.biruMuda, 0.78);
lapis("cermin",
  letak(KOTAK(0.50, 0.15, 0.07, W.biruMuda, lensa), 0, 1.94, 0.25),
  letak(KOTAK(0.52, 0.04, 0.08, W.hitam), 0, 2.02, 0.25),
  letak(KOTAK(0.04, 0.05, 0.26, W.hitam), -0.25, 1.96, 0.14),
  letak(KOTAK(0.04, 0.05, 0.26, W.hitam),  0.25, 1.96, 0.14)
);

/* --- 7. topeng respirator --- */
lapis("respirator",
  letak(KOTAK(0.36, 0.28, 0.24, W.kelabu), 0, 1.79, 0.19),
  putarZ(letak(SILINDER(0.10, 0.10, 0.10, 16, W.oren), -0.24, 1.80, 0.14), Math.PI / 2),
  putarZ(letak(SILINDER(0.10, 0.10, 0.10, 16, W.oren),  0.24, 1.80, 0.14), Math.PI / 2),
  letak(KOTAK(0.56, 0.05, 0.42, W.kelabuGelap), 0, 1.90, 0)
);

/* --- 8. penutup telinga --- */
lapis("telinga",
  letak(KOTAK(0.15, 0.28, 0.22, W.kuning), -0.28, 1.90, 0),
  letak(KOTAK(0.15, 0.28, 0.22, W.kuning),  0.28, 1.90, 0),
  letak(KOTAK(0.62, 0.08, 0.11, W.hitam), 0, 2.12, 0)
);

/* --- 9. topi keledar keselamatan --- */
lapis("topi",
  letak(BOLA(0.31, W.kuning), 0, 2.00, 0),
  letak(SILINDER(0.42, 0.42, 0.06, 24, W.kuning), 0, 1.90, 0.02),
  letak(KOTAK(0.07, 0.18, 0.56, W.kuning), 0, 2.12, 0)
);

mekanik.position.y = 0;

/* =====================================================================
   PENTAS: penyampai, kamera, cahaya, bayang
   ===================================================================== */
const kanvas = document.createElement("canvas");
kanvas.className = "psx-kanvas";
ORANG.appendChild(kanvas);
ORANG.classList.add("psx-3d");

const penyampai = new THREE.WebGLRenderer({ canvas:kanvas, antialias:true, alpha:true });
penyampai.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
penyampai.shadowMap.enabled = true;
penyampai.shadowMap.type = THREE.PCFSoftShadowMap;

const pentas = new THREE.Scene();
const kamera = new THREE.PerspectiveCamera(32, 0.68, 0.1, 60);
const SASAR = new THREE.Vector3(0, 1.12, 0);

pentas.add(new THREE.HemisphereLight(0xFFF6E4, 0x8B949E, 0.72));
const matahari = new THREE.DirectionalLight(0xFFF2DC, 2.1);
matahari.position.set(3.4, 6.2, 4.4);
matahari.castShadow = true;
matahari.shadow.mapSize.set(1024, 1024);
matahari.shadow.camera.near = 1;
matahari.shadow.camera.far = 16;
matahari.shadow.camera.left = -2.2;
matahari.shadow.camera.right = 2.2;
matahari.shadow.camera.top = 3.2;
matahari.shadow.camera.bottom = -0.6;
matahari.shadow.bias = -0.0012;
matahari.shadow.normalBias = 0.02;
pentas.add(matahari);
const isi = new THREE.DirectionalLight(0xDCE8F5, 0.5);
isi.position.set(-4.5, 3.2, -3.6);
pentas.add(isi);

/* lantai penangkap bayang — telus, jadi latar pentas sedia ada kekal */
const lantai = new THREE.Mesh(
  new THREE.CircleGeometry(2.1, 48),
  new THREE.ShadowMaterial({ opacity: 0.26 })
);
lantai.rotation.x = -Math.PI / 2;
lantai.receiveShadow = true;
pentas.add(lantai);
pentas.add(mekanik);

/* =====================================================================
   PUTARAN: seret dengan tetikus, sentuhan atau papan kekunci
   ===================================================================== */
let yaw = -0.42, pitch = 0.08, yawSasar = yaw, pitchSasar = pitch;
let seret = false, lastX = 0, lastY = 0, sentuhAkhir = 0;
let perluLukis = true;                 /* jimat bateri: langkau bingkai yang tidak berubah */

function daftarSentuh(){ sentuhAkhir = performance.now(); perluLukis = true; }

kanvas.addEventListener("pointerdown", e => {
  seret = true; lastX = e.clientX; lastY = e.clientY;
  kanvas.setPointerCapture(e.pointerId);
  daftarSentuh();
  ORANG.classList.add("psx-seret");
});
kanvas.addEventListener("pointermove", e => {
  if(!seret) return;
  yawSasar   += (e.clientX - lastX) * 0.009;
  pitchSasar += (e.clientY - lastY) * 0.005;
  pitchSasar = Math.max(-0.38, Math.min(0.52, pitchSasar));
  lastX = e.clientX; lastY = e.clientY;
  daftarSentuh();
});
function lepas(e){
  if(!seret) return;
  seret = false;
  try{ kanvas.releasePointerCapture(e.pointerId); }catch(err){}
  ORANG.classList.remove("psx-seret");
  daftarSentuh();
}
kanvas.addEventListener("pointerup", lepas);
kanvas.addEventListener("pointercancel", lepas);

/* kekunci anak panah apabila kanvas difokus */
kanvas.tabIndex = 0;
kanvas.setAttribute("role", "img");
kanvas.setAttribute("aria-label", "Model mekanik tiga dimensi. Guna anak panah kiri dan kanan untuk memutarnya.");
kanvas.addEventListener("keydown", e => {
  const l = e.key === "ArrowLeft", r = e.key === "ArrowRight";
  const u = e.key === "ArrowUp", d = e.key === "ArrowDown";
  if(!l && !r && !u && !d) return;
  e.preventDefault();
  if(l) yawSasar -= 0.26;
  if(r) yawSasar += 0.26;
  if(u) pitchSasar = Math.max(-0.38, pitchSasar - 0.12);
  if(d) pitchSasar = Math.min(0.52, pitchSasar + 0.12);
  daftarSentuh();
});

/* =====================================================================
   SEGERAK: cermin keadaan daripada lapisan avatar SVG
   ===================================================================== */
const ID_PPE = ["baju","jaket","kasut","kimia","kerja","cermin","respirator","telinga","topi"];
const muncul = {};                     /* id -> masa mula animasi timbul */

function bacaAvatar(){
  const nampak = {};
  ID_PPE.forEach(id => {
    const g = AVATAR.querySelector('[data-layer="' + id + '"]');
    nampak[id] = !!g && g.style.display !== "none";
  });
  return nampak;
}
function segerak(){
  const nampak = bacaAvatar();
  ID_PPE.forEach(id => {
    const g = lapisan[id];
    if(!g) return;
    if(nampak[id] && !g.visible){ g.visible = true; muncul[id] = performance.now(); perluLukis = true; }
    else if(!nampak[id] && g.visible){ g.visible = false; delete muncul[id]; perluLukis = true; }
  });
}
new MutationObserver(segerak).observe(AVATAR, {
  attributes:true, attributeFilter:["style"], subtree:true
});
segerak();

/* =====================================================================
   TITIK MAKLUMAT: unjurkan kedudukan 3D ke koordinat skrin
   ===================================================================== */
const SAUH = {
  topi:       { p:new THREE.Vector3(0, 2.26, 0),     n:new THREE.Vector3(0, 0.6, 0.8) },
  cermin:     { p:new THREE.Vector3(0, 1.96, 0.30),  n:new THREE.Vector3(0, 0, 1) },
  respirator: { p:new THREE.Vector3(0, 1.78, 0.32),  n:new THREE.Vector3(0, 0, 1) },
  telinga:    { p:new THREE.Vector3(0.36, 1.92, 0),  n:new THREE.Vector3(1, 0, 0) },
  baju:       { p:new THREE.Vector3(-0.20, 1.34, 0.24), n:new THREE.Vector3(0, 0, 1) },
  jaket:      { p:new THREE.Vector3(0.22, 1.30, 0.26), n:new THREE.Vector3(0, 0, 1) },
  kimia:      { p:new THREE.Vector3(0.50, 0.86, 0.12), n:new THREE.Vector3(0.9, 0, 0.4) },
  kerja:      { p:new THREE.Vector3(0.50, 0.86, 0.12), n:new THREE.Vector3(0.9, 0, 0.4) },
  kasut:      { p:new THREE.Vector3(0.22, 0.16, 0.26), n:new THREE.Vector3(0.3, 0, 0.9) }
};
const vTemp = new THREE.Vector3(), nTemp = new THREE.Vector3(), dTemp = new THREE.Vector3();

function letakTitik(w, h){
  const titik = ORANG.querySelectorAll(".psx-titik");
  if(!titik.length) return;
  titik.forEach(t => {
    const s = SAUH[t.dataset.ppe];
    if(!s){ t.style.opacity = ""; return; }
    dTemp.copy(s.p).applyMatrix4(mekanik.matrixWorld);   /* kedudukan dunia */
    vTemp.copy(dTemp).project(kamera);
    t.style.left = ((vTemp.x * 0.5 + 0.5) * w) + "px";
    t.style.top  = ((-vTemp.y * 0.5 + 0.5) * h) + "px";
    /* pudarkan titik yang berpusing ke belakang model */
    nTemp.copy(s.n).applyQuaternion(mekanik.quaternion).normalize();
    const hadap = nTemp.dot(dTemp.subVectors(kamera.position, dTemp).normalize());
    t.style.opacity = hadap < -0.05 ? "0" : (hadap < 0.25 ? "0.35" : "1");
    t.style.pointerEvents = hadap < -0.05 ? "none" : "auto";
  });
}

/* =====================================================================
   SAIZ & GELUNG
   ===================================================================== */
const TAN16 = Math.tan(THREE.MathUtils.degToRad(16));
const TINGGI_DUNIA = 2.95;   /* badan 2.26 unit + ruang lega */
const LEBAR_DUNIA  = 1.25;   /* lebar bahu termasuk lengan terbuka */
let lebar = 0, tinggi = 0, jarak = TINGGI_DUNIA / (2 * TAN16);

function ukur(){
  const r = ORANG.getBoundingClientRect();
  if(!r.width || !r.height) return;
  lebar = r.width; tinggi = r.height;
  const nisbah = lebar / tinggi;
  kamera.aspect = nisbah;
  kamera.updateProjectionMatrix();
  penyampai.setSize(lebar, tinggi, false);
  /* mundur sedikit jika bekas terlalu sempit untuk menampung lebar bahu */
  let perlu = TINGGI_DUNIA;
  if(TINGGI_DUNIA * nisbah < LEBAR_DUNIA) perlu = LEBAR_DUNIA / nisbah;
  jarak = perlu / (2 * TAN16);
  perluLukis = true;
}
new ResizeObserver(ukur).observe(ORANG);
ukur();

const PETUNJUK = document.createElement("p");
PETUNJUK.className = "psx-putar";
PETUNJUK.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.5-6.2M21 12a9 9 0 0 1-15.5 6.2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M18 2v4h-4M6 22v-4h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Seret untuk putar</span>';
MODEL.appendChild(PETUNJUK);

let jamAkhir = performance.now();
function gelung(kini){
  requestAnimationFrame(gelung);
  const dt = Math.min((kini - jamAkhir) / 1000, 0.05);
  jamAkhir = kini;
  if(SEK.hidden || document.hidden || !lebar) return;

  /* Putaran perlahan hanya semasa model masih kosong: sebaik sahaja
     pengguna mula memakaikan PPE, model berhenti supaya titik maklumat
     senang ditekan dan pemakaian mudah diperiksa. */
  const berpakaian = ID_PPE.some(id => lapisan[id] && lapisan[id].visible);
  const berputar = !seret && !KURANG_GERAK && !berpakaian && kini - sentuhAkhir > 2600;
  if(berputar) yawSasar += dt * 0.22;

  const bergerak = Math.abs(yawSasar - yaw) > 0.0002 || Math.abs(pitchSasar - pitch) > 0.0002;
  if(!perluLukis && !berputar && !bergerak && !Object.keys(muncul).length) return;

  yaw   += (yawSasar - yaw) * Math.min(1, dt * 9);
  pitch += (pitchSasar - pitch) * Math.min(1, dt * 9);
  mekanik.rotation.y = yaw;

  const ketinggian = SASAR.y + Math.sin(pitch) * jarak;
  kamera.position.set(0, ketinggian, Math.cos(pitch) * jarak);
  kamera.lookAt(SASAR);

  /* kesan "timbul" apabila PPE baharu dipakai */
  ID_PPE.forEach(id => {
    const g = lapisan[id];
    if(!g || !g.visible) return;
    const t0 = muncul[id];
    if(t0 === undefined){ g.scale.setScalar(1); return; }
    const u = Math.min(1, (kini - t0) / 320);
    const e = 1 - Math.pow(1 - u, 3);
    g.scale.setScalar(KURANG_GERAK ? 1 : 0.82 + 0.18 * e + Math.sin(u * Math.PI) * 0.05);
    if(u >= 1){ g.scale.setScalar(1); delete muncul[id]; }
  });

  mekanik.updateMatrixWorld();
  penyampai.render(pentas, kamera);
  letakTitik(lebar, tinggi);
  perluLukis = false;
}
requestAnimationFrame(gelung);

window.PPE_3D_SEDIA = true;
}
