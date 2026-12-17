# kingcarrot타로 입장 BGM — 재즈 트리오 (멜로디·화음 진행 창작, 연주 소리는 전부 실제 녹음)
# 피아노 Salamander Grand Piano V3 (Alexander Holm, CC BY 3.0) / 콘트라베이스 VSCO-2 CE 피치카토 (CC0) / 드럼 Virtuosity Drums 재즈 킷 (CC0)
# '밝은 밤하늘 v2'의 멜로디·화음은 그대로, 연주만 재즈로: 72bpm 발라드 스윙, 18마디 = 정확히 60초. 한 바퀴를 3번 이어 만든 뒤 가운데를 잘라 끊김 없이 반복.
import numpy as np, subprocess, random, glob, os, re, wave
from scipy.signal import butter, lfilter, fftconvolve
SR=44100; BPM=72; BEAT=60/BPM; BARS=18; LOOP=BARS*4*BEAT; LOOPS=3; SW=0.66
rnd=random.Random(5); rng=np.random.default_rng(5)
PC={'C':0,'Db':1,'D':2,'Eb':3,'E':4,'F':5,'Gb':6,'G':7,'Ab':8,'A':9,'Bb':10,'B':11}
# 루트 없는 보이싱 (피아노 왼손) / 베이스용 화음음
VO={'maj9':[4,7,11,14],'m9':[3,7,10,14],'m7':[3,7,10,14],'13sus4':[5,10,14,21],'7':[10,14,16,21]}
CT={'maj9':[0,4,7,11],'m9':[0,3,7,10],'m7':[0,3,7,10],'13sus4':[0,5,7,10],'7':[0,4,7,10]}
def parse(c):
    for q in ['13sus4','maj9','m9','m7','7']:
        if c.endswith(q): return PC[c[:-len(q)]],q
prog=[['Ebmaj9'],['Abmaj9'],['Ebmaj9'],['Bb13sus4','Bb7'],['Abmaj9'],['Gm7'],['Cm9'],['Fm9','Bb13sus4'],
      ['Ebmaj9'],['Abmaj9'],['Gm7'],['Cm9'],['Abmaj9'],['Bb13sus4'],['Ebmaj9'],['Abmaj9'],['Fm9'],['Bb13sus4','Bb7']]
mel={1:[(0,82,.5),(.5,84,.5),(1,87,1.5),(2.5,86,.5),(3,84,1)],2:[(0,87,1.5),(1.5,84,.5),(2,82,1),(3,84,1)],3:[(0,86,1),(1,82,1),(2,79,1),(3,82,1)],4:[(0,84,2),(2,86,2)],
 5:[(0,75,1),(1,79,1),(2,84,2)],6:[(0,82,3),(3,79,1)],7:[(0,77,1),(1,79,1),(2,74,2)],8:[(0,80,2),(2,77,1),(3,79,1)],
 9:[(0,82,1.5),(1.5,86,.5),(2,87,2)],10:[(0,84,3),(3,82,1)],11:[(0,79,1.5),(1.5,82,.5),(2,86,2)],12:[(0,84,2),(2,82,1),(3,79,1)],
 13:[(0,80,1),(1,84,1),(2,87,2)],14:[(0,87,3),(3,84,1)],15:[(0,82,2),(2,79,1),(3,77,1)],16:[(0,75,2),(2,79,1),(3,84,1)],
 17:[(0,80,2.5),(2.5,79,.5),(3,77,1)],18:[(0,79,2),(2,77,1),(3,79,.5),(3.5,80,.5)]}
def sw(b):
    i=np.floor(b); f=b-i
    return i+(f/0.5*SW if f<0.5 else SW+(f-0.5)/0.5*(1-SW))
def T(bar,beat): return sw(bar*4+beat)*BEAT
piano=[]; bass=[]; drums=[]; pedal=[]
prev=[57,60,64,67]
def voicing(r,q):
    global prev
    pcs=[(r+i)%12 for i in VO[q]]; best=None
    for base in range(50,62):
        v=sorted(base+((p-base)%12) for p in pcs)
        if v[0]<50 or v[-1]>69: continue
        c=sum(abs(a-b) for a,b in zip(v,prev))
        if best is None or c<best[0]: best=(c,v)
    prev=best[1]; return best[1]
for bi,chs in enumerate(prog):
    spans=[(0,4)] if len(chs)==1 else [(0,2),(2,2)]
    nxt=parse(prog[(bi+1)%BARS][0])[0]
    for si,((st,ln),c) in enumerate(zip(spans,chs)):
        r,q=parse(c); v=voicing(r,q)
        # 피아노 반주: 짧게 끊어 치는 재즈 리듬 (가끔 앞당김)
        pats4=[[(0,1.2),(2.5,.6)],[(.5,.9),(2.5,.8)],[(0,2.2)],[(1.5,.7),(3,.8)],[(-.5,1.5),(2.5,.6)]]
        pats2=[[(0,1.1)],[(.5,.9)],[(-.5,1.3)],[(0,.6),(1.5,.4)]]
        for (o,d) in rnd.choice(pats4 if ln==4 else pats2):
            vel=rnd.uniform(36,46)
            for k,n in enumerate(v): piano.append((T(bi,st+o)+0.012+k*0.004+rnd.uniform(0,.008),n,vel,d*BEAT))
        # 워킹 베이스: 1박 루트, 마지막 박은 다음 루트로 반음 접근
        root=31+((r-31)%12)
        nroot=31+((nxt if st+ln==4 else parse(chs[si+1])[0])-31)%12
        tones=[root+i for i in CT[q]]
        line=[root]+[rnd.choice([tones[1],tones[2],tones[3]-12 if tones[3]-12>=28 else tones[3],root+12 if root+12<=43 else root+2]) for _ in range(ln-2)]+[nroot+rnd.choice([-1,1])]
        if ln==2: line=[root,nroot+rnd.choice([-1,1])]
        if bi<8:   # 투 필: 1·3박에 길게
            two=[root,tones[2] if ln==4 else nroot+rnd.choice([-1,1])] if ln==4 else [root]
            for k,n in enumerate(two):
                bass.append((T(bi,st+2*k)-0.004+rnd.uniform(-.004,.004),max(28,n),(80 if k==0 else 72)+rnd.uniform(-4,4),BEAT*1.85))
            continue
        for k,n in enumerate(line):
            bass.append((T(bi,st+k)-0.004+rnd.uniform(-.004,.004),max(28,n),(80 if k==0 else 70)+rnd.uniform(-5,5),BEAT*0.9))
    for (b,n,d) in mel.get(bi+1,[]):   # 오른손 멜로디: 음은 그대로, 살짝 뒤로 기대고 긴 음 앞엔 가끔 꾸밈음
        t=T(bi,b)+0.022+rnd.uniform(0,.014)
        if d>=1.5 and rnd.random()<0.45: piano.append((t-0.07,n-1,rnd.uniform(40,46),0.07))
        piano.append((t,n,rnd.uniform(56,64),max(.25,d)*BEAT*0.97))
    # 드럼: 심벌만 계속 치지 않게 구간마다 바꾼다. 전체적으로 작게.
    def hit(beat,kind,v): drums.append((T(bi,beat)+rnd.uniform(-.004,.006),kind,v))
    for b in (1,3): hit(b,'hhp',34)                      # 하이햇 페달 2·4: 계속 깔리는 박자
    if bi<8:                                             # 앞 8마디: 심벌 없이 킥·크로스스틱만
        hit(0,'kick',18); hit(2,'kick',12)
        hit(3,'xs',22 if bi%2 else 18)
        if rnd.random()<0.4: hit(rnd.choice([1.5,2.5]),'snare',12)
        if bi==7: hit(3.333,'snare',14); hit(3.667,'snare',18)   # 다음 구간으로 넘어가는 작은 채움
    elif bi<16:                                          # 가운데 8마디: 라이드는 살짝, 매 마디 모양을 바꿔서
        pat=rnd.choice([[1,3],[0,1,3],[1,1+2/3,3],[0,1,1+2/3,3,3+2/3],[1,3,3+2/3]])
        for b in pat: hit(b,'ride',22 if b in (1,3) else 16)
        hit(0,'kick',14)
        if rnd.random()<0.5: hit(3,'xs',16)
        for _ in range(rnd.choice([0,1,1])): hit(rnd.choice([1.667,2.667,3.667]),'snare',rnd.uniform(10,16))
    else:                                                # 끝 2마디: 닫힌 하이햇으로 가볍게, 처음으로 이어지게
        for b in (0,1,1+2/3,2,3,3+2/3): hit(b,'hhc',20 if b in (1,3) else 13)
        hit(0,'kick',14)
        if bi==17: hit(3,'xs',18)
# 피아노 페달은 쓰지 않고 음 길이대로 (재즈 반주처럼 또렷하게), 멜로디는 길이대로
R='../real/'
def load(f):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,2).copy()
NM={'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
pian={}
for f in glob.glob(R+'sgp/Samples/*.flac'):
    m=re.match(r'([A-G]#?)(\d)v(\d+)\.flac',os.path.basename(f)); pian[(12*(int(m.group(2))+1)+NM[m.group(1)],int(m.group(3)))]=load(f)
pk=np.array(sorted({k[0] for k in pian}))
bs={}
for f in glob.glob(R+'VSCO-2-CE/Strings/Solo Contrabass/Pizz/*.wav'):
    m=re.match(r'BKCtbss_Pizz_([A-G]#?)(\d)_v(\d)_rr(\d)\.wav',os.path.basename(f))
    bs.setdefault(12*(int(m.group(2))+2)+NM[m.group(1)],{}).setdefault(int(m.group(3)),[]).append(load(f))
bk=np.array(sorted(bs))
def kit(p): return [load(f) for f in sorted(glob.glob(R+'virtuosity_drums/Samples/oh/'+p))]
RIDE=[kit('ride/oh_ride_ride_vl%d_rr*.flac'%v) for v in (1,2,3)]
RIDE=[x for x in RIDE if x]
HHP=kit('hh/oh_hh_pedal_vl1_rr*.flac'); KICK=kit('kick/oh_kick_snoff_vl1_rr*.flac')
SN=[kit('snare/oh_snare_offcenter_vl%d.flac'%v) for v in (1,2,3,4)]
XS=[kit('snare/oh_snare_crossstick_vl%d.flac'%v)+kit('snare/oh_snare_crossstick_vl%d_rr*.flac'%v) for v in (1,2,3,4)]
HHC=kit('hh/oh_hh_closed_vl1_rr*.flac')
N=int((LOOP*LOOPS+6)*SR)
def place(buf,t,y,g):
    i=int(t*SR)
    if i<0: return
    m=min(len(y),N-i)
    if m>0: buf[i:i+m]+=y[:m]*g
def shift(s,ratio,dur):
    m=int(min(dur,len(s)/SR/ratio)*SR); idx=np.arange(m)*ratio
    return np.stack([np.interp(idx,np.arange(len(s)),s[:,c]) for c in (0,1)],1)
def env(y,hold,rel):
    h=int(hold*SR)
    if h<len(y): y[h:]*=np.exp(-np.arange(len(y)-h)/SR/rel)[:,None]
    return y
P=np.zeros((N,2),np.float32); B=np.zeros((N,2),np.float32); D=np.zeros((N,2),np.float32)
for L in range(LOOPS):
    o=L*LOOP
    for (t,n,v,d) in piano:
        lay=6 if v<40 else 8 if v<52 else 10
        k=pk[np.argmin(np.abs(pk-n))]; y=env(shift(pian[(k,lay)],2**((n-k)/12),d+0.5),d,0.09)
        place(P,t+o,y,(v/50)**1.3)
    for (t,n,v,d) in bass:
        k=bk[np.argmin(np.abs(bk-n))]; lay=bs[k]; vv=3 if (v>=78 and 3 in lay) else 1
        s=random.Random(int(t*997)).choice(lay[vv]); y=env(shift(s,2**((n-k)/12),d+0.3),d,0.07)
        place(B,t+o,y,v/70)
    for (t,kind,v) in drums:
        rr=random.Random(int(t*733))
        if kind=='ride': place(D,t+o,rr.choice(RIDE[0]),(v/30)**1.5*0.6)
        elif kind=='hhp': place(D,t+o,rr.choice(HHP),0.9)
        elif kind=='kick': place(D,t+o,rr.choice(KICK),0.35)
        elif kind=='xs': place(D,t+o,rr.choice(XS[0 if v<18 else 1]),0.7)
        elif kind=='hhc': place(D,t+o,rr.choice(HHC),(v/20)**1.5*0.7)
        else: place(D,t+o,rr.choice(SN[0]),0.45*(v/16))
b,a=butter(2,[40/(SR/2),9500/(SR/2)],'band'); D=lfilter(b,a,D,axis=0)
b,a=butter(2,2200/(SR/2)); B=lfilter(b,a,B,axis=0)
def rms(x): return np.sqrt((x[int(LOOP*SR):int(2*LOOP*SR)]**2).mean())
P/=rms(P); B/=rms(B); D/=rms(D)
B*=10**(-3/20); D*=10**(-17/20)   # 드럼은 피아노보다 17dB 작게 (이전 9dB)
n=int(1.6*SR); tt=np.arange(n)/SR
ir=rng.standard_normal((n,2))*np.exp(-tt/0.42)[:,None]; b,a=butter(1,7000/(SR/2)); ir=lfilter(b,a,ir,axis=0); ir[:int(.015*SR)]=0; ir/=np.sqrt((ir**2).sum(0))
send=P*0.3+B*0.08+D*0.2
wet=np.stack([fftconvolve(send[:,c],ir[:,c])[:N] for c in (0,1)],1)
mix=P+B+D+wet*0.55
seg=mix[int(LOOP*SR):int(LOOP*SR)+int(round(LOOP*SR))].copy()
seg*=10**(-20/20)/np.sqrt((seg**2).mean()); pkk=np.abs(seg).max()
if pkk>0.85: seg*=0.85/pkk
print('len',round(len(seg)/SR,3),'peak',round(float(np.abs(seg).max()),3),'seam',round(float(np.abs(seg[0]-seg[-1]).mean()),4),'typ',round(float(np.abs(np.diff(seg,axis=0)).mean()),4),'ride layers',len(RIDE))
w=wave.open('mix.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((seg*32767).astype(np.int16).tobytes()); w.close()
