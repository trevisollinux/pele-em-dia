// Fundo da tela: água clara sobre cimento queimado, com pedaços da fruta escolhida boiando.
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches
// Luz do sol atravessando água rasa. A superfície é uma soma de ondas; onde ela funciona como lente,
// os raios se juntam no fundo. O brilho em cada ponto é o inverso do quanto a onda espalha a luz ali.
function sunlight(tela,noite){
 const g=tela.getContext('webgl',{alpha:true,antialias:false,preserveDrawingBuffer:true,powerPreference:'low-power'});if(!g)return null
 const frag=`precision highp float;uniform vec2 r;uniform float t,k,noite;
 vec3 onda(vec2 p,vec2 d,float f,float a,float v,float e){float s=dot(p,d)*f+t*v+e;float c=-sin(s)*a*f*f;return vec3(d.x*d.x,d.y*d.y,d.x*d.y)*c;}
 vec2 inc(vec2 p,vec2 d,float f,float a,float v,float e){return d*cos(dot(p,d)*f+t*v+e)*a*f;}
 float foco(vec2 p,float fundo){vec2 q=p;
  q+=.16*vec2(sin(p.y*2.3+t*.21)+.5*sin(p.y*4.9-t*.17+1.),cos(p.x*2.6-t*.19)+.5*cos(p.x*5.3+t*.23+2.));
  vec3 h=vec3(0.);
  h+=onda(q,vec2(.94,.34),7.1,.0125,.62,0.);h+=onda(q,vec2(-.38,.92),8.3,.0105,.55,1.7);h+=onda(q,vec2(.62,-.78),10.7,.0066,.71,3.1);
  h+=onda(q,vec2(.17,.98),12.9,.0046,.83,4.4);h+=onda(q,vec2(-.86,.51),14.3,.0037,.78,.9);h+=onda(q,vec2(.75,.66),17.9,.0021,.96,2.2);h+=onda(q,vec2(-.55,-.83),21.7,.0013,1.1,5.);
  float j=(1.-fundo*h.x)*(1.-fundo*h.y)-fundo*fundo*h.z*h.z;return 1./(abs(j)+.085);}
 void main(){vec2 p=gl_FragCoord.xy/r.x*1.75;
  float a=foco(p,.92),b=foco(p+vec2(.012,.008),.8);
  float claro=smoothstep(1.2,9.,a)*.8+smoothstep(1.1,5.,b)*.45,sombra=1.-smoothstep(.3,1.7,a);
  float ar=.72+.28*sin(p.x*1.7+p.y*2.1+t*.1);claro*=ar;
  vec3 agua=mix(vec3(.50,.56,.51),vec3(.42,.32,.20),noite),luz=mix(vec3(1.,1.,.985),vec3(1.,.93,.78),noite);
  float s=.05+sombra*.17+(1.-ar)*.1;float l=clamp(claro,0.,1.)*mix(.95,.8,noite);
  gl_FragColor=vec4(luz*l+agua*s*(1.-l),l+s*(1.-l));}`
 const P=g.createProgram();for(const [t,s] of [[g.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'],[g.FRAGMENT_SHADER,frag]]){const k=g.createShader(t);g.shaderSource(k,s);g.compileShader(k);if(!g.getShaderParameter(k,g.COMPILE_STATUS)){return null}g.attachShader(P,k)}
 g.linkProgram(P);g.useProgram(P);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0)
 const U=n=>g.getUniformLocation(P,n),[ur,ut,un]=[U('r'),U('t'),U('noite')]
 // Se o aparelho não acompanhar, a luz é desenhada em resolução menor. Ela é difusa, e quase não se nota.
 let q=Math.min(devicePixelRatio||1,1.25,Math.sqrt(9e5/(tela.clientWidth*tela.clientHeight||9e5))),lento=0,ultimo=0
 const mede=ms=>{const d=ms-ultimo;ultimo=ms;if(d<400)lento=lento*.92+d*.08;if(lento>48&&q>.45){q*=.75;lento=30}}
 const quadro=t=>{const w=Math.round(tela.clientWidth*q),h=Math.round(tela.clientHeight*q);if(tela.width!==w||tela.height!==h){tela.width=w;tela.height=h}g.viewport(0,0,w,h);g.uniform2f(ur,w,h);g.uniform1f(ut,t);g.uniform1f(un,noite()?1:0);g.drawArrays(g.TRIANGLES,0,3)}
 return {quadro,mede}
}

const light=sunlight($('#water canvas'),()=>document.body.classList.contains('night'))
// Para poupar bateria, a água se acalma e para depois de 20 segundos sem toque, com a tela escondida
// ou com uma janela aberta. O próximo toque a faz andar de novo.
let clock=4,speed=1,last=0,frame=0,touched=performance.now()
function ripple(ms){
 frame=0
 const rest=ms-touched>2e4||document.hidden||modal.open
 if(ms-last>32){
  const gap=Math.min(ms-last,100)/1000;last=ms
  speed=rest?Math.max(0,speed-gap/2):Math.min(1,speed+gap)
  clock+=gap*speed;light.mede(ms);light.quadro(clock)
 }
 if(!document.hidden&&(speed||!rest))frame=requestAnimationFrame(ripple)
 document.body.classList.toggle('still',!frame)
}
function wake(){touched=performance.now();if(light&&!calm&&!frame&&!document.hidden){last=touched-33;frame=requestAnimationFrame(ripple)}}
for(const e of ['pointerdown','scroll','keydown'])addEventListener(e,wake,{passive:true})
document.addEventListener('visibilitychange',wake)
modal.addEventListener('close',wake)
if(light)new ResizeObserver(()=>light.quadro(clock)).observe($('#water'))
wake()
// Pinturas: [arquivo, x em %, y em px, largura, giro]. As três primeiras ficam sempre; cada cuidado feito traz mais uma.
const floats=[['ramo',74,34,150,200],['fatia1',91,92,186,0],['meia',47,4,104,160],['fatia2',59,88,64,40],['fatia3',23,78,54,-30],['fatia1',5,72,46,80],['inteira',38,70,46,14],['fatia2',74,196,52,10]]
function setFloats(n){
 const box=$('#float'),first=!box.childElementCount
 n=Math.min(floats.length,n)
 while(box.childElementCount>n)box.lastElementChild.remove()
 for(let i=box.childElementCount;i<n;i++){
  const [f,x,y,w,a]=floats[i]
  box.insertAdjacentHTML('beforeend',`<div class="float ${first?'':'drop'}" style="left:${x}%;top:${y}px;width:${w}px"><span style="animation-delay:-${i*2.3}s"><img src="${painting(f)}" width="${w}" alt="" style="rotate:${a}deg"></span></div>`)
 }
 light?.quadro(clock)
}
