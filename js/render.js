/* 보정 계산. 화면(미리보기)과 내보내기가 똑같이 이 파일의 계산을 쓴다 */
"use strict";
const RAD=Math.PI/180;
/* ---------- 계산: 카메라를 돌려 다시 찍은 것처럼 변환 ----------
   좌표는 사진 중심이 (0,0), 긴 변의 길이가 1. F는 초점거리: 촬영 정보에 있으면 그 값, 없으면 일반적인 폰 렌즈로 본다 */
const PHONE=.75;let F=PHONE,lensKnown=false;
function matrix(a){
  const r=a.roll*RAD,p=a.pitch*RAD,y=a.yaw*RAD;
  const cr=Math.cos(r),sr=Math.sin(r),cp=Math.cos(p),sp=Math.sin(p),cy=Math.cos(y),sy=Math.sin(y);
  return [cr*cy-sr*sp*sy,-sr*cp,cr*sy+sr*sp*cy, sr*cy+cr*sp*sy,cr*cp,sr*sy-cr*sp*cy, -cp*sy,sp,cp*cy];
}
function fwd(m,x,y){const z=(m[6]*x+m[7]*y)/F+m[8];return[(m[0]*x+m[1]*y+m[2]*F)/z,(m[3]*x+m[4]*y+m[5]*F)/z]}
function inv(m,u,v){const z=(m[2]*u+m[5]*v)/F+m[8];return[(m[0]*u+m[3]*v+m[6]*F)/z,(m[1]*u+m[4]*v+m[7]*F)/z]}

// 변환된 사각형 안에 들어가는 가장 큰(정한 비율의) 사각형
function cropBox(m,w,h,rw,rh){
  const q=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(p=>fwd(m,p[0],p[1]));
  const E=q.map((p,i)=>{const n=q[(i+1)%4],a=n[1]-p[1],b=p[0]-n[0];
    return[a,b,Math.abs(a)*rw/2+Math.abs(b)*rh/2,a*p[0]+b*p[1]]});
  let best=0,pts=[];
  const det=(a,b,c)=>a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);
  for(let skip=0;skip<4;skip++){
    const e=E.filter((_,i)=>i!==skip),D=det(...e);
    if(Math.abs(D)<1e-9)continue;
    const sol=k=>det(...e.map(r=>{const c=r.slice(0,3);c[k]=r[3];return c}))/D;
    const x=sol(0),y=sol(1),s=sol(2);
    if(s<=0||E.some(r=>r[0]*x+r[1]*y+r[2]*s>r[3]+1e-7))continue;
    if(s>best+1e-6){best=s;pts=[[x,y]]}else if(s>best-1e-6)pts.push([x,y]);
  }
  const cx=pts.reduce((t,p)=>t+p[0],0)/pts.length,cy=pts.reduce((t,p)=>t+p[1],0)/pts.length;
  return{x:cx-rw*best/2,y:cy-rh*best/2,w:rw*best,h:rh*best};
}

// 결과의 y0~y1 줄을 채운다
function warp(S,D,W,H,y0,y1,m,box){
  const L=S.L||Math.max(S.w,S.h),sw=S.w,sh=S.h,ox=S.cx??sw/2,oy=S.cy??sh/2,sd=S.data,du=box.w/W,dv=box.h/H;
  for(let y=y0;y<y1;y++){
    const v=box.y+(y+.5)*dv;let o=(y-y0)*W*4;
    for(let x=0;x<W;x++,o+=4){
      const u=box.x+(x+.5)*du,z=(m[2]*u+m[5]*v)/F+m[8];
      let X=((m[0]*u+m[3]*v+m[6]*F)/z)*L+ox-.5,Y=((m[1]*u+m[4]*v+m[7]*F)/z)*L+oy-.5;
      if(X<-1||Y<-1||X>sw||Y>sh){D[o]=D[o+1]=D[o+2]=D[o+3]=255;continue}
      X=X<0?0:X>sw-1?sw-1:X;Y=Y<0?0:Y>sh-1?sh-1:Y;
      const xi=X|0,yi=Y|0,fx=X-xi,fy=Y-yi,i=(yi*sw+xi)*4,r=xi<sw-1?4:0,b=yi<sh-1?sw*4:0;
      const a1=(1-fx)*(1-fy),a2=fx*(1-fy),a3=(1-fx)*fy,a4=fx*fy;
      for(let c=0;c<4;c++)D[o+c]=sd[i+c]*a1+sd[i+r+c]*a2+sd[i+b+c]*a3+sd[i+b+r+c]*a4;
    }
  }
}

/* ---------- 색 보정 ---------- */
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4, gam=v=>v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;
const smooth=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
function tables(c){
  const ex=2**(c.exp/50),t=c.temp/100,g=c.tint/100;
  const lut=k=>{const o=new Float32Array(256),w=Math.max(0,Math.min(1,Math.log2(k)));
    for(let i=0;i<256;i++){const x=lin(i/255)*k;let y=Math.min(1,x);
      if(w>0&&x>.6){const s=.6+.4*(1-Math.exp(-(x-.6)/.4))/(1-Math.exp(-(k-.6)/.4));y+=(s-y)*w}
      o[i]=gam(y)}return o};
  const gain=new Float32Array(256),L=lut(ex);
  for(let i=0;i<256;i++){const b=L[i];gain[i]=2**(c.hl/100*.7*smooth(.4,1,b)+c.sh/100*.9*(1-smooth(0,.6,b)))}
  const cur=new Float32Array(1025),k=c.con/100;
  for(let i=0;i<=1024;i++){const v=i/1024;cur[i]=k>=0?v+(v*v*(3-2*v)-v)*k*.8:.5+(v-.5)*(1+k*.5)}
  return{R:lut(ex*2**(.3*t+.08*g)),G:lut(ex*2**(-.16*g)),B:lut(ex*2**(-.4*t+.08*g)),L,gain,cur,sat:1+c.sat/100,vib:c.vib/100,clar:c.clar/100*.7,vig:(c.vig||0)/100,grain:(c.grain||0)/100*.14,cell:6**((c.gsize??25)/100)/3000,rough:(c.grough??50)/100};
}
// 그레인: 늘 같은 알갱이가 사진의 같은 자리에 놓여, 미리보기와 저장한 사진이 같다
function noise(){if(noise.t)return noise.t;let s=20271;const R=()=>(s=s*48271%2147483647)/2147483647,t=new Float32Array(512*512);
  for(let i=0;i<t.length;i++)t[i]=(R()+R()+R()+R()-2)*1.9;return noise.t=t}
function grainAt(Z,x,y){const a=Math.floor(x),b=Math.floor(y),f=x-a,g=y-b,i=a&511,j=(b&511)*512,k=i+1&511,l=(b+1&511)*512;return(Z[j+i]*(1-f)+Z[j+k]*f)*(1-g)+(Z[l+i]*(1-f)+Z[l+k]*f)*g}
// 주변 밝기 지도: 사진을 작은 칸으로 나눠 평균 밝기를 구한다
function baseMap(D,W,H){
  const k=48/Math.max(W,H),w=Math.max(2,Math.round(W*k)),h=Math.max(2,Math.round(H*k)),s=new Float32Array(w*h),n=new Float32Array(w*h);
  for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){const i=(y*W+x)*4,j=(y*h/H|0)*w+(x*w/W|0);s[j]+=D[i]*.3+D[i+1]*.59+D[i+2]*.11;n[j]++}
  for(let i=0;i<s.length;i++)s[i]/=n[i]||1;
  const o=new Float32Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let t=0,q=0;
    for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const X=x+a,Y=y+b;if(X<0||Y<0||X>=w||Y>=h)continue;const g=(2-Math.abs(a))*(2-Math.abs(b));t+=s[Y*w+X]*g;q+=g}
    o[y*w+x]=t/q}
  return{w,h,o};
}
function color(I,O,W,H,y0,y1,T,M,V=[0,0,1,1],P){ // V: 전체에서 지금 그리는 부분(왼쪽, 위, 너비, 높이), P: 그 부분의 사진 속 자리
  const{R,G,B,L,gain,cur,sat,vib,clar,vig,grain,cell,rough}=T,Z=grain&&noise(),amp=grain&&grain*Math.min(1,cell/(P.w/W)),amp2=grain&&grain*Math.min(1,cell*2.7/(P.w/W)),row=new Float32Array(M.w);
  for(let y=y0;y<y1;y++){
    const fy=Math.max(0,Math.min(M.h-1.001,(V[1]+(y+.5)/H*V[3])*M.h-.5)),j=fy|0,q=fy-j;
    for(let i=0;i<M.w;i++)row[i]=M.o[j*M.w+i]*(1-q)+M.o[(j+1)*M.w+i]*q;
    let p=(y-y0)*W*4;
    for(let x=0;x<W;x++,p+=4){
      const fx=Math.max(0,Math.min(M.w-1.001,(V[0]+(x+.5)/W*V[2])*M.w-.5)),i=fx|0,m=(row[i]+(row[i+1]-row[i])*(fx-i))|0,g=gain[m];
      let r=R[I[p]]*g,e=G[I[p+1]]*g,b=B[I[p+2]]*g;
      if(clar){const l=r*.3+e*.59+b*.11,z=l<1?clar*(l-L[m]*g)*4*l*(1-l):0;r+=z;e+=z;b+=z}
      r=cur[(r<0?0:r>1?1:r)*1024|0];e=cur[(e<0?0:e>1?1:e)*1024|0];b=cur[(b<0?0:b>1?1:b)*1024|0];
      const l=r*.3+e*.59+b*.11,hi=r>e?(r>b?r:b):(e>b?e:b),lo=r<e?(r<b?r:b):(e<b?e:b);
      const f=Math.max(0,sat*(1+vib*(1-(hi>0?(hi-lo)/hi:0))));
      let q8=255;if(vig){const X=2*(V[0]+(x+.5)/W*V[2])-1,Y=2*(V[1]+(y+.5)/H*V[3])-1;q8*=2**(-1.5*vig*smooth(.15,1,(X*X+Y*Y)/2))}
      let g8=0;if(grain){const X=(P.x+(x+.5)/W*P.w)/cell,Y=(P.y+(y+.5)/H*P.h)/cell;g8=(grainAt(Z,X,Y)*(1-.6*rough)*amp+grainAt(Z,X/2.7+91.3,Y/2.7+37.7)*rough*amp2)*(.35+2.6*l*(1-l))*255}
      O[p]=(l+(r-l)*f)*q8+g8;O[p+1]=(l+(e-l)*f)*q8+g8;O[p+2]=(l+(b-l)*f)*q8+g8;O[p+3]=255;
    }
  }
}
