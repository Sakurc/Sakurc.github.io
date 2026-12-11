// Native WebGL2 liquid glass — replaces the 59KB-gzip React/Preact engine
// chunk (Neon plan, 2026-12-12). Same job, ~4KB gzip: each pill gets a
// canvas behind its label that refracts a procedural reconstruction of
// the ground + sakura wash behind it (SDF rim displacement, chromatic
// fringe, specular edge). The CSS backdrop-filter glass in index.html
// paints first; this module loads on idle / first pointer intent and
// swaps in the true refraction with no layout change. The theme switch
// keeps its DOM button; a canvas draws the glass track + knob and
// springs between states. No framework, no Tailwind, no snapshot.

const VERT = `#version 300 es
layout(location=0) in vec2 p; out vec2 v;
void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`

// Procedural backdrop: Cashmere Sand ground + sakura/vermilion fields +
// actions wash, matching the CSS gradients in index.html closely enough
// that the refraction bends the same colours the CSS glass blurred.
const FRAG = `#version 300 es
precision highp float;
in vec2 v; out vec4 o;
uniform vec2 uSize;      // element px
uniform vec2 uPos;       // element top-left in viewport px
uniform vec2 uView;      // viewport px
uniform float uDark;     // 0 day, 1 night
uniform float uHover;    // 0..1
uniform float uKnob;     // switch only: -1 pills, 0..1 knob travel
uniform float uStretch;  // switch knob velocity stretch

float sdRound(vec2 p, vec2 b, float r){
  vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}
vec3 ground(vec2 uv){ // uv in viewport 0..1, y down
  vec3 day=mix(vec3(.984,.969,.933),vec3(.922,.871,.769),
               clamp((uv.x+uv.y)*.5,0.,1.));
  vec3 night=mix(vec3(.149,.125,.102),vec3(.059,.051,.039),
                 clamp((uv.x+uv.y)*.5,0.,1.));
  vec3 c=mix(day,night,uDark);
  float sak=exp(-pow(distance(uv*vec2(1.6,1.),vec2(.19,.88)),2.)*3.2);
  c+=mix(vec3(.10,.02,.04),vec3(.06,.01,.02),uDark)*sak;
  float ver=exp(-pow(distance(uv*vec2(1.6,1.),vec2(1.47,.06)),2.)*4.5);
  c+=vec3(.05,.005,0.)*ver*(1.-uDark*.5);
  float silk=exp(-pow((uv.x-uv.y-.05)*3.4,2.));
  c+=vec3(.045,.04,.03)*silk*(1.-uDark*.75);
  return c;
}
void main(){
  vec2 px=v*uSize;
  vec2 c=px-uSize*.5;
  float r=uSize.y*.5;
  float d=sdRound(c,uSize*.5,r);
  float aa=fwidth(d)+.5;
  float body=smoothstep(aa,-aa,d);
  if(body<=0.){ o=vec4(0.); return; }
  // Rim normal from SDF gradient; refraction grows toward the edge.
  vec2 e=vec2(1.,0.);
  vec2 grad=vec2(sdRound(c+e.xy,uSize*.5,r)-sdRound(c-e.xy,uSize*.5,r),
                 sdRound(c+e.yx,uSize*.5,r)-sdRound(c-e.yx,uSize*.5,r));
  vec2 n=normalize(grad+1e-5);
  float rim=smoothstep(-r*.95,-1.,d);          // 0 centre -> 1 edge
  float bend=pow(rim,2.2)*14.;                  // px of displacement
  vec2 base=(uPos+px)/uView;
  vec2 off=n*bend/uView;
  vec3 col;
  col.r=ground(base+off*1.06).r;
  col.g=ground(base+off).g;
  col.b=ground(base+off*.94).b;
  // Frosted body: lift toward white (day) / warm ink tint (night).
  vec3 frost=mix(vec3(1.),vec3(.216,.114,.098),uDark);
  col=mix(col,frost,mix(.40,.72,uDark)+uHover*.08);
  // Specular rim: bright top edge, faint bottom bounce, chromatic sides.
  float top=smoothstep(.55,.98,-n.y)*rim;
  float bot=smoothstep(.6,.98,n.y)*rim;
  col+=vec3(.20)*top*(1.-uDark*.45);
  col+=vec3(.05)*bot;
  col.r+=.05*smoothstep(.5,1.,-n.x)*rim;
  col.b+=.05*smoothstep(.5,1.,n.x)*rim;
  // Hairline border.
  float line=smoothstep(1.6,.4,abs(d+.6));
  col=mix(col,mix(vec3(.62,.57,.50),vec3(.45,.40,.34),uDark),line*(uKnob>=0.?.22:.55));
  float alpha=body*mix(.94,.96,uDark);

  if(uKnob>=0.){
    // Switch: vermilion/grey track under a glass knob.
    vec3 track=mix(vec3(.78,.78,.80),vec3(.78,.23,.17),uKnob);
    track=mix(track,vec3(.16,.14,.12),uDark*(1.-uKnob)*.55);
    col=mix(col,track,.88);
    float kx=mix(21.,uSize.x-21.,uKnob);
    vec2 kp=vec2(px.x-kx,(px.y-uSize.y*.5)/max(uStretch,.6));
    float kd=sdRound(kp,vec2(19.,12.),12.);
    float knob=smoothstep(aa,-aa,kd);
    vec3 kc=mix(vec3(1.),vec3(.96,.93,.89),uDark);
    kc-= .10*smoothstep(0.,12.,kp.y);            // soft lower shade
    kc+= .06*smoothstep(2.,-10.,kp.y);           // top light
    float krim=smoothstep(-9.,-1.,kd);
    kc.r+=.04*smoothstep(.4,1.,-normalize(kp+1e-4).x)*krim;
    kc.b+=.04*smoothstep(.4,1.,normalize(kp+1e-4).x)*krim;
    col=mix(col,kc,knob);
    alpha=max(alpha,knob);
  }
  o=vec4(col,alpha);
}`

type Glass = {
  el: HTMLElement
  canvas: HTMLCanvasElement
  gl: WebGL2RenderingContext
  u: Record<string, WebGLUniformLocation | null>
  hover: number
  hoverTarget: number
  knob: number
  knobTarget: number
  knobVel: number
  isSwitch: boolean
}

const glasses: Glass[] = []
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let raf = 0

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!
  gl.shaderSource(s, src)
  gl.compileShader(s)
  return s
}

function mount(el: HTMLElement, isSwitch: boolean): Glass | null {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none;z-index:-1'
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!gl) return null // CSS glass stays; nothing breaks.
  const prog = gl.createProgram()!
  gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT))
  gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
  gl.useProgram(prog)
  const buf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buf)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const u: Glass['u'] = {}
  for (const name of ['uSize', 'uPos', 'uView', 'uDark', 'uHover', 'uKnob', 'uStretch'])
    u[name] = gl.getUniformLocation(prog, name)
  el.prepend(canvas)
  const g: Glass = {
    el, canvas, gl, u,
    hover: 0, hoverTarget: 0,
    knob: isSwitch && document.documentElement.dataset.theme === 'dark' ? 1 : 0,
    knobTarget: 0, knobVel: 0, isSwitch,
  }
  g.knobTarget = g.knob
  if (!isSwitch) {
    el.addEventListener('pointerenter', () => { g.hoverTarget = 1; kick() })
    el.addEventListener('pointerleave', () => { g.hoverTarget = 0; kick() })
    el.addEventListener('focus', () => { g.hoverTarget = 1; kick() })
    el.addEventListener('blur', () => { g.hoverTarget = 0; kick() })
  }
  glasses.push(g)
  return g
}

function draw(g: Glass) {
  const rect = g.el.getBoundingClientRect()
  const dpr = Math.min(devicePixelRatio || 1, 2)
  const w = Math.max(1, Math.round(rect.width * dpr))
  const h = Math.max(1, Math.round(rect.height * dpr))
  if (g.canvas.width !== w || g.canvas.height !== h) {
    g.canvas.width = w
    g.canvas.height = h
  }
  const { gl, u } = g
  gl.viewport(0, 0, w, h)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.uniform2f(u.uSize, rect.width, rect.height)
  gl.uniform2f(u.uPos, rect.left, rect.top)
  gl.uniform2f(u.uView, innerWidth, innerHeight)
  gl.uniform1f(u.uDark, document.documentElement.dataset.theme === 'dark' ? 1 : 0)
  gl.uniform1f(u.uHover, g.hover)
  gl.uniform1f(u.uKnob, g.isSwitch ? g.knob : -1)
  gl.uniform1f(u.uStretch, g.isSwitch ? 1 + Math.min(Math.abs(g.knobVel) * 0.9, 0.26) : 1)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
}

function frame() {
  raf = 0
  let busy = false
  for (const g of glasses) {
    // Hover ease + knob spring (stiff, lightly damped — weight, not bounce).
    g.hover += (g.hoverTarget - g.hover) * (reduced ? 1 : 0.18)
    if (Math.abs(g.hoverTarget - g.hover) > 0.004) busy = true
    if (g.isSwitch) {
      const force = (g.knobTarget - g.knob) * 0.22
      g.knobVel = (g.knobVel + force) * (reduced ? 0 : 0.72)
      g.knob += reduced ? g.knobTarget - g.knob : g.knobVel
      if (Math.abs(g.knobTarget - g.knob) > 0.002 || Math.abs(g.knobVel) > 0.002) busy = true
      else { g.knob = g.knobTarget; g.knobVel = 0 }
    }
    draw(g)
  }
  if (busy) kick()
}
function kick() {
  if (!raf) raf = requestAnimationFrame(frame)
}

// Pills: swap CSS glass for refraction once the first frame is drawn.
for (const a of document.querySelectorAll<HTMLAnchorElement>('#glass-actions a')) {
  const g = mount(a, false)
  if (g) {
    draw(g)
    a.dataset.glassReady = ''
  }
}

// Switch: canvas track+knob over the fallback button, same click path.
const switchBtn = document.querySelector<HTMLButtonElement>('.switch-fallback')
if (switchBtn) {
  const g = mount(switchBtn, true)
  if (g) {
    g.canvas.style.zIndex = '0'
    draw(g)
    g.canvas.dataset.glassPainted = ''
    switchBtn.setAttribute(
      'aria-checked',
      String(document.documentElement.dataset.theme === 'dark'),
    )
  }
}

// Theme flips (toggle, system, storage) re-aim the knob + repaint tints.
new MutationObserver(() => {
  const dark = document.documentElement.dataset.theme === 'dark'
  for (const g of glasses) if (g.isSwitch) g.knobTarget = dark ? 1 : 0
  kick()
}).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

// The ground is fixed; refraction must follow scroll/resize.
addEventListener('scroll', kick, { passive: true })
addEventListener('resize', kick)
// bfcache: pause the loop on pagehide (never listen to unload, which
// would forfeit the back/forward cache), resume on pageshow.
addEventListener('pagehide', () => { if (raf) cancelAnimationFrame(raf); raf = 0 })
addEventListener('pageshow', kick)
kick()
