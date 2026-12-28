/* 찍은 날짜 각인: 필름카메라처럼 사진 오른쪽 아래에 날짜를 새긴다. 사진 위에 얹기만 하므로 언제든 뺄 수 있다 */
"use strict";
const STAMPS=["없음","필름","디카","심플"];
let shotAt=""; // 사진에 적혀 있는 찍은 시각 "2026-12-28T14:30". 없으면 빈칸
const two2=n=>String(n).padStart(2,"0"), nowAt=()=>{const d=new Date();return`${d.getFullYear()}-${two2(d.getMonth()+1)}-${two2(d.getDate())}T${two2(d.getHours())}:${two2(d.getMinutes())}`};
function readShotAt(){let t="";try{if(exif){const o=shotInfo(new DataView(exif.buffer,exif.byteOffset,exif.byteLength),10);t=o.date||o.saved||""}}catch(e){}
  const m=/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d)/.exec(t);shotAt=m&&+m[1]&&+m[2]?`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}`:""}
const stampAt=()=>C.when||shotAt;
/* 숫자 모양은 글꼴 없이 직접 그린다. 어느 기기에서 저장해도 똑같이 나온다 */
const SEG={0:"abcdef",1:"bc",2:"abged",3:"abgcd",4:"fgbc",5:"afgcd",6:"afgedc",7:"abc",8:"abcdefg",9:"abcdfg"};
const DOT={0:"0e11151915110e",1:"040c040404040e",2:"0e11010204081f",3:"1f02040201110e",4:"02060a121f0202",5:"1f101e0101110e",6:"0608101e11110e",7:"1f010204080808",8:"0e11110e11110e",9:"0e11110f01020c","/":"01010204081010",":":"00040400040400"};
function filmText(x,t,h){ // 일곱 토막 숫자. 폭을 돌려준다
  const w=h*.52,g=h*.24,k=h*.115,e=k*.18;let X=0;
  const bar=(a,b,c,d)=>{const v=a===c;x.beginPath();if(v){x.moveTo(a,b+e);x.lineTo(a+k/2,b+k/2+e);x.lineTo(a+k/2,d-k/2-e);x.lineTo(a,d-e);x.lineTo(a-k/2,d-k/2-e);x.lineTo(a-k/2,b+k/2+e)}else{x.moveTo(a+e,b);x.lineTo(a+k/2+e,b-k/2);x.lineTo(c-k/2-e,b-k/2);x.lineTo(c-e,b);x.lineTo(c-k/2-e,b+k/2);x.lineTo(a+k/2+e,b+k/2)}x.closePath();x.fill()};
  for(const c of t){if(c===" "){X+=h*.42;continue}if(c==="'"){bar(X+k/2,0,X+k/2,h*.3);X+=k+g*.7;continue}
    const l=X+k/2,r=X+w-k/2,T=k/2,M=h/2,B=h-k/2;for(const s of SEG[c])({a:()=>bar(l,T,r,T),b:()=>bar(r,T,r,M),c:()=>bar(r,M,r,B),d:()=>bar(l,B,r,B),e:()=>bar(l,M,l,B),f:()=>bar(l,T,l,M),g:()=>bar(l,M,r,M)})[s]();X+=w+g}
  return X-g}
function dotText(x,t,h){const p=h/7;let X=0;for(const c of t){if(c===" "){X+=p*4;continue}for(let r=0;r<7;r++){const v=parseInt(DOT[c].slice(r*2,r*2+2),16);for(let i=0;i<5;i++)if(v>>4-i&1)x.fillRect(X+i*p,r*p,p*1.03,p*1.03)}X+=p*6}return X-p}
const plainText=(x,t,h)=>{x.font=`500 ${h*1.3}px -apple-system,"Helvetica Neue",Arial,sans-serif`;x.textBaseline="alphabetic";x.fillText(t,0,h);return x.measureText(t).width};
function stampText(kind,at){const[d,t]=at.split("T"),[y,m,a]=d.split("-");return kind===1?`'${y.slice(2)} ${m} ${a}`:kind===2?`${y}/${m}/${a} ${t}`:`${y}. ${m}. ${a}`}
let lastStamp=null;
/* 가로 W, 세로 H인 완성 사진에 얹을 각인 그림과 놓을 자리 */
function makeStamp(W,H,kind=C.date,at=stampAt()){
  if(!kind||!at)return null;const key=[W,H,kind,at].join();if(lastStamp?.key===key)return lastStamp;
  const s=Math.min(W,H),h=Math.max(4,s*[0,.042,.036,.026][kind]),pad=Math.ceil(h*1.1),t=stampText(kind,at),draw=[0,filmText,dotText,plainText][kind];
  const c=lastStamp?.c||document.createElement("canvas");c.width=c.height=1;let x=c.getContext("2d");const w=Math.ceil(draw(x,t,h));
  c.width=w+pad*2+Math.ceil(h*.2);c.height=Math.ceil(h)+pad*2;x=c.getContext("2d");
  const put=(col,blur,sh)=>{x.save();x.translate(pad,pad);if(kind===1)x.transform(1,0,-.1,1,h*.1,0);x.shadowColor=sh||"transparent";x.shadowBlur=blur;x.fillStyle=col;draw(x,t,h);x.restore()};
  if(kind===1){put("rgba(255,96,20,.55)",h*.75,"rgba(255,80,10,.9)");put("#ff8a35",h*.22,"#ff6a14");put("rgba(255,196,130,.55)",0)}
  else if(kind===2){put("rgba(60,20,0,.55)",h*.16,"rgba(40,10,0,.8)");put("#ffa62e",0)}
  else put("rgba(255,255,255,.94)",h*.35,"rgba(0,0,0,.55)");
  return lastStamp={key,c,w:c.width,h:c.height,x:Math.round(W-s*.055-w-pad),y:Math.round(H-s*.05-h-pad)}}
/* 화면에 그린다. V: 전체에서 지금 보이는 부분 */
function drawStamp(x,W,H,V){const fw=V?W/V[2]:W,fh=V?H/V[3]:H,s=makeStamp(Math.round(fw),Math.round(fh));if(s)x.drawImage(s.c,s.x-(V?V[0]*fw:0),s.y-(V?V[1]*fh:0))}
/* 저장할 때: 각인 그림의 점을 뽑아 작업 공간에 넘긴다 */
function stampPixels(W,H){const s=makeStamp(W,H);if(!s)return null;const data=s.c.getContext("2d").getImageData(0,0,s.w,s.h).data;s.c.width=s.c.height=1;lastStamp=null;return{data,x:s.x,y:s.y,w:s.w,h:s.h}}
function layStamp(D,W,y0,h,s){ // 띠(D)의 y0~y0+h 줄에 각인을 얹는다
  for(let y=Math.max(y0,s.y);y<Math.min(y0+h,s.y+s.h);y++)for(let x=Math.max(0,s.x);x<Math.min(W,s.x+s.w);x++){const i=((y-s.y)*s.w+x-s.x)*4,a=s.data[i+3]/255;if(!a)continue;const o=((y-y0)*W+x)*4;for(let c=0;c<3;c++)D[o+c]+=(s.data[i+c]-D[o+c])*a}}

/* 고르는 자리 */
document.querySelector("[data-p=date]").innerHTML=`<div id="stamps">${STAMPS.map((t,i)=>`<button data-stamp="${i}"><canvas width="156" height="104"></canvas>${t}</button>`).join("")}</div><label id="whenl" for="when"><span>날짜</span><input type="datetime-local" id="when"></label>`;
function dateUI(){
  document.querySelectorAll("[data-stamp]").forEach((b,i)=>b.setAttribute("aria-pressed",i===C.date));
  $("when").value=stampAt();$("whenl").classList.toggle("off",!C.date);$("when").disabled=!C.date;
  if(opened!=="date")return;const at=stampAt()||nowAt();if(dateUI.at===at)return;dateUI.at=at;
  document.querySelectorAll("[data-stamp] canvas").forEach((c,i)=>{const x=c.getContext("2d"),W=c.width,H=c.height,g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#3a3f45");g.addColorStop(1,"#15171a");x.fillStyle=g;x.fillRect(0,0,W,H);
    if(!i){x.strokeStyle="#9b9b9b";x.lineWidth=3;x.beginPath();x.moveTo(W/2-14,H/2+14);x.lineTo(W/2+14,H/2-14);x.stroke();return}
    const s=makeStamp(1200,900,i,at),k=Math.min((W-6)/s.w,(H-10)/s.h);x.drawImage(s.c,(W-s.w*k)/2,(H-s.h*k)/2,s.w*k,s.h*k)});lastStamp=null}
document.querySelectorAll("[data-stamp]").forEach((b,i)=>b.onclick=()=>{if(!src||i===C.date)return;mark();C.date=i;let t="";if(i&&!stampAt()){C.when=nowAt();t="사진에 찍은 날짜가 없어 오늘 날짜를 넣었습니다. 아래에서 바꿀 수 있습니다."}paint();if(t)say(t)});
$("when").onchange=e=>{const v=e.target.value.slice(0,16);if(!src||v===stampAt())return;mark();C.when=v&&v!==shotAt?v:"";paint()};
