"""An original 24-bar G-major loop, 4/4, with mallets, fingerpicked strings, bass and brushed percussion."""
import numpy as np
from pathlib import Path
import wave
sr=32000; beat=60/102; bars=24
rng=np.random.default_rng(711);length=round(sr*beat*4*bars)
mix=np.zeros((length,2),dtype=np.float32)
def add(samples,start,pan=0):
    start=round(start*sr)%length
    a=np.array([np.sqrt((1-pan)/2),np.sqrt((1+pan)/2)],dtype='f')*samples[:,None]
    keep=min(len(a),length-start);mix[start:start+keep]+=a[:keep]
    if keep<len(a):mix[:len(a)-keep]+=a[keep:]
def instrument(pitch,start,dur,gain,kind,pan):
    span=dur+(.56 if kind=='mallet' else .14)
    t=np.arange(int(span*sr))/sr
    f=440*2**((pitch-69)/12);p=2*np.pi*f*t
    if kind=='mallet':
        wavelet=np.sin(p)*np.exp(-t*3.5)+.41*np.sin(p*3.99)*np.exp(-t*10)+.13*np.sin(p*9.48)*np.exp(-t*19)
        env=(1-np.exp(-t*190))*np.exp(-np.maximum(t-dur,0)*8)
    elif kind=='string':
        wavelet=sum(np.sin(p*k+.08*k)*np.sin(np.pi*k*.24)*np.exp(-t*(2.8+k*1.3))/k**1.13 for k in range(1,13))
        env=(1-np.exp(-t*210))*np.exp(-np.maximum(t-dur,0)*20)
    elif kind=='bell':
        wavelet=np.sin(p)*np.exp(-t*4)+.29*np.sin(p*2.03)*np.exp(-t*7)+.1*np.sin(p*4.16)*np.exp(-t*13)
        env=(1-np.exp(-t*105))*np.exp(-np.maximum(t-dur,0)*10)
    else:
        wavelet=(np.sin(p)+.31*np.sin(2*p)+.095*np.sin(3*p))*np.exp(-t*2.6)
        env=(1-np.exp(-t*49))*np.exp(-np.maximum(t-dur,0)*20)
    add((gain*wavelet*env).astype('f'),start,pan)
chords={'G':(43,[55,59,62,67]),'C':(48,[55,60,64,67]),'Em':(40,[55,59,64,67]),'D':(38,[54,57,62,66]),'Am':(45,[57,60,64,69]),'Bm':(47,[54,59,62,66])}
progression=['G','C','Em','D','G','Am','C','D','Em','Bm','C','G','Am','Em','C','D','G','C','Em','D','Am','C','D','G']
motifs=[
 [(0,71,1),(.99,74,.65),(1.75,76,.32),(2.5,74,.7),(3.4,71,.37)],
 [(0,72,1.1),(1.5,71,.5),(2.25,67,1.2)],
 [(.5,67,.8),(1.5,71,.68),(2.5,74,.45),(3,76,.65)],
 [(0,74,1.5),(2,69,.75),(3,66,.69)],
 [(0,71,.75),(1,74,.65),(1.75,79,.5),(2.75,78,.55),(3.5,74,.4)],
 [(0,76,1.05),(1.5,72,.7),(2.5,69,.8)],
 [(0,67,.55),(.75,69,.45),(1.5,72,.78),(2.7,76,.85)],
 [(0,74,1.6),(2.5,69,.56),(3.5,71,.4)]]
middle=[[(0,76,1.5),(2,74,.8),(3,71,.7)],[(.5,74,.75),(1.5,71,.6),(2.5,66,1.1)],[(0,67,.85),(1.25,72,.8),(2.5,76,1.05)],[(0,74,1.2),(1.7,71,.8),(3,67,.7)],[(0,69,.75),(1,72,1.25),(2.8,76,.8)],[(0,79,1.2),(1.7,76,.8),(2.9,71,.75)],[(0,72,1.4),(2,67,.7),(3,69,.8)],[(0,74,1.4),(2.25,78,.6),(3.25,76,.55)]]
for bar,chord in enumerate(progression):
    root,notes=chords[chord];barAt=bar*4*beat
    pattern=(middle if 8<=bar<16 else motifs)[bar%8]
    if bar==23:pattern=[(0,71,.9),(1.2,69,.55),(2,67,1.6)]
    for j,n,d in pattern:
        instrument(n,barAt+j*beat+rng.uniform(0,.012),d*beat,.263*rng.uniform(.86,1.08),'mallet',-.12)
    for j,n in [(0,root),(2,root+7)]:
        instrument(n,barAt+j*beat+.006,.73*beat,.188,'bass',-.035)
    for j,idx in [(0.55,0),(1,1),(1.55,2),(2.55,1),(3,3),(3.55,2)]:
        instrument(notes[idx],barAt+j*beat+rng.uniform(-.011,.012),.42*beat,.109*rng.uniform(.85,1.07),'string',.31)
    if bar%4 in [1,3]:
        instrument(notes[-1]+12,barAt+3.03*beat,.44*beat,.043,'bell',-.45)
    for j in range(8):
        if bar<4 and j%2:continue
        t=np.arange(round(.068*sr))/sr;noise=rng.uniform(-1,1,len(t));noise=np.r_[0,np.diff(noise)]*.5
        add((noise*(1-np.exp(-t*160))*np.exp(-t*72)*(.035 if j%2 else .047)).astype('f'),barAt+j*beat/2+rng.uniform(0,.009),.48)
    for j in [1,3]:
        t=np.arange(round(.11*sr))/sr
        add((.049*np.sin(2*np.pi*(430*t+8*(1-np.exp(-t*65))))*np.exp(-t*48)*(1-np.exp(-t*450))).astype('f'),barAt+j*beat+.012,-.34)
dry=mix.copy()
for delay,g in [(.046,.10),(.097,.07),(.16,.045)]:
    mix+=np.roll(dry[:,::-1],round(delay*sr),axis=0)*g
mix=np.tanh(mix*1.04);mix*=.78/max(.001,np.max(np.abs(mix)))
out=Path(__file__).parent/'construction-song.wav'
with wave.open(str(out),'wb') as wav:
    wav.setnchannels(2);wav.setsampwidth(2);wav.setframerate(sr);wav.writeframes((mix*32767).astype('<i2').tobytes())
print('Music duration',round(length/sr,2),'seconds; stereo RMS',round(float(np.sqrt(np.mean(mix**2))),3))
