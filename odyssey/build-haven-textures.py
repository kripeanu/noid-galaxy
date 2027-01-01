"""Deterministic, original spherical terrain and cloud textures for fictional Haven.
No NASA photo reuse or Earth map. Geometry and latitude cues are inspired by
terrestrial planets; the continents and weather are entirely procedural.
Requires numpy and Pillow; output files are small, prebuilt and checked in.
"""
from pathlib import Path
import numpy as np
from PIL import Image
W,H=2048,1024
out=Path(__file__).resolve().parent/"assets"
lon=np.linspace(-np.pi,np.pi,W,endpoint=False,dtype=np.float32)[None,:]
lat=np.linspace(np.pi/2,-np.pi/2,H,dtype=np.float32)[:,None]
x=(np.cos(lat)*np.cos(lon)).astype(np.float32)
y=np.broadcast_to(np.sin(lat),(H,W)).astype(np.float32)
z=(np.cos(lat)*np.sin(lon)).astype(np.float32)

def smooth(a):return a*a*(3-2*a)
def hashing(i,j,k,seed):
    q=i.astype(np.uint32)*np.uint32(374761393)+j.astype(np.uint32)*np.uint32(668265263)+k.astype(np.uint32)*np.uint32(2246822519)+np.uint32(seed)
    q=(q^(q>>np.uint32(13)))*np.uint32(1274126177);q=q^(q>>np.uint32(16))
    return (q & np.uint32(0xffffff)).astype(np.float32)/16777215
def noise(f,seed,dx=0.,dy=0.,dz=0.):
    a=x*f+dx+31.;b=y*f+dy+37.;c=z*f+dz+43.
    i=np.floor(a).astype(np.int32);j=np.floor(b).astype(np.int32);k=np.floor(c).astype(np.int32)
    u=smooth(a-i);v=smooth(b-j);w=smooth(c-k)
    def mix(a,b,t):return a+(b-a)*t
    return mix(mix(mix(hashing(i,j,k,seed),hashing(i+1,j,k,seed),u),mix(hashing(i,j+1,k,seed),hashing(i+1,j+1,k,seed),u),v),
               mix(mix(hashing(i,j,k+1,seed),hashing(i+1,j,k+1,seed),u),mix(hashing(i,j+1,k+1,seed),hashing(i+1,j+1,k+1,seed),u),v),w)
def fbm(f,seed,n=5):
    value=np.zeros((H,W),np.float32);weight=1.;total=0.
    for i in range(n):
        value+=noise(f,seed+104729*i,dx=2.3*i,dy=5.1*i,dz=1.6*i)*weight
        total+=weight;f*=2.03;weight*=.52
    return value/total
def ss(a,b,x):return smooth(np.clip((x-a)/(b-a),0,1))
def mix(a,b,t):
    return np.array(a,dtype=np.float32)+(np.array(b,dtype=np.float32)-a)*t[...,None]
continental=fbm(2.05,1412,6)
range_noise=fbm(9,1943,5)
fine=fbm(64,2431,4)
h=continental+.12*(range_noise-.5)
land=ss(.484,.509,h)
# dark open ocean, optically shallow shelves, natural muted green/ochre latitudes.
shelf=ss(.425,.503,h)
water=mix([9,31,66],[33,98,123],shelf)
humidity=fbm(5.4,824,5)
temp=1-abs(y)**1.35
desert=ss(.50,.68,temp)*ss(.45,.2,humidity)
grass=mix([47,82,55],[143,120,77],desert)
highland=ss(.535,.67,h+.065*(1-abs(range_noise*2-1)))
ground=grass*(.83+.28*fine[...,None])
ground=mix(ground,[136,128,119],highland*.62)
snow=ss(.74,.96,abs(y)+.18*highland+.025*fine)
ground=mix(ground,[229,236,239],snow)
water=mix(water,[206,229,233],ss(.89,.99,abs(y))*.92)
surface=mix(water,ground,land)
# alpha encoded as specular/ocean mask in separate grayscale cloud channel.
img=Image.fromarray(np.uint8(np.clip(surface,0,255)),"RGB")
img.save(out/"haven-surface.webp",quality=86,method=6)
# Soft turbulent tropospheric clouds: broad bands vary with latitude, finer
# structure is original 3D noise and wraps continuously across the seam.
broad=fbm(4.5,31299,5);detail=fbm(26.,9864,5);wisps=fbm(77,786,4)
bands=.06*np.sin(lat*9+2*broad)+.035*np.cos(lat*20+3*detail)
cloud=ss(.46,.68,.57*broad+.28*detail+.15*wisps+bands)
cloud=cloud*(.72+.28*ss(.35,.65,detail))
rgba=np.zeros((H,W,3),np.uint8)
rgba[:,:,0]=np.uint8(cloud*255)
rgba[:,:,1]=np.uint8((1-land)*255)
rgba[:,:,2]=np.uint8(np.clip(highland*land,0,1)*255)
Image.fromarray(rgba,"RGB").save(out/"haven-weather.webp",quality=84,method=6)
print("Haven texture sizes:",*((out/f).stat().st_size for f in ("haven-surface.webp","haven-weather.webp")))
