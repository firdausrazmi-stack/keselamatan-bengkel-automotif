/* =====================================================================
   Bahagian 4 (PPE) — paparan pentas.
   Lapisan ini membina susun atur baharu (Pilihan Tugasan | model | Pilihan
   PPE) dan memandu butang ASAL yang tersembunyi, supaya pemarkahan,
   maklum balas dan lapisan avatar kekal dikendalikan oleh skrip asal.
   Jika mana-mana bahagian asal tiada, lapisan ini berundur diam-diam dan
   paparan lama kekal digunakan.
   ===================================================================== */
(function(){
  "use strict";

  var SEK = document.getElementById("m4");
  if(!SEK) return;
  var asalTugas = document.getElementById("m4-tasks");
  var asalPPE   = document.getElementById("m4-ppe-grid");
  var avatar    = document.getElementById("m4-avatar");
  var asalFb    = document.getElementById("m4-fb");
  var bekas     = SEK.querySelector("main.wrap");
  if(!asalTugas || !asalPPE || !avatar || !bekas) return;

  /* apa yang dilindungi oleh setiap PPE — untuk kad pada model */
  var LINDUNG = {
    cermin:     "Melindungi mata daripada percikan, habuk dan serpihan.",
    kimia:      "Kalis bahan kimia: minyak, asid bateri, cat dan pelarut.",
    kerja:      "Melindungi tangan daripada luka, lelasan dan permukaan kasar.",
    kasut:      "Hujung keluli melindungi kaki daripada alat atau komponen yang jatuh.",
    baju:       "Melindungi badan dan pakaian daripada minyak, cat dan kotoran.",
    respirator: "Menapis kabus cat, wap pelarut dan habuk halus.",
    telinga:    "Mengurangkan bunyi alat pneumatik dan mesin.",
    topi:       "Melindungi kepala daripada hentakan dan objek jatuh.",
    jaket:      "Memantulkan cahaya supaya anda mudah dilihat."
  };
  /* kedudukan titik pada avatar (viewBox 240 × 360), mengikut lapisan */
  var TITIK = {
    topi:[120,52], cermin:[120,78], respirator:[120,96], telinga:[150,84],
    baju:[120,160], jaket:[120,150], kimia:[186,208], kerja:[186,208], kasut:[100,318]
  };

  var tugasAsal = [].slice.call(asalTugas.querySelectorAll(".task"));
  var ppeAsal   = [].slice.call(asalPPE.querySelectorAll(".ppe"));
  if(!tugasAsal.length || !ppeAsal.length) return;

  var idDari = function(el, awalan){ return el.id.replace(awalan, ""); };
  var namaDari = function(btn){
    var s = btn.querySelector("span:not(.done-tag):not(.mark)");
    return s ? s.textContent.trim() : btn.textContent.trim();
  };
  var svgDari = function(btn){
    var s = btn.querySelector("svg");
    return s ? s.cloneNode(true).outerHTML : "";
  };

  var TUGAS = tugasAsal.map(function(b){ return { id:idDari(b, "m4-task-"), nama:namaDari(b), svg:svgDari(b), btn:b }; });
  var PPE   = ppeAsal.map(function(b){ return { id:idDari(b, "m4-ppe-"), nama:namaDari(b), svg:svgDari(b), btn:b }; });

  /* ---------- bina pentas ---------- */
  var pentas = document.createElement("div");
  pentas.className = "psx";
  pentas.innerHTML =
    '<div class="psx-latar"><div class="psx-gred"></div></div>' +
    '<div class="psx-rangka">' +
      '<section class="psx-kaca psx-tugas">' +
        '<div class="psx-kepala"><p class="psx-mono">Langkah 01</p>' +
        '<h3 class="psx-tajuk">Pilihan Tugasan</h3>' +
        '<p class="psx-kecil">Pilih kerja yang akan dibuat. PPE yang betul berbeza bagi setiap tugasan.</p></div>' +
        '<div class="psx-baris-bekas"></div>' +
      '</section>' +
      '<div class="psx-model">' +
        '<p class="psx-pil"><i class="psx-kira"></i><span class="psx-pil-nama"></span></p>' +
        '<div class="psx-orang"><div class="psx-imbas"></div></div>' +
        '<div class="psx-kad"><i class="psx-ln"></i><b></b><span></span></div>' +
      '</div>' +
      '<section class="psx-kaca psx-pilih">' +
        '<div><p class="psx-mono">Langkah 02</p><h3 class="psx-tajuk psx-nama-tugas">Pilihan PPE</h3></div>' +
        '<p class="psx-sesuai"></p>' +
        '<div class="psx-meter"><i></i></div>' +
        '<ul class="psx-senarai"></ul>' +
        '<div class="psx-fb"><b></b><span></span></div>' +
      '</section>' +
    '</div>' +
    '<div class="psx-kaca psx-jalur">' +
      '<button class="psx-bulat psx-prev" type="button" aria-label="Tugasan sebelum">‹</button>' +
      '<div class="psx-kecil-jalur"></div>' +
      '<button class="psx-bulat psx-next" type="button" aria-label="Tugasan seterusnya">›</button>' +
    '</div>' +
    '<div class="psx-siap"><h3>Syabas! Semua tugasan selesai.</h3>' +
    '<p class="psx-kecil">Anda sudah tahu PPE yang betul untuk setiap kerja di bengkel.</p></div>';
  bekas.appendChild(pentas);

  var barisBekas = pentas.querySelector(".psx-baris-bekas");
  var orang      = pentas.querySelector(".psx-orang");
  var imbas      = pentas.querySelector(".psx-imbas");
  var kad        = pentas.querySelector(".psx-kad");
  var model      = pentas.querySelector(".psx-model");
  var senarai    = pentas.querySelector(".psx-senarai");
  var sesuai     = pentas.querySelector(".psx-sesuai");
  var meter      = pentas.querySelector(".psx-meter i");
  var namaTugas  = pentas.querySelector(".psx-nama-tugas");
  var pilKira    = pentas.querySelector(".psx-kira");
  var pilNama    = pentas.querySelector(".psx-pil-nama");
  var fbEl       = pentas.querySelector(".psx-fb");
  var jalur      = pentas.querySelector(".psx-kecil-jalur");
  var siapEl     = pentas.querySelector(".psx-siap");

  /* avatar asal dipindahkan ke dalam pentas: id dan rujukan skrip asal kekal */
  orang.appendChild(avatar);

  /* ---------- panel tugasan + jalur ---------- */
  TUGAS.forEach(function(t, i){
    var b = document.createElement("button");
    b.type = "button"; b.className = "psx-baris";
    b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
    b.innerHTML = t.svg + '<span><b>' + t.nama + '</b><small>Pilih PPE yang betul</small></span><span class="psx-tik"></span>';
    b.addEventListener("click", function(){ t.btn.click(); });
    barisBekas.appendChild(b);
    t.baris = b;

    var k = document.createElement("button");
    k.type = "button"; k.className = "psx-kep";
    k.setAttribute("aria-label", t.nama); k.title = t.nama;
    k.innerHTML = t.svg;
    k.addEventListener("click", function(){ t.btn.click(); });
    jalur.appendChild(k);
    t.kep = k;
  });
  function geser(d){
    var i = TUGAS.findIndex(function(t){ return t.btn.getAttribute("aria-checked") === "true"; });
    if(i < 0) i = 0;
    TUGAS[(i + d + TUGAS.length) % TUGAS.length].btn.click();
  }
  pentas.querySelector(".psx-prev").addEventListener("click", function(){ geser(-1); });
  pentas.querySelector(".psx-next").addEventListener("click", function(){ geser(1); });

  /* ---------- senarai PPE ---------- */
  PPE.forEach(function(p){
    var li = document.createElement("li");
    var b = document.createElement("button");
    b.type = "button"; b.className = "psx-item";
    b.innerHTML = p.svg + '<span class="psx-nama">' + p.nama + '</span><span class="psx-aksi">+</span>';
    b.addEventListener("click", function(){ p.btn.click(); });
    li.appendChild(b); senarai.appendChild(li);
    p.item = b;
  });

  /* ---------- titik pada model ---------- */
  function binaTitik(dipakai){
    model.querySelectorAll(".psx-titik").forEach(function(t){ t.remove(); });
    var n = 0;
    dipakai.forEach(function(id){
      var k = TITIK[id];
      if(!k) return;
      var t = document.createElement("button");
      t.type = "button"; t.className = "psx-titik";
      t.setAttribute("aria-label", "Apa yang dilindungi: " + (namaPPE(id) || id));
      t.setAttribute("aria-expanded", "false");
      t.dataset.ppe = id;
      t.style.left = (k[0] / 240 * 100) + "%";
      t.style.top  = (k[1] / 360 * 100) + "%";
      t.style.setProperty("--d", (n++ * 80));
      orang.appendChild(t);
    });
    model.classList.remove("psx-sedia");
    requestAnimationFrame(function(){ model.classList.add("psx-sedia"); });
  }
  function namaPPE(id){ var p = PPE.find(function(x){ return x.id === id; }); return p && p.nama; }

  function bukaKad(t){
    var id = t.dataset.ppe;
    var kotak = orang.getBoundingClientRect(), titik = t.getBoundingClientRect();
    var kanan = (titik.left + titik.width / 2) < kotak.left + kotak.width / 2;  /* kad di sisi lapang */
    kad.querySelector("b").textContent = namaPPE(id) || id;
    kad.querySelector("span").textContent = LINDUNG[id] || "";
    kad.style.top = (titik.top - model.getBoundingClientRect().top - 20) + "px";
    kad.style.left = kanan
      ? (titik.right - model.getBoundingClientRect().left + 26) + "px"
      : (titik.left  - model.getBoundingClientRect().left - 26 - 208) + "px";
    var ln = kad.querySelector(".psx-ln");
    ln.style.width = "20px";
    ln.style.left = kanan ? "-22px" : "auto";
    ln.style.right = kanan ? "auto" : "-22px";
    kad.classList.add("psx-buka");
    orang.querySelectorAll(".psx-titik").forEach(function(o){ o.setAttribute("aria-expanded", String(o === t)); });
  }
  function tutupKad(){
    kad.classList.remove("psx-buka");
    orang.querySelectorAll(".psx-titik").forEach(function(o){ o.setAttribute("aria-expanded", "false"); });
  }
  orang.addEventListener("pointerover", function(e){
    var t = e.target.closest(".psx-titik"); if(t && e.pointerType === "mouse") bukaKad(t);
  });
  orang.addEventListener("pointerout", function(e){
    if(e.target.closest(".psx-titik") && e.pointerType === "mouse") tutupKad();
  });
  orang.addEventListener("focusin", function(e){ var t = e.target.closest(".psx-titik"); if(t) bukaKad(t); });
  orang.addEventListener("focusout", tutupKad);
  orang.addEventListener("click", function(e){
    var t = e.target.closest(".psx-titik"); if(!t) return;
    t.getAttribute("aria-expanded") === "true" ? tutupKad() : bukaKad(t);
  });

  /* ---------- cerminkan keadaan daripada butang asal ---------- */
  var dipakaiDahulu = "";
  function segar(){
    var adaTugas = false, namaT = "";
    TUGAS.forEach(function(t){
      var on = t.btn.getAttribute("aria-checked") === "true";
      if(on){ adaTugas = true; namaT = t.nama; }
      t.baris.setAttribute("aria-checked", String(on));
      t.kep.setAttribute("aria-current", String(on));
      var habis = t.btn.classList.contains("done");
      t.kep.classList.toggle("psx-habis", habis);
      t.baris.querySelector(".psx-tik").textContent = habis ? "✓" : "";
    });
    namaTugas.textContent = adaTugas ? namaT : "Pilihan PPE";
    var ke = TUGAS.findIndex(function(t){ return t.btn.getAttribute("aria-checked") === "true"; });
    pilKira.textContent = "TUGASAN " + String(Math.max(0, ke) + 1).padStart(2, "0") + " / " + String(TUGAS.length).padStart(2, "0");
    pilNama.textContent = adaTugas ? namaT : "Belum dipilih";

    var dipakai = [], betul = 0, silap = 0;
    PPE.forEach(function(p){
      var on = p.btn.getAttribute("aria-pressed") === "true";
      var ok = p.btn.classList.contains("right"), no = p.btn.classList.contains("wrong");
      p.item.disabled = p.btn.disabled;
      p.item.classList.toggle("psx-betul", ok);
      p.item.classList.toggle("psx-silap", no);
      p.item.querySelector(".psx-aksi").textContent = ok ? "✓" : no ? "✗" : "+";
      if(on){ dipakai.push(p.id); ok ? betul++ : silap++; }
    });

    /* lapisan avatar diurus oleh skrip asal; kita hanya ikut hasilnya */
    var kunci = dipakai.join(",");
    if(kunci !== dipakaiDahulu){
      dipakaiDahulu = kunci;
      tutupKad();
      binaTitik(dipakai);
      if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches){
        orang.classList.remove("psx-dress"); imbas.classList.remove("psx-jalan");
        void orang.offsetWidth;
        orang.classList.add("psx-dress"); imbas.classList.add("psx-jalan");
      }
    }

    /* maklum balas asal disalin ke panel baharu */
    if(asalFb){
      var h = asalFb.querySelector("h3"), p1 = asalFb.querySelector("p");
      fbEl.querySelector("b").textContent = h ? h.textContent : "";
      fbEl.querySelector("span").textContent = p1 ? p1.textContent : "";
      fbEl.className = "psx-fb" + (asalFb.classList.contains("ok") ? " ok" : asalFb.classList.contains("no") ? " no" : "");
    }

    /* kemajuan */
    var perlu = betul + bakiPerlu();
    if(!adaTugas){
      sesuai.textContent = "Pilih satu tugasan dahulu.";
      sesuai.classList.remove("psx-cukup");
      meter.style.width = "0%";
    }else{
      var habisT = TUGAS.some(function(t){ return t.btn.getAttribute("aria-checked") === "true" && t.btn.classList.contains("done"); });
      sesuai.classList.toggle("psx-cukup", habisT);
      sesuai.textContent = habisT
        ? "Lengkap — PPE sudah betul untuk tugasan ini."
        : (silap ? "Ada " + silap + " PPE yang tidak sesuai. " : "") + "Dipakai: " + betul + " betul.";
      meter.style.width = (perlu ? Math.round(betul / perlu * 100) : 0) + "%";
    }

    var akhir = document.querySelector("#m4 .final");
    siapEl.classList.toggle("psx-nampak", !!(akhir && akhir.classList.contains("show")));
  }
  /* skrip asal tidak mendedahkan bilangan PPE yang diperlukan; meter penuh
     apabila tugasan ditanda siap, jadi baki dianggarkan daripada keadaan */
  function bakiPerlu(){
    var t = TUGAS.find(function(x){ return x.btn.getAttribute("aria-checked") === "true"; });
    return t && t.btn.classList.contains("done") ? 0 : 1;
  }

  var pemerhati = new MutationObserver(function(){ segar(); });
  [asalTugas, asalPPE].concat(asalFb ? [asalFb] : []).forEach(function(n){
    pemerhati.observe(n, { attributes:true, childList:true, subtree:true, characterData:true });
  });
  var akhirAsal = document.querySelector("#m4 .final");
  if(akhirAsal) pemerhati.observe(akhirAsal, { attributes:true });

  window.addEventListener("resize", tutupKad);
  segar();
  SEK.classList.add("psx-aktif");
})();
