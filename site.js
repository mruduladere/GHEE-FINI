(function () {
  var D = window.GF, $ = function (s) { return document.querySelector(s); };
  var el = function (tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var small = matchMedia("(max-width: 720px)").matches;
  var dpr = Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5);
  var root = document.documentElement;
  var mouse = { x:-999, y:-999, vx:0, vy:0, last:0 };
  var ELASTIC = function (t) { return t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2,-9*t)*Math.sin((t*10-.75)*2.094) + 1; };

  addEventListener("pointermove", function (e) {
    mouse.vx = mouse.x < -900 ? 0 : e.clientX - mouse.x; mouse.vy = mouse.x < -900 ? 0 : e.clientY - mouse.y;
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.last = performance.now();
  }, { passive:true });
  ["pointerup","pointercancel"].forEach(function (n) { addEventListener(n, function (e) { if (e.pointerType !== "mouse") mouse.x = mouse.y = -999; }); });

  /* ---------- inflatable word, used by the opening and the footer ---------- */
  function Word(canvas, maxH) {
    var b = new Bubble(canvas), letters = [], start = 0, push = 0;
    this.layout = function () {
      var r = canvas.getBoundingClientRect(); if (!r.width) return;
      b.size(r.width, r.height, dpr); letters = Bubble.word(r.width, r.height, r.width < r.height*1.05, maxH);
      letters.forEach(function (l) { l.ox = 0; l.oy = 0; l.vx = 0; l.vy = 0; });
      this.letters = letters;
    };
    this.frame = function (now) {
      if (!start) start = now;
      var t = now/1000, r = canvas.getBoundingClientRect(), m = { x:mouse.x - r.left, y:mouse.y - r.top }, near = 0;
      var shapes = letters.map(function (l) {
        var age = reduce ? 9 : (now - start)/1000 - .15 - l.i*.11, s = ELASTIC(age/1.3);
        var dx = l.x - m.x, dy = l.y - m.y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d/(l.H*1.3));
        near = Math.max(near, f);
        l.vx += (dx/d*f*l.H*.2 - l.ox)*.09; l.vy += (dy/d*f*l.H*.2 - l.oy)*.09;
        l.vx *= .84; l.vy *= .84; l.ox += l.vx; l.oy += l.vy;
        var bob = reduce ? 0 : Math.sin(t*1.3 + l.i*.7)*l.H*.028;
        var p = Bubble.place(l, l.x + l.ox, l.y + l.oy + bob + (1 - Math.min(1, Math.max(0, age*2)))*l.H*.8,
                             s*(1 + f*.07), reduce ? 0 : Math.sin(t*.8 + l.i*1.7)*.035 + l.vx*.012);
        if (s <= 0) p.segs = [];
        return p;
      });
      push += ((near > 0 ? 1 : 0) - push)*.1;
      b.draw(shapes, m, reduce ? 0 : push, t);
    };
  }

  /* ---------- sand ---------- */
  var sand = $("#sand"), sc = sand.getContext("2d"), grains = [];
  function makeSand(letters) {
    var w = innerWidth, h = sand.clientHeight; sand.width = w*dpr; sand.height = h*dpr;
    grains = [];
    var total = reduce ? 500 : small ? 1100 : 3800;
    for (var i = 0; i < total; i++) {
      var x, y;
      if (i % 6 && letters.length) {
        var l = letters[i % letters.length], s = l.segs[Math.random()*l.segs.length|0], u = Math.random();
        var a = Math.random()*6.283, d = l.r*(.75 + Math.random()*.65);
        x = l.x + s[0] + (s[2]-s[0])*u + Math.cos(a)*d; y = l.y + s[1] + (s[3]-s[1])*u + Math.sin(a)*d;
      } else { x = Math.random()*w; y = Math.random()*h; }
      grains.push({ x:x, y:y, hx:x, hy:y, vx:0, vy:0, s:.8 + Math.random()*1.5, c:Math.random()*3|0 });
    }
  }
  function drawSand() {
    sc.setTransform(dpr,0,0,dpr,0,0); sc.clearRect(0,0,sand.width,sand.height);
    var R = small ? 80 : 120, mx = mouse.x, my = mouse.y, speed = Math.min(30, Math.hypot(mouse.vx, mouse.vy));
    var cols = ["#C6FF33","#FFFFFF","#a77cf5"];
    for (var c = 0; c < 3; c++) {
      sc.fillStyle = cols[c];
      for (var i = 0; i < grains.length; i++) {
        var g = grains[i]; if (g.c !== c) continue;
        if (!reduce) {
          var dx = g.x - mx, dy = g.y - my, d2 = dx*dx + dy*dy;
          if (d2 < R*R) {
            var d = Math.sqrt(d2) || 1, f = (1 - d/R)*(1.1 + speed*.09);
            g.vx += (dx/d - dy/d*.75)*f*1.7; g.vy += (dy/d + dx/d*.75)*f*1.7;
          }
          g.vx += (g.hx - g.x)*.006; g.vy += (g.hy - g.y)*.006; g.vx *= .92; g.vy *= .92; g.x += g.vx; g.y += g.vy;
        }
        sc.fillRect(g.x, g.y, g.s, g.s);
      }
    }
    mouse.vx *= .9; mouse.vy *= .9;
  }

  /* ---------- opening ---------- */
  var intro = $("#intro"), introWord = new Word($("#introGL"), .55), open = true;
  var footWord = new Word($("#footGL"), .8), footOn = false, running = false;
  function loop(now) {
    if (open) { introWord.frame(now); drawSand(); }
    else if (footOn) footWord.frame(now);
    if ((open || footOn) && !document.hidden) requestAnimationFrame(loop); else running = false;
  }
  function run() { if (!running) { running = true; requestAnimationFrame(loop); } }
  function enter() {
    if (!open || intro.classList.contains("leaving")) return;
    intro.classList.add("leaving"); document.body.classList.remove("locked");
    grains.forEach(function (g) { g.vx += (g.x - innerWidth/2)*.04; g.vy += (g.y - innerHeight/2)*.04; });
    setTimeout(function () { open = false; intro.hidden = true; }, reduce ? 0 : 900);
  }
  $("#enter").addEventListener("click", enter);
  var downAt = null;
  intro.addEventListener("pointerdown", function (e) { downAt = [e.clientX, e.clientY]; mouse.x = e.clientX; mouse.y = e.clientY; });
  intro.addEventListener("click", function (e) { if (fine && downAt && Math.hypot(e.clientX-downAt[0], e.clientY-downAt[1]) < 8) enter(); });
  var touch = null;
  intro.addEventListener("touchstart", function (e) { touch = [e.touches[0].clientY, e.timeStamp]; }, { passive:true });
  intro.addEventListener("touchend", function (e) { if (touch && touch[0] - e.changedTouches[0].clientY > 80 && e.timeStamp - touch[1] < 400) enter(); });
  intro.addEventListener("wheel", function (e) { if (e.deltaY > 0) enter(); }, { passive:true });
  addEventListener("keydown", function (e) { if (open && ["ArrowDown","PageDown","Escape"," "].indexOf(e.key) > -1) { e.preventDefault(); enter(); } });
  if (location.hash && location.hash !== "#top") { open = false; intro.hidden = true; }
  else { document.body.classList.add("locked"); introWord.layout(); makeSand(introWord.letters); run(); $("#enter").focus({ preventScroll:true }); }

  /* ---------- floating objects ---------- */
  var floats = [];
  function scatter(box, list) {
    list.forEach(function (o) {
      var w = el("i", "float"), img = el("img"); img.alt = ""; img.src = Bubble.sprite(o[0], o[1]);
      w.style.cssText = "left:" + o[2] + "%;top:" + o[3] + "%;width:" + o[4] + "vmax";
      img.style.animationDelay = -floats.length*1.7 + "s";
      w.appendChild(img); box.appendChild(w); floats.push({ e:w, depth:o[5] });
    });
  }
  scatter($("#floaters"), [["star",1,70,7,17,40],["ring",0,83,66,17,-28],["squiggle",0,49,3,11,18],["pill",1,58,64,9,55],["blob",0,-5,70,10,-18]]);
  scatter($("#toys"), [["arch",1,80,16,14,30],["bolt",0,3,62,12,-24]]);
  if (fine && !reduce) addEventListener("pointermove", function (e) {
    var x = e.clientX/innerWidth - .5, y = e.clientY/innerHeight - .5;
    floats.forEach(function (f) { f.e.style.translate = x*f.depth + "px " + y*f.depth + "px"; });
  }, { passive:true });

  /* ---------- work ---------- */
  function art(cv, i) {
    var c = cv.getContext("2d"), W = cv.width = 900, H = cv.height = 900;
    var V = "#7D39EB", L = "#C6FF33", K = "#080808", P = "#FFFFFF";
    var bg = [V, L, K, P, V][i % 5]; c.fillStyle = bg; c.fillRect(0,0,W,H);
    function disc(x,y,r,f) { c.fillStyle = f; c.beginPath(); c.arc(x,y,r,0,6.284); c.fill(); }
    var k = i % 5;
    if (k === 0) for (var a = 7; a > 0; a--) disc(450, 900 - a*40, a*88, a%2 ? L : K);
    if (k === 1) for (var x = 0; x < 6; x++) for (var y = 0; y < 6; y++) { c.fillStyle = (x+y)%3 ? V : K; c.beginPath(); c.roundRect(x*150+12, y*150+12, 126, 126, (x*y)%4*30+6); c.fill(); }
    if (k === 2) { c.lineWidth = 16; c.lineCap = "round"; for (var j = 0; j < 17; j++) { c.strokeStyle = j%3 ? V : L; c.beginPath(); for (var q = 0; q <= 900; q += 15) c.lineTo(q, 60 + j*48 + Math.sin(q/110 + j*.55)*(30 + j*3)); c.stroke(); } }
    if (k === 3) { disc(330,380,270,V); disc(590,540,250,L); disc(470,460,100,K); }
    if (k === 4) { c.translate(450,450); for (var s = 0; s < 24; s++) { c.rotate(6.284/24); c.fillStyle = s%2 ? L : P; c.beginPath(); c.ellipse(0,-260,34,170,0,0,6.284); c.fill(); } disc(0,0,130,K); c.setTransform(1,0,0,1,0,0); }
    c.fillStyle = k === 1 || k === 3 ? K : P; c.font = "700 30px 'Space Grotesk', sans-serif"; c.fillText("PLACEHOLDER ART", 330, 866);
  }
  function visual(p, i) {
    if (p.image) { var im = el("img"); im.src = p.image; im.alt = p.name; im.loading = "lazy"; return im; }
    var cv = el("canvas"); cv.setAttribute("aria-hidden", "true"); cv.dataset.art = i; return cv;
  }
  var lazy = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { art(e.target, +e.target.dataset.art); lazy.unobserve(e.target); } });
  }, { rootMargin:"600px" });
  D.projects.forEach(function (p, i) {
    var b = el("button", "proj p" + (i % 5)); b.type = "button";
    var mask = el("span", "mask"), v = visual(p, i); mask.appendChild(v);
    var cap = el("span", "cap"); cap.appendChild(el("strong", "", p.name)); cap.appendChild(el("small", "", p.cat + " / " + p.year)); cap.appendChild(el("span", "", p.text));
    b.appendChild(mask); b.appendChild(cap); $("#gallery").appendChild(b);
    if (v.dataset.art != null) lazy.observe(v);
    b.addEventListener("click", function (e) { showProject(i, e); });
    b.addEventListener("pointermove", function (e) { var r = mask.getBoundingClientRect(); mask.style.setProperty("--mx", (e.clientX-r.left)/r.width - .5); mask.style.setProperty("--my", (e.clientY-r.top)/r.height - .5); });
  });

  /* ---------- sheet (project and member detail) ---------- */
  var sheet = $("#sheet"), body = $("#sheetBody"), opener = null;
  function show(node, cls, e) {
    if (sheet.hidden) opener = document.activeElement;
    body.textContent = ""; body.appendChild(node);
    var r = opener.getBoundingClientRect(), x = e && e.clientX || r.left + r.width/2, y = e && e.clientY || r.top + r.height/2;
    sheet.style.setProperty("--x", x + "px"); sheet.style.setProperty("--y", y + "px");
    sheet.className = cls; sheet.hidden = false; sheet.scrollTop = 0; document.body.classList.add("locked");
    $("#close").focus({ preventScroll:true });
  }
  function hide() { if (sheet.hidden) return; sheet.hidden = true; document.body.classList.remove("locked"); if (opener) opener.focus({ preventScroll:true }); }
  $("#close").addEventListener("click", hide);
  addEventListener("keydown", function (e) {
    if (sheet.hidden) return;
    if (e.key === "Escape") hide();
    if (e.key === "Tab") {
      var f = sheet.querySelectorAll("button,a[href]"), first = f[0], last = f[f.length-1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  function showProject(i, e) {
    var p = D.projects[i], n = (i+1) % D.projects.length, box = el("article", "detail");
    var v = visual(p, i); if (v.dataset.art != null) art(v, i);
    var t = el("h2", "", p.name); t.id = "sheetTitle";
    var next = el("button", "pill", "Next: " + D.projects[n].name); next.type = "button";
    next.addEventListener("click", function (ev) { showProject(n, ev); });
    [t, el("p", "meta", p.cat + " / " + p.year), v, el("p", "big", p.text), next].forEach(function (x) { box.appendChild(x); });
    show(box, "s-work", e);
  }
  function showMember(i, e) {
    var m = D.team[i], box = el("article", "detail member");
    var t = el("h2", "", m.name); t.id = "sheetTitle";
    var fig = el("figure");
    if (m.photo) { var im = el("img"); im.src = m.photo; im.alt = m.name; fig.appendChild(im); }
    else { var o = el("img"); o.src = Bubble.sprite(SHAPE[i], HUE[i]); o.alt = ""; fig.appendChild(o); fig.appendChild(el("figcaption", "", "Photograph goes here")); }
    var ul = el("ul"); m.skills.forEach(function (s) { ul.appendChild(el("li", "", s)); });
    var nav = el("div", "others");
    D.team.forEach(function (o, j) { if (j === i) return; var b = el("button", "pill", o.name); b.type = "button"; b.addEventListener("click", function (ev) { showMember(j, ev); }); nav.appendChild(b); });
    [t, el("p", "meta", m.role), fig, el("p", "big", m.intro), el("h3", "", "Skills"), ul, el("h3", "", "Creative philosophy"), el("blockquote", "", m.philosophy), nav].forEach(function (x) { box.appendChild(x); });
    show(box, "s-m" + i, e);
  }

  /* ---------- services ---------- */
  var SV = [["ring",1],["star",0],["pill",1],["arch",0],["squiggle",1],["bolt",0]], follow = $("#follow"), rows = $("#rows");
  D.services.forEach(function (s, i) {
    var row = el("div", "row"), b = el("button", "", s.name); b.type = "button"; b.setAttribute("aria-expanded", "false");
    var more = el("div", "more"), inner = el("div"); inner.appendChild(el("p", "", s.text));
    var tags = el("ul"); s.tags.forEach(function (t) { tags.appendChild(el("li", "", t)); }); inner.appendChild(tags); more.appendChild(inner);
    row.appendChild(b); row.appendChild(more); rows.appendChild(row);
    function set(on) {
      [].forEach.call(rows.children, function (r) { var v = on && r === row; r.classList.toggle("on", v); r.firstChild.setAttribute("aria-expanded", v); });
    }
    b.addEventListener("click", function () { set(!row.classList.contains("on") || fine); });
    if (fine) {
      row.addEventListener("pointerenter", function () { set(true); follow.src = Bubble.sprite(SV[i%6][0], SV[i%6][1]); follow.classList.add("on"); });
      row.addEventListener("pointermove", function (e) { var r = $("#services").getBoundingClientRect(); follow.style.transform = "translate(" + (e.clientX - r.left + 40) + "px," + (e.clientY - r.top - 110) + "px) rotate(" + (e.clientX/12) + "deg)"; });
    }
  });
  rows.addEventListener("pointerleave", function () { follow.classList.remove("on"); });

  /* ---------- team ---------- */
  var SHAPE = ["ring","star","squiggle","bolt"], HUE = [1,2,1,0], stage = $("#stage"), planets = [];
  $("#coreImg").src = Bubble.sprite("blob", 0);
  D.team.forEach(function (m, i) {
    var b = el("button", "planet m" + i); b.type = "button"; b.setAttribute("aria-label", "Open profile of " + m.name);
    var o = el("img", "orb"); o.alt = ""; o.src = Bubble.sprite(SHAPE[i], HUE[i]); b.appendChild(o);
    var face = el("span", "face");
    if (m.photo) { var im = el("img"); im.src = m.photo; im.alt = ""; face.appendChild(im); } else face.textContent = "Photo";
    b.appendChild(face); b.appendChild(el("span", "tag", m.name)); stage.appendChild(b); planets.push(b);
    function on() {
      stage.dataset.on = i; $("#rName").textContent = m.name; $("#rRole").textContent = m.role; $("#rShort").textContent = m.short;
      var r = stage.querySelector(".readout"); r.classList.remove("in"); void r.offsetWidth; r.classList.add("in");
      paths.forEach(function (p, j) { p.classList.toggle("hot", j === i); });
    }
    b.addEventListener("pointerenter", on); b.addEventListener("focus", on);
    b.addEventListener("click", function (e) { on(); showMember(i, e); });
  });
  var svg = $("#links"), paths = D.team.map(function () { var p = document.createElementNS("http://www.w3.org/2000/svg", "path"); svg.appendChild(p); return p; });
  function links() {
    var s = stage.getBoundingClientRect(), core = stage.querySelector(".core").getBoundingClientRect();
    var cx = core.left + core.width/2 - s.left, cy = core.top + core.height/2 - s.top;
    planets.forEach(function (b, i) {
      var x = b.offsetLeft + b.offsetWidth/2, y = b.offsetTop + b.offsetHeight/2;
      paths[i].setAttribute("d", "M" + cx + " " + cy + " C " + (cx + (x-cx)*.1) + " " + y + "," + (x - (x-cx)*.35) + " " + cy + "," + x + " " + y);
    });
  }

  /* ---------- about: word reveal, tapes, parallax ---------- */
  var words = [];
  [].forEach.call(document.querySelectorAll(".words"), function (n) {
    var list = n.textContent.split(" "); n.textContent = "";
    list.forEach(function (w) { var s = el("span", "", w); n.appendChild(s); n.appendChild(document.createTextNode(" ")); words.push(s); });
  });
  var tapes = document.querySelectorAll(".tape div"), ticking = false;
  function onScroll() {
    ticking = false;
    words.forEach(function (w) { w.classList.toggle("lit", reduce || w.getBoundingClientRect().top < innerHeight*.78); });
    if (reduce) return;
    var a = $("#about").getBoundingClientRect();
    tapes.forEach(function (t) { var d = +t.dataset.speed; t.style.transform = "translateX(" + ((d < 0 ? 0 : -500) + d*(innerHeight - a.top)*.25) + "px)"; });
    $("#toys").style.transform = "translateY(" + (a.top*.18) + "px)";
  }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive:true });

  /* ---------- contact ---------- */
  var mail = $("#mail"); mail.textContent = D.contact.email; mail.href = "mailto:" + D.contact.email;
  [].forEach.call(document.querySelectorAll("[data-s]"), function (a) { a.href = D.contact[a.dataset.s]; });
  $("#cta").addEventListener("click", function () {
    var done = function () { $("#status").textContent = "Email copied. Paste it into your mail app."; };
    var fail = function () { var r = document.createRange(); r.selectNodeContents(mail); var s = getSelection(); s.removeAllRanges(); s.addRange(r); $("#status").textContent = "The address is selected. Copy it from here."; };
    if (navigator.clipboard) navigator.clipboard.writeText(D.contact.email).then(done, fail); else fail();
  });
  if (fine && !reduce) document.querySelectorAll(".magnet").forEach(function (m) {
    m.addEventListener("pointermove", function (e) { var r = m.getBoundingClientRect(); m.style.translate = (e.clientX - r.left - r.width/2)*.25 + "px " + (e.clientY - r.top - r.height/2)*.4 + "px"; });
    m.addEventListener("pointerleave", function () { m.style.translate = ""; });
  });

  /* ---------- cursor ---------- */
  if (fine && !reduce) {
    var cur = $("#cursor"), cx = 0, cy = 0; root.classList.add("cur");
    (function follower() {
      cx += (mouse.x - cx)*.22; cy += (mouse.y - cy)*.22;
      cur.style.transform = "translate(" + cx + "px," + cy + "px)";
      requestAnimationFrame(follower);
    })();
    addEventListener("pointerover", function (e) { cur.classList.toggle("big", !!e.target.closest("a,button")); });
  }

  new IntersectionObserver(function (es) {
    footOn = es[0].isIntersecting;
    if (footOn) { if (!footWord.letters) footWord.layout(); run(); }
  }).observe($("#footGL"));
  document.addEventListener("visibilitychange", function () { if (!document.hidden) run(); });
  var lastW = innerWidth;
  addEventListener("resize", function () {
    links(); onScroll();
    if (innerWidth === lastW && !open) return; lastW = innerWidth;
    if (open) { introWord.layout(); makeSand(introWord.letters); }
    if (footWord.letters) footWord.layout();
  });
  links(); onScroll(); addEventListener("load", links);
  if (document.fonts) document.fonts.ready.then(links);
})();
