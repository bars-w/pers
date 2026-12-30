import {T} from './sculpt.mjs';
import {brocade,side} from './brocade.mjs';
// Depth raster for offline sheets, single-hero inspection and static fallback terrain.
const mat=new T.Matrix4(),vp=new T.Matrix4(),normal=new T.Matrix3(),mv=new T.Matrix4();
let projected=new Float32Array(0);
export function raster(roots,camera,w,h,buf,zbuf){
 buf.fill(0);zbuf.fill(Infinity);camera.updateMatrixWorld();vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);

 for(let root of roots){
  const parade=root.userData.rig?.D.frame!=null;
  root.updateMatrixWorld(true);
  root.traverseVisible(mesh=>{
   if(mesh.name!=='cel')return;
   const g=mesh.geometry,P=g.attributes.position.array,N=g.attributes.normal.array,C=g.attributes.color.array,I=g.index.array;
   const uv=g.attributes.uv?.array,cloth=uv&&brocade();
   if(P.length*2>projected.length)projected=new Float32Array(P.length*2);
   const v=projected,offset=P.length,m=mat.multiplyMatrices(vp,mesh.matrixWorld).elements;
   const nm=normal.getNormalMatrix(mv.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld)).elements;
   for(let j=0;j<P.length;j+=3){
    const x=P[j],y=P[j+1],z=P[j+2],inv=1/(m[3]*x+m[7]*y+m[11]*z+m[15]);
    v[j]=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*inv)*w*.5;
    v[j+1]=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*inv)*h*.5;
    v[j+2]=(m[2]*x+m[6]*y+m[10]*z+m[14])*inv;
    let X=N[j],Y=N[j+1],Z=N[j+2],idx=offset+j;
    let nx=nm[0]*X+nm[3]*Y+nm[6]*Z,ny=nm[1]*X+nm[4]*Y+nm[7]*Z,nz=nm[2]*X+nm[5]*Y+nm[8]*Z;
    const len=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1),d=(-.48*nx+.758*ny+.427*nz)*len;
    if(parade){
     nx*=len;ny*=len;nz*=len;
     if(uv&&uv[j/3*2]===-3){
      for(let q=0;q<3;q++)v[idx+q]=Math.min(255,C[j+q]*(238+25*Math.max(0,nz)));
      continue;
     }
     if(uv&&uv[j/3*2]>.5&&uv[j/3*2+1]>.5){
      v[idx]=Math.min(255,C[j]*350+19);v[idx+1]=Math.min(255,C[j+1]*337+16);v[idx+2]=Math.min(255,C[j+2]*319+9);
      continue;
     }
     const key=-.547*nx+.602*ny+.582*nz;
     const a=Math.max(0,Math.min(1,(key+.23)/.57));
     const material=uv?uv[j/3*2]:-1;
     const brass=material===-2,fur=material>=0&&material<.5&&uv[j/3*2+1]>.5;
     const steel=material>.5;
     const rim=(1-Math.abs(nz))**2*Math.max(0,.78*nx+.65*ny);
     const sky=Math.max(0,.59*nx+.711*ny-.377*nz)**4;
     const spec=Math.max(0,-.309*nx+.355*ny+.882*nz)**(brass?26:14);
     const reflection=2*ny*nz;
     const glint=Math.max(0,1-Math.abs(reflection+.39))**10;
     const light=(brass?.286:.393)+.332*a*a*(3-2*a)+.397*Math.max(0,key)+(brass?.396*Math.max(0,reflection+.15):0);
     const edge=Math.max(0,-nx*.744+ny*.502-nz*.444)**5;
     const cool=(fur?.433:.28)*edge+(steel?.191:0)*glint+.079*Math.max(0,.41*nx-.725*ny+.19*nz)**2;
     const shine=spec*(brass?1.014:steel?.354:fur?.038:.084)+(brass?.72*glint+.024:0);
     const velvet=fur?.19*(1-Math.abs(nz))**3*Math.max(0,ny+.11):0;
     const warm=.838*rim+.616*sky+velvet;
     v[idx]=Math.min(255,255*(C[j]*light+.031*(1-key)+warm+shine+cool*.424));
     v[idx+1]=Math.min(255,255*(C[j+1]*(light-.044)+.012*(1-key)+warm*.696+.867*shine+cool*.606));
     v[idx+2]=Math.min(255,255*(C[j+2]*(light-.051)+.087*(1-key)+warm*.523+.569*shine+cool));
     continue;
    }
    const lit=(.58+.18*Math.min(1,Math.max(0,(d+.35)*1.13))+.19*Math.max(0,d))*255;
    const spec=Math.max(0,d-.86)*95,edge=1-Math.min(1,Math.abs(nz)*len),rim=Math.max(0,nx*.8+ny*.5)*len*edge**3*62,blue=1-d;
    v[idx]=Math.min(255,lit*C[j]+4*blue+rim+spec);
    v[idx+1]=Math.min(255,(lit-6)*C[j+1]+3*blue+rim*.84+.84*spec);
    v[idx+2]=Math.min(255,(lit-1)*C[j+2]+19*blue+rim*1.1+.73*spec);
   }
   for(let i=0;i<I.length;i+=3){
    let a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
    let x0=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),x1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
    if(x1<x0)continue;
    let y0=Math.max(0,Math.ceil(Math.min(ay,by,cy))),y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));if(y1<y0)continue;
    let dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,area=dx*ey-dy*ex;
    if(area===0)continue;
    let udx=ey/area,udy=-ex/area,vdx=-dy/area,vdy=dx/area;
    const ia=a/3*2,ib=b/3*2,ic=c/3*2,printed=uv&&uv[ia]>=0;
    let az=v[a+2],bz=v[b+2]-az,cz=v[c+2]-az,col=0;
    for(let y=y0;y<=y1;y++){
     let u=(x0-ax)*udx+(y-ay)*udy,q=(x0-ax)*vdx+(y-ay)*vdy,o=y*w+x0;
     for(let x=x0;x<=x1;x++,o++,u+=udx,q+=vdx){
      if(u<-.00001||q<-.00001||u+q>1.00001)continue;
      let z=az+bz*u+cz*q;if(z>zbuf[o])continue;
      let s=1-u-q,j=a+offset,k=b+offset,l=c+offset;
      if(printed){
       const fx=(uv[ia]*s+uv[ib]*u+uv[ic]*q)*side,fy=(uv[ia+1]*s+uv[ib+1]*u+uv[ic+1]*q)*side;
       const tex=(fy|0)*side+(fx|0);
       const gain=w>500?cloth[tex*4]/255:(uv[ia+1]>.5?.929:.842);
       s*=gain;
       const d=u*gain,e=q*gain;
       col=0xff000000|((v[j]*s+v[k]*d+v[l]*e)|0)|((v[j+1]*s+v[k+1]*d+v[l+1]*e)<<8)|((v[j+2]*s+v[k+2]*d+v[l+2]*e)<<16);
      }else col=0xff000000|((v[j]*s+v[k]*u+v[l]*q)|0)|((v[j+1]*s+v[k+1]*u+v[l+1]*q)<<8)|((v[j+2]*s+v[k+2]*u+v[l+2]*q)<<16);
      zbuf[o]=z;buf[o]=col;
     }
    }
   }
  })
 }
 for(let i=w;i<buf.length-w;i++)if(!buf[i]&&((buf[i-1]|buf[i+1]|buf[i-w]|buf[i+w])>>>24)===255)buf[i]=0xf11f1013;
}
