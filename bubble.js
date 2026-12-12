/* Inflatable renderer: shapes are stroke skeletons, puffed into glossy tubes in a fragment shader.
   A shape = { segs:[[ax,ay,bx,by],...], r:radius, c:0 violet | 1 lime | 2 white } in CSS pixels. */
(function () {
  var MS = 48, ML = 10;
  var VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  var FS = [
    "#ifdef GL_FRAGMENT_PRECISION_HIGH","precision highp float;","#else","precision mediump float;","#endif",
    "uniform vec4 S[48],M[10],B[10];uniform vec2 res,mouse;uniform float dpr,t,push,n,glow;",
    "vec3 col(float c){return c<.5?vec3(.49,.224,.922):c<1.5?vec3(.776,1.,.2):vec3(.96,.94,1.);}",
    "void main(){",
    " vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y)/dpr;",
    " vec2 dm=p-mouse;float md=length(dm);float f=exp(-md*md/9000.)*push;",
    " p-=dm/(md+1.)*f*(22.+7.*sin(md*.11-t*7.));",
    " p+=f*5.*vec2(sin(p.y*.07+t*5.),cos(p.x*.07+t*4.));",
    " float best=-1.;vec3 nor=vec3(0.,0.,1.);float bc=0.,bt=0.,halo=0.;vec3 hc=vec3(0.);",
    " for(int i=0;i<10;i++){",
    "  if(float(i)>=n)break;vec4 m=M[i],b=B[i];",
    "  if(abs(p.x-b.x)>b.z||abs(p.y-b.y)>b.w)continue;",
    "  float d=1e5;vec2 g=vec2(0.);",
    "  for(int k=0;k<48;k++){",
    "   if(float(k)>=m.y)break;if(float(k)<m.x)continue;",
    "   vec4 s=S[k];vec2 pa=p-s.xy,ba=s.zw-s.xy;",
    "   vec2 q=pa-ba*clamp(dot(pa,ba)/max(dot(ba,ba),.001),0.,1.);float e=length(q);vec2 eg=q/max(e,.001);",
    "   float K=m.z*.34;float h=clamp(.5+.5*(d-e)/K,0.,1.);",
    "   d=mix(d,e,h)-K*h*(1.-h);g=mix(g,eg,h);",
    "  }",
    "  float r=m.z*(1.+.05*sin(p.x*.03+float(i)*2.1)+.04*sin(p.y*.035-float(i)+t*.8));",
    "  float o=exp(-max(d-r,0.)/(r*.45))*.22*glow;if(o>halo){halo=o;hc=col(m.w);}",
    "  if(d<r){float u=clamp(d/r,0.,1.);float z=sqrt(1.-pow(u,4.));float H=z*r;",
    "   if(H>best){best=H;bc=m.w;bt=u;vec2 gg=g/max(length(g),.001);nor=normalize(vec3(gg*u*u*u,z*.62+.001));}}",
    " }",
    " if(best<0.){gl_FragColor=vec4(hc*halo,halo);return;}",
    " vec3 base=col(bc),N=nor;",
    " vec3 L=normalize(vec3(-.55,-.7,.6));",
    " float dif=max(dot(N,L),0.);",
    " vec3 R=reflect(vec3(0.,0.,-1.),N);",
    " float spec=pow(max(dot(R,L),0.),38.);",
    " float soft=smoothstep(.12,.0,abs(R.y+.58))*smoothstep(.75,.1,abs(R.x+.25));",
    " vec3 c=base*(.34+.82*dif);",
    " vec3 other=bc<.5?col(1.):col(0.);",
    " c=mix(c,other,pow(1.-N.z,2.2)*smoothstep(-.2,.9,N.x+N.y)*.85);",
    " c+=spec*.95+soft*.55;",
    " float a=smoothstep(1.,.955,bt);",
    " gl_FragColor=vec4(c*a,a);",
    "}"].join("\n");

  function Bubble(canvas, opts) {
    this.cv = canvas; this.ok = false;
    var gl = canvas.getContext("webgl", opts || {});
    if (gl) {
      var pr = gl.createProgram();
      [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]].forEach(function (d) {
        var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
        gl.attachShader(pr, s);
      });
      gl.linkProgram(pr);
      if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
        gl.useProgram(pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
        var a = gl.getAttribLocation(pr, "a"); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        this.u = {}; ["S[0]","M[0]","B[0]","res","mouse","dpr","t","push","n","glow"].forEach(function (k) { this.u[k] = gl.getUniformLocation(pr, k); }, this);
        this.gl = gl; this.ok = true;
      }
    }
    if (!this.ok && !gl) this.ctx = canvas.getContext("2d");
    this.S = new Float32Array(MS*4); this.M = new Float32Array(ML*4); this.B = new Float32Array(ML*4);
  }
  Bubble.prototype.size = function (w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr;
    this.cv.width = Math.max(1, Math.round(w*dpr)); this.cv.height = Math.max(1, Math.round(h*dpr));
  };
  Bubble.prototype.draw = function (shapes, mouse, push, t) {
    if (!this.ok) return this.flat(shapes);
    var gl = this.gl, k = 0, i = 0;
    shapes.slice(0, ML).forEach(function (sh) {
      var start = k, x0 = 1e5, y0 = 1e5, x1 = -1e5, y1 = -1e5;
      sh.segs.forEach(function (s) {
        if (k >= MS) return; this.S.set(s, k*4); k++;
        x0 = Math.min(x0, s[0], s[2]); x1 = Math.max(x1, s[0], s[2]);
        y0 = Math.min(y0, s[1], s[3]); y1 = Math.max(y1, s[1], s[3]);
      }, this);
      var pad = sh.r*2.4;
      this.M.set([start, k, Math.max(sh.r, .01), sh.c], i*4);
      this.B.set([(x0+x1)/2, (y0+y1)/2, (x1-x0)/2+pad, (y1-y0)/2+pad], i*4); i++;
    }, this);
    gl.viewport(0, 0, this.cv.width, this.cv.height);
    gl.uniform4fv(this.u["S[0]"], this.S); gl.uniform4fv(this.u["M[0]"], this.M); gl.uniform4fv(this.u["B[0]"], this.B);
    gl.uniform2f(this.u.res, this.cv.width, this.cv.height); gl.uniform2f(this.u.mouse, mouse.x, mouse.y);
    gl.uniform1f(this.u.dpr, this.dpr); gl.uniform1f(this.u.t, t); gl.uniform1f(this.u.push, push); gl.uniform1f(this.u.n, i);
    gl.uniform1f(this.u.glow, this.glow === 0 ? 0 : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  Bubble.prototype.flat = function (shapes) {   // fallback without WebGL
    var c = this.ctx; if (!c) return;
    c.setTransform(this.dpr,0,0,this.dpr,0,0); c.clearRect(0,0,this.w,this.h); c.lineCap = "round";
    shapes.forEach(function (sh) {
      c.strokeStyle = ["#7D39EB","#C6FF33","#FFFFFF"][sh.c]; c.lineWidth = sh.r*2; c.beginPath();
      sh.segs.forEach(function (s) { c.moveTo(s[0], s[1]); c.lineTo(s[2], s[3]); }); c.stroke();
    });
  };

  /* ---- lettering ---- */
  function arc(cx, cy, rx, ry, a0, a1, n) {
    var p = []; for (var i = 0; i <= n; i++) { var a = (a0 + (a1-a0)*i/n) * Math.PI/180; p.push([cx + rx*Math.cos(a), cy + ry*Math.sin(a)]); } return p;
  }
  var E = [[[0,0],[0,1]], [[0,0],[.56,0]], [[0,.5],[.46,.5]], [[0,1],[.56,1]]];
  var GLYPH = {
    G: { w:.82, s:[arc(.43,.5,.43,.5,-42,-360,9), [[.86,.5],[.52,.52]]] },
    H: { w:.64, s:[[[0,0],[0,1]], [[.64,0],[.64,1]], [[0,.5],[.64,.5]]] },
    E: { w:.56, s:E },
    F: { w:.56, s:[[[0,0],[0,1]], [[0,0],[.56,0]], [[0,.5],[.46,.5]]] },
    I: { w:0,   s:[[[0,0],[0,1]]] },
    N: { w:.68, s:[[[0,1],[0,0]], [[0,0],[.68,1]], [[.68,1],[.68,0]]] }
  };
  /* Returns letters in pixel space, centred in (w,h). */
  function word(w, h, stack, maxH) {
    var R = .145, gap = .42, lines = stack ? ["GHEE","FINI"] : ["GHEE FINI"];
    function width(str) { return str.split("").reduce(function (a, ch) { return a + (ch === " " ? .3 : GLYPH[ch].w + gap); }, -gap); }
    var widest = Math.max.apply(null, lines.map(width)) + R*2;
    var lh = 1.55, H = Math.min(w*.9/widest, (h*maxH)/(lines.length*lh - .25));
    var out = [], idx = 0, top = h/2 - H*((lines.length-1)*lh + 1)/2;
    lines.forEach(function (str, li) {
      var x = w/2 - width(str)*H/2;
      str.split("").forEach(function (ch) {
        if (ch === " ") { x += .3*H; return; }
        var g = GLYPH[ch], y = top + li*lh*H, segs = [];
        g.s.forEach(function (pl) {
          for (var i = 1; i < pl.length; i++) segs.push([(pl[i-1][0]-g.w/2)*H, (pl[i-1][1]-.5)*H, (pl[i][0]-g.w/2)*H, (pl[i][1]-.5)*H]);
        });
        out.push({ segs:segs, r:R*H, c:[0,1,0,0,1,0,1,1][idx], x:x + g.w*H/2, y:y + H/2, H:H, i:idx });
        idx++; x += (g.w + gap)*H;
      });
    });
    return out;
  }
  function place(l, x, y, s, rot) {
    var c = Math.cos(rot)*s, n = Math.sin(rot)*s;
    return { r:l.r*s, c:l.c, segs:l.segs.map(function (g) {
      return [x + g[0]*c - g[1]*n, y + g[0]*n + g[1]*c, x + g[2]*c - g[3]*n, y + g[2]*n + g[3]*c];
    }) };
  }

  /* ---- static inflatable objects, rendered once to images ---- */
  function chain(p) { var s = []; for (var i = 1; i < p.length; i++) s.push([p[i-1][0],p[i-1][1],p[i][0],p[i][1]]); return s; }
  var OBJ = {
    ring:    { r:34, s:chain(arc(200,200,115,115,0,360,18)) },
    star:    { r:38, s:[0,60,120,180,240,300].map(function (a) { var q = a*Math.PI/180; return [200,200,200+125*Math.cos(q),200+125*Math.sin(q)]; }) },
    squiggle:{ r:34, s:chain([[75,260],[105,130],[165,120],[195,230],[250,285],[300,250],[325,140]]) },
    blob:    { r:105,s:[[165,185,235,215],[235,215,210,160]] },
    arch:    { r:40, s:chain([[100,310]].concat(arc(200,190,100,100,180,360,10), [[300,310]])) },
    pill:    { r:58, s:[[130,270,270,130]] },
    bolt:    { r:30, s:chain([[240,60],[135,210],[255,200],[160,340]]) }
  };
  var shared, cache = {};
  function sprite(name, c) {
    var key = name + c;
    if (cache[key]) return cache[key];
    if (!shared) { shared = new Bubble(document.createElement("canvas"), { preserveDrawingBuffer:true }); shared.size(400, 400, 1); shared.glow = 0; }
    shared.draw([{ segs:OBJ[name].s, r:OBJ[name].r, c:c }], { x:-999, y:-999 }, 0, 0);
    return (cache[key] = shared.cv.toDataURL());
  }

  window.Bubble = Bubble; window.Bubble.word = word; window.Bubble.place = place; window.Bubble.sprite = sprite;
})();
