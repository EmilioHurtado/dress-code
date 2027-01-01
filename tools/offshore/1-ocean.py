"""Offshore: an ocean, worked out from how wind really makes waves (a Phillips spectrum on three scales, deep-water speeds), then lit by a sky just after sunset.
Every wave's speed is nudged so that it finishes a whole number of swings in T seconds. That is why the film has no seam."""
# pip install bpy numpy, then: python3 ocean.py 0 240 1 1 9 sea   (first frame, last, step, scale, samples, folder). About ten seconds a frame on two cores.
import bpy,sys,numpy as np,math,os
W,H,N,FPS=1440,520,240,24;T=N/FPS;g=9.81;A=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
f0,f1,step,scale,spp=int(A[0]),int(A[1]),int(A[2]),float(A[3]),int(A[4]);out=A[5]
rng=np.random.default_rng(11)
def tile(L,n,lo,hi,wind,V,rms,align):
    k1=2*np.pi*np.fft.fftfreq(n,L/n);kx,ky=np.meshgrid(k1,k1,indexing='ij');k=np.hypot(kx,ky);k[0,0]=1e-6;lam=2*np.pi/k
    d=(kx*np.cos(wind)+ky*np.sin(wind))/k;P=np.exp(-1/(k*V*V/g)**2)/k**4*np.abs(d)**align*np.where(d<0,.06,1);P*=1/(1+np.exp(-(lam-lo)/(lo*.12)))*1/(1+np.exp((lam-hi)/(hi*.08)));P[0,0]=0
    h0=(rng.normal(size=(n,n))+1j*rng.normal(size=(n,n)))*np.sqrt(P/2);w=np.sqrt(g*k);w=np.round(w*T/(2*np.pi))*2*np.pi/T
    # what is not allowed to stand still
    w=np.where((w==0)&(P>0),2*np.pi/T,w)
    def at(t):
        h=h0*np.exp(-1j*w*t)
        eta=np.fft.ifft2(h).real*n*n;dx=np.fft.ifft2(-1j*kx/k*h).real*n*n;dy=np.fft.ifft2(-1j*ky/k*h).real*n*n
        jx=np.fft.ifft2(kx*kx/k*h).real*n*n;jy=np.fft.ifft2(ky*ky/k*h).real*n*n;jc=np.fft.ifft2(kx*ky/k*h).real*n*n;return np.stack([eta,dx,dy,jx,jy,jc],-1)
    s=at(0)[...,0].std();h0*=rms/s;return L,n,at
def look(F,L,n,x,y):
    u,v=(x/L)%1*n,(y/L)%1*n;i,j=np.floor(u).astype(int),np.floor(v).astype(int);a,b=(u-i)[...,None],(v-j)[...,None];i%=n;j%=n;I,J=(i+1)%n,(j+1)%n
    a=a*a*(3-2*a) if False else a;return F[i,j]*(1-a)*(1-b)+F[I,j]*a*(1-b)+F[i,J]*(1-a)*b+F[I,J]*a*b
# the wind comes from out there, a little to the left
wd=math.radians(-90+24);S=[tile(260.,256,14,240,wd,11.5,.36,4),tile(47.,256,1.6,14,wd-.25,8,.085,2),tile(8.3,256,.12,1.6,wd+.5,5,.0085,1)]
CAM,FOV=4.6,math.radians(46);asp=W/H;tx=math.tan(FOV/2);ty=tx/asp;HOR=.13;pitch=math.atan(ty*(1-2*HOR))   # horizon this far down the picture
gx,gy=int(1000*scale+200),int(520*scale+60);u=np.linspace(-1.12,1.12,gx);r=np.linspace(0,1,gy)
lo=math.atan2(ty*1.28,1);dn=np.concatenate([[.0006],.0014+(pitch+lo-.0014)*r**1.55]);D=CAM/np.tan(dn);D=np.minimum(D,6500);Dg=D[:,None];X=u[None]*tx*np.hypot(Dg,CAM)*1.02;Y=np.repeat(Dg,gx,1);gy=len(D)
sc=bpy.context.scene;bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
me=bpy.data.meshes.new('sea');nv=gx*gy;iv=np.arange(nv).reshape(gy,gx);q=np.stack([iv[:-1,:-1],iv[:-1,1:],iv[1:,1:],iv[1:,:-1]],-1).reshape(-1,4)[:,::-1]
me.vertices.add(nv);me.loops.add(q.size);me.polygons.add(len(q));me.loops.foreach_set('vertex_index',q.ravel().astype('i4'));me.polygons.foreach_set('loop_start',np.arange(0,q.size,4,dtype='i4'));me.polygons.foreach_set('use_smooth',np.ones(len(q),bool));me.update(calc_edges=True)
for a in('foam','crest','far'):me.attributes.new(a,'FLOAT','POINT')
ob=bpy.data.objects.new('sea',me);sc.collection.objects.link(ob)
cam=bpy.data.cameras.new('c');cam.angle=FOV;cam.sensor_fit='HORIZONTAL';cam.clip_end=20000;co=bpy.data.objects.new('c',cam);co.location=(0,0,CAM);co.rotation_euler=(math.pi/2-pitch,0,0);sc.collection.objects.link(co);sc.camera=co
# ---- the sky, painted once: last light low down, slate overhead, thin bands of cloud
def noise(h,w,s,sd):
    from numpy.fft import fft2,ifft2,fftfreq
    R=np.random.default_rng(sd);a,b=np.meshgrid(fftfreq(h)*h/s[0],fftfreq(w)*w/s[1],indexing='ij');q=ifft2(fft2(R.normal(size=(h,w)))/(1+(a*a+b*b))**1.5).real;return (q-q.mean())/q.std()
sh,sw=512,1024;el=(np.arange(sh)+.5)/sh*math.pi-math.pi/2;az=(np.arange(sw)+.5)/sw*2*math.pi-math.pi;E,Z=np.meshgrid(el,az,indexing='ij');lin=lambda c:np.array([((v/255+.055)/1.055)**2.4 if v/255>.04045 else v/255/12.92 for v in c])
key=[(-.02,(120,124,128)),(.03,(124,127,131)),(.09,(101,109,118)),(.22,(71,84,97)),(.52,(45,58,70)),(1.57,(30,41,51))];ex=np.array([a for a,_ in key]);ec=np.array([lin(c) for _,c in key]);sky=np.stack([np.interp(E,ex,ec[:,i]) for i in range(3)],-1)
glow=np.exp(-((Z-math.radians(0)-math.radians(9))/.62)**2)*np.exp(-np.clip(E,0,9)/.085);sky+=glow[...,None]*lin((206,158,126))*.30
c=np.clip(noise(sh,sw,(26,5),3)*.5+.1,0,1)*np.exp(-((E-.17)/.13)**2);sky*=(1-.34*c)[...,None];sky[E<-.02]=lin((40,46,52))
im=bpy.data.images.new('sky',sw,sh,float_buffer=True,is_data=True);im.pixels.foreach_set(np.dstack([sky,np.ones((sh,sw))]).astype('f4').ravel())
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;nt.nodes.clear();e=nt.nodes.new('ShaderNodeTexEnvironment');e.image=im;bg=nt.nodes.new('ShaderNodeBackground');o=nt.nodes.new('ShaderNodeOutputWorld');nt.links.new(e.outputs[0],bg.inputs[0]);nt.links.new(bg.outputs[0],o.inputs[0])
# blender's env map looks toward +X in the middle; turn it so the glow sits straight ahead
tc=nt.nodes.new('ShaderNodeTexCoord');mp=nt.nodes.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,0,-math.pi/2);nt.links.new(tc.outputs['Generated'],mp.inputs[0]);nt.links.new(mp.outputs[0],e.inputs[0])
m=bpy.data.materials.new('w');m.use_nodes=True;nt=m.node_tree;nt.nodes.clear();N_=lambda t:nt.nodes.new(t);L_=nt.links.new
def attr(n):a=N_('ShaderNodeAttribute');a.attribute_name=n;return a.outputs['Fac']
p=N_('ShaderNodeBsdfPrincipled');mx=N_('ShaderNodeMix');mx.data_type='RGBA';mx.inputs['A'].default_value=(.0035,.0125,.0165,1);mx.inputs['B'].default_value=(.020,.066,.066,1);L_(attr('crest'),mx.inputs['Factor']);p.inputs['IOR'].default_value=1.333
mr=N_('ShaderNodeMapRange');mr.inputs['To Min'].default_value=.05;mr.inputs['To Max'].default_value=.30;L_(attr('far'),mr.inputs['Value']);L_(mr.outputs[0],p.inputs['Roughness']);L_([o for o in mx.outputs if o.type=='RGBA'][0],p.inputs['Base Color'])
fo=N_('ShaderNodeBsdfDiffuse');fo.inputs[0].default_value=(.62,.66,.68,1);ms=N_('ShaderNodeMixShader');L_(attr('foam'),ms.inputs[0]);L_(p.outputs[0],ms.inputs[1]);L_(fo.outputs[0],ms.inputs[2]);ou=N_('ShaderNodeOutputMaterial');L_(ms.outputs[0],ou.inputs[0]);me.materials.append(m)
sc.render.engine='CYCLES';cy=sc.cycles;cy.device='CPU';cy.samples=spp;cy.sampling_pattern='BLUE_NOISE';cy.use_adaptive_sampling=False;cy.max_bounces=3;cy.diffuse_bounces=1;cy.glossy_bounces=3;cy.use_denoising=False;cy.seed=1;cy.pixel_filter_type='BLACKMAN_HARRIS'
sc.render.use_persistent_data=True;sc.render.resolution_x=int(W*scale);sc.render.resolution_y=int(H*scale);sc.render.resolution_percentage=100;sc.view_settings.view_transform='Standard';sc.render.image_settings.file_format='PNG';sc.render.threads_mode='FIXED';sc.render.threads=2
fr=noise(512,512,(40,40),5);fr2=noise(512,512,(9,9),6)
import time
for i in range(f0,f1,step):
    t0=time.time();t=i/FPS;z=np.zeros((gy,gx));dx=z.copy();dy=z.copy();jx=z.copy();jy=z.copy();jc=z.copy()
    for (L,n,at),fade,ch in zip(S,(3800.,330.,42.),(1.12,.78,.35)):
        a=np.exp(-(Y/fade)**2);F=look(at(t).astype('f4'),L,n,X,Y);z+=F[...,0]*a;dx+=F[...,1]*a*ch;dy+=F[...,2]*a*ch
        if L>20:jx+=F[...,3]*a*ch;jy+=F[...,4]*a*ch;jc+=F[...,5]*a*ch
    # where the surface folds over itself, it breaks
    J=(1-jx)*(1-jy)-jc*jc;lace=look(fr[...,None],23.,512,X+dx*.6,Y+dy*.6)[...,0]*.5+look(fr2[...,None],3.1,512,X,Y)[...,0]*.5
    foam=np.clip((.60-J)*2.4+.22*lace-.05,0,1)*np.clip(.72+.5*lace,0,1);crest=np.clip(z*.62+.12,0,1)**1.6
    co_=np.stack([X+dx,Y+dy,z],-1).astype('f4');me.vertices.foreach_set('co',co_.ravel());me.attributes['foam'].data.foreach_set('value',foam.astype('f4').ravel());me.attributes['crest'].data.foreach_set('value',crest.astype('f4').ravel());me.attributes['far'].data.foreach_set('value',np.clip(Y/650,0,1).astype('f4').ravel());me.update()
    sc.render.filepath=f'{out}/{i:04d}.png';sys.stdout.flush();bpy.ops.render.render(write_still=True);print('frame',i,round(time.time()-t0,1),'s waves',round(z[-200:].min(),2),round(z[-200:].max(),2),'foam',round(float(foam[-300:].mean()),4),flush=True)
