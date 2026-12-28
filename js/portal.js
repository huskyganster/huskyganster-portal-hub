// v3.0.0  The heart portal: a pixel shader built on the 7x6 heart from the channel avatar.
(() => {
  const HG = globalThis.HG = globalThis.HG || {};
  HG.HEART = [".XX.XX.", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."];
  HG.speed = 1;      // S switch: 0.45 when slowed
  HG.reverb = false; // R switch
  HG.DEFAULTS = { music: 70, sfx: 70, vfx: "full", aurora: true };
  HG.settings = { ...HG.DEFAULTS };
  try {
    const old = JSON.parse(localStorage.getItem("hg-settings")) ?? {}, pct = v => Number.isFinite(v) && v >= 0 && v <= 100;
    if (pct(old.music)) HG.settings.music = old.music; if (pct(old.sfx)) HG.settings.sfx = old.sfx;
    if (["full", "less", "off"].includes(old.vfx)) HG.settings.vfx = old.vfx; if (typeof old.aurora === "boolean") HG.settings.aurora = old.aurora;
  } catch {}
  HG.level = 0;      // loudness of the running loop, 0..1
  HG.calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const FRAG = `precision highp float;
uniform vec2 res; uniform float t, rip, lvl, echo; uniform vec2 ptr;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
bool heart(vec2 p){
  float c=abs(floor(p.x+3.5)-3.), r=floor(3.-p.y);
  if(r<0.||r>5.) return false;
  if(r<1.) return c>.5&&c<2.5;
  if(r<3.) return c<3.5;
  if(r<4.) return c<2.5;
  if(r<5.) return c<1.5;
  return c<.5;
}
bool ring(vec2 p){ const float o=.5;
  return heart(p+vec2(o,0))||heart(p-vec2(o,0))||heart(p+vec2(0,o))||heart(p-vec2(0,o))
       ||heart(p+vec2(o,o))||heart(p-vec2(o,o))||heart(p+vec2(o,-o))||heart(p-vec2(o,-o)); }
float swirl(vec2 q, float tt){
  vec2 d=q-vec2(0.,.35)-ptr*.5; float r=length(d), a=atan(d.y,d.x);
  float s=sin(a*3.+r*2.4-tt*1.7)*.5+.5;
  s=mix(s, noise(vec2(cos(a),sin(a))*(1.6+r)+vec2(r*1.5-tt*.9,tt*.25)), .55);
  s+=.35*exp(-r*1.1)+.35*lvl;
  s+=exp(-pow((r-rip*7.)*1.6,2.))*exp(-rip*1.4)*1.1;
  return s;
}
void main(){
  vec2 p=(gl_FragCoord.xy/res-.5)*10.; p.y+=.1;
  vec2 q=(floor(p*8.)+.5)/8.;
  vec3 mid=vec3(.071,.039,.141), dark=vec3(.165,.078,.318), pur=vec3(.36,.17,.60),
       wine=vec3(.56,.10,.25), rose=vec3(.90,.66,.60), pale=vec3(1.,.88,.83);
  if(heart(q)){
    float s=swirl(q,t);
    if(echo>.5) s=max(s, swirl(q*1.12,t-.7)*.88);
    s+=(hash(floor(p*8.))-.5)*.10;
    float k=floor(s*7.)/7.;
    vec3 c=mix(mid,dark,smoothstep(.0,.28,k));
    c=mix(c,pur,smoothstep(.28,.5,k)); c=mix(c,wine,smoothstep(.5,.72,k)); c=mix(c,rose,smoothstep(.8,1.05,k));
    float sp=hash(floor(p*8.)+floor(t*2.5)); if(sp>.992) c=pale;
    gl_FragColor=vec4(c,1.); return;
  }
  if(ring(q)){
    vec2 b=floor(q*2.), f=fract(q*2.);
    float h=hash(b);
    vec3 c=mix(vec3(.62,.36,.36),vec3(.86,.60,.54),h*.7+.1);
    c+=(hash(floor(p*8.)+3.)-.5)*.09;
    if(f.y>.75||f.x<.25) c+=.13;
    if(f.y<.25||f.x>.75) c-=.17;
    c+=lvl*.12+.25*exp(-rip*3.);
    gl_FragColor=vec4(c,1.); return;
  }
  vec2 e=p-vec2(0.,.2); float r=length(e*vec2(.92,1.));
  float g=smoothstep(4.95,2.2,r)*(.42+.06*sin(t)+.35*lvl+.4*exp(-rip*2.));
  vec3 c=mix(vec3(.50,.08,.24),vec3(.30,.14,.55),smoothstep(-3.,3.,e.y+e.x*.4));
  gl_FragColor=vec4(c*g,g);
}`;

  const cv = document.getElementById("portal");
  const gl = cv.getContext("webgl", { premultipliedAlpha: true, antialias: false });
  const api = HG.portal = { ripple() { ripAt = clock; draw(); }, visible: true };
  let clock = 0, time = 0, ripAt = -99, last = 0, u, px = 0, py = 0, tx = 0, ty = 0;

  function init() {
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(pr); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, "a");
    gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    u = Object.fromEntries(["res", "t", "rip", "lvl", "echo", "ptr"].map(n => [n, gl.getUniformLocation(pr, n)]));
  }
  function size() {
    const n = Math.min(1040, Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, 2)));
    if (n && cv.width !== n) { cv.width = cv.height = n; gl.viewport(0, 0, n, n); }
  }
  function draw() {
    if (!u) return;
    size();
    gl.uniform2f(u.res, cv.width, cv.height);
    gl.uniform1f(u.t, time + 8); gl.uniform1f(u.rip, Math.min(clock - ripAt, 50));
    gl.uniform1f(u.lvl, HG.level); gl.uniform1f(u.echo, HG.reverb ? 1 : 0);
    gl.uniform2f(u.ptr, px, py);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    const dt = Math.min((now - last) / 1000, .05); last = now;
    if (api.visible && !document.hidden) {
      clock += dt; time += dt * HG.speed;
      px += (tx - px) * .06; py += (ty - py) * .06;
      cv.style.transform = `perspective(900px) rotateY(${px * 9}deg) rotateX(${py * 9}deg)`;
      draw();
    }
    requestAnimationFrame(loop);
  }
  if (gl) {
    try {
      init();
      cv.addEventListener("webglcontextlost", e => { e.preventDefault(); u = null; });
      cv.addEventListener("webglcontextrestored", () => { init(); draw(); });
      new ResizeObserver(draw).observe(cv);
      new IntersectionObserver(e => { api.visible = e.at(-1).isIntersecting; }).observe(cv);
      if (HG.calm) draw(); else {
        addEventListener("pointermove", e => {
          tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2;
        }, { passive: true });
        requestAnimationFrame(loop);
      }
    } catch (err) { console.warn("Portal shader unavailable:", err); fallback(); }
  } else fallback();

  // No WebGL: draw the same heart as plain blocks.
  function fallback() {
    const flat = document.createElement("canvas"); flat.id = "portal"; flat.width = flat.height = 200;
    cv.replaceWith(flat);
    const c = flat.getContext("2d");
    if (c) for (const [o, col] of [[10, "#c98f84"], [0, "#5c1f6b"]]) HG.HEART.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === "X") { c.fillStyle = col; c.fillRect(30 + x * 20 - o, 40 + y * 20 - o, 20 + o * 2, 20 + o * 2); }
    }));
  }
})();
