// The light behind every page. One canvas draws three things: an orange aurora hung from fine strands that swing when you
// brush them; words, pictures and ads that the glass has to bend; and the glass itself, which bends whatever is behind it
// and splits white into its colours at the edge. Raw WebGL2, no library. Every position is in CSS pixels of the window;
// the canvas is a little taller than the window (pad), so it can travel with the page and never show an empty strip.

const FULL = `#version 300 es
layout(location=0) in vec2 q; void main(){ gl_Position=vec4(q*2.-1.,0.,1.); }`;

const AURORA = `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec2 res; uniform float px,u,t; uniform vec4 ca[2],cb[2],gw[8]; uniform int ng; uniform vec3 nt; uniform sampler2D nz,fd; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rr(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
// one sheet of light, hung from strands. x runs along the page, y is height above the hem, both in design pixels
float night=0.;
vec3 sheet(vec2 p, float sd, float k, float H, float sway){
  float a=p.x*k+t*.10*sway+sd*2.1, b=p.x*k*2.37-t*.073*sway+sd*4.7;
  float s=p.x+.62*sin(a)/k+.30*sin(b)/(k*2.37), ds=1.+.62*cos(a)+.30*cos(b);            // where the curtain folds, strands crowd together
  float hem=52.*sin(s*.0043+t*.12*sway+sd)+24.*sin(s*.0109-t*.16*sway+sd*3.)+9.*sin(s*.027+t*.21*sway)+34.*(ds-1.);
  float y=p.y-hem, lean=y*.045*sin(s*.0021+sd), q=s+lean, dr=t*.004*sway+sd*.37;
  float f=texture(nz,vec2(q/620.,y/5200.+dr)).r, m=texture(nz,vec2(q/1450.+.31,y/4200.-dr)).g, c=texture(nz,vec2(q/3300.+.57,y/6000.+dr*.6)).b;
  float L=H*(.42+1.15*c*c)*(.75+.5*m), up=max(y,0.);
  float e=smoothstep(-6.,18.+26.*m,y)*exp(-pow(up/L,1.22));                              // a crisp hem, then a long soft rise
  float ray=.26+.44*m+.66*f*f, fold=pow(max(ds,.04),.9), under=mix(.12*exp(min(y,0.)/60.),.20*exp(min(y,0.)/46.),night)*(1.-smoothstep(-6.,30.,y));
  float hot=e*smoothstep(.78,.985,f)*exp(-up/(L*.5))*smoothstep(.35,1.5,ds)+night*.55*exp(-pow((y-13.)/9.,2.))*smoothstep(.45,.95,f)*smoothstep(.7,1.7,ds);
  return vec3((e*ray+under)*fold, hot, y);
}
vec3 spec(float x){ return clamp(vec3(1.5-abs(4.*x-.55)*1.25+max(0.,x-.86)*3., 1.5-abs(4.*x-1.75)*1.05, 1.5-abs(4.*x-3.05)*1.1),0.,1.); }
// how far the strands are pushed here, read from the grid of springs in a smooth curve: straight steps would show as corners
vec4 pushed(vec2 k){ vec2 s=vec2(textureSize(fd,0)), p=k*s-.5, i=floor(p), f=p-i, g=1.-f, w0=g*g*g/6., w3=f*f*f/6., w1=2./3.-f*f*(1.-f*.5), a=w0+w1, b=1.-a; vec2 A=(i-.5+w1/a)/s, B=(i+1.5+w3/b)/s;
  return a.y*(a.x*texture(fd,A)+b.x*texture(fd,vec2(B.x,A.y)))+b.y*(a.x*texture(fd,vec2(A.x,B.y))+b.x*texture(fd,B)); }
void main(){
  vec2 c=vec2(gl_FragCoord.x/px, res.y-gl_FragCoord.y/px); vec4 F=pushed(c/res); vec2 d=c/u-F.xy;
  if(nt.z>0.) night=clamp(.5-rr(c-vec2(res.x*.5,nt.x+4000.),vec2(res.x*.5,4000.),nt.y)*px,0.,1.);
  float den=0., hot=0.; vec3 pr=vec3(0.);
  for(int i=0;i<2;i++){ vec4 A=ca[i],B=cb[i]; if(A.x<.002) continue;                      // A: amount, hem, height, open. B: middle, half width, softness, seed
    vec2 p=vec2(d.x-B.x/u, A.y/u-d.y); if(p.y<-260.||p.y>A.z*7.) continue;
    float win=1.-smoothstep(B.y,B.y+B.z,abs(p.x)); if(win<.003) continue; win*=A.x*mix(1.,smoothstep(0.,1.,abs(p.x)/B.y),A.w)*(1.-smoothstep(A.z*4.5,A.z*7.,p.y)); p.x+=B.w*777.;
    vec3 s1=sheet(p+vec2(0.,-26.),1.7+B.w,.0049,A.z,1.), s2=sheet(p*vec2(.86,1.)+vec2(210.,18.),4.1+B.w,.0038,A.z*1.5,.8), s3=sheet(p*vec2(1.2,1.)+vec2(-330.,54.),8.3+B.w,.0061,A.z*.75,1.2);
    float low=mix(smoothstep(-40.,30.,s1.z),1.,night);                                     // on white, the curtains behind end where the front one does
    den+=win*(s1.x*.86+(s2.x*.52+s3.x*.44)*low); hot+=win*(s1.y+s3.y*.6*low);
    float id=texture(nz,vec2((p.x+40.*sin(p.x*.004+t*.05))/2300.,.13)).a; pr+=spec(fract(s1.z*.0021+id*3.))*s1.y*smoothstep(.62,.8,id)*win; }
  for(int i=0;i<ng;i++){ vec2 q=(c/u-F.xy*.6-gw[i].xy/u)/gw[i].z; float g=exp(-dot(q,q)*1.6); if(g<.004) continue;
    float a=d.x*.0055+t*.05+float(i)*1.9, s=d.x+.55*sin(a)/.0055, f=texture(nz,vec2(s/900.,d.y/5200.+t*.003+float(i)*.21)).g, b=texture(nz,vec2(s/2600.,d.y/5200.-t*.002+float(i)*.4)).b;
    den+=gw[i].w*g*(.45+.5*f+.55*b*(1.+.55*cos(a))*.8); }
  den+=F.z*.30*den; hot+=F.z*den*.9*texture(nz,vec2(d.x/520.,.3)).r;
  den=1.55*(1.-exp(-den*.9));
  // on white the light is a dye: thin is cream, thick is orange, and a bright strand is where it runs thin. On black it is light itself
  float br=clamp(hot*.85,0.,.92); vec3 ink=exp(-den*(1.-br*.86)*vec3(.012,.66,1.62)); ink=mix(ink,vec3(1.,.985,.955),br*.45);
  if(night>0.){ vec3 em=vec3(1.62*den,.80*pow(den,1.45),.40*pow(den,2.3))+vec3(1.,.86,.66)*hot*.95+pr*.9, bk=vec3(.090,.075,.059); ink=mix(ink,bk+(1.-bk)*(1.-exp(-em*1.25)),night); }
  o=vec4(ink+(h1(gl_FragCoord.xy+fract(t))-.5)/200.,1.); }`;

const COPY = `#version 300 es
precision highp float; uniform sampler2D a; uniform vec2 res; out vec4 o; void main(){ o=texture(a,gl_FragCoord.xy/res); }`;

// words the browser set, or a picture, laid down flat so the glass can bend them. Can be cut to a rounded shape
const QUAD_V = `#version 300 es
layout(location=0) in vec2 q; uniform vec4 b; uniform vec2 res; out vec2 uv,c; void main(){ uv=q; c=b.xy+q*b.zw; gl_Position=vec4(c.x/res.x*2.-1.,1.-c.y/res.y*2.,0.,1.); }`;
const QUAD_F = `#version 300 es
precision highp float; in vec2 uv,c; uniform sampler2D a; uniform float al,k; uniform vec4 cl; uniform vec3 ex; out vec4 o;
float rr(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){ float m=al; if(cl.z>0.) m*=clamp(.5-rr(c-cl.xy,cl.zw,ex.x)*k,0.,1.); 
  if(ex.y>0.){ o=vec4(1.)*m*smoothstep(0.,ex.y,-rr(c-cl.xy,cl.zw,ex.x)); return; }                                                      // a white body that thickens inwards
  o=texture(a,uv)*m; }`;

// an ad card on the wall. Every corner of it lies on a ball around the viewer: A is its place on that wall unrolled, and its size, both in pixels; B is
// its picture. x runs to the right, y down
const CARD_V = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 A; layout(location=2) in float B; uniform vec2 res,ctr; uniform float R; out vec2 uv; out float Y; flat out vec2 fS; flat out float fB;
void main(){ uv=q; fS=A.zw; fB=B; vec2 g=A.xy+(q-.5)*A.zw; Y=g.y; float r=length(g); vec3 P=R*vec3(r>1e-3?g/r*sin(r/R):vec2(0.),cos(r/R)); vec2 s=R*P.xy+ctr*P.z; gl_Position=vec4(s.x/(res.x*.5),-s.y/(res.y*.5),0.,P.z); }`;
const CARD_F = `#version 300 es
precision highp float; precision highp sampler2DArray; in vec2 uv; in float Y; flat in vec2 fS; flat in float fB; uniform sampler2DArray tx; uniform vec4 bar,tile,edge; uniform vec2 face; uniform float t; out vec4 o; const vec3 INK=vec3(.0902,.0745,.0588);
float rr(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
void main(){ float sd=rr((uv-.5)*fS,fS*.5,fS.x*.07), w=fwidth(sd), a=1.-smoothstep(-w,w*.25,sd);
  vec2 dx=dFdx(uv),dy=dFdy(uv); a*=smoothstep(edge.x,edge.x+edge.z,Y)*(1.-smoothstep(edge.y-edge.w,edge.y,Y)); if(a<.002) discard;                 // the upper and the lower edge of the wall lie on its curve; there it melts into the page
  float n=floor(fB+.05), b=min((fB-n)*2.5,1.); vec3 h=textureGrad(tx,vec3(uv,n),dx*.62,dy*.62).rgb;                   // b: how far the bar of this ad is open
  vec2 P=uv*face; float px=.5*(length(dx*face)+length(dy*face)), rim=tile.x-bar.x, run=bar.z-2.*rim-tile.z;                                        // P: the same place in the card's own pixels; px: how large one pixel of the screen is there
  if(b>.002){ float B=1.-smoothstep(px*.2,px*1.2,rr(P-bar.xy-bar.zw*.5,bar.zw*.5,9.5));                                                               // the pointer is on the bar: the orange tile runs over it to the right, and its words go to the left
    if(B>0.){ float X=P.x+(tile.z+rim)*b, w=X>tile.x+tile.z+1.&&X<bar.x+bar.z-rim&&abs(P.y-bar.y-bar.w*.5)<bar.w*.3?clamp((textureGrad(tx,vec3(X/face.x,uv.y,n),dx*.62,dy*.62).g-INK.g)/(1.-INK.g),0.,1.):0.; vec2 z=vec2(tile.z+run*b,tile.w)*.5,q=P-tile.xy-z; float T=1.-smoothstep(-px*.6,px*.6,rr(q,z,7.5));
      vec3 c=mix(mix(INK,vec3(1.,.42,.18),smoothstep(.6,1.,b)),mix(vec3(1.,.604,.302),vec3(1.,.373,.133),clamp((q.x/z.x+q.y/z.y)*.25+.5,0.,1.)),T); h=mix(h,mix(c,mix(vec3(1.),INK,T),w),B); } }
  vec2 g=(P-tile.xy-vec2(run*b+tile.z*.14,tile.w*.243))/(tile.z*.72/7.); if(g.x>0.&&g.x<7.&&g.y>0.&&g.y<5.){ vec2 i=floor(g),f=g-i-.5; float s=px/(tile.z*.72/7.), a2=abs(mod(i.x,4.)-2.+abs(i.y-2.))<.5?1.:0., c=(i.x+2.5-11.*min(fract(t/1.3)*1.25,1.))/1.7; // 7 x 5 dots at the tile's right end: two arrows that stand still, and a light that passes through them
    h=mix(h,vec3(1.),(1.-smoothstep(.27-s*.5,.27+s*.5,length(f)))*mix(.22,.72+.28*exp(-c*c),a2)); }
  h=mix(h,vec3(.30,.22,.15),smoothstep(-w*1.1-.9,-w*.6,sd)*.13); o=vec4(h*a,a); }`;

// the sides of the wall run outwards from its middle, like a photo zoomed while the shutter is open: nothing near the middle, more and more
// towards the edges, and red runs a little further out than blue. Above and below the wall the page stays sharp (on: how much of a point is wall). Drawn twice, coarse and then fine, so no single steps show
const BLUR = `#version 300 es
precision highp float; uniform sampler2D a; uniform vec2 res; uniform float px; uniform vec4 m,edge; uniform vec3 l; uniform float R; out vec4 o;
float on(vec2 p){ float r=max(length(p),.01), y=p.y/r*R*atan(r/R); return smoothstep(edge.x-edge.w,edge.x,y)*(1.-smoothstep(edge.y,edge.y+edge.w,y)); }
void main(){ vec2 c=gl_FragCoord.xy/px, w=vec2(c.x,res.y-c.y), p=w-m.xy; float r=length(p), L=l.x*pow(clamp((r-m.z)/m.w,0.,1.4),1.35)*on(w-vec2(m.x,edge.z)); if(L<.5){ o=vec4(texture(a,c/res).rgb,1.); return; }
  vec2 d=vec2(p.x,-p.y)/r*L*l.y; vec3 s=vec3(0.),ws=vec3(0.); const int N=15;
  for(int i=0;i<N;i++){ float y=(float(i)+.5)/float(N)*2.-1.; vec3 w=smoothstep(1.15,.35,abs(y))*vec3(1.+l.z*y,1.,1.-l.z*y); vec2 q=abs((c+d*y*.5)/res); s+=texture(a,1.-abs(1.-q)).rgb*w; ws+=w; } o=vec4(s/ws,1.); }`;
const MIX = `#version 300 es
precision highp float; uniform sampler2D a,b; uniform vec2 res; uniform float px; uniform vec4 m,edge; uniform vec3 l; uniform float R; out vec4 o;
float on(vec2 p){ float r=max(length(p),.01), y=p.y/r*R*atan(r/R); return smoothstep(edge.x-edge.w,edge.x,y)*(1.-smoothstep(edge.y,edge.y+edge.w,y)); }
void main(){ vec2 c=gl_FragCoord.xy/px, w=vec2(c.x,res.y-c.y), p=w-m.xy; float L=l.x*pow(clamp((length(p)-m.z)/m.w,0.,1.4),1.35)*on(w-vec2(m.x,edge.z)); o=vec4(mix(texture(a,c/res).rgb,texture(b,c/res).rgb,smoothstep(1.,6.,L)),1.); }`;

// the glass. Light bends towards the thick middle near its edge, each colour by its own amount, so white comes apart
const GLASS_V = `#version 300 es
layout(location=0) in vec2 q; uniform vec4 g; uniform vec2 res; uniform float pad; void main(){ vec2 p=g.xy+(q*2.-1.)*(g.zw+pad); gl_Position=vec4(p.x/res.x*2.-1.,1.-p.y/res.y*2.,0.,1.); }`;
const GLASS_F = `#version 300 es
precision highp float; uniform sampler2D sc; uniform vec2 res; uniform float px; uniform vec4 g,k1,k2,k3,k4; out vec4 o;
float h1(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rr(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
vec3 spec(float x){ return max(vec3(1.-abs(x-.16)*3.6, 1.-abs(x-.45)*3.3, 1.-abs(x-.76)*3.4),0.)+vec3(max(0.,x-.82)*2.2,0.,0.); }       // red to violet
vec3 bow(float x){ vec3 a=vec3(1.,.24,.20),b=vec3(1.,.58,.14),c=vec3(1.,.90,.22),d=vec3(.30,.86,.42),e=vec3(.20,.82,.95),f=vec3(.26,.46,1.),h=vec3(.62,.34,.98); x=clamp(x,0.,1.)*6.;
  return x<1.?mix(a,b,x):x<2.?mix(b,c,x-1.):x<3.?mix(c,d,x-2.):x<4.?mix(d,e,x-3.):x<5.?mix(e,f,x-4.):mix(f,h,x-5.); }
vec2 nn(vec2 v){ float l=dot(v,v); return l>1e-8?v/sqrt(l):vec2(0.); }                                                                    // on the exact middle line the shape has no direction: no bend there
void main(){
  float r=k1.x, bz=k1.y, T=k1.z, K=k1.w, mag=k2.x, tint=k2.y, rim=k2.z, dark=k4.z; vec2 c=vec2(gl_FragCoord.x/px,res.y-gl_FragCoord.y/px), p=c-g.xy, L=normalize(k4.xy);
  float d=rr(p,g.zw,r), in_=clamp(.5-d*px,0.,1.), R0=min(r,min(g.z,g.w)); const float E=.75;
  vec2 n=nn(vec2(rr(p+vec2(E,0.),g.zw,r)-rr(p-vec2(E,0.),g.zw,r),rr(p+vec2(0.,E),g.zw,r)-rr(p-vec2(0.,E),g.zw,r)));
  // where the light meets the shape: it catches the rim on its own side, and leaves through the other
  vec2 co=g.zw-R0, ls=clamp(L*length(g.zw)*1.2,-co,co), hA=ls+L*R0, hB=-hA; float sg=.24*length(g.zw)+16.;
  if(in_<=0.){                                                                           // light that went through and lands on the page as a small rainbow
    vec2 hC=hB-L*k3.x*.5; float sc_=.17*length(g.zw)+14.;
    float x=(d-2.)/(k3.x+.001), w=pow(max(dot(n,-L),0.),3.)*exp(-dot(p-hC,p-hC)/(2.*sc_*sc_))*k3.y*smoothstep(0.,.2,x)*smoothstep(1.,.5,x)*k3.w; if(w<.004) discard; vec3 b=texture(sc,gl_FragCoord.xy/(res*px)).rgb, q=bow(x);
    o=vec4(mix(mix(b,mix(q,vec3(1.),.35),w),b+q*w,dark),1.); return; }
  float wA=exp(-dot(p-hA,p-hA)/(2.*sg*sg)), wB=exp(-dot(p-hB,p-hB)/(2.*sg*sg*.8));
  float s=max(-d,0.), x=clamp(s/bz,0.,1.), f=pow(1.-x,2.1); vec2 dir=n;
  vec2 off=dir*f*T, base=g.xy+p/mag; float sp=length(off)*K*2.*px; vec3 col;
  if(sp<.35) col=texture(sc,vec2((base-off).x/res.x,1.-(base-off).y/res.y)).rgb;
  else { int N=int(clamp(sp/1.1,9.,44.)); vec3 acc=vec3(0.),ws=vec3(0.); float j=(h1(gl_FragCoord.xy)-.5)*clamp(sp/float(N)-1.1,0.,1.);
    for(int i=0;i<N;i++){ float y=(float(i)+.5+j*.8)/float(N); vec3 w=spec(y); vec2 q=base-off*(1.+K*(y*2.-1.)); acc+=texture(sc,vec2(q.x/res.x,1.-q.y/res.y)).rgb*w; ws+=w; } col=acc/ws; }
  float a1=pow(max(dot(n,L),0.),1.5)*wA, a2=pow(max(dot(n,-L),0.),1.8)*wB, lit=(a1+a2*.9)*rim, wd=k3.z*(.45+.75*clamp(a1+a2,0.,1.)), y=(s-1.4)/wd;
  col*=1.-(1.-dark)*.075*exp(-s/(bz*.22))*(1.-.7*lit);                                                                                    // glass is a little darker where it curves away
  col=mix(col,mix(vec3(1.),col,dark*.86),tint+(.10+.35*a1)*exp(-s/9.)*(1.-dark*.5)); col*=mix(vec3(1.),vec3(.30,.16,.09),k4.w*smoothstep(0.,bz*.9,s));                                                      // the body: a breath of white
  vec3 b=bow(y); float ra=smoothstep(0.,.2,y)*(1.-smoothstep(.62,1.,y))*lit; col=mix(mix(col,mix(b,vec3(1.),.14),ra*.72),col+b*ra*.85,dark);
  float ln=smoothstep(0.,.9,s)*(1.-smoothstep(1.3,2.8,s)); col=mix(col,vec3(1.),ln*clamp(.30+1.1*lit,0.,1.)*mix(.95,.85,dark));
  col=mix(col,mix(vec3(.34,.20,.10),vec3(1.),dark),(1.-smoothstep(0.,1.15,s))*mix(.20,.26,dark)*rim);                                       // the outline
  o=vec4(mix(texture(sc,gl_FragCoord.xy/(res*px)).rgb,col,in_*k3.w),1.); }`;

const STRIDE = 5, MAXC = 360, LIGHT = [-.62, -.78]; // floats per ad, ads at once, and where the light comes from until a pointer says otherwise
const LEVELS = [[2, 1.7e6], [1.6, 1.2e6], [1.3, .9e6], [1, .6e6]];
// Two tries. The second one gets a new canvas: the first may have been dropped by the graphics card while the page was still loading, when nobody
// was listening yet, and that one never comes back. When neither can draw, there is no light (null) and the page shows its still version
export function createLight(o) { for (const canvas of [o.canvas, document.createElement('canvas')]) try { const S = light({ ...o, canvas }); if (S) return S; } catch (e) { console.warn('WebGL: ' + e.message); } return null; }
function light({ canvas, maxDpr = 2, ads = 0, adW = 512, adH = 640 }) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl || gl.isContextLost()) return null;
  const S = { canvas, gl, W: 1, H: 1, CH: 1, u: 1, pad: 0, dpr: 1, ss: 1, level: 0, lost: false };
  const GX = 96, GY = 60, N = GX * GY, dx = new Float32Array(N), dy = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), en = new Float32Array(N), up = new Float32Array(N * 4);
  let P, tri, quad, cardVA, cardIB, texN, texF, texA, fbA, texS, fbS, texC, aniso, aw = 0, ah = 0, sw = 0, sh_ = 0, soft1, soft2, bw = 0, bh = 0; const data = new Float32Array(MAXC * STRIDE);
  const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); return x; };
  const prog = (v, f) => {
    const p = gl.createProgram(), a = sh(gl.VERTEX_SHADER, v), b = sh(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(a) || gl.getShaderInfoLog(b) || gl.getProgramInfoLog(p));
    const u = {}, k = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < k; i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const tex = (wrap = gl.CLAMP_TO_EDGE, min = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };

  // strands: noise that is fine across and slow along, so it reads as hanging threads. Four widths in four channels; tiles both ways
  function strands() {
    const W = 1024, H = 128, out = new Uint8Array(W * H * 4); let s = 91; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, cs = x => x * x * (3 - 2 * x);
    [[2, 16], [5, 16], [28, 32], [64, 64]].forEach(([cx, cy], ch) => {
      const nx = Math.round(W / cx), ny = H / cy, g = Float32Array.from({ length: nx * ny }, r);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const X = x / W * nx, Y = y / cy, i = Math.floor(X), j = Math.floor(Y), a = cs(X - i), b = cs(Y - j), at = (m, n) => g[(n % ny) * nx + m % nx];
        out[(y * W + x) * 4 + ch] = 255 * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b);
      }
    });
    texN = tex(gl.REPEAT, gl.LINEAR_MIPMAP_LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, out); gl.generateMipmap(gl.TEXTURE_2D);
  }
  let gen = 0; // goes up when the graphics card hands the canvas back: textures from before are gone
  function init() {
    gen++; aniso = gl.getExtension('EXT_texture_filter_anisotropic'); P = { aurora: prog(FULL, AURORA), copy: prog(FULL, COPY), quad: prog(QUAD_V, QUAD_F), card: prog(CARD_V, CARD_F), blur: prog(FULL, BLUR), mix: prog(FULL, MIX), glass: prog(GLASS_V, GLASS_F) };
    const va = (arr, more) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); more?.(); return v; };
    tri = va([0, 0, 2, 0, 0, 2]); quad = va([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]);
    const m = [], MX = 12, MY = 8; for (let i = 0; i < MX; i++) for (let j = 0; j < MY; j++) { const a = i / MX, b = (i + 1) / MX, c = j / MY, d = (j + 1) / MY; m.push(a, c, b, c, a, d, a, d, b, c, b, d); } S.verts = m.length / 2; // small pieces, so it follows the curve of the wall
    cardVA = va(m, () => { cardIB = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cardIB); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); [4, 1].forEach((n, i) => { gl.enableVertexAttribArray(i + 1); gl.vertexAttribPointer(i + 1, n, gl.FLOAT, false, STRIDE * 4, i * 16); gl.vertexAttribDivisor(i + 1, 1); }); });
    strands(); texF = tex(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, GX, GY, 0, gl.RGBA, gl.FLOAT, up); texA = tex(); fbA = gl.createFramebuffer(); texS = tex(); fbS = gl.createFramebuffer(); aw = sw = bw = 0; texC = soft1 = soft2 = null;
  }
  init();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); S.lost = true; S.onlost?.(); });
  canvas.addEventListener('webglcontextrestored', () => { init(); S.lost = false; S.size(S.W, S.H, S.u, S.pad); S.onrestore?.(); });

  // -- pictures ---------------------------------------------------------------------------------------------------
  // one card's face, drawn on a flat canvas by the page, into its layer (the layers are made the first time a card arrives)
  const pen = document.createElement('canvas'), pc = pen.getContext('2d', { willReadFrequently: true });
  S.paint = (layer, draw) => {
    if (!texC) { texC = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texC); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(adW, adH))) + 1, gl.RGBA8, adW, adH, ads); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
    if (pen.width !== adW || pen.height !== adH) { pen.width = adW; pen.height = adH; pc.imageSmoothingQuality = 'high'; } draw(pc, adW, adH); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texC); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, adW, adH, 1, gl.RGBA, gl.UNSIGNED_BYTE, pen);
  };
  S.mips = () => { if (texC) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, texC); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); } };
  // a picture on its own, with smaller copies so it stays sharp when small
  S.image = img => { const t = tex(gl.CLAMP_TO_EDGE, gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };

  // a heading as the browser set it, letter by letter, as a picture with sharp pixels. dx, dy: its place from the element's own box
  S.text = (el, old, ink) => {
    const box = el.getBoundingClientRect(), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), rg = document.createRange(), ns = []; let right = box.right; // without the page's own fonts the words can be wider than their box
    for (let n; (n = walk.nextNode());) if (!n.parentElement.closest('.vh')) { ns.push(n); rg.selectNodeContents(n); right = Math.max(right, rg.getBoundingClientRect().right); }
    const k = S.dpr * S.ss, px = 8, py = Math.ceil(parseFloat(getComputedStyle(el).fontSize) * .3), x0 = Math.floor((box.left - px) * S.dpr) / S.dpr, y0 = Math.floor((box.top - py) * S.dpr) / S.dpr, w = Math.ceil(right - box.left + px * 2), h = Math.ceil(box.height + py * 2);
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d'); g.scale(k, k); let end = 0, base = 0;
    for (const n of ns) { const pe = n.parentElement, cs = getComputedStyle(pe); g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.fillStyle = pe.closest('[data-ink]')?.dataset.ink || ink; const asc = g.measureText('H').fontBoundingBoxAscent;
      for (let i = 0; i < n.data.length; i++) { if (/\s/.test(n.data[i])) continue; rg.setStart(n, i); rg.setEnd(n, i + 1); const r = rg.getBoundingClientRect(); if (r.width) { g.fillText(n.data[i], r.left - x0, r.top + asc - y0); end = r.left + g.measureText(n.data[i]).actualBoundingBoxRight - box.left; base = r.top + asc - box.top; } } }
    const t = old?.gen === gen ? old.tex : tex(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    return { tex: t, gen, dx: x0 - box.left, dy: y0 - box.top, w: c.width / k, h: c.height / k, end, base }; // end, base: where the last letter stops, and the line it stands on
  };

  // -- size -------------------------------------------------------------------------------------------------------
  const target = (t, f, w, h) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); };
  S.size = (W, H, u, pad = 0) => {
    const [cap, budget] = LEVELS[S.level]; S.W = W; S.H = H; S.u = u; S.pad = pad; S.CH = H + 2 * pad; S.dpr = Math.min(devicePixelRatio || 1, maxDpr, cap); S.ss = S.dpr < 1.4 && !S.level ? 1.5 : 1;
    const w = Math.round(W * S.dpr), h = Math.round(S.CH * S.dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } canvas.style.width = W + 'px'; canvas.style.height = S.CH + 'px';
    const k = Math.min(1.25, S.dpr, Math.sqrt(budget / (W * S.CH))), a = Math.max(2, Math.round(W * k)), b = Math.max(2, Math.round(S.CH * k)); if (a !== aw || b !== ah) target(texA, fbA, aw = a, ah = b);
    const c = Math.round(w * S.ss), d = Math.round(h * S.ss); if (c !== sw || d !== sh_) target(texS, fbS, sw = c, sh_ = d);
  };

  // -- the strands as springs: a finger drags them along, they swing back ------------------------------------------
  S.push = (x, y, mx, my, r = 150) => {
    const sp = Math.min(90, Math.hypot(mx, my)); if (sp < .1) return; y += S.pad; const cw = S.W / GX, ch = S.CH / GY, R = r * S.u;
    const i0 = Math.max(0, Math.floor((x - R * 2) / cw)), i1 = Math.min(GX - 1, Math.ceil((x + R * 2) / cw)), j0 = Math.max(0, Math.floor((y - R * 2.6) / ch)), j1 = Math.min(GY - 1, Math.ceil((y + R * 2.6) / ch));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = ((i + .5) * cw - x) / R, Y = ((j + .5) * ch - y) / (R * 1.35), g = Math.exp(-(X * X + Y * Y)), k = j * GX + i; vx[k] += mx / S.u * g * 5.2; vy[k] += my / S.u * g * 2.6; en[k] = Math.min(1.6, en[k] + sp * g * .011); }
    S.awake = 1;
  };
  // a click or a tap: the strands part around that point and light up, then swing back
  S.touch = (x, y, r = 210, a = 1) => {
    y += S.pad; const cw = S.W / GX, ch = S.CH / GY, R = r * S.u;
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const X = ((i + .5) * cw - x) / R, Y = ((j + .5) * ch - y) / (R * 1.5), g = Math.exp(-(X * X + Y * Y)); if (g < .004) continue; const k = j * GX + i; vx[k] += X * g * 620 * a; vy[k] += Y * g * 200 * a; en[k] = Math.min(1.6, en[k] + g * .95 * a); }
    S.awake = 1;
  };
  S.wind = m => { if (Math.abs(m) < .4) return; for (let k = 0; k < N; k++) { const i = k % GX; vx[k] += m * .5 * Math.sin(i * .17 + (k / GX | 0) * .05); } S.awake = 1; };
  const soft = (x, m) => x / Math.sqrt(1 + x * x / (m * m)); // the further out, the harder it gets: never past m, and no sudden stop
  S.step = dt => {
    if (!S.awake) return; dt = Math.min(dt, .034); const K = 11, C = 2.1, T = 26, fade = Math.exp(-dt * 1.5); let e = 0;
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
      const k = j * GX + i, a = j ? k - GX : k, b = j < GY - 1 ? k + GX : k, l = i ? k - 1 : k, r = i < GX - 1 ? k + 1 : k;
      vx[k] += (-K * dx[k] - C * vx[k] + T * (dx[a] + dx[b] - 2 * dx[k]) + T * .7 * (dx[l] + dx[r] - 2 * dx[k])) * dt; vy[k] += (-K * 1.6 * dy[k] - C * 1.3 * vy[k] + T * (dy[a] + dy[b] + dy[l] + dy[r] - 4 * dy[k])) * dt;
    }
    for (let k = 0; k < N; k++) { dx[k] = Math.max(-460, Math.min(460, dx[k] + vx[k] * dt)); dy[k] = Math.max(-290, Math.min(290, dy[k] + vy[k] * dt)); en[k] *= fade; const o = k * 4; up[o] = soft(dx[k], 190); up[o + 1] = soft(dy[k], 120); up[o + 2] = en[k]; e = Math.max(e, Math.abs(dx[k]), Math.abs(vx[k]) * .3, en[k] * 20); }
    if (e < .15) S.awake = 0;
  };

  // -- one frame --------------------------------------------------------------------------------------------------
  const bind = (n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); }, cA = new Float32Array(8), cB = new Float32Array(8), G = new Float32Array(32);
  // curtains {a, x, y, h, open, hw, soft, seed}; glows [x, y, r, a]; night {y, r}; quads {tex, x, y, w, h, a, clip:[x, y, w, h, r]}; fog {x, y, w, h, r, f, a};
  // cards {R, x, y, list: [5 numbers each: A and B as in the shader], face: how many pixels of its own a card has, bar and tile: [x, y, w, h] in those, edge: [upper, lower, how soft each is], measured on the wall unrolled}; blur {x, y, from, over, long, R, edge: [upper, lower, the wall's middle, how soft]}: from this far out, over this distance up to that long
  // glass {x, y, w, h, r, bezel, T, K, mag, tint, rim, caus, causA, bow, a, light, dark, shade}. Shapes are placed by their middle
  S.draw = v => {
    if (S.lost) return; const o = S.pad, W = S.W, CH = S.CH; gl.disable(gl.BLEND); gl.bindVertexArray(tri); bind(1, texF); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GX, GY, gl.RGBA, gl.FLOAT, up);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbA); gl.viewport(0, 0, aw, ah); let { p, u } = P.aurora; gl.useProgram(p); bind(0, texN); gl.uniform1i(u.nz, 0); gl.uniform1i(u.fd, 1);
    gl.uniform2f(u.res, W, CH); gl.uniform1f(u.px, aw / W); gl.uniform1f(u.u, S.u); gl.uniform1f(u.t, v.t); cA.fill(0);
    (v.curtains || []).slice(0, 2).forEach((c, i) => { cA.set([c.a, c.y + o, c.h, c.open || 0], i * 4); cB.set([c.x, c.hw, c.soft || 200, c.seed || 0], i * 4); }); gl.uniform4fv(u.ca, cA); gl.uniform4fv(u.cb, cB);
    const g = (v.glows || []).slice(0, 8); g.forEach((x, i) => G.set([x[0], x[1] + o, x[2], x[3]], i * 4)); gl.uniform4fv(u.gw, G); gl.uniform1i(u.ng, g.length); gl.uniform3f(u.nt, v.night ? v.night.y + o : 0, v.night ? v.night.r : 0, v.night ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);

    const glass = (v.glass || []).filter(x => x.a !== 0 && x.w > 1), far = v.blur, two = glass.length > 0 || !!far, vw = two ? sw : canvas.width, vh = two ? sh_ : canvas.height;
    gl.bindFramebuffer(gl.FRAMEBUFFER, two ? fbS : null); gl.viewport(0, 0, vw, vh); ({ p, u } = P.copy); gl.useProgram(p); bind(0, texA); gl.uniform1i(u.a, 0); gl.uniform2f(u.res, vw, vh); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const flat = (x, fog) => { gl.uniform4f(u.b, x.x, x.y + o, x.w, x.h); gl.uniform1f(u.al, x.a ?? 1); const c = x.clip; gl.uniform4f(u.cl, c ? c[0] : 0, c ? c[1] + o : 0, c ? c[2] / 2 : 0, c ? c[3] / 2 : 0); gl.uniform3f(u.ex, c ? Math.min(c[4], c[2] / 2, c[3] / 2) : 0, fog || 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 6); };
    if (v.quads?.length || v.fog) {
      ({ p, u } = P.quad); gl.useProgram(p); gl.bindVertexArray(quad); gl.uniform2f(u.res, W, CH); gl.uniform1i(u.a, 0); gl.uniform1f(u.k, vw / W); for (const x of v.quads || []) if (x.tex && x.a !== 0) { bind(0, x.tex); flat(x); }
      if (v.fog) { const f = v.fog; flat({ x: f.x - f.w / 2, y: f.y - f.h / 2, w: f.w, h: f.h, a: f.a, clip: [f.x, f.y, f.w, f.h, f.r] }, f.f); }
    }
    const B = v.cards, cards = B ? B.list.slice(0, MAXC) : [];
    if (cards.length && texC) {
      cards.forEach((c, i) => data.set(c, i * STRIDE)); gl.bindBuffer(gl.ARRAY_BUFFER, cardIB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, cards.length * STRIDE);
      ({ p, u } = P.card); gl.useProgram(p); gl.bindVertexArray(cardVA); gl.uniform2f(u.res, W, CH); gl.uniform2f(u.ctr, B.x - W / 2, B.y - S.H / 2); gl.uniform1f(u.R, B.R); gl.uniform1f(u.t, v.t); gl.uniform2f(u.face, ...B.face); gl.uniform4f(u.bar, ...B.bar); gl.uniform4f(u.tile, ...B.tile); gl.uniform4f(u.edge, ...B.edge);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, texC); gl.uniform1i(u.tx, 0); gl.drawArraysInstanced(gl.TRIANGLES, 0, S.verts, cards.length);
    }
    if (!two) return;
    gl.disable(gl.BLEND); gl.bindVertexArray(tri);
    if (far) { // the blur is worked out at one pixel per CSS pixel, or fewer in a very large window: it has nothing finer to show
      const k = Math.min(1, Math.sqrt(1.6e6 / (W * CH))), a = Math.round(W * k), b = Math.round(CH * k); if (a !== bw || b !== bh || !soft1) { soft1 ||= [tex(), gl.createFramebuffer()]; soft2 ||= [tex(), gl.createFramebuffer()]; bw = a; bh = b; target(...soft1, a, b); target(...soft2, a, b); }
      const set = l => { gl.uniform1i(u.a, 0); gl.uniform2f(u.res, W, CH); gl.uniform4f(u.m, far.x, far.y + o, far.from, far.over); gl.uniform3f(u.l, far.long, ...l); gl.uniform4f(u.edge, far.edge[0], far.edge[1], far.edge[2] + o, far.edge[3]); gl.uniform1f(u.R, far.R); }; ({ p, u } = P.blur); gl.useProgram(p); gl.viewport(0, 0, a, b); gl.uniform1f(u.px, a / W);
      set([1, .55]); gl.bindFramebuffer(gl.FRAMEBUFFER, soft1[1]); bind(0, texS); gl.drawArrays(gl.TRIANGLES, 0, 3); set([.1, 0]); gl.bindFramebuffer(gl.FRAMEBUFFER, soft2[1]); bind(0, soft1[0]); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); ({ p, u } = P.mix); gl.useProgram(p); gl.uniform1f(u.px, canvas.width / W); gl.uniform1i(u.b, 1); set([1, 0]); bind(1, soft2[0]); bind(0, texS); gl.drawArrays(gl.TRIANGLES, 0, 3); if (!glass.length) return;
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fbS); gl.blitFramebuffer(0, 0, canvas.width, canvas.height, 0, 0, sw, sh_, gl.COLOR_BUFFER_BIT, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, null); // glass that floats over the wall bends the wall as it is seen
    } else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height); ({ p, u } = P.copy); gl.useProgram(p); bind(0, texS); gl.uniform1i(u.a, 0); gl.uniform2f(u.res, canvas.width, canvas.height); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    bind(0, texS); ({ p, u } = P.glass); gl.useProgram(p); gl.bindVertexArray(quad); gl.uniform1i(u.sc, 0); gl.uniform2f(u.res, W, CH); gl.uniform1f(u.px, canvas.width / W);
    for (const q of glass) {
      const l = q.light || LIGHT; gl.uniform4f(u.g, q.x, q.y + o, q.w / 2, q.h / 2); gl.uniform4f(u.k1, Math.min(q.r, q.h / 2, q.w / 2), q.bezel, q.T, q.K ?? .34); gl.uniform4f(u.k2, q.mag || 1, q.tint ?? .1, q.rim ?? 1, 0); gl.uniform4f(u.k3, q.caus || 0, q.causA || 0, q.bow || 10, q.a ?? 1);
      gl.uniform4f(u.k4, l[0], l[1], q.dark || 0, q.shade || 0); gl.uniform1f(u.pad, q.causA ? q.caus + 6 : 1); gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  };

  // -- slower computers: after a run of slow frames, draw fewer pixels. First ten frames go by undrawn: if they come no
  //    faster, the screen itself is held back (a phone saving power shows 30 a second) and fewer pixels would only blur the page
  let slow = 0, seen = 0, avg = 0, limit = .0245, rest = null; // tune: 0 go on, 1 leave this frame undrawn, 2 the size changed
  S.tune = (dt, moving) => {
    if (rest) {
      if (moving) { rest = null; seen = 45; return 0; }
      rest.push(dt); if (rest.length < 11) return 1;
      const free = rest.slice(1).sort((a, b) => a - b)[3]; rest = null; seen = slow = 0;
      if (free > avg * .8) { limit = avg * 1.3; return 0; }
      S.level++; S.size(S.W, S.H, S.u, S.pad); return 2;
    }
    seen++; avg += (dt - avg) * .04; slow += ((dt > limit) - slow) * .04;
    if (seen < 90 || slow < .5 || avg < limit || moving || S.level > LEVELS.length - 2) return 0;
    rest = []; return 1;
  };
  return S;
}
export const LIGHTDIR = LIGHT;
