/* 화면과 손가락 동작 */
"use strict";
// 자르기 틀이 사진 안에 있는지, 넘치면 얼마나 줄여야 하는지
const framed=()=>tab==="crop"||tab==="fix"&&!drawing; // 자르기 틀이 보이는 화면(종횡비, 도형). 선을 긋는 동안만 틀 없이 보여 준다
const half=()=>{const L=Math.max(src.width,src.height);return[src.width/L/2,src.height/L/2]};
function inside(b,m){const[w,h]=half();
  return[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]].every(p=>{const q=inv(m,p[0],p[1]);return Math.abs(q[0])<=w+1e-6&&Math.abs(q[1])<=h+1e-6})}
const biggest=(m,w,h)=>{const[a,b]=half();return cropBox(m,a*2,b*2,w,h)}; // w:h 비율로 사진 안에 들어가는 가장 큰 틀
function reach(f,m){if(inside(f(1),m))return f(1);let a=0,b=1;for(let i=0;i<22;i++){const t=(a+b)/2;if(inside(f(t),m))a=t;else b=t}return f(a)}
function frameBox(m){
  if(!crop||comparing==="full")return cropBox(m,...shape());
  const c=crop,x=c.x+c.w/2,y=c.y+c.h/2,f=t=>({x:x-c.w*t/2,y:y-c.h*t/2,w:c.w*t,h:c.h*t});
  if(inside(c,m))return c;
  const b=inside(f(.02),m)?reach(f,m):null;return b&&b.w>.03&&b.h>.03?b:biggest(m,c.w,c.h);
}
function partOf(f,m,o){ // 고른 자리(f)의 가운데가 원본에서 어디인지 찾아, 같은 크기로 그 자리를 잡는다
  const p=fwd(o,...inv(m,f.x+f.w/2,f.y+f.h/2));return slide({x:p[0]-f.w/2,y:p[1]-f.h/2,w:f.w,h:f.h},o)}
const quad=m=>{const[w,h]=half();return[[-w,-h],[w,-h],[w,h],[-w,h]].map(p=>fwd(m,p[0],p[1]))};
function wide(m){const q=quad(m),X=q.map(p=>p[0]),Y=q.map(p=>p[1]),x=Math.min(...X),y=Math.min(...Y),w=Math.max(...X)-x,h=Math.max(...Y)-y,g=.05*Math.max(w,h);
  return{x:x-g,y:y-g,w:w+2*g,h:h+2*g}}

function autoColor(){ // 밝기 분포와 회색에 가까운 부분의 색을 재서 막대 값을 정한다
  const D=(zoom.k>1&&frame?.V?overall(frame.m,frame.fr):cache).data,h=new Uint32Array(256),t=[0,0,0];let n=0,g=0;
  for(let i=0;i<D.length;i+=16){const r=D[i],e=D[i+1],b=D[i+2],l=r*.3+e*.59+b*.11,hi=Math.max(r,e,b),lo=Math.min(r,e,b);h[l|0]++;n++;
    if(l>60&&hi<248&&hi-lo<hi*.3){t[0]+=lin(r/255);t[1]+=lin(e/255);t[2]+=lin(b/255);g++}}
  const at=p=>{let t=0;for(let i=0;i<256;i++){t+=h[i];if(t>=n*p)return i/255}return 1},cl=(v,a,b)=>Math.round(Math.max(a,Math.min(b,v)));
  const dark=at(.02),shade=at(.15),med=Math.max(.03,at(.5)),top=at(.98),c=zeroC();
  let ev=Math.log2(lin(.47)/lin(med))*.55;
  if(ev>0)ev=Math.min(ev,Math.max(0,Math.log2(1/Math.max(.02,lin(top)))+.4)); // 밝은 곳이 날아가지 않을 만큼만
  if(ev<0)ev=Math.max(-.4,ev*.6); // 밝은 사진은 조금만 어둡게
  c.exp=cl(ev*50,-20,50);
  const lit=Math.min(1,gam(Math.min(1,lin(top)*2**ev))),low=gam(lin(shade)*2**ev);
  c.hl=cl(-(lit-.82)*220,-45,0);c.sh=cl((.24-low)*160,0,40);
  c.con=cl((.86-(top-dark))*70,4,32);c.vib=16;c.clar=8;
  if(g>n*.04){const[R,G,B]=t.map(v=>Math.log2(v/g)),w=-(R-B)/.7*.6,q=(G-(R+B)/2)/.24*.5;c.temp=cl(w*100,-40,40);c.tint=cl(q*100,-15,15)}
  return c;
}

/* ---------- 화면 ---------- */
function shrink(w,h){
  let c=src;
  while(c.width>w*2){const n=document.createElement("canvas");n.width=Math.ceil(c.width/2);n.height=Math.ceil(c.height/2);
    n.getContext("2d").drawImage(c,0,0,n.width,n.height);if(c!==src)free(c);c=n}
  const n=document.createElement("canvas");n.width=w;n.height=h;
  const x=n.getContext("2d",{willReadFrequently:true});x.imageSmoothingQuality="high";x.drawImage(c,0,0,w,h);if(c!==src)free(c);
  const data=x.getImageData(0,0,w,h).data;free(n);return{w,h,data};
}
function shape(){ // 자를 비율
  const L=Math.max(src.width,src.height),w=src.width/L,h=src.height/L;
  return ratio>0&&comparing!=="full"?[w,h,ratio,1]:[w,h,w,h];
}
let queued=false;
function paint(){if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;render()})}}
function render(){
  for(const[k]of GEO){$(k).value=A[k];$("v-"+k).textContent=(Math.round(A[k]*10)/10||0).toFixed(1)+"°"}
  dial();dateUI();
  for(const[k]of COL){$(k).value=C[k];$("v-"+k).textContent=(C[k]>0&&!GROUP.grain.includes(k)?"+":"")+Math.round(C[k])}
  for(const k in DEF){$(k).disabled=!C.grain;$(k).parentNode.querySelectorAll(".by").forEach(b=>b.disabled=!C.grain);$(k).parentNode.classList.toggle("off",!C.grain)}
  const off=(q,f)=>document.querySelectorAll(q).forEach(f), bent=KEYS.some(k=>Math.abs(A[k])>.05), did=g=>GROUP[g].some(k=>!(k in DEF)&&C[k]);
  off("#looks button",(b,i)=>b.setAttribute("aria-pressed",LOOKS[i][0]===look));
  off("#ratio button",(b,i)=>b.setAttribute("aria-pressed",RATIO[i][1]===ratio));
  off("[data-auto]",b=>b.setAttribute("aria-pressed",b.dataset.auto===mode));
  $("auto").setAttribute("aria-pressed",look==="자동");$("undo").setAttribute("aria-disabled",!past.length&&!daubs.length);$("wipe").hidden=tool!=="obj";$("wno").disabled=$("wgo").disabled=!daubs.length;$("spot").setAttribute("aria-pressed",tool==="spot");$("obj").setAttribute("aria-pressed",tool==="obj");$("unheal").disabled=!fixes.length;
  off("[data-o]",b=>{const o=b.dataset.o;b.setAttribute("aria-expanded",o===opened);b.classList.toggle("dot",o==="geo"?GEO.some(g=>Math.abs(A[g[0]])>.05):o==="date"?!!C.date:did(o))});
  const used={heal:fixes.length,look:look&&look!=="원본"&&look!=="자동",crop:ratio||turns||crop||bent,adj:Object.keys(GROUP).some(did)||!!C.date};
  off("[data-go]",b=>{const t=b.dataset.go;b.setAttribute("aria-selected",t===tab);b.classList.toggle("dot",!!used[t])});
  off("[data-sub]",b=>b.setAttribute("aria-selected",b.dataset.sub===tab));
  if(!src)return;
  // 누르고 있는 동안 보여 줄 것. color: 모양은 그대로 색만 원본, part: 고른 부분의 원본, full: 사진 전체의 원본, result: 잘린 뒤의 모습을 화면 가득
  const part=comparing==="part",result=comparing==="result",m1=matrix(comparing==="full"?zeroA():A),m=part?matrix(zeroA()):m1,cropping=framed()&&comparing!=="full"&&!result&&!plain,f1=frameBox(m1),fr=part?partOf(f1,m1,m):f1;let box=cropping?view||wide(m1):fr;
  if(part&&cropping){const s=fr.w/f1.w;box={x:fr.x+(box.x-f1.x)*s,y:fr.y+(box.y-f1.y)*s,w:box.w*s,h:box.h*s}} // 화면의 틀은 제자리에 두고 안의 사진만 바뀐다
  if(!cropping&&(!comparing||result)){const want=Math.min(2,1/Math.max(fr.w,fr.h));if(want>prevMul*1.25&&PREVIEW*prevMul<Math.max(src.width,src.height))setPrev(want)} // 작게 잘라도 흐리지 않게
  const st=$("stage"),room=st.clientHeight-8-dialH(),tall=cropping?src.height>src.width:fr.h>fr.w,fit=Math.min(st.clientWidth/box.w,room*(tall?.9:1)/box.h); // 세로 사진은 위아래가 꽉 차 보이지 않게 조금 작게
  if(fit<=0)return;
  const big=!cropping&&!plain&&!result&&zoom.k>1,k=big?fit*zoom.k:fit;let V;
  if(big){ // 화면에 보이는 부분만 그린다
    const w=Math.min(fr.w,st.clientWidth/k),h=Math.min(fr.h,room/k),at=(c,a,l,s)=>Math.max(a,Math.min(a+l-s,c-s/2));
    box={x:at(zoom.x,fr.x,fr.w,w),y:at(zoom.y,fr.y,fr.h,h),w,h};if(!comparing){zoom.x=box.x+w/2;zoom.y=box.y+h/2}
    V=[(box.x-fr.x)/fr.w,(box.y-fr.y)/fr.h,w/fr.w,h/fr.h]}
  let sb=fr,pc=zoom.k;if(cropping){sb=wide(m);pc=sb.w/box.w;V=[(box.x-sb.x)/sb.w,(box.y-sb.y)/sb.h,box.w/sb.w,box.h/sb.h]}
  if(!part)$("fit").hidden=!(big||cropping&&view);if(!comparing)$("fit").textContent=Math.round(pc*100)+"%";$("fit").setAttribute("aria-label",`${Math.round(pc*100)}% 크기로 보는 중. 눌러서 전체 보기`);
  const cw=Math.max(1,Math.round(box.w*k)),ch=Math.max(1,Math.round(box.h*k));
  $("view").style.width=cw+"px";$("view").style.height=ch+"px";
  const q=Math.min(devicePixelRatio||1,PREVIEW/Math.max(cw,ch)),W=Math.max(2,Math.round(cw*q)),H=Math.max(2,Math.round(ch*q));
  const sharp=(big||cropping&&view)&&!zooming&&k*q>Math.max(prev.w,prev.h)*1.05,Z=comparing&&!result?null:lensOf(C),key=[W,H,sharp,Z?C.film:"",...m,box.x,box.y,box.w,box.h].join();
  if(!cache||cache.key!==key){const data=new Uint8ClampedArray(W*H*4);warp(sharp?piece(m,box,k*q):prev,data,W,H,0,H,m,box,Z);cache={key,W,H,data,map:overall(m,sb).map}}
  const c=$("pic");if(c.width!==W||c.height!==H){c.width=W;c.height=H}
  const im=new ImageData(W,H);
  if(comparing&&!result)im.data.set(cache.data);else color(cache.data,im.data,W,H,0,H,cropping?{...tables(C),vig:0,flash:0}:tables(C),cache.map,V,box);
  c.getContext("2d").putImageData(im,0,0);if(C.date&&!cropping&&(!comparing||result))drawStamp(c.getContext("2d"),W,H,V);
  frame={m,box,cw,ch,fr,V,fit,k,crop:cropping?fr:null};overlay();histogram(im.data);
}
function overall(m,fr){ // 확대했을 때도 밝기 지도와 자동 보정은 사진 전체를 보고 정한다
  const key=[...m,fr.x,fr.y,fr.w,fr.h].join();
  if(whole?.key!==key){const q=600/Math.max(fr.w,fr.h),W=Math.max(2,Math.round(fr.w*q)),H=Math.max(2,Math.round(fr.h*q)),data=new Uint8ClampedArray(W*H*4);warp(prev,data,W,H,0,H,m,fr);whole={key,data,map:baseMap(data,W,H)}}
  return whole;
}
function piece(m,box,s){ // 확대한 부분만 원본에서 읽어 또렷하게
  const L=Math.max(src.width,src.height),q=[[0,0],[1,0],[1,1],[0,1]].map(p=>inv(m,box.x+box.w*p[0],box.y+box.h*p[1])),X=q.map(p=>p[0]*L+src.width/2),Y=q.map(p=>p[1]*L+src.height/2);
  const x=Math.max(0,Math.floor(Math.min(...X))-3),y=Math.max(0,Math.floor(Math.min(...Y))-3),w=Math.min(src.width,Math.ceil(Math.max(...X))+3)-x,h=Math.min(src.height,Math.ceil(Math.max(...Y))+3)-y;
  const g=Math.min(1,s*1.2/L,2400/Math.max(w,h)),W=Math.max(1,Math.round(w*g)),H=Math.max(1,Math.round(h*g)),c=document.createElement("canvas");c.width=W;c.height=H;
  const t=c.getContext("2d",{willReadFrequently:true});t.imageSmoothingQuality="high";t.drawImage(src,x,y,w,h,0,0,W,H);
  const data=t.getImageData(0,0,W,H).data;free(c);return{w:W,h:H,data,L:L*g,cx:(src.width/2-x)*W/w,cy:(src.height/2-y)*H/h};
}
function histogram(D){ // 빨강·초록·파랑이 밝기마다 얼마나 있는지
  const c=$("hist");if(c.hidden)return;const N=64,h=[0,1,2].map(()=>new Float32Array(N+2));
  for(let i=0;i<D.length;i+=20)for(let k=0;k<3;k++)h[k][(D[i+k]>>2)+1]++;
  const s=h.map(a=>Float32Array.from({length:N},(_,i)=>(a[i]+2*a[i+1]+a[i+2])/4)),top=Math.max(...s.map(a=>[...a].sort((x,y)=>y-x)[2]))||1;
  const w=c.width=600,H=c.height=104,x=c.getContext("2d");x.globalCompositeOperation="lighter";x.lineWidth=3;
  s.forEach((a,k)=>{x.beginPath();x.moveTo(0,H);a.forEach((v,i)=>x.lineTo(i/(N-1)*w,H-2-Math.min(1,v/top)*(H-8)));x.lineTo(w,H);
    x.fillStyle=["rgba(150,50,50,.7)","rgba(50,130,50,.7)","rgba(50,70,190,.7)"][k];x.fill();x.strokeStyle=["#e04848","#48c848","#5068ff"][k];x.stroke()});
}
function overlay(){
  const{m,box,cw,ch}=frame,c=$("over"),d=devicePixelRatio||1;c.width=cw*d;c.height=ch*d;
  if(comparing==="part"&&frame.crop){const x=c.getContext("2d"),f=onScreen();x.scale(d,d);x.beginPath();x.rect(-9,-9,cw+18,ch+18);x.rect(f.x,f.y,f.w,f.h);x.fillStyle="#000";x.fill("evenodd");return}
  if(comparing||plain||!frame.crop&&tab!=="fix"&&!stroke&&!daubs.length)return;
  const x=c.getContext("2d");x.scale(d,d);
  if(stroke||daubs.length){x.lineCap=x.lineJoin="round";
    const l=daubs.map(o=>({r:o.r/box.w*cw,fill:o.fill,p:o.p.map(q=>{const p=fwd(m,...q);return[(p[0]-box.x)/box.w*cw,(p[1]-box.y)/box.h*ch]})}));if(stroke)l.push({r:brush,p:stroke});
    for(const[col,e]of[["#fff",3],["#2f6fe0",0]])for(const o of l){x.beginPath();o.p.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.lineTo(o.p.at(-1)[0]+.01,o.p.at(-1)[1]);x.strokeStyle=x.fillStyle=col;x.lineWidth=o.r*2+e;x.stroke();if(o.fill)x.fill()}
    x.globalCompositeOperation="destination-in";x.fillStyle="rgba(0,0,0,.55)";x.fillRect(0,0,cw,ch);return}
  const thin=(X,Y,w,h,n)=>{for(const[col,o]of[["rgba(0,0,0,.25)",.5],["rgba(255,255,255,.6)",0]]){x.strokeStyle=col;x.lineWidth=.5;x.beginPath();
    for(let i=1;i<n;i++){const a=X+w*i/n+o,b=Y+h*i/n+o;x.moveTo(a,Y);x.lineTo(a,Y+h);x.moveTo(X,b);x.lineTo(X+w,b)}x.stroke()}};
  if(frame.crop){const f=onScreen(),q=quad(m).map(p=>[(p[0]-box.x)/box.w*cw,(p[1]-box.y)/box.h*ch]);
    x.beginPath();x.rect(-9,-9,cw+18,ch+18);q.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.fillStyle="#000";x.fill("evenodd");x.strokeStyle="#000";x.lineWidth=1.5;x.beginPath();q.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p));x.closePath();x.stroke();
    x.beginPath();x.rect(-9,-9,cw+18,ch+18);x.rect(f.x,f.y,f.w,f.h);x.fillStyle="rgba(0,0,0,.6)";x.fill("evenodd");
    if(pull||turning||zooming)thin(f.x,f.y,f.w,f.h,3);
    x.strokeStyle="#fff";x.lineWidth=1;x.strokeRect(f.x,f.y,f.w,f.h);x.lineWidth=4;x.lineCap="round";x.lineJoin="round";x.beginPath();
    const a=Math.min(20,f.w/3,f.h/3);for(const i of[0,1])for(const j of[0,1]){const X=f.x+f.w*i,Y=f.y+f.h*j,u=i?-a:a,v=j?-a:a;x.moveTo(X+u,Y);x.lineTo(X,Y);x.lineTo(X,Y+v)}
    if(ratio<=0){for(const j of[0,1]){x.moveTo(f.x+f.w/2-a/2,f.y+f.h*j);x.lineTo(f.x+f.w/2+a/2,f.y+f.h*j);x.moveTo(f.x+f.w*j,f.y+f.h/2-a/2);x.lineTo(f.x+f.w*j,f.y+f.h/2+a/2)}}
    x.stroke();return}
  if(pressing||turning||held)thin(0,0,cw,ch,6);
  if(!drawing)return;
  const line=(a,b,v)=>{for(const[col,lw]of[["#fff",7],[v?"#aa2d00":"#1b61c9",4]]){x.strokeStyle=col;x.lineWidth=lw;x.lineCap="round";x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke()}};
  const scr=(px,py)=>{const p=fwd(m,px,py);return[(p[0]-box.x)/box.w*cw,(p[1]-box.y)/box.h*ch]};
  for(const g of guides)line(scr(g.p[0],g.p[1]),scr(g.p[2],g.p[3]),g.v);
  if(drag)line(drag.a,drag.b,isV(drag));
}
const onScreen=()=>{const{box,cw,ch,crop:f}=frame;return{x:(f.x-box.x)/box.w*cw,y:(f.y-box.y)/box.h*ch,w:f.w/box.w*cw,h:f.h/box.h*ch}};
/* 각도 눈금: 사진 아래쪽을 잡고 돌리는 바퀴 */
const DEG=10,dialH=()=>$("dial").hidden?0:64;
function dial(){
  const e=$("dial");if(e.hidden)return;const c=e.firstChild,d=devicePixelRatio||1,w=e.clientWidth,h=e.clientHeight,x=c.getContext("2d");
  c.width=w*d;c.height=h*d;x.scale(d,d);const r=A.roll,R=w*.9;
  for(let i=Math.max(-45,Math.ceil(r-w/2/DEG));i<=Math.min(45,r+w/2/DEG);i++){const dx=(i-r)*DEG,y=R-Math.sqrt(R*R-dx*dx),big=i%5===0;
    x.globalAlpha=Math.max(.15,1-Math.abs(dx)/(w*.55));x.fillStyle="#fff";const H=big?12:5;x.fillRect(w/2+dx-(big?1:.75),h-10-y-H,big?2:1.5,H)}
  x.globalAlpha=1;x.fillStyle="#fff";x.fillRect(w/2-1,h-30,2,24);
  const t=(Math.round(r*100)/100||0).toFixed(2)+"°";$("v-roll").textContent=t;e.setAttribute("aria-valuenow",r.toFixed(2));e.setAttribute("aria-valuetext",t);
}
const isV=g=>Math.abs(g.b[1]-g.a[1])>Math.abs(g.b[0]-g.a[0]);
let timer,group="light"; // group: 보정 화면에서 마지막으로 펼친 묶음
function say(t,keep){clearTimeout(timer);($("gal").hidden?$("stage"):$("gal")).append($("msg"));$("msg").textContent=t;$("msg").hidden=!t;if(t&&!keep)timer=setTimeout(()=>$("msg").hidden=true,4000)}
const rest=()=>new Promise(r=>setTimeout(r,40));
let folded=false; // 보정 화면에서 막대와 묶음 이름을 숨겼는지
let enter=null; // 자르기 화면에 들어올 때의 상태. ✕를 누르면 여기로 돌아간다
function go(t){
  tab=t;$("ctl").classList.toggle("fold",folded&&t==="adj");const both=t==="fix"||t==="crop";if(!both)enter=null;else if(enter?.now!==now)enter={now,s:snap(),past:[...past]};$("sub").hidden=$("cbar").hidden=!both;$("tabs").hidden=both;
  opened="";view=null;$("stage").classList.toggle("low",t==="fix"||t==="crop");$("stage").classList.toggle("cut",t==="crop");if(t!=="fix")setDraw(false);daubs=[];
  document.querySelectorAll(".row").forEach(r=>r.hidden=r.dataset.t!==t);$("dial").hidden=t!=="fix"&&t!=="crop";$("size").hidden=t!=="heal";$("over").classList.toggle("draw",t==="heal");$("hist").hidden=t!=="look"&&t!=="adj";
  openPanel(t==="adj"?group:"");if(t==="look"){render();drawLooks()}
}
function openPanel(p){opened=p;$("panel").hidden=!p;document.querySelectorAll("[data-p]").forEach(d=>d.hidden=d.dataset.p!==p);paint()}
function drawLooks(){ // 프리셋마다 지금 사진으로 작은 미리보기
  if(!src||!cache)return;
  if(!mini){const k=112/Math.min(src.width,src.height);mini=shrink(Math.max(1,Math.round(src.width*k)),Math.max(1,Math.round(src.height*k)));mini.map=baseMap(mini.data,mini.w,mini.h)}
  document.querySelectorAll("#looks canvas").forEach((c,i)=>{c.width=mini.w;c.height=mini.h;const im=new ImageData(mini.w,mini.h),v=LOOKS[i][1];
    color(mini.data,im.data,mini.w,mini.h,0,mini.h,tables(v?{...zeroC(),...v}:autoColor()),mini.map,undefined,{x:-.5,y:-.5,w:1,h:1});c.getContext("2d").putImageData(im,0,0)});
}
function setDraw(v){if(v!==drawing){view=null;zoom={k:1,x:0,y:0}}drawing=v;$("draw").setAttribute("aria-pressed",v);$("over").classList.toggle("draw",v)}
function undo(){
  if(daubs.length){daubs.pop();paint();return}
  const s=past.pop();if(s)apply(s);
}
function apply(s){ // 작업대를 그때 상태로 맞춘다
  const n=(s.turns-turns+4)%4;if(n){let c=src;for(let i=0;i<n;i++)c=turn(c);useSource(c)}
  view=null;({A,C,ratio,look,mode,turns,guides,base,crop,F}=s);setFixes(s.fixes);paint();
}
function resetAll(){ // 보정하기 전으로. 이것도 되돌리기로 되살릴 수 있다
  if(!src||filling)return;daubs=[];if(!touched(snap()))return paint(),say("아직 보정한 것이 없습니다.");
  mark();torn=[];apply({A:zeroA(),C:zeroC(),ratio:0,look:"원본",mode:"",turns:0,guides:[],base:null,crop:null,fixes:[],F});if(tab==="look")setTimeout(drawLooks,60);
  say("보정하기 전으로 되돌렸습니다.");
}

let ready=false,picking=false,chosen=new Set(),busy=false,todo=[],opening=null,lost=0,bad=[],cut=0;
function tile(i){
  if(!i.el){i.el=document.createElement("button");i.el.className="ph";i.el.item=i;i.el.onclick=()=>{
    if(swept)return void(swept=false);if(picking){chosen.has(i)?chosen.delete(i):chosen.add(i);tile(i);status()}else if(!opening)load(i)}}
  const e=i.el;e.style.setProperty("--r",Math.min(5,Math.max(.3,i.ar||1.5)));e.setAttribute("aria-label",i.name+(i.fav?", 즐겨찾기":""));e.classList.toggle("fav",!!i.fav);
  if(picking)e.setAttribute("aria-pressed",chosen.has(i));else e.removeAttribute("aria-pressed");
  if(i.shown!==i.thumb){if(i.url)URL.revokeObjectURL(i.url);i.url=URL.createObjectURL(i.thumb);i.shown=i.thumb}
  if(!i.url){e.textContent=i.name;return}
  if(!i.img){i.img=new Image();i.img.alt="";i.img.decoding="async";e.replaceChildren(i.img,document.createElement("u"))}
  if(i.img.src!==i.url)i.img.src=i.url;
}
let favOnly=false,reel=[]; // favOnly: 즐겨찾기만 보는 중. reel: 목록에 보이던 차례(옆으로 밀어 넘길 때 쓴다)
const shown=()=>favOnly?files.filter(i=>i.fav):files;
const reelNow=()=>{const r=reel.filter(i=>files.includes(i));return r.includes(now)?r:files};
function status(){
  const L=shown();document.querySelectorAll("[data-f]").forEach(b=>b.setAttribute("aria-checked",!!b.dataset.f===favOnly));$("filtb").firstChild.textContent=favOnly?"즐겨찾기":"모든 사진";$("fav").setAttribute("aria-pressed",!!now?.fav);$("nofav").hidden=!files.length||!!L.length;
  $("gs").textContent=picking&&chosen.size?`${chosen.size}장 선택됨`:todo.length?`${L.length}장 · ${todo.length}장 준비 중`:`${L.length}장`;
  $("sel").textContent=picking?"취소":"선택";$("sel").disabled=!L.length;$("gal").classList.toggle("pickm",picking);
  $("gadd").hidden=picking||!files.length;$("gdel").hidden=!picking;$("del").disabled=$("autoall").disabled=$("saveall").disabled=!chosen.size;$("saveall").textContent=chosen.size?`${chosen.size}장 사진 앱에 저장`:"사진 앱에 저장";$("all").textContent=chosen.size&&chosen.size===L.length?"모두 해제":"모두 선택";
  $("sel").hidden=!files.length;$("grid").hidden=!L.length;$("gs").hidden=!files.length;$("hello").hidden=!ready||!!files.length;
  const first=!$("hello").hidden;$("gal").classList.toggle("first",first);document.querySelector("meta[name=theme-color]").content=first&&!$("gal").hidden?"#fcfbf7":"#000000"; // 사진이 없는 첫 화면만 크림색
}
function list(){grid.style.setProperty("--z",gz=sizes[inList()]);files.forEach(tile);reel=[...shown()];$("grid").replaceChildren(...reel.map(i=>i.el),document.createElement("i"));status()}
function setGal(v){if(v)folded=false;if(v&&$("gal").hidden)keepEdits();setPicking(false);$("gal").hidden=!v;$("ed").inert=v;if(v){list();say("")}else paint()}
function setPicking(v){picking=v;chosen.clear();files.forEach(tile);status()}
/* 고르는 중에 옆으로 끌면 지나간 사진이 모두 골라진다. 이미 고른 사진에서 시작하면 반대로 빠진다 */
let sweep=null,swept=false,press=null;const grid=$("grid"),tileAt=(x,y)=>document.elementFromPoint(x,y)?.closest?.(".ph")?.item;
function sweepTo(){const r=grid.getBoundingClientRect(),i=tileAt(Math.max(r.left+4,Math.min(r.right-4,sweep.x)),Math.max(r.top+4,Math.min(r.bottom-4,sweep.y))),n=i?shown().indexOf(i):-1;if(n>=0)sweep.to=n;
  const a=Math.min(sweep.from,sweep.to),b=Math.max(sweep.from,sweep.to);
  shown().forEach((f,k)=>{const v=k>=a&&k<=b?sweep.add:sweep.had.has(f);if(v!==chosen.has(f)){v?chosen.add(f):chosen.delete(f);tile(f)}});status()}
function sweepRun(){if(!sweep?.on)return;const r=grid.getBoundingClientRect(),e=70,up=r.top+e-sweep.y,dn=sweep.y-r.bottom+e,v=up>0?-Math.min(up,e):dn>0?Math.min(dn,e):0;if(v){const t=grid.scrollTop;grid.scrollTop+=v*.22;if(grid.scrollTop!==t)sweepTo()}requestAnimationFrame(sweepRun)}
grid.onpointerdown=e=>{swept=false;const i=picking&&!sweep?.on&&e.isPrimary&&!e.button&&e.target.closest(".ph")?.item;sweep=i?{i,x0:e.clientX,y0:e.clientY,id:e.pointerId}:null;
  clearTimeout(press?.t);press=null;const g=!picking&&!opening&&e.isPrimary&&!e.button&&e.target.closest(".ph")?.item; // 사진을 꾹 누르면 고르기가 시작되고, 그대로 끌면 이어서 골라진다
  if(g)press={x:e.clientX,y:e.clientY,t:setTimeout(()=>{press=null;if(picking||opening||!files.includes(g))return;setPicking(true);chosen.add(g);tile(g);status();swept=true;const n=shown().indexOf(g);
    sweep={i:g,id:e.pointerId,x:e.clientX,y:e.clientY,on:true,had:new Set(),add:true,from:n,to:n};try{grid.setPointerCapture(e.pointerId)}catch(x){}sweepRun()},450)}};
const unpress=()=>{clearTimeout(press?.t);press=null};grid.onscroll=unpress;grid.oncontextmenu=e=>e.preventDefault();
grid.onpointermove=e=>{if(press&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>9)unpress();if(!sweep||e.pointerId!==sweep.id)return;sweep.x=e.clientX;sweep.y=e.clientY;
  if(!sweep.on){const dx=Math.abs(sweep.x-sweep.x0),dy=Math.abs(sweep.y-sweep.y0);if(Math.max(dx,dy)<9)return;if(e.pointerType!=="mouse"&&dy>dx){sweep=null;return}
    Object.assign(sweep,{on:true,had:new Set(chosen),add:!chosen.has(sweep.i),from:shown().indexOf(sweep.i)});sweep.to=sweep.from;swept=true;grid.setPointerCapture(e.pointerId);sweepRun()}
  sweepTo()};
grid.onpointerup=grid.onpointercancel=()=>{unpress();sweep=null;if(swept)setTimeout(()=>swept=false,60)};
/* 목록의 사진 크기: 두 손가락으로 벌리거나 오므린다. 모든 사진과 즐겨찾기가 각자 크기를 기억한다 */
const SMALLEST=.5,LARGEST=2.2,sizes={all:1,fav:1};let gz=1,gpin=null;const inList=()=>favOnly?"fav":"all";
try{const v=JSON.parse(localStorage.getItem("photo-size"));if(typeof v==="number")sizes.all=sizes.fav=v;else for(const k in sizes)sizes[k]=+v?.[k]||1}catch(e){}
function sizeTo(v){gz=sizes[inList()]=Math.max(SMALLEST,Math.min(LARGEST,v||1));grid.style.setProperty("--z",gz)}
const keepSize=()=>{try{localStorage.setItem("photo-size",JSON.stringify(sizes))}catch(e){}};
function anchor(x,y){let a=null,m=1/0;for(const i of shown()){const r=i.el?.getBoundingClientRect();if(!r?.height)continue;const d=Math.hypot(Math.max(r.left-x,0,x-r.right),Math.max(r.top-y,0,y-r.bottom));if(d<m){m=d;a={el:i.el,v:Math.max(0,Math.min(1,(y-r.top)/r.height))};if(!d)break}}return a} // 그 자리에 있던 사진
const stay=(a,y)=>{if(!a)return;const r=a.el.getBoundingClientRect();grid.scrollTop+=r.top+a.v*r.height-y}; // 크기가 바뀌어도 보던 사진이 제자리에 있게
sizeTo(sizes.all);
const two=e=>{const[a,b]=e.touches;return{d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)||1,x:(a.clientX+b.clientX)/2,y:(a.clientY+b.clientY)/2}};
grid.addEventListener("touchstart",e=>{if(e.touches.length!==2)return;unpress();sweep=null;swept=true;const t=two(e);gpin={d:t.d,z:gz,a:anchor(t.x,t.y)}},{passive:true});
grid.addEventListener("touchmove",e=>{if(!gpin||e.touches.length<2)return;if(e.cancelable)e.preventDefault();const t=two(e),first=!gpin.to;gpin.to=t;
  if(first)requestAnimationFrame(()=>{const p=gpin;if(!p?.to)return;sizeTo(p.z*p.to.d/p.d);stay(p.a,p.to.y);p.to=null})},{passive:false});
for(const t of["touchend","touchcancel"])grid.addEventListener(t,e=>{if(gpin&&e.touches.length<2){if(gpin.to)sizeTo(gpin.z*gpin.to.d/gpin.d);gpin=null;keepSize()}if(!e.touches.length&&swept)setTimeout(()=>swept=false,60)},{passive:true});
grid.addEventListener("touchmove",e=>{if(sweep?.on&&e.cancelable)e.preventDefault()},{passive:false});grid.ondragstart=e=>e.preventDefault();
const kinds=l=>[...new Set(l.map(f=>f.name.includes(".")?f.name.split(".").pop().toUpperCase():"이름만 있는 파일"))].slice(0,4).join(", ");
async function openAll(input){
  const ok=[...input].filter(f=>f.name[0]!=="."&&(f.type.startsWith("image/")||RAW.test(f.name)||PHOTO.test(f.name)));
  if(!ok.length)return input.length?say(`고른 파일은 사진이 아닙니다 (${kinds([...input])}).`):undefined;
  const t=Date.now(),fresh=[],had=[];
  ok.forEach((file,n)=>{const old=[...files,...fresh].find(i=>i.name===file.name&&i.size===file.size);
    if(old)had.push(old);else fresh.push({id:`${t}-${String(n).padStart(5,"0")}`,name:file.name,size:file.size,file})});
  favOnly=false;files=[...fresh,...files];todo.push(...fresh);
  if(ok.length===1){list();await load(fresh[0]||had[0])}
  else{setGal(true);$("grid").scrollTop=0;if(had.length)say(`이미 가져온 ${had.length}장은 건너뛰었습니다.`)}
  prepare();
}
async function prepare(){ // 한 장씩 작은 그림을 만들고 보관한다 (한꺼번에 하면 휴대폰 메모리가 모자란다)
  if(busy)return;busy=true;lost=cut=0;bad=[];navigator.storage?.persist?.().catch(()=>{});
  while(todo.length){
    const i=todo[0];await opening;
    if(files.includes(i)){
      try{
        if(!i.thumb){const o=await read(i.file).catch(async e=>{if(e.unread)throw e;await later(400);return read(i.file)});let c=small(o.im);o.im.src="";for(let n=o.spin;n>0;n--)c=turn(c);if(!i.thumb)await setThumb(i,c)}
        if(files.includes(i)&&!i.gone)try{await store("readwrite",(a,f)=>{a.put(infoOf(i));f.add(i.file,i.id)});i.saved=true;
          i.file=null}catch(e){lost++}
      }catch(e){if(i!==now){e.unread?cut++:bad.push(i);files=files.filter(f=>f!==i);chosen.delete(i);i.el?.remove()}}
    }
    todo.shift();status();
  }
  busy=false;
  const t=[cut&&`${cut}장은 파일을 읽지 못했습니다. 카드 연결을 확인하고 다시 골라 주세요.`,bad.length&&`${bad.length}장은 열 수 없는 형식이라 뺐습니다 (${kinds(bad)}).`,lost&&`저장 공간이 모자라 ${lost}장은 앱을 닫으면 목록에서 사라집니다.`].filter(Boolean).join(" ");
  if(!files.length)list();if(t)say(t);
}
async function remove(l){
  for(const i of l)i.gone=true;
  try{await drop(l)}catch(e){if(l.some(i=>i.saved)){for(const i of l)i.gone=false;return say("사진을 삭제하지 못했습니다. 다시 해 보세요.")}}
  files=files.filter(i=>!l.includes(i));for(const i of l)if(i.url)URL.revokeObjectURL(i.url);
  if(l.includes(now)){release();guides=[];A=zeroA();C=zeroC();ratio=0;look="원본";mode="";turns=0;crop=null;past=[];mini=null;fixes=[]}
  setPicking(false);list();say(`${l.length}장을 삭제했습니다.`);
}
async function load(item,to="adj",quiet){
  if(opening)return;
  let free;opening=new Promise(r=>free=r);
  let o;const tell=()=>say("사진을 여는 중입니다…",true),slow=quiet&&setTimeout(tell,900);if(!quiet)tell();await rest();
  try{await keepEdits();
    try{o=await bring(item)}catch(e){if(e.lost)throw e;release();await later(500);o=await bring(item,.5)}} // 메모리가 모자라거나 연결이 끊겼으면 비우고 한 번 더
  catch(e){release();if($("gal").hidden)setGal(true);
    if(e.lost)return say("이 앱에 보관한 원본을 찾지 못했습니다. 사진첩에서 다시 가져와 주세요.",true);
    if(item.saved&&!RAW.test(item.name))return say(`사진을 불러오지 못했습니다. 사진과 보정은 그대로 있으니, 앱을 완전히 닫았다가 다시 열어 주세요. (${e.name||""} ${String(e.message||"").slice(0,60)})`,true);
    return say(e.unread?"파일을 읽지 못했습니다. 카드 연결을 확인하고 다시 골라 주세요.":RAW.test(item.name)?"이 RAW 파일은 열 수 없습니다. 같은 사진의 JPG를 골라 주세요.":"이 사진은 열 수 없습니다. JPG나 PNG 사진을 골라 주세요.")}
  finally{clearTimeout(slow);opening=null;free()}
  $("gal").hidden=true;$("ed").inert=false;tab=to;$("dial").hidden=to!=="fix"&&to!=="crop";
  status();render();say(o.info);go(to);return true;
}
$("sel").onclick=()=>setPicking(!picking);
/* 즐겨찾기: 사진 정보와 함께 이 앱 안에만 보관한다 */
const openFilt=v=>{$("fback").hidden=!v;$("filtb").setAttribute("aria-expanded",v);if(v){const r=$("filtb").getBoundingClientRect();$("filt").style.left=r.left-6+"px";$("filt").style.top=r.bottom+4+"px"}};
$("filtb").onclick=()=>openFilt($("fback").hidden);$("fback").onclick=()=>openFilt(false); // 메뉴 바깥을 누르면 닫기만 한다
addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("fback").hidden){openFilt(false);$("filtb").focus()}});
document.querySelectorAll("[data-f]").forEach(b=>b.onclick=()=>{const v=!!b.dataset.f;if(v===favOnly)return;favOnly=v;chosen.clear();list();if(picking&&!shown().length)setPicking(false);$("grid").scrollTop=0});
$("fav").onclick=async()=>{const i=now;if(!i)return;i.fav=!i.fav;tile(i);status();say(i.fav?"즐겨찾기에 넣었습니다.":"즐겨찾기에서 뺐습니다.");
  if(i.saved)try{await store("readwrite",a=>{a.put(infoOf(i))})}catch(e){i.fav=!i.fav;tile(i);status();say("즐겨찾기를 저장하지 못했습니다. 다시 눌러 보세요.")}};
/* 사진 정보 */
$("info").onclick=async()=>{
  if(!now||!src)return;const i=now,b=await fileOf(i).then(f=>f.arrayBuffer()).catch(()=>null);if(!b)return say("사진 파일을 읽지 못했습니다. 앱을 닫았다가 다시 열어 주세요.");
  const a=new Uint8Array(b),d=new DataView(b);let o={};
  try{if(exif)o=shotInfo(new DataView(exif.buffer,exif.byteOffset,exif.byteLength),10)}catch(e){}
  if(!o.model&&RAW.test(i.name))try{o={...shotInfo(d,0),...o}}catch(e){}
  const no="기록 없음",good=v=>Number.isFinite(v)&&v>0,r=(v,n)=>String(+v.toFixed(n)),mb=b.byteLength/1048576;
  const cam=o.model?(!o.make||o.model.toLowerCase().startsWith(o.make.split(" ")[0].toLowerCase())?o.model:o.make+" "+o.model):o.make;
  const m=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/.exec(o.date||o.saved||""),day=m&&+m[1]?`${+m[1]}년 ${+m[2]}월 ${+m[3]}일 ${m[4]}:${m[5]}`:"";
  const rows=[["카메라",cam||no],o.lens&&["렌즈",o.lens],["찍은 날짜",day||no],["파일명",i.name],["파일 형식",kindOf(a,i.name)],
    ["사진 크기",`${full.w} × ${full.h} (${Math.round(full.w*full.h/1e4).toLocaleString()}만 화소)`],["파일 용량",mb>=1?r(mb,1)+" MB":Math.max(1,Math.round(b.byteLength/1024))+" KB"],
    ["셔터",good(o.time)?(o.time<.3?`1/${Math.round(1/o.time)}초`:r(o.time,1)+"초"):no],["조리개",good(o.f)?"f/"+r(o.f,2):no],["ISO",good(o.iso)?String(o.iso):no],
    good(o.mm)&&["초점 거리",r(o.mm,1)+" mm"+(good(o.mm35)&&Math.round(o.mm)!==o.mm35?` (35mm 환산 ${o.mm35} mm)`:"")],Number.isFinite(o.bias)&&["노출 보정",(o.bias>0?"+":"")+r(o.bias,1)+" EV"],["위치 정보",o.gps?"있음 (저장할 때 빠집니다)":"없음"]].filter(Boolean);
  $("facts").replaceChildren(...rows.flatMap(([k,v])=>{const t=document.createElement("dt"),e=document.createElement("dd");t.textContent=k;e.textContent=v;return[t,e]}));$("meta").showModal();$("meta").scrollTop=0;
};
$("metano").onclick=()=>$("meta").close();
$("all").onclick=()=>{const L=shown(),every=chosen.size===L.length;L.forEach(i=>every?chosen.delete(i):chosen.add(i));files.forEach(tile);status()};
$("del").onclick=()=>{$("askt").textContent=`${chosen.size}장을 앱에서 삭제할까요?`;$("ask").showModal()};
$("no").onclick=()=>$("ask").close();$("yes").onclick=()=>{$("ask").close();remove([...chosen])};
$("add").onclick=$("add0").onclick=()=>$("from").showModal();$("fromno").onclick=()=>$("from").close();
document.querySelectorAll("[data-in]").forEach(b=>b.onclick=()=>{$("from").close();b.dataset.in==="sd"?$("sdhelp").showModal():$(b.dataset.in).click()});
$("sdgo").onclick=()=>{$("sd").click();$("sdhelp").close()};$("sdno").onclick=()=>$("sdhelp").close();
addEventListener("visibilitychange",()=>{if(document.hidden&&$("gal").hidden)keepEdits()});

/* ---------- 버튼 ---------- */
const STEP=5; // 보정 막대의 −, + 를 한 번 누를 때 바뀌는 양
const slider=(k,t,lim,st,min=-lim,by=0)=>{const b=(d,c,n)=>by?`<button class="by" data-by="${d}" data-k="${k}" aria-label="${t} ${by} ${n}">${c}</button>`:"";return`<div class="sl${min?"":" min"}${by?" st":""}"><label for="${k}">${t}</label>${b(-by,"−","줄이기")}<input type="range" id="${k}" min="${min}" max="${lim}" step="${st}" value="0">${b(by,"+","늘리기")}<button id="v-${k}" aria-label="${t} 처음 값으로">0</button></div>`};
const panel=(p,h)=>document.querySelector(`[data-p=${p}]`).innerHTML=h;
panel("geo",GEO.map(g=>slider(g[0],g[1],g[2],.1)).join(""));
for(const g in GROUP)panel(g,GROUP[g].map(k=>slider(k,COL.find(c=>c[0]===k)[1],100,1,g==="grain"?0:-100,STEP)).join(""));
$("looks").innerHTML=LOOKS.map(l=>`<button><canvas></canvas>${l[0]}</button>`).join("");
$("ratio").innerHTML=RATIO.map(([t,r])=>{const k=18/Math.max(r,1),w=r*k,h=k; // 비율 모양 그대로 그린 그림
  return`<button><svg viewBox="0 0 24 24" aria-hidden="true">${r>0?`<rect x="${12-w/2}" y="${12-h/2}" width="${w}" height="${h}" rx="2"/>`:r?'<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/>':'<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>'}</svg>${t}</button>`}).join("");
let slid=null; // 위아래로 쓸어내리는 중인 손가락
let held=false; // 막대를 한 번 끄는 동안은 되돌리기 한 칸
const wire=(k,f)=>{$(k).oninput=e=>{if(slid?.on||nudge?.k===k&&!nudge.moved)return paint();if(!held){mark();held=true}f(+e.target.value)};$(k).onchange=()=>{held=false;paint()};$("v-"+k).onclick=()=>{mark();f(DEF[k]||0)}};
for(const[k]of GEO)wire(k,v=>{A[k]=v;mode="";paint()});
for(const[k]of COL)wire(k,v=>{C[k]=v;look=colored(C)?"":"원본";paint()});
/* 5씩 바꾸기: −, + 단추나 손잡이 양옆의 막대를 톡 누른다 */
let nudge=null; // 막대의 손잡이가 아닌 곳을 누른 손가락. 끌기 시작하면 평소처럼 막대가 움직인다
function stepBy(k,d){const e=$(k),v=Math.max(+e.min,Math.min(+e.max,C[k]+d));if(e.disabled||v===C[k]||!src)return;mark();C[k]=v;look=colored(C)?"":"원본";paint()}
document.querySelectorAll(".by").forEach(b=>b.onclick=()=>stepBy(b.dataset.k,+b.dataset.by));
for(const[k]of COL){const e=$(k);
  e.addEventListener("pointerdown",p=>{const r=e.getBoundingClientRect(),x=r.left+12+(r.width-24)*(C[k]-e.min)/(e.max-e.min),d=p.clientX-x;nudge=Math.abs(d)>18?{k,x:p.clientX,d:d>0?STEP:-STEP,moved:false}:null});
  e.addEventListener("pointermove",p=>{if(nudge&&Math.abs(p.clientX-nudge.x)>6)nudge.moved=true});
  e.addEventListener("pointercancel",()=>nudge=null);
  e.addEventListener("pointerup",()=>{const n=nudge;if(n?.k===k&&!n.moved&&!slid?.on)stepBy(k,n.d);setTimeout(()=>{if(nudge===n)nudge=null},60)})}
const setLook=i=>{mark();C={...(LOOKS[i][1]?{...zeroC(),...LOOKS[i][1]}:autoColor()),date:C.date,when:C.when};look=LOOKS[i][0];paint()};
document.querySelectorAll("#looks button").forEach((b,i)=>b.onclick=()=>setLook(look===LOOKS[i][0]?0:i));
$("auto").onclick=()=>setLook(look==="자동"?0:1);
document.querySelectorAll("#ratio button").forEach((b,i)=>b.onclick=()=>{const v=RATIO[i][1];mark();view=null;crop=v<0?{...frameBox(matrix(A))}:null;ratio=v;paint();if(v<0)say("흰 테두리를 끌어 자르고, 안쪽을 끌어 옮기세요. 두 손가락으로 벌리면 사진만 커집니다.")});
document.querySelectorAll("[data-go]").forEach(b=>b.onclick=()=>{folded=false;go(b.dataset.go);if(b.dataset.go==="heal"&&!fixes.length)say(HINT[tool])});
document.querySelectorAll("[data-o]").forEach(b=>b.onclick=()=>{const o=opened===b.dataset.o?"":b.dataset.o;if(tab==="adj")group=o;openPanel(o)});
let longed=false,lp; // 되돌리기(또는 뒤로가기) 단추를 길게 누르면 재설정 단추가 나온다
for(const[id,job]of[["undo",undo],["lib",()=>setGal(true)]]){const b=$(id);
  b.onpointerdown=()=>{longed=false;clearTimeout(lp);lp=setTimeout(()=>{if(!src||filling)return;longed=true;const r=$("reset");r.hidden=false;r.style.left=Math.max(12,Math.min(innerWidth-r.offsetWidth-12,b.getBoundingClientRect().left+b.offsetWidth/2-r.offsetWidth/2))-$("bar").getBoundingClientRect().left+"px"},500)};
  b.onpointerup=b.onpointerleave=b.onpointercancel=()=>clearTimeout(lp);b.oncontextmenu=e=>e.preventDefault();
  b.onclick=()=>{if(longed){longed=false;return}$("reset").hidden=true;job()}}
$("reset").onclick=()=>{$("reset").hidden=true;resetAll()};
addEventListener("pointerdown",e=>{if(e.target!==$("reset"))$("reset").hidden=true},true);
$("file").onchange=$("cam").onchange=$("sd").onchange=e=>openAll([...e.target.files]);
for(const k of["file","cam","sd"])$(k).onclick=e=>{e.target.value=""}; // 같은 파일을 다시 골라도 알아채게
let finding=false;
document.querySelectorAll("[data-auto]").forEach(b=>b.onclick=async()=>{
  if(mode===b.dataset.auto){mark();A=zeroA();guides=[];mode="";paint();return say("원래 각도로 되돌렸습니다.")}
  if(finding)return;setDraw(false);finding=true;say("곧은 선을 찾는 중입니다…",true);await rest();finding=false;
  mark();const a=b.dataset.auto==="a"?autoFit():auto(b.dataset.auto);if(!a)past.pop();
  if(!a){say("곧은 선을 찾지 못했습니다. ‘선 긋기’로 기둥이나 수평선을 따라 그어 주세요.");return}
  guides=[];A=a;mode=b.dataset.auto;paint();say(note||(KEYS.every(k=>Math.abs(a[k])<.1)?"이미 똑바른 사진입니다.":"맞췄습니다."));
});
$("rot").onclick=()=>{mark();useSource(turn(src));if(crop)crop={x:-crop.y-crop.h,y:crop.x,w:crop.h,h:crop.w};if(ratio>0)crop=null;turns=(turns+1)%4;paint()};
document.querySelectorAll("[data-sub]").forEach(b=>b.onclick=()=>{if(b.dataset.sub!==tab)go(b.dataset.sub)});
$("cancel").onclick=()=>{if(!usable()||!enter)return;const e=enter,did=past.length!==e.past.length||past.at(-1)!==e.past.at(-1);if(did){apply(e.s);past=e.past}go("adj");if(did)say("자르기 전으로 되돌렸습니다.")};
$("ok").onclick=async()=>{ // 맞추고 자른 것을 적용해 보여 주고, 앱 안에 바로 보관한다
  if(!usable())return;const i=now,kept=keepEdits();go("adj");const v=await kept;if(now!==i||!$("gal").hidden)return;
  say(v?"적용하고 저장했습니다.":v===false||!todo.includes(i)?"적용했지만 저장하지 못했습니다. 휴대폰 저장 공간을 확인해 주세요.":"적용했습니다.")};
$("draw").onclick=()=>{setDraw(!drawing);if(drawing)say("사진 위에서 기둥이나 수평선을 따라 그으세요.");paint()};
let kept=null;
function compare(v){if(comparing===v)return;if(v){if(v!=="color"&&v!=="result"){kept=fixes;setFixes([])}}else if(kept){setFixes(kept);kept=null}comparing=v} // 원본 보기에서는 지운 것도 되살린다
const cmp=v=>{if(comparing!==v&&src){compare(v);paint()}};
addEventListener("pointerup",()=>cmp(false));addEventListener("pointercancel",()=>{cmp(false);drag=null});
const pos=e=>{const r=$("over").getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
/* 자르기 틀 끌기: 모서리와 변은 크기, 안쪽은 위치 */
let pull=null,turning=false;
function grab(p){
  const f=onScreen(),near=(v,a)=>Math.abs(v-a)<30,mid=(v,a,l)=>v>a-20&&v<a+l+20;
  const cl=Math.min(Math.abs(p[0]-f.x),Math.abs(p[0]-f.x-f.w)),ct=Math.min(Math.abs(p[1]-f.y),Math.abs(p[1]-f.y-f.h));
  const inn=p[0]>f.x&&p[0]<f.x+f.w&&p[1]>f.y&&p[1]<f.y+f.h,ex=inn?Math.min(30,f.w/4):30,ey=inn?Math.min(30,f.h/4):30; // 틀이 작아도 가운데를 잡아 옮길 수 있게
  let i=cl<ex&&mid(p[1],f.y,f.h)?(Math.abs(p[0]-f.x)<Math.abs(p[0]-f.x-f.w)?-1:1):0,j=ct<ey&&mid(p[0],f.x,f.w)?(Math.abs(p[1]-f.y)<Math.abs(p[1]-f.y-f.h)?-1:1):0;
  if(ratio>0&&(!i||!j))i=j=0;
  return i||j||inn?{p,i,j,r:{...frame.crop},b:{...frame.box},back:{crop,ratio,view},pan:!!view&&Math.max(frame.box.w-frame.crop.w,frame.box.h-frame.crop.h)<.12*Math.max(frame.box.w,frame.box.h)}:null;
}
function slide(r,m){ // 사진 밖으로 나간 틀을 가장자리를 따라 안으로 밀어 넣는다
  const q=quad(m),E=q.map((a,n)=>{const b=q[(n+1)%4],u=b[1]-a[1],v=a[0]-b[0],l=Math.hypot(u,v);return[u/l,v/l,(u*a[0]+v*a[1])/l-(Math.abs(u)*r.w+Math.abs(v)*r.h)/2/l]});
  let x=r.x+r.w/2,y=r.y+r.h/2;for(let n=0;n<80;n++)for(const[a,b,d]of E){const o=a*x+b*y-d;if(o>0){x-=a*o;y-=b*o}}
  const c=biggest(m,r.w,r.h),X=c.x+c.w/2,Y=c.y+c.h/2;return reach(t=>({w:r.w,h:r.h,x:X+(x-X)*t-r.w/2,y:Y+(y-Y)*t-r.h/2}),m);
}
function cropZoom(s,P,u,v,b,f,m){ // 화면의 틀은 그대로 두고, 사진의 P 자리가 화면의 (u,v)에 오도록 사진만 s배
  s=Math.max(f.w/biggest(m,f.w,f.h).w,Math.min(s,Math.max(1,Math.min(f.w,f.h)/.06)));const w=b.w/s,h=b.h/s,x=P[0]-u*w,y=P[1]-v*h,r={x:x+(f.x-b.x)/s,y:y+(f.y-b.y)/s,w:f.w/s,h:f.h/s},q=slide(r,m);
  view={x:x+q.x-r.x,y:y+q.y-r.y,w,h};crop=q;if(!ratio)ratio=-1;paint();
}
const settle=()=>{if(view&&frame&&view.w>wide(matrix(A)).w*1.01)view=null}; // 전체보다 작게 줄였으면 전체 보기로
function drawPull(p){
  const{m,cw,ch}=frame,{i,j,r,b:box}=pull;if(i||j)p=[Math.max(0,Math.min(cw,p[0])),Math.max(0,Math.min(ch,p[1]))];const dx=(p[0]-pull.p[0])/cw*box.w,dy=(p[1]-pull.p[1])/ch*box.h,MIN=.06;
  if(!pull.moved){if(Math.hypot(p[0]-pull.p[0],p[1]-pull.p[1])<4)return;if(!i&&!j){const s=pull.pan?-1:1,t=slide({...r,x:r.x+dx*s,y:r.y+dy*s},m);if(Math.hypot(t.x-r.x,t.y-r.y)<.002)return}mark();pull.moved=true;if(!ratio)ratio=-1}
  let f;
  if(pull.pan&&!i&&!j){f=slide({...r,x:r.x-dx,y:r.y-dy},m);view={...box,x:box.x+f.x-r.x,y:box.y+f.y-r.y};crop=f;return paint()} // 확대해서 틀이 화면을 꽉 채웠으면 틀이 갈 곳이 없으니 사진을 옮긴다
  if(!i&&!j){f=slide({...r,x:r.x+dx,y:r.y+dy},m);crop=f; // 틀 안쪽을 끌면 틀이 손가락을 따라온다. 확대해 보는 중에 화면 끝에 닿으면 사진도 따라 움직인다
    if(view){const over=(a,l,b,n)=>Math.min(0,a-b)+Math.max(0,a+l-b-n);view={...box,x:box.x+over(f.x,f.w,box.x,box.w),y:box.y+over(f.y,f.h,box.y,box.h)};return paint()}
    frame.crop=f;return overlay()}
  if(ratio>0){const k=Math.max(MIN/Math.min(r.w,r.h),1+(Math.abs(i*dx/r.w)>Math.abs(j*dy/r.h)?i*dx/r.w:j*dy/r.h));
    f=reach(t=>{const s=1+(k-1)*t,w=r.w*s,h=r.h*s;return{x:i<0?r.x+r.w-w:r.x,y:j<0?r.y+r.h-h:r.y,w,h}},m)}
  else{const w=i?Math.max(MIN,r.w+i*dx):r.w,h=j?Math.max(MIN,r.h+j*dy):r.h;
    f=reach(t=>{const W=r.w+(w-r.w)*t;return{...r,x:i<0?r.x+r.w-W:r.x,w:W}},m);const g=f;
    f=reach(t=>{const H=r.h+(h-r.h)*t;return{...g,y:j<0?r.y+r.h-H:r.y,h:H}},m)}
  crop=f;frame.crop=f;overlay();
}
const over=$("over");over.oncontextmenu=e=>e.preventDefault();
const letGo=()=>{stroke=null;if(pressing||pull){pressing=false;pull=null;paint()}};
over.onpointerdown=e=>{if(e.button||drag||pull||!frame||!e.isPrimary)return;const p=pos(e);
  if(framed()){pull=frame.crop&&grab(p);if(pull){over.setPointerCapture(e.pointerId);overlay()}return}
  if(tab==="heal"){over.setPointerCapture(e.pointerId);stroke=[p];overlay();return}
  if(tab!=="fix")return;
  over.setPointerCapture(e.pointerId);if(drawing)drag={a:p,b:p};else{pressing=true;overlay()}};
over.onpointermove=e=>{if(pull)drawPull(pos(e));else if(stroke){for(const q of e.getCoalescedEvents?.()||[e])stroke.push(pos(q));overlay()}else if(drag){drag.b=pos(e);overlay()}};
over.onpointercancel=letGo;
over.onpointerup=()=>{const line=stroke;letGo();if(line){if(tool==="obj")return daub(line);if(line.length<8&&brush<30)return healStroke(line);say("지우는 중입니다…",true);return void setTimeout(()=>{healStroke(line);say("")},40)}if(!drag)return;const g=drag;drag=null;
  if(Math.hypot(g.b[0]-g.a[0],g.b[1]-g.a[1])<25){overlay();return say("조금 더 길게 그어 주세요.")}
  const{m,box,cw,ch}=frame,s=p=>inv(m,box.x+p[0]/cw*box.w,box.y+p[1]/ch*box.h);
  mark();if(!guides.length)base={...A};
  guides.push({v:isV(g),p:[...s(g.a),...s(g.b)]});A=solveGuides();mode="";paint()};
/* 사진만 확대하고 옮기기: 두 손가락, 두 번 누르기, 마우스 휠 */
const stage=$("stage"),fingers=new Map();let multi=false,grip=null,tapped=null;
const spotAt=(x,y)=>{const r=over.getBoundingClientRect(),{box,cw,ch}=frame;return[box.x+(x-r.left)/cw*box.w,box.y+(y-r.top)/ch*box.h]};
const most=()=>Math.min(12,Math.max(4,2*Math.max(src.width,src.height)/frame.fit/(devicePixelRatio||1)));
function zoomTo(k,P,x,y){ // 사진의 P 자리가 화면의 (x,y)에 오도록
  k=Math.max(1,Math.min(most(),k));if(k<1.03)k=1;const r=stage.getBoundingClientRect(),s=frame.fit*k;
  zoom={k,x:P[0]-(x-r.left-r.width/2)/s,y:P[1]-(y-r.top-(r.height-dialH())/2)/s};paint()}
const usable=()=>!filling&&src&&frame&&!comparing&&!opening;
stage.addEventListener("pointerdown",e=>{
  if(e.button||!usable()||e.target.closest("button,#dial"))return;
  if(e.isPrimary&&!e.defaultPrevented)fingers.clear();
  fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(fingers.size===1){grip={x:e.clientX,y:e.clientY,z:{...zoom},t:Date.now()};if(e.target!==over||tab!=="heal"&&!framed())stage.setPointerCapture(e.pointerId);return}
  e.stopPropagation();endAim(true);multi=true;tapped=null;stroke=drag=null;pressing=false;unswipe();clearTimeout(hold?.t);if(pull){if(pull.moved){past.pop();({crop,ratio,view}=pull.back);render()}pull=null}overlay();pinch();
},true);
function pinch(){const[a,b]=[...fingers.values()],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;grip={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,k:zoom.k,P:spotAt(x,y),b:{...frame.box},f:frame.crop&&{...frame.crop},did:grip?.did}}
stage.addEventListener("pointermove",e=>{
  if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,[e.clientX,e.clientY]);
  if(multi){e.stopPropagation();if(fingers.size===2){const[a,b]=[...fingers.values()];const s=Math.hypot(a[0]-b[0],a[1]-b[1])/grip.d,x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;zooming=true;if(framed()){if(!grip.f)return;if(!grip.did){mark();grip.did=true}const r=over.getBoundingClientRect();cropZoom(s,grip.P,(x-r.left)/r.width,(y-r.top)/r.height,grip.b,grip.f,frame.m)}else zoomTo(grip.k*s,grip.P,x,y)}return}
  const dx=e.clientX-grip.x,dy=e.clientY-grip.y;if(Math.hypot(dx,dy)>8)grip.moved=true;if(aim||framed()||comparing)return;
  if(swipes()){if(!grip.swipe&&Math.abs(dx)>14&&Math.abs(dx)>1.7*Math.abs(dy)){grip.swipe=true;pressing=false;overlay();clearTimeout(hold?.t)}if(grip.swipe)$("view").style.transform=`translateX(${neighbor(dx)?dx:dx/4}px)`;return}
  if(zoom.k>1&&grip.moved&&tab!=="heal"&&!drawing){zooming=true;zoom={k:zoom.k,x:grip.z.x-dx/frame.k,y:grip.z.y-dy/frame.k};paint()}
},true);
const lift=e=>{
  if(!fingers.delete(e.pointerId))return;
  if(multi){e.stopPropagation();if(fingers.size===2)pinch();if(!fingers.size){multi=false;settle();paint()}}
  else if(grip.swipe){const dx=e.clientX-grip.x,dy=e.clientY-grip.y;if(e.type==="pointerup"&&Math.abs(dx)>60&&Math.abs(dx)>2*Math.abs(dy))flip(dx);else unswipe()}
  else if(e.type==="pointerup"&&!grip.moved&&!comparing&&tab!=="heal"&&!framed()&&!drawing&&Date.now()-grip.t<300){
    if(tapped&&Date.now()-tapped.t<350&&Math.hypot(e.clientX-tapped.x,e.clientY-tapped.y)<30){tapped=null;zoom.k>1?fitAll():zoomTo(2.5,spotAt(e.clientX,e.clientY),e.clientX,e.clientY)}
    else tapped={t:Date.now(),x:e.clientX,y:e.clientY}}
  if(zooming&&fingers.size<2){zooming=false;paint()}
};
stage.addEventListener("pointerup",lift,true);stage.addEventListener("pointercancel",lift,true);
/* 좌우로 밀어 이전·다음 사진 보기: 왼쪽으로 밀면 다음, 오른쪽으로 밀면 이전 */
const swipes=()=>zoom.k===1&&!drawing&&(tab==="look"||tab==="adj"), neighbor=dx=>{const r=reelNow();return r[r.indexOf(now)+(dx<0?1:-1)]}, calm=matchMedia("(prefers-reduced-motion:reduce)");
function unswipe(){const v=$("view"),t=v.style.transform;if(!t)return;v.style.transform="";if(!calm.matches)v.animate([{transform:t},{transform:"none"}],160)}
async function flip(dx){
  const i=neighbor(dx),v=$("view");if(!i){unswipe();return say(dx<0?"마지막 사진입니다.":"첫 번째 사진입니다.")}
  // 밀자마자 다음 사진의 작은 그림이 따라 들어오고, 그동안 진짜 사진을 연다
  const st=$("stage"),far=(dx<0?1:-1)*(st.clientWidth+20),from=v.style.transform||"none",g=new Image(),a=i.ar||1.5,h=Math.min(st.clientWidth/a,(st.clientHeight-8)*(a<1?.9:1)),t={duration:calm.matches?0:150,easing:"ease-out",fill:"forwards"};
  g.id="next";g.alt="";g.src=i.url||"";g.style.width=h*a+"px";g.style.height=h+"px";if(i.url)st.append(g);
  const away=v.animate([{transform:from},{transform:`translateX(${-far}px)`}],t),come=g.animate([{transform:`translate(-50%,-50%) translateX(${far+(parseFloat(from.slice(11))||0)}px)`},{transform:"translate(-50%,-50%)"}],t);
  let ok;try{ok=await load(i,tab,true);if(ok&&i.url)await come.finished.catch(()=>{})}finally{away.cancel();v.style.transform="";g.remove()}
  if(ok){if($("msg").hidden){const r=reelNow();say(`${r.indexOf(now)+1} / ${r.length}`)}}
}
/* 누르고 있으면 원본 보기. 보정·프리셋의 사진 위에서는 색만, 도형에서는 고른 부분의 원본, 종횡비에서는 잘린 뒤의 모습, 제거와 그 밖의 배경에서는 원본 사진 전체. 맞추기·자르기에서는 옆으로 움직이면 눈금처럼 각도가 바뀐다 */
let hold=null,aim=null;const arm=ms=>{clearTimeout(hold.t);hold.t=setTimeout(()=>{if(fingers.size<2&&!opening&&!filling){if(stroke){stroke=null;overlay()}cmp(hold.kind)}},ms)};
function endAim(back){const a=aim;aim=null;if(!a?.on)return;turning=false;if(back){past.pop();({A,mode}=a.old)}paint()}
addEventListener("pointermove",e=>{if(!aim||e.pointerId!==aim.id)return;
  if(!aim.on){ // 멈춰 있으면 원본, 움직이면 각도. 원본을 보는 중에는 손떨림에 돌아가지 않게 더 크게 움직여야 한다
    if(!comparing&&hold&&Math.hypot(e.clientX-aim.sx,e.clientY-aim.sy)>1.2){aim.sx=e.clientX;aim.sy=e.clientY;arm(200)} // 천천히라도 움직이는 동안은 원본을 띄우지 않는다
    if(Math.abs(e.clientX-aim.x)<(comparing?18:5))return;clearTimeout(hold?.t);cmp(false);aim.old={A:{...A},mode};mark();aim.on=turning=true;aim.x=e.clientX}
  setRoll(aim.r-(e.clientX-aim.x)/DEG)},true);
for(const t of["pointerup","pointercancel"])addEventListener(t,e=>{if(e.pointerId===aim?.id)endAim()},true);
$("main").addEventListener("pointerdown",e=>{
  clearTimeout(hold?.t);if(e.button||!e.isPrimary||!usable()||pull||e.target.closest("button,#dial"))return;
  const onPic=e.target===over,geo=tab==="fix"||tab==="crop",hue=tab==="adj"||tab==="look",rub=onPic&&tab==="heal";if(onPic&&!framed()&&!hue&&!rub)return; // 자르기에서는 흰 틀 바깥이 모두 배경이다
  if(geo)aim={id:e.pointerId,x:e.clientX,sx:e.clientX,sy:e.clientY,r:A.roll};
  hold={x:e.clientX,y:e.clientY,kind:tab==="crop"?"result":geo?"part":onPic&&hue?"color":"full",lim:onPic&&(hue||rub)?5:10};arm(rub?350:aim?200:150)}); // 제거에서는 톡 누르거나 칠하려는 것과 헷갈리지 않게 조금 더 기다린다
// 원본 색을 보다가 손가락을 밀거나 두 손가락을 대면, 그 동작이 바로 이어지게 비켜 준다
$("main").addEventListener("pointerdown",e=>{if(comparing==="color"&&!e.isPrimary)cmp(false)},true);
$("main").addEventListener("pointermove",e=>{if(comparing==="color"&&hold&&e.isPrimary&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>12)cmp(false);if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>hold.lim)clearTimeout(hold.t)},true);
for(const t of["pointerup","pointercancel"])addEventListener(t,()=>clearTimeout(hold?.t),true);
$("main").addEventListener("contextmenu",e=>e.preventDefault());
const fitAll=()=>{view=null;zoom={k:1,x:0,y:0};paint()};$("fit").onclick=fitAll;
let still;stage.addEventListener("wheel",e=>{if(!usable())return;e.preventDefault();
  if(framed()){if(pull||!frame.crop)return;if(!zooming)mark();zooming=true;const r=over.getBoundingClientRect(),b=view||frame.box,f=view&&crop||frame.crop,u=(e.clientX-r.left)/r.width,v=(e.clientY-r.top)/r.height;cropZoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.002)),[b.x+u*b.w,b.y+v*b.h],u,v,b,f,frame.m);clearTimeout(still);still=setTimeout(()=>{zooming=false;settle();paint()},160);return}
  zooming=true;zoomTo(zoom.k*Math.exp(-e.deltaY*(e.ctrlKey?.01:.002)),spotAt(e.clientX,e.clientY),e.clientX,e.clientY);clearTimeout(still);still=setTimeout(()=>{zooming=false;paint()},160)},{passive:false});
addEventListener("keydown",e=>{if(e.ctrlKey||e.metaKey||!usable()||framed()||!$("gal").hidden||document.querySelector("dialog[open]"))return;const k={"+":1.25,"=":1.25,"-":.8,"0":0}[e.key];if(k===undefined)return;const r=stage.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;k?zoomTo(zoom.k*k,spotAt(x,y),x,y):fitAll()});
for(const t of["gesturestart","gesturechange"])document.addEventListener(t,e=>e.preventDefault(),{passive:false}); // 아이폰에서 화면 전체가 커지지 않게

/* 보정 화면: 아래로 쓸어내리면 막대 부분을 숨기고, 위로 쓸어올리면 다시 보인다 */
let told=false;
function fold(v){if(folded===v)return;folded=v;$("ctl").classList.toggle("fold",v);if(!v&&!calm.matches)$("panel").animate([{transform:"translateY(24px)",opacity:0},{transform:"none",opacity:1}],180);
  if(v&&!told){told=true;say("위로 쓸어올리면 다시 나타납니다.")}}
$("ed").addEventListener("touchstart",e=>{const t=e.touches[0];slid=e.touches.length===1&&tab==="adj"&&zoom.k===1&&usable()?{x:t.clientX,y:t.clientY,n:past.length}:null},{passive:true});
$("ed").addEventListener("touchmove",e=>{if(!slid)return;if(slid.on){if(e.cancelable)e.preventDefault();return}
  const t=e.touches[0],dx=Math.abs(t.clientX-slid.x),dy=t.clientY-slid.y,h=Math.abs(dy);if(comparing==="color")return;if(comparing||dx>12&&dx>h){slid=null;return}
  if(h<28||h<1.7*dx)return;slid.on=true;if(e.cancelable)e.preventDefault();
  while(past.length>slid.n)undo();held=false; // 막대를 스쳐 바뀐 값은 되돌린다
  fold(dy>0)},{passive:false});
for(const t of["touchend","touchcancel"])$("ed").addEventListener(t,()=>setTimeout(()=>slid=null),{passive:true});

/* 각도 눈금 돌리기 */
let wheel=null;const setRoll=v=>{A.roll=Math.max(-45,Math.min(45,Math.abs(v)<.15&&turning?0:v));mode="";paint()};
$("dial").onpointerdown=e=>{if(e.button||wheel||aim||e.target.id==="v-roll")return;$("dial").setPointerCapture(e.pointerId);wheel={x:e.clientX,r:A.roll}};
$("dial").onpointermove=e=>{if(!wheel)return;const d=e.clientX-wheel.x;if(!turning){if(Math.abs(d)<3)return;mark();turning=true}setRoll(wheel.r-d/DEG)};
$("dial").onpointerup=$("dial").onpointercancel=()=>{wheel=null;if(turning){turning=false;paint()}};
$("dial").onkeydown=e=>{const d={ArrowLeft:-.1,ArrowRight:.1,PageDown:-1,PageUp:1}[e.key];if(d&&src){e.preventDefault();mark();setRoll(A.roll+d)}};
$("v-roll").onclick=()=>{if(A.roll){mark();A.roll=0;mode="";paint()}};
addEventListener("dragover",e=>e.preventDefault());
addEventListener("drop",e=>{e.preventDefault();openAll(e.dataTransfer.files)});
new ResizeObserver(paint).observe($("stage"));
go("adj");list();
store("readonly",a=>a.getAll()).then(l=>{ // 지난번에 가져온 사진 이어 보기
  ready=true;if(!l.length)return status();
  for(const i of l){i.saved=true;if(i.edit?.C?.date>2)i.edit.C.date=1} // 없앤 "심플" 각인은 필름으로
  const key=i=>i.id.split("-");l.sort((a,b)=>key(b)[0]-key(a)[0]||key(a)[1]-key(b)[1]);
  files=[...files,...l];list();
}).catch(()=>{ready=true;status()});
setTimeout(()=>{if(!ready){ready=true;status()}},2000); // 보관함이 늦게 열려도 첫 화면은 보이게
// 개인 주소에 올렸을 때만: 홈 화면 아이콘과 인터넷 없이 쓰기
if(!FRAMED&&location.protocol==="https:"){
  for(const[rel,href]of[["manifest","manifest.json"],["apple-touch-icon","icon-180.png?v=26"],["icon","icon-512.png"]]){const l=document.createElement("link");l.rel=rel;l.href=href;document.head.append(l)}
  navigator.serviceWorker?.register("sw.js").catch(()=>{});
}
