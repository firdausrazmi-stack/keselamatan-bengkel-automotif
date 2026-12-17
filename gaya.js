/* =====================================================================
   Lapisan gaya dan navigasi untuk modul Keselamatan Bengkel.
   - label babak bernombor dengan warna aksen
   - satu perkataan tajuk ditonjolkan dengan huruf paparan
   - pendedahan lembut semasa menatal
   - palet lompat: Ctrl/⌘ + K, atau kekunci 1-8
   Tidak mengubah mana-mana logik aktiviti sedia ada.
   ===================================================================== */
(function(){
  "use strict";

  var BABAK = [
    { slug:"utama",     no:1, nama:"Laman Utama & Poster", kecil:"Pengenalan, objektif dan poster", warna:"#C2410C", tonjol:"Bengkel" },
    { slug:"bahaya",    no:2, nama:"Bahaya di Bengkel",  kecil:"8 kad bahaya utama",        warna:"#B91C1C", tonjol:"Bahaya" },
    { slug:"imbas",     no:3, nama:"Imbas Bengkel",      kecil:"Cari bahaya dalam 3D",      warna:"#1D4ED8", tonjol:"Imbas" },
    { slug:"ppe",       no:4, nama:"PPE",                kecil:"Alat pelindung diri",       warna:"#0F766E", tonjol:"PPE" },
    { slug:"tanda",     no:5, nama:"Tanda Keselamatan",  kecil:"Padankan tanda",            warna:"#6D28D9", tonjol:"Tanda" },
    { slug:"risiko",    no:6, nama:"Penilaian Risiko",   kecil:"HIRARC tiga langkah",       warna:"#A16207", tonjol:"Risiko" },
    { slug:"kuiz",      no:7, nama:"Kuiz",               kecil:"10 soalan",                 warna:"#15803D", tonjol:"Kuiz" },
    { slug:"kecemasan", no:8, nama:"Prosedur Kecemasan", kecil:"Kebakaran dan kecederaan",  warna:"#BE123C", tonjol:"Kecemasan" }
  ];
  var ikut = function(s){ for(var i=0;i<BABAK.length;i++){ if(BABAK[i].slug===s) return BABAK[i]; } return null; };

  /* ---------- 1. label babak + tajuk bertonjol ---------- */
  function hiasBahagian(){
    BABAK.forEach(function(b){
      var sec = document.getElementById("m" + b.no);
      if(!sec) return;

      var h1 = sec.querySelector("header h1");
      if(h1 && !h1.dataset.kbGaya){
        h1.dataset.kbGaya = "1";
        var kena = b.tonjol;
        var teks = h1.textContent;
        var i = teks.indexOf(kena);
        if(i >= 0){
          h1.textContent = "";
          h1.appendChild(document.createTextNode(teks.slice(0, i)));
          var em = document.createElement("span");
          em.className = "aksen";
          em.textContent = kena;
          h1.appendChild(em);
          h1.appendChild(document.createTextNode(teks.slice(i + kena.length)));
        }
      }
    });
  }

  /* ---------- 2. warna nav mengikut bahagian aktif ---------- */
  function warnaNav(){
    var aktif = document.querySelector(".kb-nav a[aria-current=page]");
    var b = aktif && ikut(aktif.dataset.slug);
    document.documentElement.style.setProperty("--nav-aksen", b ? b.warna : "#FFC72C");
  }

  /* ---------- 3. pendedahan semasa menatal ---------- */
  var pemerhati = null;
  function sediaReveal(){
    if(!("IntersectionObserver" in window)) return;
    if(window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if(!pemerhati){
      pemerhati = new IntersectionObserver(function(masuk){
        masuk.forEach(function(e){
          if(e.isIntersecting){ e.target.classList.add("kb-masuk"); pemerhati.unobserve(e.target); }
        });
      }, { rootMargin:"0px 0px -8% 0px", threshold:0.05 });
    }
    var pilih = ".kb-sec .card, .kb-sec .hz, .kb-sec .type, .kb-sec .goals li, " +
                ".kb-sec .steps li, .kb-sec .howto li, .kb-sec .contact, .kb-sec .fstep, .kb-sec .acro div";
    document.querySelectorAll(pilih).forEach(function(el){
      if(el.dataset.kbReveal) return;
      el.dataset.kbReveal = "1";
      el.classList.add("kb-reveal");
      pemerhati.observe(el);
    });
  }

  /* ---------- 4. palet lompat ---------- */
  var palet, input, senarai, pilihan = [], tanda = 0, sebelum = null;

  function binaPalet(){
    palet = document.createElement("div");
    palet.className = "kb-palet";
    palet.setAttribute("role", "dialog");
    palet.setAttribute("aria-modal", "true");
    palet.setAttribute("aria-label", "Lompat ke bahagian");
    palet.innerHTML =
      '<div class="kb-palet-kotak">' +
        '<div class="kb-palet-atas"><span>Lompat ke</span>' +
        '<input type="text" placeholder="Taip nama bahagian…" aria-label="Cari bahagian" autocomplete="off"></div>' +
        '<ul class="kb-palet-senarai"></ul>' +
        '<div class="kb-palet-kaki"><span><kbd>↑</kbd><kbd>↓</kbd> pilih</span>' +
        '<span><kbd>Enter</kbd> buka</span><span><kbd>1</kbd>–<kbd>8</kbd> terus</span>' +
        '<span><kbd>Esc</kbd> tutup</span></div>' +
      '</div>';
    document.body.appendChild(palet);
    input = palet.querySelector("input");
    senarai = palet.querySelector(".kb-palet-senarai");

    palet.addEventListener("click", function(e){ if(e.target === palet) tutup(); });
    input.addEventListener("input", function(){ lukis(input.value); });
    input.addEventListener("keydown", function(e){
      if(e.key === "ArrowDown"){ e.preventDefault(); gerak(1); }
      else if(e.key === "ArrowUp"){ e.preventDefault(); gerak(-1); }
      else if(e.key === "Enter"){ e.preventDefault(); if(pilihan[tanda]) pergi(pilihan[tanda].slug); }
      else if(e.key === "Escape"){ e.preventDefault(); tutup(); }
    });
  }

  function lukis(tapis){
    var t = (tapis || "").trim().toLowerCase();
    pilihan = BABAK.filter(function(b){
      return !t || b.nama.toLowerCase().indexOf(t) >= 0 || b.kecil.toLowerCase().indexOf(t) >= 0 || String(b.no) === t;
    });
    tanda = 0;
    senarai.innerHTML = "";
    pilihan.forEach(function(b, i){
      var li = document.createElement("li");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("aria-selected", i === tanda ? "true" : "false");
      btn.innerHTML =
        '<span class="kb-palet-no" style="--pil:' + b.warna + '">' + String(b.no).padStart(2,"0") + '</span>' +
        '<span class="kb-palet-nama">' + b.nama + '<span class="kb-palet-kecil">' + b.kecil + '</span></span>';
      btn.addEventListener("click", function(){ pergi(b.slug); });
      btn.addEventListener("mousemove", function(){ tanda = i; sorot(); });
      li.appendChild(btn);
      senarai.appendChild(li);
    });
    sorot();
  }
  function sorot(){
    var btns = senarai.querySelectorAll("button");
    btns.forEach(function(b, i){ b.setAttribute("aria-selected", i === tanda ? "true" : "false"); });
    if(btns[tanda]) btns[tanda].scrollIntoView({ block:"nearest" });
  }
  function gerak(d){
    if(!pilihan.length) return;
    tanda = (tanda + d + pilihan.length) % pilihan.length;
    sorot();
  }
  function buka(){
    if(!palet) binaPalet();
    sebelum = document.activeElement;
    palet.classList.add("buka");
    input.value = "";
    lukis("");
    input.focus();
  }
  function tutup(){
    if(!palet) return;
    palet.classList.remove("buka");
    if(sebelum && sebelum.focus) sebelum.focus();
  }
  function pergi(slug){
    tutup();
    location.hash = "#" + slug;
    window.setTimeout(function(){ hiasBahagian(); warnaNav(); tandaPW(); sediaReveal(); }, 60);
  }

  /* ---------- 5. kekunci ---------- */
  function sedangMenaip(t){
    if(!t) return false;
    var n = (t.tagName || "").toLowerCase();
    return n === "input" || n === "textarea" || n === "select" || t.isContentEditable;
  }
  function dalam3D(t){
    return !!(t && t.closest && t.closest("#m3-stage"));
  }
  document.addEventListener("keydown", function(e){
    var kad3d = document.getElementById("m3-card");
    if(kad3d && kad3d.classList.contains("kb-penuh")) return;
    if((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")){
      e.preventDefault();
      (palet && palet.classList.contains("buka")) ? tutup() : buka();
      return;
    }
    if(palet && palet.classList.contains("buka")) return;
    if(e.ctrlKey || e.metaKey || e.altKey) return;
    if(sedangMenaip(e.target) || dalam3D(e.target)) return;
    if(e.key >= "1" && e.key <= "8"){
      var b = BABAK[+e.key - 1];
      if(b){ e.preventDefault(); pergi(b.slug); }
    }
  });

  /* ---------- 6. butang dalam bar atas ---------- */
  function butang(){
    var bar = document.querySelector(".kb-bar");
    if(!bar || bar.querySelector(".kb-reset-btn")) return;
    var b = document.createElement("button");
    b.type = "button";
    b.className = "kb-palet-btn kb-reset-btn";
    b.setAttribute("aria-label", "Set semula kemajuan modul");
    b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M3 12a9 9 0 0 1 15.3-6.4L21 8"/><path d="M21 3v5h-5"/>' +
      '<path d="M21 12a9 9 0 0 1-15.3 6.4L3 16"/><path d="M3 21v-5h5"/></svg>' +
      '<span class="kb-palet-teks">Set semula</span>';
    b.addEventListener("click", tanyaReset);
    var suis = bar.querySelector(".kb-sound");
    suis ? bar.insertBefore(b, suis) : bar.appendChild(b);

    /* pautan ke bahagian Pembangun Web - di hujung kanan bar,
       supaya tab 1-8 di bawah langsung tidak berubah */
    if(bar.querySelector(".kb-pw-btn")) return;
    var pw = document.createElement("a");
    pw.className = "kb-palet-btn kb-pw-btn";
    pw.href = "#pembangun";
    pw.setAttribute("aria-label", "Pembangun Web");
    pw.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>' +
      '<path d="M22 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/></svg>' +
      '<span class="kb-palet-teks">Pembangun Web</span>';
    bar.appendChild(pw);
    tandaPW();
  }

  /* tandakan butang apabila bahagian Pembangun Web sedang dibuka */
  function tandaPW(){
    var pw = document.querySelector(".kb-pw-btn");
    if(!pw) return;
    var kini = (location.hash || "").replace("#", "");
    if(kini === "pembangun") pw.setAttribute("aria-current", "page");
    else pw.removeAttribute("aria-current");
  }

  /* ---------- 7. sahkan sebelum kemajuan dikosongkan ----------
     alert/confirm pelayar tidak berfungsi dalam bingkai artifact,
     jadi dialog pengesahan dibina sendiri dalam halaman. */
  var KUNCI_KEMAJUAN = ["kbengkel-maju", "kbengkel-b2"];   /* tetapan bunyi dikekalkan */

  function tanyaReset(){
    if(document.querySelector(".kb-sahkan")) return;
    var fokusAsal = document.activeElement;
    var bg = document.createElement("div");
    bg.className = "kb-sahkan";
    bg.innerHTML =
      '<div class="kb-sahkan-kotak" role="dialog" aria-modal="true" aria-labelledby="kb-sahkan-tajuk">' +
        '<h2 id="kb-sahkan-tajuk">Set semula kemajuan modul?</h2>' +
        '<p>Kad yang ditanda faham, bahaya yang dijumpai, padanan PPE dan tanda, ' +
        'markah kuiz dan peratus kemajuan akan dikosongkan. Tetapan bunyi dikekalkan. ' +
        'Tindakan ini tidak boleh dibatalkan.</p>' +
        '<div class="kb-sahkan-btn">' +
          '<button type="button" class="kb-batal">Batal</button>' +
          '<button type="button" class="kb-teruskan">Ya, set semula</button>' +
        '</div></div>';
    document.body.appendChild(bg);

    function tutup(){
      bg.remove();
      document.removeEventListener("keydown", kekunci, true);
      if(fokusAsal && fokusAsal.focus) fokusAsal.focus();
    }
    function kekunci(e){
      if(e.key === "Escape"){ e.preventDefault(); tutup(); return; }
      if(e.key !== "Tab") return;
      var f = bg.querySelectorAll("button");
      var pertama = f[0], akhir = f[f.length - 1];
      if(e.shiftKey && document.activeElement === pertama){ e.preventDefault(); akhir.focus(); }
      else if(!e.shiftKey && document.activeElement === akhir){ e.preventDefault(); pertama.focus(); }
    }
    bg.addEventListener("click", function(e){ if(e.target === bg) tutup(); });
    bg.querySelector(".kb-batal").addEventListener("click", tutup);
    bg.querySelector(".kb-teruskan").addEventListener("click", function(){
      KUNCI_KEMAJUAN.forEach(function(k){ try{ localStorage.removeItem(k); }catch(err){} });
      location.reload();
    });
    document.addEventListener("keydown", kekunci, true);
    bg.querySelector(".kb-batal").focus();
  }


  /* ---------- 8. paparan besar untuk poster dan video ---------- */
  var tingkap = null, kotak = null, ganti = null, dipindah = null, fokusBesar = null;

  function binaTingkap(){
    tingkap = document.createElement("div");
    tingkap.className = "kb-besar";
    tingkap.setAttribute("role", "dialog");
    tingkap.setAttribute("aria-modal", "true");
    tingkap.innerHTML =
      '<div class="kb-besar-kotak"></div>' +
      '<button type="button" class="kb-besar-tutup" aria-label="Tutup paparan besar">\u2715</button>';
    document.body.appendChild(tingkap);
    kotak = tingkap.querySelector(".kb-besar-kotak");
    tingkap.addEventListener("click", function(e){ if(e.target === tingkap || e.target === kotak) tutupBesar(); });
    tingkap.querySelector(".kb-besar-tutup").addEventListener("click", tutupBesar);
  }

  function kekunciBesar(e){
    if(e.key === "Escape"){ e.preventDefault(); tutupBesar(); return; }
    if(e.key === "Tab" && tingkap && !tingkap.contains(document.activeElement)){
      e.preventDefault(); tingkap.querySelector(".kb-besar-tutup").focus();
    }
  }

  function bukaBesar(isi, label){
    if(!tingkap) binaTingkap();
    fokusBesar = document.activeElement;
    kotak.innerHTML = "";
    kotak.appendChild(isi);
    tingkap.setAttribute("aria-label", label || "Paparan besar");
    tingkap.classList.add("buka");
    document.body.classList.add("kb-kunci");
    document.addEventListener("keydown", kekunciBesar, true);
    tingkap.querySelector(".kb-besar-tutup").focus();
  }

  function tutupBesar(){
    if(!tingkap || !tingkap.classList.contains("buka")) return;
    /* elemen yang dipinjam dipulangkan ke tempat asalnya */
    if(dipindah && ganti && ganti.parentNode){
      var v = dipindah.tagName === "VIDEO" ? dipindah : dipindah.querySelector("video");
      var masa = v ? v.currentTime : 0, sedangMain = v ? !v.paused : false;
      ganti.parentNode.replaceChild(dipindah, ganti);
      if(v){
        try { v.currentTime = masa; } catch(err){}
        if(sedangMain){ var j = v.play(); if(j && j.catch) j.catch(function(){}); }
      }
    }
    ganti = null; dipindah = null;
    kotak.innerHTML = "";
    tingkap.classList.remove("buka");
    document.body.classList.remove("kb-kunci");
    document.removeEventListener("keydown", kekunciBesar, true);
    if(fokusBesar && fokusBesar.focus) fokusBesar.focus();
  }

  var IKON_BESAR = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>';

  function sediaPoster(){
    var img = document.querySelector("#m1 .poster img");
    if(!img || img.dataset.kbBesar) return;
    img.dataset.kbBesar = "1";
    img.classList.add("kb-boleh-besar");
    img.setAttribute("role", "button");
    img.setAttribute("tabindex", "0");
    img.setAttribute("aria-label", "Buka poster bersaiz penuh");

    function buka(){
      var besar = document.createElement("img");
      besar.src = img.currentSrc || img.src;
      besar.alt = img.alt;
      besar.className = "kb-besar-imej";
      besar.title = "Klik untuk zum masuk dan keluar";
      besar.addEventListener("click", function(e){
        e.stopPropagation();
        besar.classList.toggle("kb-zum");
      });
      bukaBesar(besar, "Poster keselamatan bersaiz penuh");
    }
    img.addEventListener("click", buka);
    img.addEventListener("keydown", function(e){
      if(e.key === "Enter" || e.key === " "){ e.preventDefault(); buka(); }
    });

    var kotakPoster = img.parentNode;
    if(kotakPoster && !kotakPoster.querySelector(".kb-zum-tanda")){
      var tanda = document.createElement("span");
      tanda.className = "kb-zum-tanda";
      tanda.innerHTML = IKON_BESAR + "<span>Klik untuk saiz penuh</span>";
      kotakPoster.appendChild(tanda);
    }
  }

  /* pinjam elemen hidup ke dalam paparan besar; ruangnya dikekalkan */
  function pinjam(el, label){
    var kotakEl = el.getBoundingClientRect();
    ganti = document.createElement("span");
    ganti.className = "kb-ganti";
    ganti.style.height = Math.round(kotakEl.height) + "px";
    el.parentNode.insertBefore(ganti, el);
    dipindah = el;
    bukaBesar(el, label);
  }

  function sediaVideo(){
    document.querySelectorAll("figure.kb-main").forEach(function(fig){
      if(fig.dataset.kbBesar) return;
      var v = fig.querySelector("video.kb-vid");
      if(!v) return;
      fig.dataset.kbBesar = "1";
      fig.classList.add("kb-ada-besar");

      var b = document.createElement("button");
      b.type = "button";
      b.className = "kb-zum-btn";
      b.setAttribute("aria-label", "Besarkan video");
      b.innerHTML = IKON_BESAR + '<span>Besarkan</span>';
      b.addEventListener("click", function(){
        var masa = v.currentTime, sedangMain = !v.paused;
        pinjam(v, "Video dalam paparan besar");
        try { v.currentTime = masa; } catch(err){}
        if(sedangMain){ var j = v.play(); if(j && j.catch) j.catch(function(){}); }
      });
      fig.insertBefore(b, fig.firstChild);
    });
  }

  /* ---- besarkan adegan 3D Imbas Bengkel ----
     Semua CSS adegan berskop di bawah #m3, jadi kad TIDAK dipindahkan.
     Ia dibesarkan di tempatnya dengan position:fixed supaya gayanya kekal. */
  var tutupAdegan = function(){};

  function sediaAdegan(){
    var kad = document.getElementById("m3-card");
    if(!kad || kad.dataset.kbBesar) return;
    var bar = kad.querySelector(".m3-mode");
    if(!bar) return;
    kad.dataset.kbBesar = "1";

    var tirai = null, fokusAdegan = null, tatal = 0;

    var b = document.createElement("button");
    b.type = "button";
    b.className = "kb-zum-btn kb-zum-adegan";
    b.innerHTML = IKON_BESAR + '<span class="kb-zum-teks">Besarkan</span>';
    bar.appendChild(b);

    function label(besar){
      b.setAttribute("aria-label", besar ? "Kecilkan bengkel 3D" : "Besarkan bengkel 3D");
      b.querySelector(".kb-zum-teks").textContent = besar ? "Kecilkan" : "Besarkan";
      b.classList.toggle("kb-sedang-besar", besar);
    }
    label(false);

    function kekuncinya(e){
      if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); tutup(); }
    }
    function ukurSemula(){
      window.dispatchEvent(new Event("resize"));
      window.setTimeout(function(){ window.dispatchEvent(new Event("resize")); }, 120);
    }
    function buka(){
      if(kad.classList.contains("kb-penuh")) return;
      tatal = window.scrollY;
      fokusAdegan = document.activeElement;
      tirai = document.createElement("div");
      tirai.className = "kb-tirai";
      tirai.addEventListener("click", tutup);
      document.body.appendChild(tirai);
      kad.classList.add("kb-penuh");
      document.body.classList.add("kb-kunci");
      document.addEventListener("keydown", kekuncinya, true);
      label(true);
      ukurSemula();
    }
    function tutup(){
      if(!kad.classList.contains("kb-penuh")) return;
      kad.classList.remove("kb-penuh");
      if(tirai){ tirai.remove(); tirai = null; }
      document.body.classList.remove("kb-kunci");
      document.removeEventListener("keydown", kekuncinya, true);
      label(false);
      window.scrollTo(0, tatal);
      if(fokusAdegan && fokusAdegan.focus) fokusAdegan.focus();
      ukurSemula();
    }
    tutupAdegan = tutup;
    b.addEventListener("click", function(){
      kad.classList.contains("kb-penuh") ? tutup() : buka();
    });
  }

  /* ---------- mula ---------- */
  function mula(){
    hiasBahagian(); warnaNav(); butang(); sediaReveal(); sediaPoster(); sediaVideo(); sediaAdegan();
  }
  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded", mula);
  else mula();
  window.addEventListener("hashchange", function(){
    tutupBesar(); tutupAdegan();
    window.setTimeout(function(){ hiasBahagian(); warnaNav(); tandaPW(); sediaReveal();
                                  sediaPoster(); sediaVideo(); sediaAdegan(); }, 60);
  });
})();
