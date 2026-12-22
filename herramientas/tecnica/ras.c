#include <math.h>
#include <stdlib.h>
#include <string.h>
#define MX(a,b) ((a)>(b)?(a):(b))
#define MN(a,b) ((a)<(b)?(a):(b))
static float cl(float x,float a,float b){return x<a?a:x>b?b:x;}
static float ss(float a,float b,float x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
// raster ortográfico/persp: P=(nv,3) pantalla x,y + z(prof., menor=cerca)
static void raster(const float*P,const int*T,int nt,int W,float*Z,int*I,float*B){
  for(int i=0;i<W*W;i++){Z[i]=1e9f;if(I)I[i]=-1;}
  #pragma omp parallel num_threads(2)
  {
    int id=0;
    #ifdef _OPENMP
    extern int omp_get_thread_num(void);id=omp_get_thread_num();
    #endif
    for(int t=0;t<nt;t++){const float*a=P+3*T[3*t],*b=P+3*T[3*t+1],*c=P+3*T[3*t+2];
      float ar=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(fabsf(ar)<1e-9f)continue;float ia=1/ar;
      int x0=MX(0,(int)floorf(MN(a[0],MN(b[0],c[0]))-.5f)),x1=MN(W-1,(int)ceilf(MX(a[0],MX(b[0],c[0])))),y0=MX(0,(int)floorf(MN(a[1],MN(b[1],c[1]))-.5f)),y1=MN(W-1,(int)ceilf(MX(a[1],MX(b[1],c[1]))));
      for(int y=y0;y<=y1;y++){if((y&1)!=id)continue;for(int x=x0;x<=x1;x++){float px=x+.5f,py=y+.5f;
        float w1=((px-a[0])*(c[1]-a[1])-(py-a[1])*(c[0]-a[0]))*ia,w2=((b[0]-a[0])*(py-a[1])-(b[1]-a[1])*(px-a[0]))*ia,w0=1-w1-w2;
        if(w0<-1e-4f||w1<-1e-4f||w2<-1e-4f)continue;float z=w0*a[2]+w1*b[2]+w2*c[2];int k=y*W+x;if(z<Z[k]){Z[k]=z;if(I){I[k]=t;B[2*k]=w1;B[2*k+1]=w2;}}}}}
  }
}
// V mundo, N normales, A=(h1,h2,s,mat) ; cam: eye(3) r(3) u(3) f(3) esc ; L luz
void render(const float*V,const float*N,const float*A,int nv,const int*T,int nt,const float*cam,int W,int SW,unsigned char*out,float stripe,float sw){
  const float*E=cam,*R=cam+3,*U=cam+6,*F=cam+9,sc=cam[12],D=cam[13];
  float*P=malloc(12*nv),*Q=malloc(12*nv),*Z=malloc(4*W*W),*B=malloc(8*W*W),*S=malloc(4*SW*SW);int*I=malloc(4*W*W);
  float L[3],lr[3],lu[3];for(int i=0;i<3;i++)L[i]=-.62f*F[i]+.95f*U[i]-.62f*R[i];float l=sqrtf(L[0]*L[0]+L[1]*L[1]+L[2]*L[2]);for(int i=0;i<3;i++)L[i]/=l;
  l=sqrtf(L[2]*L[2]+L[0]*L[0])+1e-6f;lr[0]=L[2]/l;lr[1]=0;lr[2]=-L[0]/l;lu[0]=L[1]*lr[2]-L[2]*lr[1];lu[1]=L[2]*lr[0]-L[0]*lr[2];lu[2]=L[0]*lr[1]-L[1]*lr[0];
  float C[3]={cam[14],cam[15],cam[16]};
  for(int i=0;i<nv;i++){const float*v=V+3*i;float d[3]={v[0]-E[0],v[1]-E[1],v[2]-E[2]};float z=d[0]*F[0]+d[1]*F[1]+d[2]*F[2],w=D/z*sc*W;
    P[3*i]=W*.5f+(d[0]*R[0]+d[1]*R[1]+d[2]*R[2])*w;P[3*i+1]=W*.5f-(d[0]*U[0]+d[1]*U[1]+d[2]*U[2])*w;P[3*i+2]=z;
    float q[3]={v[0]-C[0],v[1]-C[1],v[2]-C[2]};float k=SW/3.2f;Q[3*i]=SW*.5f+(q[0]*lr[0]+q[2]*lr[2]+q[1]*lr[1])*k;Q[3*i+1]=SW*.5f+(q[0]*lu[0]+q[1]*lu[1]+q[2]*lu[2])*k;Q[3*i+2]=-(q[0]*L[0]+q[1]*L[1]+q[2]*L[2]);}
  raster(P,T,nt,W,Z,I,B);raster(Q,T,nt,SW,S,0,0);
  float dirs[24][2];for(int i=0;i<24;i++){float a=i*2.39996f,r=.012f+.075f*(i+.5f)/24;dirs[i][0]=cosf(a)*r;dirs[i][1]=sinf(a)*r;}
  memset(out,0,4*W*W);
  #pragma omp parallel for num_threads(2) schedule(dynamic,16)
  for(int y=0;y<W;y++)for(int x=0;x<W;x++){int k=y*W+x;if(I[k]<0)continue;const int*t=T+3*I[k];float w1=B[2*k],w2=B[2*k+1],w0=1-w1-w2;
    float n[3],p[3],a[4];for(int i=0;i<3;i++){n[i]=w0*N[3*t[0]+i]+w1*N[3*t[1]+i]+w2*N[3*t[2]+i];p[i]=w0*V[3*t[0]+i]+w1*V[3*t[1]+i]+w2*V[3*t[2]+i];}for(int i=0;i<4;i++)a[i]=w0*A[4*t[0]+i]+w1*A[4*t[1]+i]+w2*A[4*t[2]+i];
    float m=sqrtf(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])+1e-9f;for(int i=0;i<3;i++)n[i]/=m;
    float vd[3]={E[0]-p[0],E[1]-p[1],E[2]-p[2]};m=sqrtf(vd[0]*vd[0]+vd[1]*vd[1]+vd[2]*vd[2]);for(int i=0;i<3;i++)vd[i]/=m;
    float nv_=n[0]*vd[0]+n[1]*vd[1]+n[2]*vd[2];if(nv_<0){for(int i=0;i<3;i++)n[i]=-n[i];nv_=-nv_;}
    int mat=(int)(a[3]+.5f);
    // oclusión en pantalla
    float px=D/Z[k]*sc*W,oc=0;float nx=n[0]*R[0]+n[1]*R[1]+n[2]*R[2],ny=n[0]*U[0]+n[1]*U[1]+n[2]*U[2],nz=-(n[0]*F[0]+n[1]*F[1]+n[2]*F[2]);
    float rot=((x*7+y*13)%16)*.3927f,ca=cosf(rot),sa=sinf(rot);
    for(int i=0;i<24;i++){float dx=dirs[i][0]*ca-dirs[i][1]*sa,dy=dirs[i][0]*sa+dirs[i][1]*ca;int X=x+(int)(dx*px),Y=y-(int)(dy*px);if(X<0||Y<0||X>=W||Y>=W)continue;float dz=Z[k]-Z[Y*W+X];if(Z[Y*W+X]>1e8f)continue;
      float ln=sqrtf(dx*dx+dy*dy+dz*dz)+1e-6f,co=(dx*nx+dy*ny+dz*nz)/ln-.10f;if(co>0)oc+=co*cl(1.6f-ln/.11f,0,1);}
    float ao=cl(1-oc/24*2.3f,.18f,1);
    // sombra
    float q[3]={p[0]-C[0],p[1]-C[1],p[2]-C[2]},ks=SW/3.2f;float dl=n[0]*L[0]+n[1]*L[1]+n[2]*L[2];
    float qx=SW*.5f+(q[0]*lr[0]+q[1]*lr[1]+q[2]*lr[2])*ks,qy=SW*.5f+(q[0]*lu[0]+q[1]*lu[1]+q[2]*lu[2])*ks,qz=-(q[0]*L[0]+q[1]*L[1]+q[2]*L[2])-.012f-.012f*(1-cl(dl,0,1));
    float sh=0;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){int X=(int)(qx+i*1.7f),Y=(int)(qy+j*1.7f);if(X<0||Y<0||X>=SW||Y>=SW||S[Y*SW+X]>qz)sh+=1;}sh/=25;
    float kd=cl(dl,0,1)*sh,hemi=.5f+.5f*(n[1]);
    float hv[3];for(int i=0;i<3;i++)hv[i]=L[i]+vd[i];m=sqrtf(hv[0]*hv[0]+hv[1]*hv[1]+hv[2]*hv[2]);float hn=cl((hv[0]*n[0]+hv[1]*n[1]+hv[2]*n[2])/m,0,1);
    float fil=cl(n[0]*R[0]+n[1]*R[1]+n[2]*R[2],0,1);float rim=powf(1-cl(nv_,0,1),3.f);
    float c[3],g[3];float spw,sp;
    if(mat==0){float h1=cl(a[0],0,1),h2=cl(a[1],0,1);h1=ss(.30f,.62f,h1);h2=ss(.30f,.62f,h2)*(1-h1);
      float ph=a[2]/stripe;float lin=1;if(sw>0){float wd=MX(.0001f,1.1f/(px*stripe));float f=fabsf(ph-floorf(ph)-.5f);lin=1-ss(sw+wd,sw,f);lin=1-(1-lin)*.30f;}
      float b0[3]={.515f,.515f,.515f},b1[3]={.56f,.95f,.07f},b2[3]={.24f,.40f,.09f};for(int i=0;i<3;i++)c[i]=(b0[i]*(1-h1-h2)+b1[i]*h1+b2[i]*h2)*lin;spw=26;sp=.10f;}
    else if(mat==1){for(int i=0;i<3;i++)c[i]=.44f;spw=60;sp=.55f;}
    else if(mat==2){for(int i=0;i<3;i++)c[i]=.09f;spw=30;sp=.16f;}
    else if(mat==3){for(int i=0;i<3;i++)c[i]=.225f;spw=14;sp=.06f;}
    else {c[0]=.56f;c[1]=.95f;c[2]=.07f;spw=20;sp=.1f;}
    float spc=powf(hn,spw)*sp*sh;
    for(int i=0;i<3;i++){float li=ao*(.13f+.17f*hemi+.16f*fil)+kd*1.02f*(.55f+.45f*ao);g[i]=c[i]*li+spc+rim*.17f*ao*(mat==0?1:.55f);}
    unsigned char*o=out+4*k;for(int i=0;i<3;i++)o[i]=(unsigned char)(255*powf(cl(g[i]/(1+.10f*g[i]),0,1),1/1.75f));o[3]=255;}
  free(P);free(Q);free(Z);free(B);free(S);free(I);
}
