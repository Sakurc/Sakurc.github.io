var e=[],t=matchMedia(`(prefers-reduced-motion: reduce)`).matches,n=0;function r(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}function i(t,n){let i=document.createElement(`canvas`);i.setAttribute(`aria-hidden`,`true`),i.style.cssText=`position:absolute;inset:0;width:100%;height:100%;border-radius:inherit;pointer-events:none;z-index:-1`;let a=i.getContext(`webgl2`,{alpha:!0,antialias:!0});if(!a)return null;let o=a.createProgram();if(a.attachShader(o,r(a,a.VERTEX_SHADER,`#version 300 es
layout(location=0) in vec2 p; out vec2 v;
void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`)),a.attachShader(o,r(a,a.FRAGMENT_SHADER,`#version 300 es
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
}`)),a.linkProgram(o),!a.getProgramParameter(o,a.LINK_STATUS))return null;a.useProgram(o);let c=a.createBuffer();a.bindBuffer(a.ARRAY_BUFFER,c),a.bufferData(a.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),a.STATIC_DRAW),a.enableVertexAttribArray(0),a.vertexAttribPointer(0,2,a.FLOAT,!1,0,0);let l={};for(let e of[`uSize`,`uPos`,`uView`,`uDark`,`uHover`,`uKnob`,`uStretch`])l[e]=a.getUniformLocation(o,e);t.prepend(i);let u={el:t,canvas:i,gl:a,u:l,hover:0,hoverTarget:0,knob:n&&document.documentElement.dataset.theme===`dark`?1:0,knobTarget:0,knobVel:0,isSwitch:n};return u.knobTarget=u.knob,n||(t.addEventListener(`pointerenter`,()=>{u.hoverTarget=1,s()}),t.addEventListener(`pointerleave`,()=>{u.hoverTarget=0,s()}),t.addEventListener(`focus`,()=>{u.hoverTarget=1,s()}),t.addEventListener(`blur`,()=>{u.hoverTarget=0,s()})),e.push(u),u}function a(e){let t=e.el.getBoundingClientRect(),n=Math.min(devicePixelRatio||1,2),r=Math.max(1,Math.round(t.width*n)),i=Math.max(1,Math.round(t.height*n));(e.canvas.width!==r||e.canvas.height!==i)&&(e.canvas.width=r,e.canvas.height=i);let{gl:a,u:o}=e;a.viewport(0,0,r,i),a.clearColor(0,0,0,0),a.clear(a.COLOR_BUFFER_BIT),a.uniform2f(o.uSize,t.width,t.height),a.uniform2f(o.uPos,t.left,t.top),a.uniform2f(o.uView,innerWidth,innerHeight),a.uniform1f(o.uDark,+(document.documentElement.dataset.theme===`dark`)),a.uniform1f(o.uHover,e.hover),a.uniform1f(o.uKnob,e.isSwitch?e.knob:-1),a.uniform1f(o.uStretch,e.isSwitch?1+Math.min(Math.abs(e.knobVel)*.9,.26):1),a.drawArrays(a.TRIANGLES,0,3)}function o(){n=0;let r=!1;for(let n of e){if(n.hover+=(n.hoverTarget-n.hover)*(t?1:.18),Math.abs(n.hoverTarget-n.hover)>.004&&(r=!0),n.isSwitch){let e=(n.knobTarget-n.knob)*.22;n.knobVel=(n.knobVel+e)*(t?0:.72),n.knob+=t?n.knobTarget-n.knob:n.knobVel,Math.abs(n.knobTarget-n.knob)>.002||Math.abs(n.knobVel)>.002?r=!0:(n.knob=n.knobTarget,n.knobVel=0)}a(n)}r&&s()}function s(){n||=requestAnimationFrame(o)}for(let e of document.querySelectorAll(`#glass-actions a`)){let t=i(e,!1);t&&(a(t),e.dataset.glassReady=``)}var c=document.querySelector(`.switch-fallback`);if(c){let e=i(c,!0);e&&(e.canvas.style.zIndex=`0`,a(e),e.canvas.dataset.glassPainted=``,c.setAttribute(`aria-checked`,String(document.documentElement.dataset.theme===`dark`)))}new MutationObserver(()=>{let t=document.documentElement.dataset.theme===`dark`;for(let n of e)n.isSwitch&&(n.knobTarget=+!!t);s()}).observe(document.documentElement,{attributes:!0,attributeFilter:[`data-theme`]}),addEventListener(`scroll`,s,{passive:!0}),addEventListener(`resize`,s),addEventListener(`pagehide`,()=>{n&&cancelAnimationFrame(n),n=0}),addEventListener(`pageshow`,s),s();