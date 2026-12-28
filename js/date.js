/* 찍은 날짜 각인. 카메라가 새기던 자리 그대로: 가로 사진은 오른쪽 아래, 세로 사진은 카메라를 돌려 찍은 것이므로 왼쪽 아래에 세로로. 얹기만 하므로 언제든 뺄 수 있다 */
"use strict";
const STAMPS=["없음","필름","디카"];
let shotAt=""; // 사진에 적혀 있는 찍은 시각 "2026-12-28T14:30". 없으면 빈칸
const two2=n=>String(n).padStart(2,"0"), nowAt=()=>{const d=new Date();return`${d.getFullYear()}-${two2(d.getMonth()+1)}-${two2(d.getDate())}T${two2(d.getHours())}:${two2(d.getMinutes())}`};
function readShotAt(){let t="";try{if(exif){const o=shotInfo(new DataView(exif.buffer,exif.byteOffset,exif.byteLength),10);t=o.date||o.saved||""}}catch(e){}
  const m=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/.exec(t);shotAt=m&&+m[1]&&+m[2]?`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`:""}
const stampAt=()=>C.when||shotAt;
/* 숫자 모양은 글꼴 없이 직접 그린다. 어느 기기에서 저장해도 똑같이 나온다 */
const SEG={0:"abcdef",1:"bc",2:"abged",3:"abgcd",4:"fgbc",5:"afgcd",6:"afgedc",7:"abc",8:"abcdefg",9:"abcdfg"};
/* 점 글자: 폭과 일곱 줄 */
const DOT={0:[5,"0e11111111110e"],1:[5,"040c040404040e"],2:[5,"0e11010608101f"],3:[5,"0e11010601110e"],4:[5,"02060a121f0202"],5:[5,"1f101e0101110e"],6:[5,"0608101e11110e"],7:[5,"1f010204080808"],8:[5,"0e11110e11110e"],9:[5,"0e11110f01020c"],"'":[2,"03030102000000"],"年":[5,"080f120f0a1f02"],"月":[5,"0f090f090f0911"],"日":[4,"0f09090f09090f"]};
function filmText(x,t,h){ // 일곱 토막 숫자. 토막 끝이 비스듬하고 사이가 살짝 벌어진다. 폭을 돌려준다
  const w=h*.56,g=h*.25,k=h*.155,e=h*.006,q=k*.35;let X=0;
  const P=(...a)=>{x.beginPath();for(let i=0;i<a.length;i+=2)x.lineTo(a[i],a[i+1]);x.closePath();x.fill()};
  for(const c of t){if(c===" "){X+=h*.83;continue}
    if(c==="'"){const r=X-h*.1,l=r-k*.95;P(l+k*.1,-h*.08,r,-h*.08,r,h*.12,l+k*.3,h*.27,l-k*.1,h*.27,l+k*.1,h*.1);continue}
    const L=X,R=X+w,M=h/2,B=h,m=k/2;
    const D={a:[L+q+e,0,R-q-e,0,R-k-e,k,L+k+e,k],d:[L+k+e,B-k,R-k-e,B-k,R-q-e,B,L+q+e,B],g:[L+m+e,M,L+k+e,M-m,R-k-e,M-m,R-m-e,M,R-k-e,M+m,L+k+e,M+m],
      f:[L,q+e,L+q*.6,q*.6+e,L+k,k+e,L+k,M-m-e,L+m,M-e,L,M-m*.6-e],b:[R,q+e,R-q*.6,q*.6+e,R-k,k+e,R-k,M-m-e,R-m,M-e,R,M-m*.6-e],
      e:[L,B-q-e,L+q*.6,B-q*.6-e,L+k,B-k-e,L+k,M+m+e,L+m,M+e,L,M+m*.6+e],c:[R,B-q-e,R-q*.6,B-q*.6-e,R-k,B-k-e,R-k,M+m+e,R-m,M+e,R,M+m*.6+e]};
    for(const s of SEG[c])P(...D[s]);X+=w+g}
  return X-g}
function dotText(x,t,h){ // 동그란 점을 찍어 만든 글자
  const p=h/7;let X=0;for(const c of t){if(c===" "){X+=p*6;continue}const[n,b]=DOT[c];for(let r=0;r<7;r++){const v=parseInt(b.slice(r*2,r*2+2),16);for(let i=0;i<n;i++)if(v>>n-1-i&1){x.beginPath();x.arc(X+(i+.5)*p,(r+.5)*p,p*.45,0,7);x.fill()}}X+=p*(n+(c==="'"?1.4:1))}return X-p}
function stampText(kind,at){const[y,m,a]=at.split("T")[0].split("-"),n=y.slice(2);return kind===1?`${m} ${a} '${n}`:`'${n}年 ${m}月${a}日`}
let lastStamp=null;
/* 가로 W, 세로 H인 완성 사진에 얹을 각인 그림과 놓을 자리. 필름은 빛이 타들어 간 것이라 사진에 빛을 더하고(add), 디카는 점을 그대로 얹는다 */
function makeStamp(W,H,kind=C.date,at=stampAt()){
  if(!kind||!at)return null;const key=[W,H,kind,at].join();if(lastStamp?.key===key)return lastStamp;
  const film=kind===1,s=Math.min(W,H),l=Math.max(W,H),up=H>W,h=Math.max(4,s*(film?.0277:.0267)),pad=Math.ceil(h*.9),t=stampText(kind,at),draw=film?filmText:dotText;
  const c=lastStamp?.c||document.createElement("canvas");c.width=c.height=1;let x=c.getContext("2d");const w=Math.ceil(draw(x,t,h)),cw=w+pad*2,ch=Math.ceil(h)+pad*2;
  c.width=up?ch:cw;c.height=up?cw:ch;x=c.getContext("2d");
  const put=(col,blur,sh)=>{x.save();if(up){x.translate(ch,0);x.rotate(Math.PI/2)}x.translate(pad,pad);if(film)x.transform(1,0,-.08,1,h*.08,0);x.shadowColor=sh||"transparent";x.shadowBlur=blur;x.fillStyle=col;draw(x,t,h);x.restore()};
  if(film){put("rgba(255,50,36,.5)",h*.5,"rgba(255,40,24,.55)");put("rgba(255,66,54,.8)",h*.14,"rgba(255,66,54,1)")}
  else{put("#f3df45",h*.08,"rgba(240,210,50,.8)");put("rgba(255,250,190,.3)",0)}
  const side=s*(film?.114:.093),end=l*(film?.2175:.1475); // 예시 사진에서 잰 자리
  return lastStamp={key,c,add:film,w:c.width,h:c.height,x:Math.round(up?side-pad:W-end-w-pad),y:Math.round(up?H-end-w-pad:H-side-h-pad)}}
const putStamp=(x,s,...a)=>{x.save();if(s.add)x.globalCompositeOperation="screen";x.drawImage(s.c,...a);x.restore()};
/* 화면에 그린다. V: 전체에서 지금 보이는 부분 */
function drawStamp(x,W,H,V){const fw=V?W/V[2]:W,fh=V?H/V[3]:H,s=makeStamp(Math.round(fw),Math.round(fh));if(s)putStamp(x,s,s.x-(V?V[0]*fw:0),s.y-(V?V[1]*fh:0))}
/* 저장할 때: 각인 그림의 점을 뽑아 작업 공간에 넘긴다 */
function stampPixels(W,H){const s=makeStamp(W,H);if(!s)return null;const data=s.c.getContext("2d").getImageData(0,0,s.w,s.h).data;s.c.width=s.c.height=1;lastStamp=null;return{data,add:s.add,x:s.x,y:s.y,w:s.w,h:s.h}}
function layStamp(D,W,y0,h,s){ // 띠(D)의 y0~y0+h 줄에 각인을 얹는다
  for(let y=Math.max(y0,s.y);y<Math.min(y0+h,s.y+s.h);y++)for(let x=Math.max(0,s.x);x<Math.min(W,s.x+s.w);x++){const i=((y-s.y)*s.w+x-s.x)*4,a=s.data[i+3]/255;if(!a)continue;const o=((y-y0)*W+x)*4;for(let c=0;c<3;c++){const v=s.data[i+c];D[o+c]+=s.add?v*(1-D[o+c]/255)*a:(v-D[o+c])*a}}}

/* 고르는 자리 */
document.querySelector("[data-p=date]").innerHTML=`<div id="stamps">${STAMPS.map((t,i)=>`<button data-stamp="${i}" aria-label="${t}"><canvas width="186" height="124"></canvas></button>`).join("")}</div><div id="whenl"><input type="datetime-local" id="when" aria-label="날짜"></div>`;
function dateUI(){
  document.querySelectorAll("[data-stamp]").forEach((b,i)=>b.setAttribute("aria-pressed",i===C.date));
  $("when").value=stampAt();$("whenl").classList.toggle("off",!C.date);$("when").disabled=!C.date;
  if(opened!=="date")return;const at=stampAt()||nowAt(),cw=document.querySelector("[data-stamp] canvas").clientWidth||104,key=at+cw;if(dateUI.at===key)return;dateUI.at=key;
  document.querySelectorAll("[data-stamp] canvas").forEach((c,i)=>{c.width=cw*3;c.height=123;const x=c.getContext("2d"),W=c.width,H=c.height,g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#3a3f45");g.addColorStop(1,"#15171a");x.fillStyle=g;x.fillRect(0,0,W,H);
    if(!i){x.strokeStyle="#9b9b9b";x.lineWidth=3;x.beginPath();x.moveTo(W/2-14,H/2+14);x.lineTo(W/2+14,H/2-14);x.stroke();return}
    const s=makeStamp(1200,900,i,at),k=Math.min((W+8)/s.w,(H-10)/s.h);putStamp(x,s,(W-s.w*k)/2,(H-s.h*k)/2,s.w*k,s.h*k)});lastStamp=null}
document.querySelectorAll("[data-stamp]").forEach((b,i)=>b.onclick=()=>{if(!src||i===C.date)return;mark();C.date=i;let t="";if(i&&!stampAt()){C.when=nowAt();t="사진에 찍은 날짜가 없어 오늘 날짜를 넣었습니다. 아래에서 바꿀 수 있습니다."}paint();if(t)say(t)});
$("when").onchange=e=>{const v=e.target.value.slice(0,16);if(!src||v===stampAt())return;mark();C.when=v&&v!==shotAt?v:"";paint()};
