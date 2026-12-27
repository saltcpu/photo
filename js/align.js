/* 수평과 수직 찾기 */
"use strict";
/* ---------- 사진에서 곧은 선 찾기 ---------- */
function findLines(){
  const k=Math.min(1,DETECT/Math.max(src.width,src.height)),w=Math.round(src.width*k),h=Math.round(src.height*k);
  const d=shrink(w,h).data,g=new Float32Array(w*h),b=new Float32Array(w*h);
  for(let i=0;i<g.length;i++)g[i]=d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;
    b[i]=(g[i]*4+(g[i-1]+g[i+1]+g[i-w]+g[i+w])*2+g[i-w-1]+g[i-w+1]+g[i+w-1]+g[i+w+1])/16}
  const mag=new Float32Array(w*h),ang=new Float32Array(w*h),buckets=Array.from({length:64},()=>[]);
  for(let y=3;y<h-3;y++)for(let x=3;x<w-3;x++){const i=y*w+x;
    const gx=b[i+1]-b[i-1],gy=b[i+w]-b[i-w],q=Math.hypot(gx,gy);
    if(q>5){mag[i]=q;ang[i]=Math.atan2(gy,gx);buckets[Math.min(63,q/2|0)].push(i)}}
  const L=Math.max(w,h),out=[],tol=Math.cos(.35),nb=[-1,1,-w,w,-w-1,-w+1,w-1,w+1];
  for(let k=63;k>=0;k--)for(const seed of buckets[k]){
    if(!mag[seed])continue;
    let cx=Math.cos(ang[seed]),cy=Math.sin(ang[seed]);
    const list=[seed],ms=[mag[seed]];mag[seed]=0;
    for(let n=0;n<list.length;n++)for(const t of nb){const j=list[n]+t;
      if(!mag[j])continue;
      const c=Math.cos(ang[j]),s=Math.sin(ang[j]);
      if((c*cx+s*cy)<tol*Math.hypot(cx,cy))continue;
      list.push(j);ms.push(mag[j]);mag[j]=0;cx+=c;cy+=s}
    if(list.length<30)continue;
    let W=0,mx=0,my=0,xx=0,yy=0,xy=0;
    list.forEach((j,n)=>{const q=ms[n];W+=q;mx+=q*(j%w);my+=q*(j/w|0)});mx/=W;my/=W;
    list.forEach((j,n)=>{const q=ms[n],x=j%w-mx,y=(j/w|0)-my;xx+=q*x*x;yy+=q*y*y;xy+=q*x*y});
    const t=.5*Math.atan2(2*xy,xx-yy),c=Math.cos(t),s=Math.sin(t);
    let lo=0,hi=0;
    for(const j of list){const p=(j%w-mx)*c+((j/w|0)-my)*s;if(p<lo)lo=p;if(p>hi)hi=p}
    const len=hi-lo,sd=Math.sqrt(Math.max(0,(xx*s*s-2*xy*s*c+yy*c*c)/W));
    if(len<L*.035||sd>1.8||len<sd*12)continue;
    const vert=Math.abs(s)>Math.abs(c);
    out.push({v:vert,len:len/L,p:[(mx+lo*c-w/2+.5)/L,(my+lo*s-h/2+.5)/L,(mx+hi*c-w/2+.5)/L,(my+hi*s-h/2+.5)/L]});
  }
  return out.sort((a,b)=>b.len-a.len).slice(0,350);
}
function slope(m,s){ // 똑바른 상태에서 벗어난 정도(탄젠트)
  const a=fwd(m,s.p[0],s.p[1]),b=fwd(m,s.p[2],s.p[3]),dx=b[0]-a[0],dy=b[1]-a[1];
  return s.v?-dx/(dy||1e-9):dy/(dx||1e-9);
}
/* 자동 맞추기: 사진 속 선을 세로 기둥, 가로 방향, 깊이 방향(서로 직각인 세 방향)으로 나눠 카메라가 기운 각도를 찾는다.
   멀어지면서 비스듬해 보이는 선을 수평선으로 착각하지 않게 하려는 것 */
let note="";
const spin=(a,t)=>{const m=matrix({...a,yaw:0}),c=Math.cos(t*RAD),s=Math.sin(t*RAD);return[c*m[0]+s*m[6],c*m[1]+s*m[7],c*m[2]+s*m[8],m[3],m[4],m[5],c*m[6]-s*m[0],c*m[7]-s*m[1],c*m[8]-s*m[2]]};
const angles=m=>({roll:Math.atan2(-m[1],m[4])/RAD,pitch:Math.asin(m[7])/RAD,yaw:Math.atan2(-m[6],m[8])/RAD});
function off(l,m,k){ // 선이 k번째 방향에서 벗어난 정도(사인 값의 제곱)
  const z=m[k+2],x=m[k]*F-l.x*z,y=m[k+1]*F-l.y*z,c=l.dx*y-l.dy*x;return c*c/(x*x+y*y+1e-12)}
function solveLines(l){
  const all=l.reduce((t,s)=>t+s.len,0)||1;
  const score=(a,t,deg)=>{const m=spin(a,t),q=Math.tan(deg*RAD)**2;let v=0;
    for(const s of l){const w=q+s.n,e0=off(s,m,3),e1=off(s,m,0),e2=off(s,m,6);v+=s.len*Math.max(w/(e0+w),.75*w/(Math.min(e1,e2)+w))}
    return v-all*(.05*(a.roll/20)**2+.05*(a.pitch/20)**2)};
  const top=[],few=l.slice(0,130),big=few.reduce((t,s)=>t+s.len,0),q=Math.tan(3*RAD)**2;
  for(let r=-20;r<=20;r+=2)for(let p=-27;p<=27;p+=3){const a={roll:r,pitch:p},m0=spin(a,0),V=few.map(s=>{const w=q+s.n;return w/(off(s,m0,3)+w)});let bt=0,bv=-1;
    for(let t=-45;t<45;t+=5){const m=spin(a,t);let v=0;for(let i=0;i<few.length;i++){const s=few[i],w=q+s.n;v+=s.len*Math.max(V[i],.75*w/(Math.min(off(s,m,0),off(s,m,6))+w))}if(v>bv){bv=v;bt=t}}
    top.push({r,p,t:bt,v:bv-big*(.05*(r/20)**2+.05*(p/20)**2)})}
  top.sort((a,b)=>b.v-a.v);const pick=[];for(const c of top){if(pick.every(d=>Math.abs(d.r-c.r)>3||Math.abs(d.p-c.p)>4||Math.abs(d.t-c.t)>8))pick.push(c);if(pick.length>7)break}
  let best=null;
  for(const c of pick){const x=[c.r,c.p,c.t];let bs;
    for(const deg of[2.5,1.2]){const f=()=>score({roll:x[0],pitch:x[1]},x[2],deg);bs=f();
      for(let step=2;step>.02;){let moved=false;for(let k=0;k<3;k++)for(const d of[-step,step]){x[k]+=d;const v=Math.abs(x[0])<=40&&Math.abs(x[1])<=30?f():-1;if(v>bs){bs=v;moved=true}else x[k]-=d}if(!moved)step/=2}}
    if(!best||bs>best.v)best={v:bs,a:{roll:x[0],pitch:x[1]},t:x[2]}}
  best.v/=all;return best;
}
function level(l){ // 세로 기둥이 부족할 때: 가장 긴 가로선(지평선 등)만 보고 기울기를 정한다
  const h=l.filter(s=>Math.abs(s.dy)<Math.sin(22*RAD)),at=(r,deg)=>{const q=Math.tan(deg*RAD)**2;let t=0;for(const s of h){const e=Math.tan(Math.atan2(s.dy*Math.sign(s.dx||1),Math.abs(s.dx))+r*RAD);t+=s.len**1.5*q/(e*e+q)}return t*(1-.3*(r/20)**2)};
  let r=0,v=at(0,1.5);for(let x=-20;x<=20;x+=.5){const t=at(x,1.5);if(t>v){v=t;r=x}}
  for(let st=.25;st>.01;st/=2)for(const d of[-st,st])while(at(r+d,.6)>at(r,.6))r+=d;
  const on=h.filter(s=>Math.abs(Math.atan2(s.dy*Math.sign(s.dx||1),Math.abs(s.dx))/RAD+r)<.8),sum=on.reduce((t,s)=>t+s.len,0),long=Math.max(0,...on.map(s=>s.len));
  return sum>(Math.abs(r)>10?.5:.25)&&long>.12?r:null;
}
function auto(mode){ // r: 가로선을 수평으로(돌리기만), v: 세로선을 수직으로(돌리기+위아래 원근), f: 벽을 정면으로, a: 알아서, l: 카메라가 기운 만큼만 돌리기
  segs=segs||findLines();note="";
  const l=segs.map(s=>{const[a,b,c,d]=s.p,k=Math.hypot(c-a,d-b);return{x:(a+c)/2,y:(b+d)/2,dx:(c-a)/k,dy:(d-b)/k,len:s.len,n:(.5/(s.len*DETECT))**2}});
  if(!l.length)return null;
  let best=null,f0=F;
  for(const f of lensKnown?[F]:[PHONE,.4,.55,1.1,1.8]){F=f;const b=solveLines(l);b.f=f;if(!best||b.v>best.v+(best.f===PHONE?.04:0))best=b}
  F=best.f;
  const m=spin(best.a,best.t),lim=s=>Math.sin(1.2*RAD)**2+s.n*2,sum=[0,0,0];let n=0,near=0,xs=[];
  for(const s of l){const e=[off(s,m,0),off(s,m,3),off(s,m,6)],k=e.indexOf(Math.min(...e));if(e[1]<Math.sin(25*RAD)**2)near+=s.len;if(e[k]<lim(s)){sum[k]+=s.len;if(k===1){n++;xs.push(s.x)}}}
  const posts=(n>=3&&sum[1]>.25||n>1&&sum[1]>.6)&&sum[1]>.4*near&&Math.max(...xs)-Math.min(...xs)>.12;
  if(!posts){F=f0;const r=level(l);if(r===null)return null;if(mode!=="r"&&mode!=="l")note="세로로 곧은 선이 적어 수평만 맞췄습니다.";return{...zeroA(),roll:r}}
  if(mode==="r"&&sum[0]>.25&&sum[0]>sum[2]*1.5&&Math.abs(best.t)<20){ // 벽의 가로선이 뚜렷하면, 보이는 가로선들의 가운데 기울기를 수평으로
    const g=l.filter(s=>{const e=off(s,m,0);return e<lim(s)&&e<=off(s,m,3)&&e<=off(s,m,6)}).map(s=>[Math.atan(s.dy/s.dx)/RAD,s.len]).sort((a,b)=>a[0]-b[0]);
    let k=g.reduce((t,x)=>t+x[1],0)/2;const mid=g.find(x=>(k-=x[1])<=0);F=f0;return{...zeroA(),roll:-mid[0]}}
  if(mode==="r"||mode==="l"){F=f0;return{...zeroA(),roll:Math.atan2(m[3],m[4])/RAD}} // 가로선이 비스듬히 멀어지는 장면은 카메라 기울기로
  // 정면에 가까운 벽이면 좌우 원근까지 맞춘다
  let t=best.t,A0=sum[0],B0=sum[2];if(mode==="f"&&B0>A0*1.3){t+=t>0?-90:90;[A0,B0]=[B0,A0]}
  const face=angles(spin(best.a,t)),fits=KEYS.every(k=>Math.abs(face[k])<=LIMIT[k]);
  if(mode==="a"){if(fits&&Math.abs(t)<20&&A0>.5&&A0>B0*2.5)return face}
  else if(mode==="f"){if(fits&&A0>.25)return face;note="정면으로 볼 벽을 찾지 못해 수평과 수직만 맞췄습니다."}
  // 세로선끼리 정확히 나란해지도록 한 번 더 다듬는다
  const x=[Math.asin(m[3])/RAD,Math.max(-30,Math.min(30,Math.atan2(-m[5],m[4])/RAD))],up=l.filter(s=>off(s,m,3)<Math.sin(6*RAD)**2);
  for(const deg of[1.5,.6]){const q=Math.tan(deg*RAD)**2,g=()=>{const k=matrix({roll:x[0],pitch:x[1],yaw:0});let v=0;for(const s of up)v+=s.len*(q+s.n)/(off(s,k,3)+q+s.n);return v};let v=g();
    for(let st=1;st>.01;){let moved=false;for(let k=0;k<2;k++)for(const d of[-st,st]){x[k]+=d;const w=Math.abs(x[k])<=(k?30:45)?g():-1;if(w>v){v=w;moved=true}else x[k]-=d}if(!moved)st/=2}}
  return{roll:x[0],pitch:x[1],yaw:0};
}
// 자동: 정면·수평수직·수평 가운데 사진에 맞는 것을 고른다. 너무 많이 잘리게 되면 한 단계 약하게
function autoFit(){
  const f0=F,[w,h]=half().map(v=>v*2),left=a=>{const b=cropBox(matrix(a),w,h,w,h);return b.w*b.h/(w*h)};
  let a=auto("a"),cut=false;if(!a)return null;const none=KEYS.every(k=>Math.abs(a[k])<.1);
  if(a.yaw&&left(a)<.5){F=f0;a=auto("v");cut=true}
  if((a.pitch||a.yaw)&&left(a)<.5){F=f0;a=auto("l");cut=true}
  if(!none)note=cut?`사진이 너무 많이 잘리지 않게 ${a.pitch?"수평과 수직만":"수평만"} 맞췄습니다.`:a.yaw?"정면으로 맞췄습니다.":a.pitch?"수평과 수직을 맞췄습니다.":note||"수평을 맞췄습니다.";else note="";
  return a;
}
// 사용자가 그은 선에 맞추기 (최소제곱)
function solveGuides(){
  const free=guides.length===1?["roll"]:KEYS;
  let a=guides.length===1?{...base}:{roll:0,pitch:0,yaw:0};
  const res=a=>{const m=matrix(a);return[...guides.map(g=>Math.atan(slope(m,g))),...(free.length>1?KEYS.map(k=>.01*a[k]*RAD):[])]};
  const sum=r=>r.reduce((t,x)=>t+x*x,0);
  let r=res(a),lam=1e-4;
  for(let it=0;it<60;it++){
    const J=free.map(k=>{const q=res({...a,[k]:a[k]+.01});return q.map((x,i)=>(x-r[i])/.01)}),n=free.length;
    const M=J.map((x,i)=>[...J.map((y,j)=>x.reduce((t,v,k)=>t+v*y[k],0)*(i===j?1+lam:1)),-x.reduce((t,v,k)=>t+v*r[k],0)]);
    for(let i=0;i<n;i++){const p=M[i][i]||1e-12;for(let j=i;j<=n;j++)M[i][j]/=p;
      for(let k=0;k<n;k++)if(k!==i){const f=M[k][i];for(let j=i;j<=n;j++)M[k][j]-=f*M[i][j]}}
    const b={...a};free.forEach((k,i)=>b[k]=Math.max(-LIMIT[k],Math.min(LIMIT[k],a[k]+M[i][n])));
    const q=res(b);if(sum(q)<sum(r)){a=b;r=q;lam/=5}else lam*=10;
  }
  return a;
}
