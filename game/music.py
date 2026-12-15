import numpy as np, wave
from scipy.signal import butter,sosfilt
sr=44100
length=744/24
a=np.zeros((int(length*sr),2))
def hit(start,dur,f,amp=.07,pan=.5,kind='pad'):
 t=np.arange(int(sr*dur))/sr;ph=t*f*np.pi*2
 if kind=='pad':
  raw=(np.sin(ph)+np.sin(ph*1.003+0.2*np.sin(t*3))*.52+.21*np.sin(ph*2.001)+.13*np.sin(ph*3.002))*np.sin(t*np.pi/dur)**1.5
 elif kind=='chime':
  raw=(np.sin(ph+.29*np.sin(ph*2.01))+.25*np.sin(ph*3.01))*np.exp(-t*3.3)*np.minimum(1,t*180)
 elif kind=='kick':
  raw=np.sin(ph-17*np.exp(-t*33))*np.exp(-t*8)*np.minimum(1,t*230)
 else:
  raw=sosfilt(butter(3,f,fs=sr,output='sos'),np.random.default_rng(int(f)).standard_normal(len(t)))
  raw=raw/(raw.std()+.00001)*np.sin(t*np.pi/dur)**2
 v=int(start*sr);s=a[v:v+len(t)]
 s+=amp*raw[:len(s),None]*np.sqrt([1-pan,pan])
for j,ch in enumerate([[38,45,53,60,64],[34,41,53,57,60],[36,43,52,55,62],[33,40,52,55,60],[38,45,53,60,65],[34,41,53,57,62],[36,43,52,55,62],[38,45,53,57,64]]):
 for i,k in enumerate(ch):hit(j*3.8,5.8,440*2**((k-69)/12),.11 if i==0 else .041,[.5,.4,.8,.19,.63][i])
 for i in range(16):
  start=j*3.8+i*.2375
  if start>29.7:break
  k=ch[[1,2,3,2,4,3,2,1][i%8]]+12
  if j or i%2==0:hit(start,1.55,440*2**((k-69)/12),.039 if i%2==0 else .019,.5+.28*np.sin(i),'chime')
  if i%4==0 and j>0:hit(start,.88,49,.18,.5,'kick')
for v in [5.5,15.2,19.05,24.65,29.2]:
 hit(v,1.6,1050,.046,.45,'air');hit(v+.48,1.35,56,.41,.5,'kick')
for v in [10.6,12.3,14.1,15.85,18.54]:
 hit(v,1.45,880,.074,.65,'chime');hit(v+.13,1.4,1320,.04,.35,'chime')
for k,r in [(.356,.21),(.536,.18),(.837,.14)]:
 n=int(k*sr);a[n:]+=r*a[:-n,::-1]
a*=np.clip((length-np.arange(len(a))/sr)/1.6,0,1)[:,None]
with wave.open('score.wav','wb') as f:
 f.setparams((2,2,sr,0,'NONE',''));f.writeframes((np.tanh(a*1.84)*30000).astype('<i2').tobytes())
