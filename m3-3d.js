/* =====================================================================
   Bahagian 3: Imbas Bengkel — bengkel automotif 3D yang boleh dijelajah
   Gaya: lorekan "toon" dengan garisan hitam, sama seperti lukisan modul.
   Skor, maklum balas dan senarai bahaya dikendalikan oleh skrip 2D sedia
   ada melalui window.M3 — jadi kedua-dua paparan berkongsi markah.
   ===================================================================== */
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const SEC   = document.getElementById("m3");
const CARD  = document.getElementById("m3-card");
const STAGE = document.getElementById("m3-stage");
const CANVAS= document.getElementById("m3-canvas");
const NOTE  = document.getElementById("m3-note");
const HUD   = document.getElementById("m3-hud");
const BTNSCAN = document.getElementById("m3-scan");
const TARGET  = document.getElementById("m3-target");
const FOUNDTX = document.getElementById("m3-foundtx");
const STICK   = document.getElementById("m3-stick");
const KNOB    = document.getElementById("m3-knob");
const TIP     = document.getElementById("m3-tip");
const LIST    = document.getElementById("m3-list");

const KURANG_GERAK = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- semakan WebGL ---------- */
function adaWebGL(){
  try{
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl") || c.getContext("experimental-webgl")));
  }catch(e){ return false; }
}

/* ---------- warna ---------- */
const W = {
  lantai:0xCFCAC0, lantaiGelap:0xB9B3A8, dinding:0xEDF1F5, dindingBawah:0x5B7186,
  kuning:0xFFC72C, hitam:0x1A1D21, oren:0xC2410C, orenGelap:0x9A3412,
  merah:0xB91C1C, hijau:0x15803D, biru:0x1D4ED8, biruMuda:0xBFDBFE,
  kelabu:0x9CA3AF, kelabuGelap:0x4B5563, logam:0x8A93A0, kayu:0xB98A5A,
  kulit:0xE8B48A, navy:0x1F2D3D, putih:0xF8FAFC, minyak:0x4A3520, asap:0xBAC2CA
};

/* Rupa realistik: bahan PBR, cahaya persekitaran, tiada garisan kartun. */
const REALISTIK = true;

/* ---------- bahan ---------- */
const gradData = new Uint8Array([96, 164, 226, 255]);
const GRAD = new THREE.DataTexture(gradData, gradData.length, 1, THREE.RedFormat);
GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter;
GRAD.needsUpdate = true;

const EDGEMAT = new THREE.LineBasicMaterial({ color: W.hitam });
const matCache = new Map();

/* Bahan PBR: permukaan memantul cahaya mengikut jenis bahannya, jadi logam
   nampak seperti logam dan cat nampak seperti cat. */
const LOGAM = new Set([W.logam, W.kelabu, W.kelabuGelap, 0xCBD5E1, 0x6B7280, 0x374151, 0x23282E]);
const CAT   = new Set([W.oren, W.orenGelap, W.merah, W.biru, W.hijau, 0x1D4ED8, 0xB45309, 0x166534]);
function toon(color){
  if(!matCache.has(color)){
    const logam = LOGAM.has(color), cat = CAT.has(color);
    matCache.set(color, new THREE.MeshStandardMaterial({
      color,
      roughness: logam ? 0.38 : cat ? 0.45 : 0.82,
      metalness: logam ? 0.82 : cat ? 0.12 : 0.03
    }));
  }
  return matCache.get(color);
}

/* tekstur konkrit lantai, dilukis sendiri supaya tiada fail luar */
function teksturKonkrit(){
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#B4AEA3"; x.fillRect(0, 0, 256, 256);
  for(let i = 0; i < 120; i++){           /* tompok lebar dan kesan minyak lama */
    x.fillStyle = "rgba(126,119,108," + (0.05 + Math.random() * 0.10).toFixed(3) + ")";
    const r = 12 + Math.random() * 52;
    x.beginPath(); x.arc(Math.random()*256, Math.random()*256, r, 0, 6.3); x.fill();
  }
  for(let i = 0; i < 7000; i++){          /* butir halus */
    const t = Math.random();
    x.fillStyle = t > 0.5 ? "rgba(255,255,255,0.14)" : "rgba(64,60,55,0.16)";
    x.fillRect(Math.random()*256, Math.random()*256, 1.7, 1.7);
  }
  x.strokeStyle = "rgba(70,66,60,0.38)"; x.lineWidth = 3;   /* sambungan papak konkrit */
  x.strokeRect(0, 0, 256, 256);
  x.strokeStyle = "rgba(255,255,255,0.10)"; x.lineWidth = 2;
  x.strokeRect(3, 3, 250, 250);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 5);
  t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const HULLMAT = new THREE.MeshBasicMaterial({ color: W.hitam, side: THREE.BackSide });

/* ---------- alat membina bentuk ---------- */
/* garis = "tepi" (EdgesGeometry, sesuai untuk kotak/silinder)
          | "sarung" (cangkerang hitam terbalik, sesuai untuk bentuk bulat)
          | false   (tiada garisan) */
function bentuk(geo, warna, o){
  o = o || {};
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, toon(warna));
  m.castShadow = o.bayang !== false;
  m.receiveShadow = o.terima !== false;
  g.add(m);
  const garis = REALISTIK ? false : (o.garis === undefined ? "tepi" : o.garis);
  if(garis === "tepi"){
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, o.sudut || 24), EDGEMAT);
    e.renderOrder = 3;
    g.add(e);
  }else if(garis === "sarung"){
    const h = new THREE.Mesh(geo, HULLMAT);
    h.scale.setScalar(o.tebal || 1.07);
    h.castShadow = h.receiveShadow = false;
    g.add(h);
  }
  g.userData.jasad = m;
  return g;
}
const KOTAK = (w,h,d,c,o) => bentuk(new THREE.BoxGeometry(w,h,d), c, o);
const SILINDER = (rt,rb,h,s,c,o) => bentuk(new THREE.CylinderGeometry(rt,rb,h,s||18), c, o);
const BOLA = (r,c,o) => bentuk(new THREE.SphereGeometry(r,18,14), c, o||{garis:"sarung"});
const KAPSUL = (r,h,c,o) => bentuk(new THREE.CapsuleGeometry(r,h,4,14), c, o||{garis:"sarung"});

function letak(obj, x, y, z){ obj.position.set(x, y, z); return obj; }
function kump(...anak){ const g = new THREE.Group(); anak.forEach(a => a && g.add(a)); return g; }

/* ---------- papan tanda rata (tekstur kanvas) ---------- */
function papanTeks(teks, latar, tulisan, w, h){
  const cv = document.createElement("canvas");
  cv.width = 256; cv.height = Math.round(256 * h / w);
  const x = cv.getContext("2d");
  x.fillStyle = latar; x.fillRect(0,0,cv.width,cv.height);
  x.strokeStyle = "#1A1D21"; x.lineWidth = 10; x.strokeRect(5,5,cv.width-10,cv.height-10);
  x.fillStyle = tulisan;
  x.font = "bold " + Math.round(cv.height*0.46) + "px Lexend, Arial, sans-serif";
  x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText(teks, cv.width/2, cv.height/2 + 2);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({ map:t }));
  return m;
}

/* =====================================================================
   PEMBINA MODEL
   ===================================================================== */

/* --- kereta toon --- */
function kereta(warna, o){
  o = o || {};
  const g = new THREE.Group();
  g.add(letak(KOTAK(2.10, 0.62, 4.30, warna), 0, 0.72, 0));
  const kabin = letak(KOTAK(1.86, 0.62, 2.05, warna), 0, 1.28, -0.18);
  g.add(kabin);
  g.add(letak(KOTAK(1.70, 0.44, 1.76, W.biruMuda, {garis:"tepi"}), 0, 1.33, -0.16));
  g.add(letak(KOTAK(1.88, 0.14, 2.10, warna), 0, 1.58, -0.18));
  /* bonet dan but */
  const bonet = letak(KOTAK(1.96, 0.16, 1.28, warna), 0, 1.06, 1.46);
  g.add(bonet);
  g.add(letak(KOTAK(1.96, 0.16, 0.90, warna), 0, 1.06, -1.62));
  /* lampu */
  g.add(letak(KOTAK(0.42, 0.20, 0.10, 0xFFF3C4, {garis:false}),  0.72, 0.92, 2.16));
  g.add(letak(KOTAK(0.42, 0.20, 0.10, 0xFFF3C4, {garis:false}), -0.72, 0.92, 2.16));
  g.add(letak(KOTAK(0.38, 0.18, 0.10, W.merah, {garis:false}),  0.74, 0.92, -2.16));
  g.add(letak(KOTAK(0.38, 0.18, 0.10, W.merah, {garis:false}), -0.74, 0.92, -2.16));
  /* roda */
  const roda = [];
  [[0.98,1.42],[-0.98,1.42],[0.98,-1.42],[-0.98,-1.42]].forEach(([x,z]) => {
    const r = SILINDER(0.46,0.46,0.30,16, W.hitam, {garis:"tepi"});
    r.rotation.z = Math.PI/2;
    letak(r, x, 0.46, z);
    g.add(r); roda.push(r);
  });
  g.userData.roda = roda;
  g.userData.bonet = bonet;
  return g;
}

/* --- orang: badan mudah dengan anggota yang boleh digerakkan --- */
function orang(c){
  c = c || {};
  const baju = c.baju === undefined ? W.oren : c.baju;
  const g = new THREE.Group();

  const kakiL = new THREE.Group(), kakiR = new THREE.Group();
  [[kakiL,-0.17],[kakiR,0.17]].forEach(([p,x]) => {
    p.position.set(x, 0.78, 0);
    p.add(letak(KOTAK(0.25, 0.74, 0.27, W.navy), 0, -0.37, 0));
    p.add(letak(KOTAK(0.27, 0.16, 0.40, W.hitam), 0, -0.70, 0.06));
    g.add(p);
  });

  g.add(letak(KOTAK(0.66, 0.78, 0.40, baju), 0, 1.17, 0));
  if(c.jalur) g.add(letak(KOTAK(0.68, 0.10, 0.42, W.kuning, {garis:false}), 0, 1.02, 0));

  const tanganL = new THREE.Group(), tanganR = new THREE.Group();
  [[tanganL,-0.45],[tanganR,0.45]].forEach(([p,x]) => {
    p.position.set(x, 1.50, 0);
    p.add(letak(KOTAK(0.20, 0.64, 0.22, baju), 0, -0.32, 0));
    p.add(letak(BOLA(0.125, c.sarung || W.kulit), 0, -0.68, 0));
    g.add(p);
  });

  g.add(letak(KOTAK(0.20, 0.14, 0.20, W.kulit, {garis:false}), 0, 1.62, 0));
  const kepala = letak(BOLA(0.27, W.kulit), 0, 1.90, 0);
  g.add(kepala);
  g.add(letak(KOTAK(0.50, 0.17, 0.50, c.rambut || 0x2B2118, {garis:false}), 0, 2.04, -0.02));

  if(c.topi){
    g.add(letak(BOLA(0.30, W.kuning, {garis:"sarung", tebal:1.06}), 0, 1.99, 0));
    g.add(letak(SILINDER(0.40,0.40,0.05,16, W.kuning), 0, 1.90, 0));
  }
  if(c.cermin) g.add(letak(KOTAK(0.50, 0.14, 0.06, W.biruMuda), 0, 1.93, 0.25));
  if(c.telinga){
    g.add(letak(KOTAK(0.14, 0.26, 0.20, W.kuning),  0.28, 1.90, 0));
    g.add(letak(KOTAK(0.14, 0.26, 0.20, W.kuning), -0.28, 1.90, 0));
    g.add(letak(KOTAK(0.60, 0.07, 0.10, W.hitam, {garis:false}), 0, 2.10, 0));
  }
  g.userData.anggota = { kakiL, kakiR, tanganL, tanganR };
  return g;
}

/* --- kepulan: asap, wap, percikan --- */
function kepulan(n, r, warna, lut){
  const g = new THREE.Group();
  const m = new THREE.MeshToonMaterial({ color:warna, gradientMap:GRAD, transparent:true, opacity:lut===undefined?0.72:lut });
  for(let i=0;i<n;i++){
    const b = new THREE.Mesh(new THREE.SphereGeometry(r*(0.6+Math.random()*0.6),10,8), m);
    b.position.set((Math.random()-0.5)*r*1.6, i*r*0.95, (Math.random()-0.5)*r*1.6);
    b.userData.fasa = Math.random()*Math.PI*2;
    b.userData.asal = b.position.y;
    g.add(b);
  }
  g.userData.bola = g.children;
  return g;
}

/* --- gelombang bunyi (untuk bahaya bising) --- */
function gelombang(){
  const g = new THREE.Group();
  const m = new THREE.LineBasicMaterial({ color:W.merah });
  for(let i=1;i<=3;i++){
    const pts = [];
    for(let a=-0.9;a<=0.9;a+=0.07) pts.push(new THREE.Vector3(Math.cos(a)*i*0.36, Math.sin(a)*i*0.36, 0));
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const l1 = new THREE.Line(geo, m);
    const l2 = new THREE.Line(geo, m); l2.rotation.y = Math.PI/2;
    const l3 = new THREE.Line(geo, m); l3.rotation.y = -Math.PI/2.6;
    g.add(l1, l2, l3);
  }
  return g;
}


/* --- hos lentur: tiub mengikut lengkung, dengan garisan luar --- */
function hos(pts, r, warna){
  const c = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(q[0], q[1], q[2])));
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, 54, r, 10, false), toon(warna));
  m.castShadow = true;
  g.add(m, new THREE.Mesh(new THREE.TubeGeometry(c, 54, r * 1.5, 10, false), HULLMAT));
  return g;
}

/* --- pancutan berarah: udara termampat, wap, serpihan (menuju +Z tempatan) --- */
function pancutan(n, panjang, warna, sebar, saiz){
  const g = new THREE.Group();
  const m = new THREE.MeshToonMaterial({ color:warna, gradientMap:GRAD, transparent:true, opacity:0.82 });
  const sb = sebar === undefined ? 0.45 : sebar;
  for(let i = 0; i < n; i++){
    const b = new THREE.Mesh(new THREE.SphereGeometry(saiz || 0.055, 8, 6), m);
    b.userData.fasa = i / n;
    b.userData.sx = (Math.random() - 0.5) * sb;
    b.userData.sy = (Math.random() - 0.5) * sb;
    g.add(b);
  }
  g.userData.panjang = panjang;
  return g;
}

/* --- bunga api pendek (litar pintas, pengisar) --- */
function bungaApi(n){
  const g = new THREE.Group();
  const m = new THREE.MeshBasicMaterial({ color:0xFFD34D });
  for(let i = 0; i < n; i++){
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.17), m);
    b.rotation.set(Math.random()*3.1, Math.random()*3.1, Math.random()*3.1);
    b.position.set((Math.random()-0.5)*0.2, (Math.random()-0.5)*0.2, (Math.random()-0.5)*0.2);
    g.add(b);
  }
  return g;
}

/* --- kon jet udara: puncak pada muncung, melebar ke sasaran (+Z tempatan) --- */
function jetKon(panjang, jejari){
  const kon = new THREE.Mesh(
    new THREE.ConeGeometry(jejari, panjang, 16, 1, true),
    new THREE.MeshBasicMaterial({ color:0xCFE4F5, transparent:true, opacity:0.55,
                                  side:THREE.DoubleSide, depthWrite:false })
  );
  kon.rotation.x = -Math.PI / 2;
  kon.position.z = panjang / 2;
  const g = new THREE.Group();
  g.add(kon);
  return g;
}

/* --- pistol udara termampat: muncung menghala ke +Z tempatan --- */
function pistolUdara(){
  const g = new THREE.Group();
  g.add(letak(KOTAK(0.11, 0.30, 0.14, 0x1F2D3D), 0, -0.17, -0.03));
  g.add(letak(KOTAK(0.15, 0.17, 0.34, 0x1D4ED8), 0, 0.02, 0.11));
  g.add(letak(KOTAK(0.16, 0.05, 0.12, W.kuning, {garis:false}), 0, 0.11, 0.08));
  const muncung = SILINDER(0.032, 0.024, 0.44, 10, W.logam);
  muncung.rotation.x = Math.PI / 2;
  g.add(letak(muncung, 0, 0.02, 0.46));
  g.add(letak(KOTAK(0.06, 0.12, 0.06, W.merah), 0, -0.05, -0.01));
  return g;
}

/* --- impact wrench: muncung soket menghala ke +Z tempatan --- */
function impak(){
  const g = new THREE.Group();
  g.add(letak(KOTAK(0.13, 0.30, 0.15, 0x1F2D3D), 0, -0.17, -0.04));
  g.add(letak(KOTAK(0.17, 0.19, 0.36, 0x374151), 0, 0.02, 0.10));
  const aci = SILINDER(0.045, 0.045, 0.16, 10, W.logam); aci.rotation.x = Math.PI / 2;
  g.add(letak(aci, 0, 0.02, 0.33));
  const soket = SILINDER(0.085, 0.085, 0.20, 8, 0x111418); soket.rotation.x = Math.PI / 2;
  g.add(letak(soket, 0, 0.02, 0.48));
  return g;
}

/* --- penyokong kenderaan (jack stand) --- */
function penyokong(){
  return kump(
    letak(KOTAK(0.44, 0.07, 0.44, W.kuning), 0, 0.035, 0),
    letak(KOTAK(0.11, 0.54, 0.11, W.kuning), 0, 0.33, 0),
    letak(KOTAK(0.28, 0.09, 0.12, W.kuning), 0, 0.62, 0)
  );
}

/* --- tanda "lantai licin" yang masih terlipat (tidak dipasang) --- */
function tandaLicin(){
  const g = new THREE.Group();
  [-1, 1].forEach(s => {
    const papan = KOTAK(0.44, 0.76, 0.045, W.kuning);
    papan.rotation.x = s * 0.16;
    g.add(letak(papan, 0, 0.40, s * 0.06));
  });
  const t = papanTeks("LICIN", "#FFC72C", "#1A1D21", 0.36, 0.20);
  t.rotation.x = -0.16;
  g.add(letak(t, 0, 0.46, 0.13));
  return g;
}

/* --- cermin mata keselamatan / sarung tangan yang tidak dipakai --- */
function ppeTerbiar(){
  return kump(
    letak(KOTAK(0.34, 0.10, 0.08, W.biruMuda), 0, 0.05, 0),
    letak(KOTAK(0.16, 0.06, 0.26, 0x2563EB), 0.34, 0.03,  0.06),
    letak(KOTAK(0.16, 0.06, 0.26, 0x2563EB), 0.34, 0.03, -0.16)
  );
}

/* --- penutup telinga tersangkut (tidak dipakai) --- */
function penutupTelinga(){
  return kump(
    letak(KOTAK(0.13, 0.22, 0.17, W.kuning), -0.21, 0, 0),
    letak(KOTAK(0.13, 0.22, 0.17, W.kuning),  0.21, 0, 0),
    letak(KOTAK(0.46, 0.06, 0.09, W.hitam, {garis:false}), 0, 0.15, 0)
  );
}

/* =====================================================================
   DUNIA: struktur bengkel + 8 bahaya + 5 objek selamat
   ===================================================================== */
const LEBAR = 13, DALAM = 11;              /* separuh-lebar lantai */
const HALANGAN = [];                        /* {x,z,hw,hd} untuk perlanggaran */
const TITIK = [];                           /* {id,pos,r} untuk mengimbas */
const HIDUP = [];                           /* objek beranimasi */

function halang(x, z, hw, hd){ HALANGAN.push({x, z, hw, hd}); }
function titik(id, x, y, z, r, arah, dekat){
  const t = { id, pos:new THREE.Vector3(x,y,z), r:r||1.9 };
  if(arah)  t.arah  = new THREE.Vector3(arah[0], 0, arah[1]).normalize();   /* sisi yang paling jelas */
  if(dekat) t.dekat = new THREE.Vector3(dekat[0], dekat[1], dekat[2]);      /* titik tumpuan pandangan dekat */
  TITIK.push(t);
}

const dunia = new THREE.Group();

/* ---------- lantai, dinding, bumbung ---------- */
function binaStruktur(){
  const lantai = bentuk(new THREE.BoxGeometry(LEBAR*2, 0.3, DALAM*2), W.lantai, {garis:false, bayang:false});
  if(REALISTIK){
    lantai.userData.jasad.material = new THREE.MeshStandardMaterial({
      map: teksturKonkrit(), color: 0xFFFFFF, roughness: 0.93, metalness: 0.02
    });
  }
  letak(lantai, 0, -0.15, 0);
  dunia.add(lantai);

  /* garisan petak kerja dan jalur amaran kuning */
  const garisMat = new THREE.MeshBasicMaterial({ color:0xFFFFFF, transparent:true, opacity:0.55 });
  [[-7.5,-3.5,2.9,5.2],[5.5,1.0,2.9,5.2]].forEach(([x,z,hw,hd]) => {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(hw*2, hd*2), garisMat);
    r.rotation.x = -Math.PI/2; r.position.set(x, 0.012, z);
    dunia.add(r);
    const o = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(hw*2, hd*2)),
                                     new THREE.LineBasicMaterial({color:0xFFFFFF}));
    o.rotation.x = -Math.PI/2; o.position.set(x, 0.016, z);
    dunia.add(o);
  });

  /* dinding: bahagian bawah gelap + jalur kuning-hitam */
  function dinding(w, x, z, rot){
    const g = new THREE.Group();
    g.add(letak(KOTAK(w, 5.4, 0.3, W.dinding, {garis:false}), 0, 2.7, 0));
    g.add(letak(KOTAK(w, 1.0, 0.36, W.dindingBawah, {garis:false}), 0, 0.5, 0));
    const n = Math.floor(w/0.9);
    for(let i=0;i<n;i++){
      const s = letak(KOTAK(0.42, 0.26, 0.40, i%2 ? W.hitam : W.kuning, {garis:false, bayang:false}),
                      -w/2 + 0.45 + i*0.9, 1.14, 0);
      g.add(s);
    }
    g.position.set(x, 0, z); g.rotation.y = rot;
    dunia.add(g);
    return g;
  }
  dinding(LEBAR*2, 0, -DALAM, 0);
  dinding(DALAM*2, -LEBAR, 0, Math.PI/2);
  dinding(DALAM*2,  LEBAR, 0, Math.PI/2);

  /* tingkap di dinding belakang */
  for(let i=-1;i<=1;i++){
    dunia.add(letak(KOTAK(3.4, 1.5, 0.12, 0xDCEAF6), i*7.0, 3.6, -DALAM + 0.2));
  }

  /* pintu gelangsar tertutup di hadapan (menyokong bahaya gas ekzos) */
  const pintu = new THREE.Group();
  pintu.add(letak(KOTAK(LEBAR*2, 5.4, 0.3, 0xC2C8CE, {garis:false}), 0, 2.7, 0));
  for(let i=0;i<13;i++) pintu.add(letak(KOTAK(LEBAR*2-0.2, 0.10, 0.38, 0x9CA3AF, {garis:false, bayang:false}), 0, 0.5+i*0.42, 0));
  const jalurPintu = new THREE.Group();
  for(let i=0;i<30;i++) jalurPintu.add(letak(KOTAK(0.44,0.3,0.1, i%2 ? W.hitam : W.kuning, {garis:false,bayang:false}),
                                             -LEBAR + 0.5 + i*0.9, 0.42, -0.2));
  pintu.add(jalurPintu);
  const tajuk = papanTeks("BENGKEL AUTOMOTIF", "#1F2D3D", "#FFC72C", 6.0, 0.9);
  tajuk.position.set(0, 4.1, -0.17); tajuk.rotation.y = Math.PI; pintu.add(tajuk);
  pintu.position.set(0, 0, DALAM);
  dunia.add(pintu);

  /* bumbung + lampu */
  dunia.add(letak(KOTAK(LEBAR*2, 0.3, DALAM*2, 0xE4E8EC, {garis:false, bayang:false}), 0, 5.55, 0));
  [[-6,-4],[6,-4],[-6,4],[6,4]].forEach(([x,z]) => {
    dunia.add(letak(KOTAK(3.0, 0.18, 0.5, 0xFFFBE8, {garis:false, bayang:false}), x, 5.35, z));
  });

  halang(0, -DALAM-0.4, LEBAR, 0.5);
  halang(0,  DALAM+0.4, LEBAR, 0.5);
  halang(-LEBAR-0.4, 0, 0.5, DALAM);
  halang( LEBAR+0.4, 0, 0.5, DALAM);
}

/* ---------- BAHAYA 1: kereta disokong jek sahaja, orang di bawahnya ---------- */
function bahaya1(){
  const x = -7.5, z = -3.5;
  const g = new THREE.Group();
  const k = slotModel("kereta", kereta(W.oren));
  k.position.set(0, 0.62, 0);
  k.rotation.z = 0.022;                               /* senget sedikit: tidak stabil */
  g.add(k);
  /* jek troli tunggal — satu-satunya sokongan */
  const jek = kump(
    letak(KOTAK(0.52, 0.62, 0.52, W.merah), 0, 0.31, 0),
    letak(KOTAK(0.92, 0.24, 1.55, W.merah), 0, 0.12, -0.42),
    letak(SILINDER(0.22,0.22,0.52,14, W.logam), 0, 0.70, 0),
    letak(SILINDER(0.09,0.09,0.12,10, W.hitam), 0.34, 0.08,  0.55),
    letak(SILINDER(0.09,0.09,0.12,10, W.hitam), -0.34, 0.08, 0.55)
  );
  slotModel("jek", jek);
  letak(jek, 0.1, 0, -1.2); g.add(jek);
  const pemegang = SILINDER(0.05, 0.05, 1.6, 10, W.hitam);
  pemegang.rotation.x = -0.85;
  g.add(letak(pemegang, 0.1, 0.60, -2.05));
  /* DUA penyokong kenderaan tersadai di tepi — ada, tetapi tidak digunakan */
  const s1 = slotModel("penyokong", penyokong()); s1.rotation.z = Math.PI/2; s1.rotation.y = 0.5;
  g.add(letak(s1, 1.95, 0.22, 2.35));
  const s2 = slotModel("penyokong", penyokong()); s2.rotation.z = Math.PI/2; s2.rotation.y = -0.3;
  g.add(letak(s2, 2.35, 0.22, 1.75));
  /* papan beroda + mekanik berbaring di bawah kereta */
  g.add(letak(KOTAK(0.66, 0.10, 1.55, W.merah), -0.15, 0.06, 1.70));
  const m = orang({ baju:W.biru, rambut:0x1A1D21 });
  m.rotation.x = -Math.PI/2; m.rotation.z = Math.PI;
  m.position.set(-0.15, 0.22, 1.75);
  g.add(m);
  /* alat bertaburan */
  g.add(letak(KOTAK(0.07, 0.05, 0.44, W.logam), 0.85, 0.03, 2.45));
  g.add(letak(KOTAK(0.30, 0.16, 0.22, W.kelabuGelap), -1.5, 0.08, 2.3));
  g.position.set(x, 0, z);
  dunia.add(g);
  halang(x, z, 1.5, 2.6);
  titik("h1", x, 1.4, z + 2.2, 2.3, [0.35, 1], [x, 0.75, z + 1.3]);
}

/* ---------- BAHAYA 2: kerja bateri tanpa cermin mata & sarung tangan ---------- */
function bahaya2(){
  const x = -2.0, z = -8.4;
  const g = new THREE.Group();
  /* meja kerja */
  g.add(letak(KOTAK(3.6, 0.16, 1.1, W.kayu), 0, 0.92, 0));
  [-1.6,1.6].forEach(dx => {
    g.add(letak(KOTAK(0.14, 0.9, 0.14, W.kelabuGelap), dx, 0.45,  0.42));
    g.add(letak(KOTAK(0.14, 0.9, 0.14, W.kelabuGelap), dx, 0.45, -0.42));
  });
  /* bateri + terminal */
  g.add(letak(KOTAK(0.86, 0.60, 0.56, 0x374151), 0.1, 1.30, 0));
  g.add(letak(KOTAK(0.88, 0.06, 0.58, 0x1F252E, {garis:false}), 0.1, 1.61, 0));
  g.add(letak(SILINDER(0.08,0.08,0.16,10, W.merah),  0.36, 1.66, 0));
  g.add(letak(SILINDER(0.08,0.08,0.16,10, W.hitam), -0.16, 1.66, 0));
  g.add(letak(papanTeks("12V", "#1F252E", "#FFC72C", 0.3, 0.16), 0.1, 1.34, 0.29));
  /* spanar tertinggal merentangi kedua-dua terminal — litar pintas */
  const spanar = KOTAK(0.66, 0.05, 0.09, W.logam);
  spanar.rotation.y = 0.08;
  g.add(letak(spanar, 0.10, 1.74, 0));
  const api = bungaApi(9);
  api.scale.setScalar(1.7);
  letak(api, 0.36, 1.78, 0); g.add(api);
  HIDUP.push({ t:"denyut", o:api, laju:11 });
  /* percikan asid ke arah muka */
  const cipratan = pancutan(8, 0.8, 0x9ACD32, 0.5, 0.05);
  letak(cipratan, 0.16, 1.70, 0.18);
  cipratan.rotation.x = -0.75;
  g.add(cipratan); HIDUP.push({ t:"pancut", o:cipratan, laju:1.6 });
  /* cermin mata + sarung tangan terbiar di hujung meja */
  g.add(letak(ppeTerbiar(), -1.45, 1.02, 0.05));
  /* pelajar: tiada cermin mata, tiada sarung tangan */
  const p = orang({ baju:W.oren, rambut:0x3B2A1A });
  p.position.set(1.15, 0, 0.62); p.rotation.y = -2.05;
  p.userData.anggota.tanganL.rotation.x = -1.0;
  g.add(p); HIDUP.push({ t:"kerja", o:p, laju:3.4 });
  g.position.set(x, 0, z);
  dunia.add(g);
  halang(x, z, 1.9, 0.7);
  titik("h2", x + 0.1, 1.4, z + 1.9, 2.1, [1, 0.75], [x + 0.4, 1.45, z + 0.4]);
}

/* ---------- BAHAYA 3: rokok menyala berhampiran tong bahan api ---------- */
function bahaya3(){
  const x = 10.2, z = -6.2;
  const g = new THREE.Group();
  [[0,0],[1.05,0.15],[0.5,-1.0]].forEach(([dx,dz],i) => {
    const tong = new THREE.Group();
    tong.add(letak(SILINDER(0.46,0.46,1.3,16, i===2 ? W.orenGelap : W.merah), 0, 0.65, 0));
    tong.add(letak(SILINDER(0.47,0.47,0.06,16, W.hitam, {garis:false}), 0, 1.05, 0));
    const l = papanTeks("MUDAH TERBAKAR", "#FFC72C", "#1A1D21", 0.8, 0.22);
    l.position.set(0, 0.78, 0.47); tong.add(l);
    slotModel("tong", tong);
    g.add(letak(tong, dx, 0, dz));
  });
  /* satu tong terbuka: corong + wap petrol naik */
  g.add(letak(SILINDER(0.20, 0.08, 0.26, 12, W.logam), 1.05, 1.20, 0.15));
  const wapMinyak = pancutan(7, 1.1, 0xD9E8C8, 0.5, 0.06);
  wapMinyak.rotation.x = -Math.PI/2;
  letak(wapMinyak, 1.05, 1.30, 0.15); g.add(wapMinyak);
  HIDUP.push({ t:"pancut", o:wapMinyak, laju:0.5 });
  /* pekerja merokok tepat di sebelah tong */
  const p = orang({ baju:0x166534, rambut:0x1A1D21 });
  p.position.set(-1.35, 0, 0.95); p.rotation.y = -0.9;
  p.userData.anggota.tanganR.rotation.x = -1.15;
  p.userData.anggota.tanganR.rotation.z = -0.35;
  g.add(p);
  /* rokok pada tangan yang terangkat + bara + asap */
  const rokok = SILINDER(0.025, 0.025, 0.22, 8, W.putih);
  rokok.rotation.set(Math.PI/2, 0, 0.5);
  g.add(letak(rokok, -0.93, 1.60, 1.12));
  g.add(letak(BOLA(0.07, 0xFF6B1A, {garis:false}), -0.86, 1.62, 1.22));
  const asap = kepulan(8, 0.17, W.asap, 0.7);
  letak(asap, -0.86, 1.70, 1.22); g.add(asap);
  HIDUP.push({ t:"naik", o:asap, laju:0.8, tinggi:0.9 });
  g.position.set(x, 0, z);
  dunia.add(g);
  halang(x, z, 1.2, 1.2);
  titik("h3", x - 1.1, 1.2, z + 1.3, 2.2, [-0.55, 1], [x - 0.5, 1.25, z + 0.6]);
}

/* ---------- BAHAYA 4 & 5: kereta hidup — ekzos tanpa hos, radiator berwap ---------- */
function bahaya45(){
  const x = 5.5, z = 1.0;
  const g = new THREE.Group();
  const k = kereta(0x1D4ED8);
  g.add(k);
  /* bonet terbuka + blok radiator berbirai (bahaya 5) */
  const bonet = k.userData.bonet;
  bonet.position.set(0, 1.78, 1.02);
  bonet.rotation.x = -1.15;
  const radiator = KOTAK(1.46, 0.54, 0.26, 0x6B7280);
  g.add(letak(radiator, 0, 1.00, 1.62));
  for(let i = -3; i <= 3; i++){
    g.add(letak(KOTAK(0.05, 0.50, 0.30, 0x4B5563, {garis:false}), i * 0.19, 1.00, 1.63));
  }
  g.add(letak(KOTAK(1.3, 0.42, 0.9, W.kelabuGelap), 0, 0.98, 1.10));   /* enjin */
  /* penutup radiator sudah ditanggalkan — wap panas memancut ke atas */
  const wap = pancutan(13, 1.9, 0xEFF6FF, 0.6, 0.14);
  wap.rotation.x = -Math.PI/2;
  letak(wap, 0, 1.30, 1.62); g.add(wap);
  HIDUP.push({ t:"pancut", o:wap, laju:0.9 });
  /* pekerja menanggalkan penutup radiator dengan tangan kosong */
  const p = orang({ baju:0xB45309, rambut:0x2B2118 });
  p.position.set(0.55, 0, 2.95); p.rotation.y = Math.PI;
  p.userData.anggota.tanganL.rotation.x = -1.35;
  p.userData.anggota.tanganR.rotation.x = -1.05;
  g.add(p);
  g.add(letak(SILINDER(0.14,0.14,0.10,12, W.hitam), 0.10, 1.35, 2.42));  /* penutup di tangan */
  /* ekzos berasap tebal, tiada hos pengekstrak (bahaya 4) */
  const paip = SILINDER(0.12,0.12,0.36,10, W.logam); paip.rotation.x = Math.PI/2;
  g.add(letak(paip, -0.62, 0.42, -2.28));
  const ekzos = kepulan(10, 0.30, 0x7C878F, 0.72);
  letak(ekzos, -0.62, 0.42, -2.75); g.add(ekzos);
  HIDUP.push({ t:"hanyut", o:ekzos, laju:0.9, tinggi:1.3 });
  /* hos pengekstrak ADA tetapi tergulung di tepi, tidak disambung */
  const gulung = kump(
    letak(SILINDER(0.52,0.52,0.30,16, 0x1F2D3D), 0, 0, 0),
    letak(SILINDER(0.12,0.12,0.36,10, W.kelabuGelap), 0, 0, 0)
  );
  gulung.rotation.x = Math.PI/2;
  g.add(letak(gulung, 2.9, 1.55, -2.6));
  g.add(hos([[2.9,1.40,-2.6],[2.95,0.70,-2.2],[2.6,0.14,-1.5],[1.9,0.14,-1.1],[1.5,0.14,-1.9]], 0.11, 0x1F2D3D));
  g.position.set(x, 0, z);
  dunia.add(g);
  halang(x, z, 1.4, 2.5);
  titik("h5", x, 1.3, z + 3.0, 2.2, [1, 0.8], [x, 1.35, z + 1.9]);
  titik("h4", x - 0.6, 0.9, z - 3.1, 2.2, [-0.5, -1], [x - 0.6, 0.7, z - 2.6]);
}

/* ---------- BAHAYA 6: alat pneumatik bising, tiada pelindung telinga ---------- */
function bahaya6(){
  const x = -6.0, z = 5.2;
  const g = new THREE.Group();
  /* longgokan tayar */
  for(let i=0;i<3;i++){
    const t = SILINDER(0.56,0.56,0.26,18, 0x23282E);
    letak(t, -1.6, 0.14 + i*0.27, -0.6); g.add(t);
  }
  /* penutup telinga tergantung pada longgokan tayar — tidak dipakai */
  g.add(letak(penutupTelinga(), -1.75, 0.12, 0.45));
  /* tayar yang sedang dibuka pada hab */
  const tayar = SILINDER(0.58,0.58,0.28,18, 0x23282E);
  tayar.rotation.x = Math.PI/2; letak(tayar, 0.55, 0.58, 0); g.add(tayar);
  const rim = SILINDER(0.30,0.30,0.30,12, 0xCBD5E1);
  rim.rotation.x = Math.PI/2; letak(rim, 0.55, 0.58, 0); g.add(rim);
  g.add(letak(KOTAK(0.9,0.58,0.9, W.kelabuGelap), 0.55, 0.29, 0));
  /* pekerja tanpa pelindung telinga, memegang impact wrench pada nat tayar */
  const p = orang({ baju:W.oren, rambut:0x1A1D21, sarung:W.biru });
  p.position.set(-0.45, 0, 0.90); p.rotation.y = 2.25;
  p.userData.anggota.tanganR.rotation.x = -1.25;
  p.userData.anggota.tanganL.rotation.x = -1.10;
  g.add(p); HIDUP.push({ t:"kerja", o:p, laju:9.0, julat:0.18 });
  const alat = slotModel("impak", impak());
  alat.scale.setScalar(1.3);
  alat.position.set(0, -0.74, 0.16);
  alat.rotation.x = -Math.PI / 2 + 0.35;
  p.userData.anggota.tanganR.add(alat);
  /* hos udara dari alat ke lantai */
  g.add(hos([[0.05,0.92,0.42],[0.0,0.55,0.25],[-0.5,0.12,0.4],[-1.5,0.12,1.2]], 0.055, 0x1F2D3D));
  /* gelombang bunyi besar dari soket */
  const gel = gelombang();
  letak(gel, 0.38, 1.00, 0.30); gel.rotation.y = 2.25; gel.scale.setScalar(1.45);
  g.add(gel);
  HIDUP.push({ t:"denyut", o:gel, laju:5 });
  g.position.set(x, 0, z);
  dunia.add(g);
  halang(x, z, 1.4, 1.1);
  titik("h6", x + 0.1, 1.3, z + 1.0, 2.2, [0.8, -0.5], [x + 0.1, 0.95, z + 0.4]);
}

/* ---------- BAHAYA 7: udara termampat dihalakan ke badan sendiri ---------- */
function bahaya7(){
  const x = 9.1, z = 4.4;
  const g = new THREE.Group();
  /* pemampat udara: tangki, motor, tolok tekanan */
  const pemampat = new THREE.Group();
  const tangki = SILINDER(0.48,0.48,1.9,16, W.biru);
  tangki.rotation.z = Math.PI/2; pemampat.add(letak(tangki, 0, 0.56, 0));
  pemampat.add(letak(KOTAK(0.56,0.44,0.54, W.kelabuGelap), 0, 1.05, 0));
  pemampat.add(letak(SILINDER(0.20,0.20,0.07,14, 0xF8FAFC), 0, 1.05, 0.30, {garis:"tepi"}));
  pemampat.add(letak(KOTAK(0.07,0.14,0.07, W.merah), -0.62, 0.90, 0));
  [-0.6, 0.6].forEach(d => pemampat.add(letak(SILINDER(0.12,0.12,0.10,10, W.hitam), d, 0.10, 0)));
  slotModel("pemampat", pemampat);
  g.add(letak(pemampat, 1.7, 0, -0.9));
  /* pekerja mengadap pemain: tangan kiri memegang pistol, muncung ke dada sendiri */
  const p = orang({ baju:W.orenGelap, rambut:0x2B2118 });
  p.position.set(0.15, 0, 0.45); p.rotation.y = 0.25;
  p.userData.anggota.tanganL.rotation.x = -1.40;
  p.userData.anggota.tanganL.rotation.z = -0.55;
  p.userData.anggota.tanganR.rotation.x = -0.30;
  g.add(p);
  /* dada: sasaran muncung */
  const dada = new THREE.Vector3(0.12, 1.28, 0.62);
  /* pistol udara dipegang di sisi kiri, muncung berpaling semula ke dada */
  const pistol = slotModel("pistol", pistolUdara());
  pistol.scale.setScalar(1.85);
  pistol.position.set(-0.72, 1.30, 0.80);
  pistol.lookAt(dada);
  pistol.name = 'h7pistol';
  g.add(pistol);
  /* kon jet udara: arah tiupan jelas kelihatan */
  const kon = jetKon(0.52, 0.19);
  kon.position.set(-0.52, 1.30, 0.76);
  kon.lookAt(dada);
  g.add(kon); HIDUP.push({ t:"denyut", o:kon, laju:9 });
  const jet = pancutan(16, 0.50, 0xAFCFE8, 0.26, 0.075);
  jet.position.set(-0.52, 1.30, 0.76);
  jet.lookAt(dada);
  g.add(jet); HIDUP.push({ t:"pancut", o:jet, laju:3.0 });
  /* habuk dan serpihan terpelanting dari baju ke arah muka */
  const serpih = pancutan(12, 1.0, 0x8B5E34, 1.1, 0.06);
  serpih.position.copy(dada);
  serpih.rotation.set(-1.15, 0.2, 0);
  g.add(serpih); HIDUP.push({ t:"pancut", o:serpih, laju:2.0 });
  /* hos dari pemampat ke pistol */
  g.add(hos([[1.25,0.95,-0.82],[1.60,0.40,0.10],[1.10,0.16,1.15],[0.10,0.16,1.35],[-0.72,0.75,1.15],[-0.78,1.16,0.90]], 0.06, 0x1F2D3D));
  g.position.set(x, 0, z);
  dunia.add(g);
  halang(x + 1.5, z - 0.9, 1.1, 0.7);
  titik("h7", x - 0.9, 1.3, z + 0.5, 2.3, [0.25, 1], [x - 0.1, 1.3, z + 0.6]);
}

/* ---------- BAHAYA 8: tumpahan minyak tanpa tanda amaran ---------- */
function bahaya8(){
  const x = -1.0, z = 2.6;
  const g = new THREE.Group();
  const m = new THREE.MeshToonMaterial({ color:W.minyak, gradientMap:GRAD });
  [[0,0,1.35,0.95],[1.05,0.5,0.62,0.45],[-0.9,0.5,0.55,0.36],[0.35,-0.95,0.5,0.3]].forEach(([dx,dz,rx,rz]) => {
    const t = new THREE.Mesh(new THREE.CircleGeometry(1, 22), m);
    t.rotation.x = -Math.PI/2; t.scale.set(rx, rz, 1);
    t.position.set(dx, 0.02, dz); t.receiveShadow = false;
    g.add(t);
  });
  /* kilauan minyak supaya jelas ia basah */
  const kilau = new THREE.MeshBasicMaterial({ color:0x8A6B3A, transparent:true, opacity:0.55 });
  [[-0.25,0.1,0.55,0.3],[0.5,0.35,0.3,0.16]].forEach(([dx,dz,rx,rz]) => {
    const t = new THREE.Mesh(new THREE.CircleGeometry(1, 18), kilau);
    t.rotation.x = -Math.PI/2; t.scale.set(rx, rz, 1);
    t.position.set(dx, 0.025, dz);
    g.add(t);
  });
  /* dulang minyak tertonggeng + botol minyak tumpah */
  const dulang = KOTAK(0.86, 0.14, 0.62, W.kelabuGelap);
  dulang.rotation.z = 0.5;
  g.add(letak(dulang, 0.95, 0.12, -0.35));
  const botol = SILINDER(0.11, 0.11, 0.38, 12, 0xFACC15);
  botol.rotation.z = Math.PI/2;
  g.add(letak(botol, -0.75, 0.11, 0.25));
  /* kesan tapak kaki yang terseret keluar dari tumpahan */
  const kesan = new THREE.MeshBasicMaterial({ color:0x6B4A22, transparent:true, opacity:0.5 });
  [[1.5,0.9],[1.95,1.25],[2.4,1.5]].forEach(([dx,dz],i) => {
    const t = new THREE.Mesh(new THREE.CircleGeometry(1, 12), kesan);
    t.rotation.x = -Math.PI/2; t.scale.set(0.14 - i*0.03, 0.26 - i*0.05, 1);
    t.position.set(dx, 0.022, dz);
    g.add(t);
  });
  /* tanda "lantai licin" masih terlipat di tepi — tidak dipasang */
  const tanda = tandaLicin(); tanda.rotation.y = 0.6; tanda.rotation.z = 1.35;
  g.add(letak(tanda, 2.6, 0.22, -1.25));
  g.position.set(x, 0, z);
  dunia.add(g);
  titik("h8", x, 0.4, z, 2.1, [0.4, 1], [x, 0.12, z]);
}

/* ---------- 5 OBJEK SELAMAT ---------- */
function objekSelamat(){
  /* s1 alat pemadam api di dinding kanan */
  const pm = kump(
    letak(SILINDER(0.17,0.17,0.72,14, W.merah), 0, 0, 0),
    letak(KOTAK(0.14,0.16,0.14, W.hitam), 0, 0.42, 0),
    letak(KOTAK(0.30,0.26,0.05, W.putih, {garis:false}), 0, -0.05, 0.18)
  );
  letak(pm, LEBAR-0.45, 1.25, -1.0); pm.rotation.y = -Math.PI/2; dunia.add(pm);
  dunia.add(letak(papanTeks("PEMADAM API", "#B91C1C", "#ffffff", 0.9, 0.3), LEBAR-0.33, 2.05, -1.0)
            .rotateY(-Math.PI/2));
  titik("s1", LEBAR-1.3, 1.3, -1.0, 2.0);

  /* s2 peti pertolongan cemas di dinding belakang */
  const peti = kump(
    letak(KOTAK(0.78,0.62,0.26, W.putih), 0, 0, 0),
    letak(KOTAK(0.18,0.44,0.03, W.hijau, {garis:false}), 0, 0, 0.145),
    letak(KOTAK(0.44,0.18,0.03, W.hijau, {garis:false}), 0, 0, 0.145)
  );
  letak(peti, 2.4, 1.95, -DALAM + 0.3); dunia.add(peti);
  titik("s2", 2.4, 1.7, -DALAM + 1.3, 1.9);

  /* s3 tanda KELUAR di atas pintu sisi */
  dunia.add(letak(KOTAK(1.4, 2.6, 0.12, 0x2F6B4A), -LEBAR + 0.25, 1.3, 4.0).rotateY(Math.PI/2));
  const tanda = papanTeks("KELUAR", "#15803D", "#ffffff", 1.5, 0.52);
  letak(tanda, -LEBAR + 0.34, 3.1, 4.0); tanda.rotation.y = Math.PI/2; dunia.add(tanda);
  titik("s3", -LEBAR + 1.4, 2.4, 4.0, 2.0);

  /* s4 papan alat yang kemas */
  const papan = new THREE.Group();
  papan.add(letak(KOTAK(2.6, 1.7, 0.1, W.kayu), 0, 0, 0));
  [-0.9,-0.45,0,0.45,0.9].forEach((dx,i) => {
    papan.add(letak(KOTAK(0.09, 0.9 - (i%3)*0.18, 0.09, W.logam), dx, 0.1, 0.1));
  });
  papan.add(letak(SILINDER(0.2,0.2,0.07,14, W.logam), 0.75, -0.5, 0.1).rotateX(Math.PI/2));
  letak(papan, -10.2, 2.2, -DALAM + 0.3); dunia.add(papan);
  titik("s4", -10.2, 1.8, -DALAM + 1.4, 2.0);

  /* s5 tong sisa bertutup */
  const tong = kump(
    letak(SILINDER(0.42,0.36,1.0,14, 0x6B7280), 0, 0.5, 0),
    letak(SILINDER(0.46,0.46,0.12,14, W.kelabuGelap), 0, 1.05, 0)
  );
  letak(tong, 7.6, 0, -8.4); dunia.add(tong);
  halang(7.6, -8.4, 0.5, 0.5);
  titik("s5", 7.6, 0.9, -7.4, 1.9);
}

/* ---------- perabot latar (bukan objek boleh imbas) ---------- */
function latar(){
  const troli = (x,z,c) => {
    const g = kump(
      letak(KOTAK(0.85, 1.0, 0.6, c), 0, 0.62, 0),
      letak(KOTAK(0.92, 0.08, 0.66, W.kelabuGelap), 0, 1.16, 0)
    );
    letak(g, x, 0, z); dunia.add(g); halang(x, z, 0.5, 0.35);
  };
  troli(-10.9, -1.5, W.merah);
  troli(2.2, -5.4, W.biru);
  troli(11.7, -2.6, W.hijau);
  /* penyokong kenderaan tersimpan kemas (bukan digunakan pada bahaya 1) */
  [[-11.6, 8.4], [-10.7, 8.7]].forEach(([x,z]) => {
    const s = kump(
      letak(SILINDER(0.30,0.14,0.62,4, W.kuning), 0, 0.31, 0),
      letak(SILINDER(0.06,0.06,0.3,8, W.logam), 0, 0.72, 0)
    );
    letak(s, x, 0, z); dunia.add(s);
  });
  /* kon keselamatan */
  [[-9.0, 9.4],[-3.4, -6.8],[8.6, 8.9]].forEach(([x,z]) => {
    const k = kump(
      letak(SILINDER(0.04,0.3,0.7,12, W.oren), 0, 0.35, 0),
      letak(KOTAK(0.5,0.06,0.5, W.oren), 0, 0.03, 0)
    );
    letak(k, x, 0, z); dunia.add(k);
  });
}

/* =====================================================================
   PEMAPAR, KAMERA DAN KAWALAN
   ===================================================================== */
let renderer, scene, camera, pemain, anggota, jam;
let yaw = 0, pitch = 0.20, jarak = 7.4;
const camKini = new THREE.Vector3(), camMahu = new THREE.Vector3(), lihat = new THREE.Vector3();
const tekan = Object.create(null);
const stik = { aktif:false, x:0, y:0, id:null };
let hampir = null, mula = false, jalanAnim = 0, masa = 0;
let kualiti = 2, bingkai = 0, pantauSampai = 0;

const RAY = new THREE.Raycaster();
const PETIK = new THREE.Vector2();
const sasaran = [];                 /* mesh halimunan untuk raycast */
const penanda = new Map();          /* id -> Sprite */

/* ---------- tekstur penanda ---------- */
function tekstur(teks, isi){
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const x = cv.getContext("2d");
  x.beginPath(); x.arc(64, 64, 52, 0, Math.PI*2);
  x.fillStyle = isi; x.fill();
  x.lineWidth = 9; x.strokeStyle = "#1A1D21"; x.stroke();
  x.fillStyle = isi === "#FFC72C" ? "#1A1D21" : "#FFFFFF";
  x.font = "bold 74px Lexend, Arial, sans-serif";
  x.textAlign = "center"; x.textBaseline = "middle";
  x.fillText(teks, 64, 70);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const TEKS = {
  belum:    new THREE.SpriteMaterial({ map:tekstur("?", "#FFC72C"), depthTest:false }),
  dijumpai: new THREE.SpriteMaterial({ map:tekstur("✓", "#15803D"), depthTest:false }),
  tunjuk:   new THREE.SpriteMaterial({ map:tekstur("!", "#C2410C"), depthTest:false }),
  selamat:  new THREE.SpriteMaterial({ map:tekstur("–", "#6B7280"), depthTest:false })
};

/* ---------- bina pemain ---------- */
function binaPemain(){
  pemain = orang({ baju:0x166534, rambut:0x1A1D21, topi:true, cermin:true, jalur:true, sarung:W.biru });
  pemain.position.set(0, 0, 5.4);
  pemain.rotation.y = Math.PI;
  anggota = pemain.userData.anggota;
  scene.add(pemain);
}

/* Pantulan lembut daripada bilik maya: inilah yang menjadikan logam dan cat
   nampak seperti bahan sebenar, bukan plastik rata. Jika gagal dimuat,
   adegan tetap berfungsi dengan cahaya biasa. */
function persekitaran(){
  import("three/examples/jsm/environments/RoomEnvironment.js").then(({ RoomEnvironment }) => {
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.5;
    pmrem.dispose();
  }).catch(() => {});
}

/* ---------- penyediaan ---------- */
function sediakan(){
  renderer = new THREE.WebGLRenderer({ canvas:CANVAS, antialias:true, powerPreference:"high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.82;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xC9DCEC);
  scene.fog = new THREE.Fog(0xC9DCEC, 34, 62);

  camera = new THREE.PerspectiveCamera(52, 16/9, 0.1, 150);

  scene.add(new THREE.HemisphereLight(0xFFF6E4, 0x8B949E, 0.6));
  const matahari = new THREE.DirectionalLight(0xFFF2DC, 2.0);
  matahari.position.set(9, 16, 11);
  matahari.castShadow = true;
  matahari.shadow.mapSize.set(2048, 2048);
  const c = matahari.shadow.camera;
  c.left = -17; c.right = 17; c.top = 15; c.bottom = -15; c.near = 1; c.far = 46;
  matahari.shadow.bias = -0.0012;
  matahari.shadow.radius = 2.5;
  scene.add(matahari);
  scene.add(new THREE.DirectionalLight(0xDCE8F5, 0.35).translateX(-10).translateY(8).translateZ(-9));

  persekitaran();

  binaStruktur(); bahaya1(); bahaya2(); bahaya3(); bahaya45();
  bahaya6(); bahaya7(); bahaya8(); objekSelamat(); latar();
  scene.add(dunia);
  binaPemain();

  /* penanda + sasaran raycast bagi setiap objek */
  TITIK.forEach(t => {
    const s = new THREE.Sprite(TEKS.belum);
    s.scale.set(0.62, 0.62, 1);
    s.position.copy(t.pos).setY(t.pos.y + 1.35);
    s.renderOrder = 10;
    scene.add(s);
    penanda.set(t.id, s);

    const h = new THREE.Mesh(new THREE.SphereGeometry(t.r * 0.72, 8, 6),
                             new THREE.MeshBasicMaterial({ visible:false }));
    h.position.copy(t.pos);
    h.userData.id = t.id;
    scene.add(h);
    sasaran.push(h);
  });

  jam = new THREE.Clock();
  segarkanPenanda();
  ukur();
}

/* ---------- saiz kanvas ---------- */
function ukur(){
  if(!renderer) return;
  const r = STAGE.getBoundingClientRect();
  if(r.width < 2 || r.height < 2) return;
  renderer.setSize(r.width, r.height, false);
  camera.aspect = r.width / r.height;
  /* skrin menegak: luaskan sudut pandang supaya bengkel masih kelihatan luas */
  camera.fov = camera.aspect < 1 ? 68 : camera.aspect < 1.4 ? 60 : 52;
  camera.updateProjectionMatrix();
}

/* ---------- perlanggaran ---------- */
function geser(p){
  p.x = Math.max(-LEBAR + 0.7, Math.min(LEBAR - 0.7, p.x));
  p.z = Math.max(-DALAM + 0.7, Math.min(DALAM - 0.7, p.z));
  const R = 0.42;
  for(const h of HALANGAN){
    const dx = p.x - h.x, dz = p.z - h.z;
    const px = h.hw + R - Math.abs(dx), pz = h.hd + R - Math.abs(dz);
    if(px > 0 && pz > 0){
      if(px < pz) p.x += (dx < 0 ? -px : px);
      else        p.z += (dz < 0 ? -pz : pz);
    }
  }
}

/* ---------- animasi objek dalam bengkel ---------- */
function animasiDunia(dt){
  for(const a of HIDUP){
    if(a.t === "kerja"){
      const g = a.o.userData.anggota;
      g.tanganR.rotation.x = -0.75 + Math.sin(masa * a.laju) * (a.julat || 0.3);
      g.tanganL.rotation.x = -0.6  + Math.cos(masa * a.laju) * (a.julat || 0.3) * 0.5;
    }else if(a.t === "pancut"){
      const L = a.o.userData.panjang || 1;
      a.o.children.forEach(b => {
        const u = (masa * a.laju + b.userData.fasa) % 1;
        b.position.set(b.userData.sx * u * L, b.userData.sy * u * L, u * L);
        b.scale.setScalar(0.35 + u * 1.7);
        b.material.opacity = 0.85 * (1 - u * 0.75);
      });
    }else if(a.t === "denyut"){
      const s = 1 + Math.sin(masa * a.laju) * 0.16;
      a.o.scale.setScalar(s);
    }else{
      const tinggi = a.tinggi || 1;
      a.o.children.forEach(b => {
        const u = ((masa * a.laju + b.userData.fasa) % tinggi) / tinggi;
        b.position.y = b.userData.asal + u * tinggi;
        if(a.t === "hanyut") b.position.z = -u * tinggi * 1.4;
        const k = 1 - Math.abs(u - 0.5) * 1.3;
        b.scale.setScalar(Math.max(0.15, k));
      });
    }
  }
}

/* ---------- penanda mengikut markah semasa ---------- */
function segarkanPenanda(){
  const M = window.M3;
  if(!M) return;
  TITIK.forEach(t => {
    const s = penanda.get(t.id);
    if(!s) return;
    const o = M.OBJEK[t.id];
    s.material = o && o.bahaya
      ? (M.found.has(t.id) ? TEKS.dijumpai : M.revealed.has(t.id) ? TEKS.tunjuk : TEKS.belum)
      : (M.wrongSeen && M.wrongSeen.has(t.id) ? TEKS.selamat : TEKS.belum);
  });
  if(FOUNDTX) FOUNDTX.textContent = "Dijumpai: " + M.found.size + " / 8";
  segarkanSenarai();
}

/* =====================================================================
   SLOT MODEL: objek asas boleh digantikan dengan model 3D realistik (.glb)
   Fail model/senarai.json menyenaraikan model yang ada. Jika fail itu
   tiada, atau sesuatu model gagal dimuat, bentuk asas kekal digunakan —
   jadi aktiviti ini tidak pernah rosak kerana model yang hilang.
   ===================================================================== */
const SLOT = [];
function slotModel(nama, objek){
  SLOT.push({ nama, objek });
  return objek;
}

async function muatModel(){
  let senarai;
  try{
    const r = await fetch("model/senarai.json", { cache:"no-cache" });
    if(!r.ok) return;
    senarai = await r.json();
  }catch(e){ return; }
  const peta = senarai && senarai.model;
  if(!peta || !Object.keys(peta).length) return;

  let GLTFLoader;
  try{
    ({ GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js"));
  }catch(e){ return; }                       /* tiada import map: kekal bentuk asas */
  const loader = new GLTFLoader();

  if(senarai.pbr){                           /* model realistik perlu pencahayaan lebih sesuai */
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
  }

  const dimuat = new Map();
  for(const nama of Object.keys(peta)){
    const tetap = peta[nama] || {};
    const sasaran = SLOT.filter(s => s.nama === nama);
    if(!sasaran.length) continue;
    try{
      if(!dimuat.has(nama)){
        const fail = tetap.fail || ("model/" + nama + ".glb");
        dimuat.set(nama, (await loader.loadAsync(fail)).scene);
      }
      const asal = dimuat.get(nama);
      sasaran.forEach(s => {
        const salinan = asal.clone(true);
        salinan.scale.setScalar(tetap.skala || 1);
        salinan.rotation.y = tetap.putar || 0;
        salinan.position.set(tetap.dx || 0, tetap.dy || 0, tetap.dz || 0);
        salinan.traverse(o => { if(o.isMesh){ o.castShadow = true; o.receiveShadow = true; } });
        s.objek.children.slice().forEach(c => s.objek.remove(c));   /* buang bentuk asas */
        s.objek.add(salinan);
      });
    }catch(e){ /* model ini gagal: bentuk asas kekal */ }
  }
}

/* =====================================================================
   BUNYI RUANG
   Setiap mesin berbahaya mempunyai bunyinya sendiri. Semakin hampir
   pemain, semakin kuat bunyinya, dan ia bergerak ke kiri atau kanan
   mengikut arah pandangan. Semua bunyi dijana oleh Web Audio API —
   tiada fail audio langsung — dan ia mengikut suis "Bunyi" di bar atas.
   ===================================================================== */
const AUDIO = (function(){
  let ctx = null, master = null, DERAU = null, mulaCuba = false;
  const sumber = [];

  function dibenarkan(){
    try{ return localStorage.getItem("kbengkel-bunyi") !== "0"; }catch(e){ return true; }
  }

  /* ---- bahan asas ---- */
  function derauPutih(){
    const n = Math.floor(ctx.sampleRate * 2);
    const b = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = b.getChannelData(0);
    for(let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function gelungDerau(){
    const s = ctx.createBufferSource();
    s.buffer = DERAU; s.loop = true; s.start();
    return s;
  }
  function tapis(jenis, freq, q){
    const f = ctx.createBiquadFilter();
    f.type = jenis; f.frequency.value = freq;
    if(q !== undefined) f.Q.value = q;
    return f;
  }
  function gain(v){ const g = ctx.createGain(); g.gain.value = v; return g; }
  function lfo(freq, dalam, sasar){            /* goyangan perlahan pada satu parameter */
    const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = freq;
    const g = gain(dalam);
    o.connect(g); g.connect(sasar); o.start();
    return o;
  }

  /* Satu sumber bunyi pada satu kedudukan dalam bengkel. */
  function daftar(id, x, z, jarak, kuat, bina, cetus){
    const jum = gain(cetus ? 1 : 0);            /* kuat ikut jarak (sumber cetus: dikira semasa dicetuskan) */
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    bina(jum);
    if(pan){ jum.connect(pan); pan.connect(master); }
    else jum.connect(master);
    sumber.push({ id, x, z, jarak, kuat, jum, pan, cetus: !!cetus });
  }

  function binaSemua(){
    DERAU = derauPutih();

    /* dengung bengkel: lampu pendafluor dan bunyi jauh */
    const dengung = gain(0.05);
    const d1 = gelungDerau(); const t1 = tapis("lowpass", 320);
    d1.connect(t1); t1.connect(dengung); dengung.connect(master);
    const hum = ctx.createOscillator(); hum.type = "sine"; hum.frequency.value = 100;
    const humG = gain(0.012); hum.connect(humG); humG.connect(master); hum.start();

    /* BAHAYA 6 — alat pneumatik: bunyi paling kuat dalam bengkel */
    daftar("h6", -6.0, 5.2, 11, 0.85, out => {
      const n = gelungDerau(), bp = tapis("bandpass", 1700, 1.1), g = gain(0.55);
      n.connect(bp); bp.connect(g);
      const ketuk = ctx.createOscillator();     /* getaran cepat: brrrt-brrrt */
      ketuk.type = "triangle"; ketuk.frequency.value = 11;
      const ketukG = gain(0.5);
      ketuk.connect(ketukG); ketukG.connect(g.gain); ketuk.start();
      g.connect(out);
      const motor = gelungDerau(), lp = tapis("lowpass", 260), mg = gain(0.3);
      motor.connect(lp); lp.connect(mg); mg.connect(out);
    });

    /* BAHAYA 4 — enjin hidup */
    daftar("h4", 4.9, -1.3, 12, 0.6, out => {
      [46, 92, 138].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = i === 0 ? "sawtooth" : "triangle";
        o.frequency.value = f;
        const g = gain(i === 0 ? 0.30 : 0.10);
        const lp = tapis("lowpass", 240);
        o.connect(lp); lp.connect(g); g.connect(out); o.start();
        lfo(0.7 + i * 0.3, 2.5, o.frequency);   /* enjin tidak rata sempurna */
      });
      const n = gelungDerau(), lp = tapis("lowpass", 150), g = gain(0.35);
      n.connect(lp); lp.connect(g); g.connect(out);
    });

    /* BAHAYA 5 — wap radiator memancut */
    daftar("h5", 5.5, 2.6, 7, 0.5, out => {
      const n = gelungDerau(), hp = tapis("highpass", 2300), g = gain(0.4);
      n.connect(hp); hp.connect(g); g.connect(out);
      lfo(0.45, 0.14, g.gain);
    });

    /* BAHAYA 7 — udara termampat + pemampat */
    daftar("h7", 9.1, 4.4, 9, 0.7, out => {
      const n = gelungDerau(), bp = tapis("bandpass", 3200, 0.7), g = gain(0.45);
      n.connect(bp); bp.connect(g); g.connect(out);
      lfo(0.8, 0.12, g.gain);
      const m = ctx.createOscillator(); m.type = "sawtooth"; m.frequency.value = 72;
      const lp = tapis("lowpass", 300), mg = gain(0.22);
      m.connect(lp); lp.connect(mg); mg.connect(out); m.start();
    });

    /* BAHAYA 2 — percikan bateri: bunyi sekejap-sekejap */
    daftar("h2", -2.0, -8.4, 6, 0.7, out => { sumber.cetus = sumber.cetus || {}; sumber.cetus.h2 = out; }, true);
    /* BAHAYA 1 — logam berkeriut di bawah beban */
    daftar("h1", -7.5, -3.5, 6.5, 0.55, out => { sumber.cetus.h1 = out; }, true);
    /* BAHAYA 8 — minyak menitis */
    daftar("h8", -1.0, 2.6, 4.5, 0.6, out => { sumber.cetus.h8 = out; }, true);
  }

  /* bunyi sekejap-sekejap, hanya apabila pemain cukup hampir */
  function letupan(keluar, jenis, amp){
    if(!ctx || !keluar) return;
    const t = ctx.currentTime, g = gain(0);
    amp = Math.max(0, Math.min(1, amp === undefined ? 1 : amp));
    if(jenis === "percik"){                     /* bunga api */
      const n = gelungDerau(), bp = tapis("bandpass", 4200, 1.4);
      n.connect(bp); bp.connect(g);
      g.gain.setValueAtTime(0.5 * amp, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      setTimeout(() => { try{ n.stop(); }catch(e){} }, 300);
    }else if(jenis === "keriut"){               /* logam berkeriut */
      const o = ctx.createOscillator(); o.type = "sawtooth";
      o.frequency.setValueAtTime(180, t);
      o.frequency.exponentialRampToValueAtTime(90, t + 0.7);
      const lp = tapis("lowpass", 700);
      o.connect(lp); lp.connect(g); o.start();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.22 * amp), t + 0.25);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.stop(t + 1);
    }else{                                      /* titisan minyak */
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(950, t);
      o.frequency.exponentialRampToValueAtTime(380, t + 0.09);
      o.connect(g); o.start();
      g.gain.setValueAtTime(0.35 * amp, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      o.stop(t + 0.2);
    }
    g.connect(keluar);
  }

  let jam = 0;
  const seterusnya = { h2:0, h1:0, h8:0 };

  function mula(){
    if(ctx){ if(ctx.state === "suspended") ctx.resume(); return; }
    if(mulaCuba) return;
    mulaCuba = true;
    try{
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return;
      ctx = new AC();
      master = gain(0);
      master.connect(ctx.destination);
      binaSemua();
    }catch(e){ ctx = null; }
  }

  /* dipanggil setiap bingkai: kemas kini kuat dan arah setiap bunyi */
  function kemas(dt, pemainPos, yaw, boleh){
    if(!ctx || !master) return;
    const nak = (boleh && dibenarkan()) ? 0.62 : 0;
    master.gain.setTargetAtTime(nak, ctx.currentTime, 0.15);
    if(!nak) return;
    jam += dt;
    const hx = Math.cos(yaw), hz = -Math.sin(yaw);        /* vektor kanan kamera */
    sumber.forEach(s => {
      const dx = s.x - pemainPos.x, dz = s.z - pemainPos.z;
      const d = Math.hypot(dx, dz);
      let v = 1 - d / s.jarak;
      v = v > 0 ? v * v * s.kuat : 0;
      const p = d > 0.01 ? Math.max(-1, Math.min(1, (dx * hx + dz * hz) / d)) : 0;
      if(s.cetus){
        s.v = v;                                 /* digunakan semasa bunyi dicetuskan */
        if(s.pan) s.pan.pan.value = p * 0.8;
      }else{
        s.jum.gain.setTargetAtTime(v, ctx.currentTime, 0.12);
        if(s.pan) s.pan.pan.setTargetAtTime(p * 0.8, ctx.currentTime, 0.12);
      }
      /* bunyi sekejap-sekejap */
      if(sumber.cetus && sumber.cetus[s.id] && v > 0.04 && jam > seterusnya[s.id]){
        const jenis = s.id === "h2" ? "percik" : s.id === "h1" ? "keriut" : "titis";
        letupan(sumber.cetus[s.id], jenis, v);
        seterusnya[s.id] = jam + (s.id === "h2" ? 0.5 + Math.random() * 1.6
                                 : s.id === "h8" ? 1.8 + Math.random() * 2.4
                                 : 3.5 + Math.random() * 4);
      }
    });
  }

  function henti(){ if(ctx && ctx.state === "running") ctx.suspend(); }

  document.addEventListener("visibilitychange", () => {
    if(document.hidden) henti();
    else if(ctx && !SEC.hidden && !CARD.classList.contains("is2d")) ctx.resume();
  });

  return { mula, kemas, henti };
})();

/* ---------- pandangan dekat selepas mengimbas ----------
   Avatar disembunyikan dan kamera terbang rapat kepada objek, supaya pelajar
   nampak dengan jelas apa yang berbahaya. Kembali apabila pemain bergerak. */
let fokus = null;
const BARFOKUS = document.createElement("div");
BARFOKUS.className = "m3-fokus";
BARFOKUS.hidden = true;
BARFOKUS.innerHTML = '<span>Pandangan dekat</span><button type="button" id="m3-tutup-fokus">Kembali ke bengkel</button>';
if(HUD) HUD.appendChild(BARFOKUS);
BARFOKUS.querySelector("button").addEventListener("click", e => { e.stopPropagation(); hentiFokus(); });

function mulaFokus(id){
  const t = TITIK.find(k => k.id === id);
  if(!t || KURANG_GERAK) return;
  const arah = t.arah ? t.arah.clone()
    : new THREE.Vector3(pemain.position.x - t.pos.x, 0, pemain.position.z - t.pos.z);
  if(arah.lengthSq() < 0.01) arah.set(0, 0, 1);
  arah.normalize();
  const sasar = t.dekat ? t.dekat.clone() : t.pos.clone();
  const pos = sasar.clone().addScaledVector(arah, 3.9);
  pos.y = sasar.y + 1.05;
  pos.x = Math.max(-LEBAR + 0.3, Math.min(LEBAR - 0.3, pos.x));
  pos.z = Math.max(-DALAM + 0.3, Math.min(DALAM - 0.3, pos.z));
  fokus = { pos, sasar };
  pemain.visible = false;
  BARFOKUS.hidden = false;
  if(TIP) TIP.style.opacity = "0.25";
}
function hentiFokus(){
  if(!fokus) return;
  fokus = null;
  pemain.visible = true;
  BARFOKUS.hidden = true;
  if(TIP) TIP.style.opacity = "";
  CANVAS.focus();
}

/* ---------- imbas satu objek ---------- */
function imbas(id){
  const M = window.M3;
  if(!M) return;
  M.pick(id);
  segarkanPenanda();
  kemasSasaran();
  mulaFokus(id);
  const s = penanda.get(id);
  if(s){ s.scale.set(1.0, 1.0, 1); setTimeout(() => s.scale.set(0.62, 0.62, 1), 240); }
}

/* ---------- gelung utama ---------- */
function gelung(){
  if(!mula) return;
  requestAnimationFrame(gelung);
  const dt = Math.min(jam.getDelta(), 0.05);
  masa += dt;

  /* bunyi ruang: senyap apabila bahagian ini tersembunyi atau tab tidak aktif */
  AUDIO.kemas(dt, pemain.position, yaw,
    !SEC.hidden && !CARD.classList.contains("is2d") && !document.hidden);

  /* arah gerakan relatif kepada kamera */
  let ix = (tekan.kanan ? 1 : 0) - (tekan.kiri ? 1 : 0);
  let iy = (tekan.depan ? 1 : 0) - (tekan.belakang ? 1 : 0);
  if(stik.aktif){ ix = stik.x; iy = -stik.y; }
  const kuat = Math.min(1, Math.hypot(ix, iy));

  if(kuat > 0.06){
    const f = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const r = new THREE.Vector3( Math.cos(yaw), 0, -Math.sin(yaw));
    const arah = f.multiplyScalar(iy).add(r.multiplyScalar(ix)).normalize();
    const laju = 4.6 * kuat * dt;
    const p = pemain.position.clone().addScaledVector(arah, laju);
    geser(p);
    pemain.position.copy(p);
    const mahu = Math.atan2(arah.x, arah.z);
    let d = mahu - pemain.rotation.y;
    while(d >  Math.PI) d -= Math.PI*2;
    while(d < -Math.PI) d += Math.PI*2;
    pemain.rotation.y += d * Math.min(1, dt * 12);
    jalanAnim += dt * 11 * kuat;
    pemain.position.y = Math.abs(Math.sin(jalanAnim)) * 0.045;
  }else{
    jalanAnim += dt * 2.5;
    pemain.position.y *= 0.8;
  }
  const ayun = kuat > 0.06 ? Math.sin(jalanAnim) * 0.65 : Math.sin(jalanAnim) * 0.05;
  anggota.kakiL.rotation.x =  ayun;
  anggota.kakiR.rotation.x = -ayun;
  anggota.tanganL.rotation.x = -ayun * 0.8;
  anggota.tanganR.rotation.x =  ayun * 0.8;

  /* pandangan dekat: kamera terbang rapat kepada objek, avatar disembunyikan */
  if(fokus){
    camKini.lerp(fokus.pos, KURANG_GERAK ? 1 : Math.min(1, dt * 3.4));
    camera.position.copy(camKini);
    camera.lookAt(fokus.sasar);
    animasiDunia(dt);
    renderer.render(scene, camera);
    return;
  }

  /* kamera mengekori pemain */
  lihat.copy(pemain.position).setY(pemain.position.y + 1.45);
  camMahu.set(lihat.x + Math.sin(yaw) * jarak, 0, lihat.z + Math.cos(yaw) * jarak);
  camMahu.x = Math.max(-LEBAR + 0.3, Math.min(LEBAR - 0.3, camMahu.x));
  camMahu.z = Math.max(-DALAM + 0.3, Math.min(DALAM - 0.3, camMahu.z));
  /* bila kamera tersepit pada dinding, turunkan tingginya supaya sudut pandang kekal sama */
  const ufuk = Math.hypot(camMahu.x - lihat.x, camMahu.z - lihat.z);
  camMahu.y = Math.max(1.0, Math.min(5.1, lihat.y + 0.5 + ufuk * Math.tan(pitch + 0.17)));
  const licin = KURANG_GERAK ? 1 : Math.min(1, dt * 9);
  camKini.lerp(camMahu, licin);
  camera.position.copy(camKini);
  camera.lookAt(lihat);

  /* objek terdekat yang boleh diimbas */
  let pilih = null, jauh = 3.2;
  for(const t of TITIK){
    const d = Math.hypot(t.pos.x - pemain.position.x, t.pos.z - pemain.position.z);
    if(d < jauh){ jauh = d; pilih = t; }
  }
  if((pilih && pilih.id) !== hampir){
    hampir = pilih ? pilih.id : null;
    kemasSasaran();
  }

  /* penanda: terapung dan sentiasa menghadap kamera */
  TITIK.forEach(t => {
    const s = penanda.get(t.id);
    if(!s) return;
    s.position.y = t.pos.y + 1.35 + Math.sin(masa * 1.8 + t.pos.x) * 0.07;
    const jc = camera.position.distanceTo(t.pos);
    s.visible = jc < 19;
    const sz = t.id === hampir ? 0.80 : 0.62;
    s.scale.set(sz, sz, 1);
  });

  animasiDunia(dt);
  renderer.render(scene, camera);

  /* turunkan kualiti jika bingkai tersekat-sekat */
  if(kualiti > 1){
    bingkai++;
    if(masa > pantauSampai){
      if(pantauSampai > 0 && bingkai / 3 < 26){
        kualiti = 1;
        renderer.shadowMap.enabled = false;
        renderer.setPixelRatio(1);
        scene.traverse(o => { if(o.isMesh) o.castShadow = false; });
        ukur();
      }
      bingkai = 0; pantauSampai = masa + 3;
    }
  }
}

function kemasSasaran(){
  const M = window.M3;
  if(!TARGET || !BTNSCAN) return;
  if(hampir && M){
    const o = M.OBJEK[hampir];
    const sudah = M.found.has(hampir) || M.revealed.has(hampir);
    TARGET.hidden = false;
    TARGET.textContent = sudah && o.bahaya ? "Bahaya " + o.no + ": " + o.nama : "Ada sesuatu di sini — imbas untuk periksa";
    BTNSCAN.disabled = false;
  }else{
    TARGET.hidden = true;
    BTNSCAN.disabled = true;
  }
}

/* =====================================================================
   INPUT
   ===================================================================== */
const PETA = {
  KeyW:"depan", ArrowUp:"depan", KeyS:"belakang", ArrowDown:"belakang",
  KeyA:"kiri", ArrowLeft:"kiri", KeyD:"kanan", ArrowRight:"kanan"
};
function bolehGuna(){
  if(SEC.hidden) return false;
  const a = document.activeElement;
  return !(a && a !== CANVAS && a !== document.body && /^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY)$/.test(a.tagName));
}
window.addEventListener("keydown", e => {
  if(!mula || !bolehGuna() || e.ctrlKey || e.metaKey || e.altKey) return;
  /* Shift + anak panah kiri/kanan memusing kamera; anak panah sahaja bergerak */
  if(e.shiftKey && (e.code === "ArrowLeft" || e.code === "ArrowRight")){
    tekan[e.code === "ArrowLeft" ? "pusingKiri" : "pusingKanan"] = true;
    e.preventDefault(); return;
  }
  if(e.code === "KeyQ"){ tekan.pusingKiri = true; e.preventDefault(); return; }
  if(e.code === "KeyR"){ tekan.pusingKanan = true; e.preventDefault(); return; }
  if(PETA[e.code]){ hentiFokus(); tekan[PETA[e.code]] = true; e.preventDefault(); return; }
  AUDIO.mula();
  if(e.code === "Escape"){ hentiFokus(); return; }
  if(e.code === "KeyE" || e.code === "Enter" || e.code === "Space"){
    e.preventDefault();
    if(hampir) imbas(hampir);
  }
});
window.addEventListener("keyup", e => {
  if(PETA[e.code]) tekan[PETA[e.code]] = false;
  if(e.code === "ArrowLeft" || e.code === "KeyQ") tekan.pusingKiri = false;
  if(e.code === "ArrowRight" || e.code === "KeyR") tekan.pusingKanan = false;
  if(e.code === "ShiftLeft" || e.code === "ShiftRight"){ tekan.pusingKiri = tekan.pusingKanan = false; }
});
window.addEventListener("blur", () => { for(const k in tekan) tekan[k] = false; });

/* pusing kamera dengan anak panah kiri/kanan */
setInterval(() => {
  if(!mula) return;
  if(tekan.pusingKiri)  yaw -= 0.045;
  if(tekan.pusingKanan) yaw += 0.045;
}, 16);

/* ---------- tetikus / sentuh pada kanvas ---------- */
let seret = null;
CANVAS.addEventListener("pointerdown", e => {
  CANVAS.focus();
  AUDIO.mula();
  if(fokus){ hentiFokus(); return; }
  seret = { id:e.pointerId, x:e.clientX, y:e.clientY, jauh:0 };
  CANVAS.setPointerCapture(e.pointerId);
});
CANVAS.addEventListener("pointermove", e => {
  if(!seret || seret.id !== e.pointerId) return;
  const dx = e.clientX - seret.x, dy = e.clientY - seret.y;
  seret.jauh += Math.abs(dx) + Math.abs(dy);
  yaw   -= dx * 0.006;
  pitch  = Math.max(-0.05, Math.min(0.72, pitch + dy * 0.004));
  seret.x = e.clientX; seret.y = e.clientY;
});
CANVAS.addEventListener("pointerup", e => {
  if(!seret || seret.id !== e.pointerId) return;
  const pendek = seret.jauh < 8;
  seret = null;
  if(!pendek || !mula) return;
  const r = CANVAS.getBoundingClientRect();
  PETIK.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  PETIK.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  RAY.setFromCamera(PETIK, camera);
  const kena = RAY.intersectObjects(sasaran, false);
  if(kena.length) imbas(kena[0].object.userData.id);
  else if(window.M3) window.M3.setFeedback("", "Tiada apa-apa di sini",
    "<p>Jalan dekat sesuatu objek dan tekan butang <strong>Imbas</strong>, atau klik terus pada objek itu.</p>");
});
CANVAS.addEventListener("pointercancel", () => { seret = null; });
CANVAS.addEventListener("wheel", e => {
  if(!mula) return;
  e.preventDefault();
  jarak = Math.max(4.5, Math.min(13, jarak + Math.sign(e.deltaY) * 0.7));
}, { passive:false });

/* ---------- kayu bedik sentuh ---------- */
if(STICK){
  STICK.addEventListener("pointerdown", e => {
  AUDIO.mula();
    e.preventDefault(); e.stopPropagation();
    stik.aktif = true; stik.id = e.pointerId;
    STICK.setPointerCapture(e.pointerId);
    gerakStik(e);
  });
  STICK.addEventListener("pointermove", e => { if(stik.aktif && stik.id === e.pointerId){ e.stopPropagation(); gerakStik(e); } });
  ["pointerup","pointercancel"].forEach(n => STICK.addEventListener(n, e => {
    if(stik.id !== e.pointerId) return;
    stik.aktif = false; stik.x = stik.y = 0; stik.id = null;
    KNOB.style.transform = "";
  }));
}
function gerakStik(e){
  const r = STICK.getBoundingClientRect();
  const had = r.width / 2 - 12;
  let dx = e.clientX - (r.left + r.width/2);
  let dy = e.clientY - (r.top + r.height/2);
  const d = Math.hypot(dx, dy);
  if(d > had){ dx = dx / d * had; dy = dy / d * had; }
  stik.x = dx / had; stik.y = dy / had;
  KNOB.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px)";
}

/* ---------- kesan peranti sentuh ----------
   Satu ujian "hover: none" sahaja tidak mencukupi: sesetengah pelayar mudah alih
   melaporkan hover, dan tetingkap desktop yang sempit pun perlukan kayu bedik.
   Ujian ini juga diulang bila saiz atau jenis peranti berubah, bukan sekali sahaja. */
function semakSentuh(){
  if(!STAGE) return;
  const sentuh = window.matchMedia("(hover: none)").matches
              || window.matchMedia("(pointer: coarse)").matches
              || (navigator.maxTouchPoints || 0) > 0
              || window.innerWidth < 820;
  STAGE.classList.toggle("touch", sentuh);
}
["(hover: none)", "(pointer: coarse)"].forEach(function(q){
  const mq = window.matchMedia(q);
  if(mq.addEventListener) mq.addEventListener("change", semakSentuh);
  else if(mq.addListener) mq.addListener(semakSentuh);
});
window.addEventListener("resize", semakSentuh);
window.addEventListener("orientationchange", semakSentuh);
if(("ontouchstart" in window) || (navigator.maxTouchPoints || 0) > 0) semakSentuh();

/* ---------- butang pada kanvas ---------- */
BTNSCAN.addEventListener("click", () => { if(hampir) imbas(hampir); });
document.getElementById("m3-zoomin") .addEventListener("click", () => { jarak = Math.max(4.5, jarak - 1.2); });
document.getElementById("m3-zoomout").addEventListener("click", () => { jarak = Math.min(13, jarak + 1.2); });
document.getElementById("m3-reset-view").addEventListener("click", () => {
  yaw = 0; pitch = 0.20; jarak = 7.4;
  pemain.position.set(0, 0, 5.4); pemain.rotation.y = Math.PI;
});

/* =====================================================================
   SENARAI OBJEK (papan kekunci & pembaca skrin)
   ===================================================================== */
const TEMPAT = {
  h1:"Petak kerja kiri — kereta yang diangkat",
  h2:"Meja kerja di dinding belakang",
  h3:"Tong merah di sudut kanan belakang",
  h4:"Bahagian belakang kereta biru",
  h5:"Bonet hadapan kereta biru",
  h6:"Pekerja di tempat tayar",
  h7:"Pekerja berhampiran pemampat udara",
  h8:"Lantai di tengah bengkel",
  s1:"Alat pemadam api di dinding kanan",
  s2:"Peti pertolongan cemas di dinding belakang",
  s3:"Tanda di atas pintu sisi",
  s4:"Papan alat di dinding belakang",
  s5:"Tong sisa berhampiran dinding belakang"
};
function binaSenarai(){
  if(!LIST) return;
  LIST.innerHTML = "";
  TITIK.forEach((t, i) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.id = t.id;
    b.innerHTML = '<span class="m3-dot" aria-hidden="true">' + (i+1) + "</span><span></span>";
    b.addEventListener("click", () => {
      /* bawa pemain ke objek, kemudian imbas */
      const arah = t.arah ? t.arah.clone()
        : new THREE.Vector3(pemain.position.x - t.pos.x, 0, pemain.position.z - t.pos.z);
      if(arah.lengthSq() < 0.01) arah.set(0, 0, 1);
      arah.normalize().multiplyScalar(2.5);
      const p = new THREE.Vector3(t.pos.x + arah.x, 0, t.pos.z + arah.z);
      geser(p);
      pemain.position.copy(p);
      pemain.rotation.y = Math.atan2(t.pos.x - p.x, t.pos.z - p.z);
      /* kamera dipusing sedikit supaya bahaya berada di sisi avatar, bukan terlindung di belakangnya */
      yaw = Math.atan2(p.x - t.pos.x, p.z - t.pos.z) + 0.34;
      jarak = 5.6; pitch = 0.22;
      hampir = t.id; kemasSasaran();
      imbas(t.id);
    });
    li.appendChild(b);
    LIST.appendChild(li);
  });
  segarkanSenarai();
}
function segarkanSenarai(){
  const M = window.M3;
  if(!LIST || !M) return;
  LIST.querySelectorAll("button").forEach(b => {
    const id = b.dataset.id, o = M.OBJEK[id];
    const jumpa = M.found.has(id), tunjuk = M.revealed.has(id);
    const dilihat = M.wrongSeen && M.wrongSeen.has(id);
    let teks = TEMPAT[id] || id;
    if(o.bahaya && (jumpa || tunjuk)) teks = "Bahaya " + o.no + ": " + o.nama;
    else if(!o.bahaya && dilihat) teks = "Selamat: " + o.nama;
    b.lastElementChild.textContent = teks;
    b.classList.toggle("found", !!(o.bahaya && (jumpa || tunjuk)));
    b.classList.toggle("safe", !!(!o.bahaya && dilihat));
    b.setAttribute("aria-label", teks + " — pergi ke sini dan imbas");
  });
}

/* =====================================================================
   PERTUKARAN PAPARAN 3D / 2D
   ===================================================================== */
const B3D = document.getElementById("m3-mode3d"), B2D = document.getElementById("m3-mode2d");
function mod(tiga){
  CARD.classList.toggle("is2d", !tiga);
  if(!tiga) AUDIO.henti(); else AUDIO.mula();
  B3D.setAttribute("aria-pressed", String(tiga));
  B2D.setAttribute("aria-pressed", String(!tiga));
  if(tiga){ ukur(); hidupkan(); } else { mula = false; }
}
B3D.addEventListener("click", () => mod(true));
B2D.addEventListener("click", () => mod(false));

/* =====================================================================
   MULA / BERHENTI MENGIKUT PAPARAN BAHAGIAN
   ===================================================================== */
function hidupkan(){
  if(SEC.hidden || CARD.classList.contains("is2d") || document.hidden) return;
  if(!renderer){
    try{
      sediakan();
      binaSenarai();
      NOTE.hidden = true;
      HUD.hidden = false;
      semakSentuh();
    }catch(err){
      console.error("Bengkel 3D gagal:", err);
      gagal("Paparan 3D tidak dapat dimuatkan pada peranti ini.");
      return;
    }
  }
  if(!mula){ mula = true; jam.getDelta(); requestAnimationFrame(gelung); }
}
function gagal(mesej){
  NOTE.hidden = false;
  NOTE.innerHTML = '<strong>Paparan 3D tidak tersedia</strong><p>' + mesej +
    ' Gunakan versi gambar 2D — kandungan dan markahnya sama.</p>';
  HUD.hidden = true;
  mod(false);
}

new MutationObserver(() => { if(SEC.hidden) mula = false; else { ukur(); hidupkan(); } })
  .observe(SEC, { attributes:true, attributeFilter:["hidden"] });
document.addEventListener("visibilitychange", () => { if(document.hidden) mula = false; else hidupkan(); });
new ResizeObserver(() => ukur()).observe(STAGE);
window.addEventListener("resize", ukur);

/* sentuhan akhir: segarkan penanda bila markah ditetapkan semula atau ditunjuk */
["m3-btn-reveal","m3-btn-reset","m3-btn-again"].forEach(id => {
  const b = document.getElementById(id);
  if(b) b.addEventListener("click", () => setTimeout(segarkanPenanda, 0));
});

/* ---------- mula ---------- */
muatModel();

window.M3_3D_SEDIA = true;
if(!adaWebGL()){
  gagal("Pelayar ini tidak menyokong WebGL.");
}else{
  if(TIP) setTimeout(() => TIP.classList.add("hide"), 14000);
  hidupkan();
}
