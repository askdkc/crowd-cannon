"""Original 12-second overture. Write stereo 44.1 kHz signed PCM to stdout."""
import sys
import numpy as np

rate = 44100
rng = np.random.default_rng(940)
mix = np.zeros((12*rate, 2))
tau = np.pi*2

def add(time, audio, pan=0):
    start = round(rate*time)
    data = audio[:len(mix)-start, None] * np.sqrt([.5-.49*pan, .5+.49*pan])
    mix[start:start+len(data)] += data

def line(at, pitch, length, volume, brass=False, pan=0):
    t = np.arange(int(rate*(length+.34)))/rate
    hz = 440 * 2**((pitch-69)/12)
    wave = np.zeros(len(t))
    for i in range(4):
        vibrato = (.002 if brass else .004)*np.sin(tau*(4.6+rng.random())*t+i)*np.minimum(1,t*3)
        phase = tau*hz*(t*(1+rng.normal()*.004)+vibrato/32-.00064*(1-np.exp(-t*50)))+rng.random()*tau
        for harmonic in range(1,14):
            amp = harmonic**(-1.09 if brass else -1.32)
            if brass:
                amp *= 1+.55*np.exp(-((harmonic-4)/1.7)**2)
            wave += amp*np.sin(phase*harmonic+rng.random()*.32)
    attack = min(length*.21,.065 if brass else .23)
    env = np.minimum(1,t/attack)*np.exp(-17*np.maximum(0,t-length))
    env *= .73+.27*np.sin(t*np.pi/length) if length>.51 else np.exp(-t*5)
    add(at, volume*.38*wave*env, pan)

def timpani(at, hz, amp):
    t = np.arange(rate*2)/rate
    p = tau*(hz*t+.68*(1-np.exp(-t*48)))
    wave = sum(np.sin(p*h)*np.exp(-t*2.3*h)/h for h in (1,1.51,1.98,2.44))
    wave += rng.normal(size=len(t))*.23*np.exp(-t*53)
    add(at, amp*wave*np.minimum(1,t*320))

def swell(at, length, amplitude, pan=0):
    t = np.arange(round(rate*length))/rate
    wind = rng.normal(size=len(t))
    wind = np.convolve(wind,np.hanning(29)/6,mode='same')
    add(at,amplitude*wind*np.sin(np.pi*(t/length)**2)**2,pan)

# Six bars of 3/4, quarter = 90. D minor, Neapolitan, Bb, dominant, return.
for bar,(root,chord) in enumerate([(26,[50,53,57,64]),(27,[51,55,58,63]),
                                   (22,[50,53,58,62]),(21,[49,52,55,61]),
                                   (26,[50,53,57,62]),(26,[50,57,62,65])]):
    at = bar*2
    line(at,root,1.86,.32,pan=-.18)
    for i,p in enumerate(chord):
        line(at+.012*i,p,1.94,.14,pan=[.65,.28,-.37,-.78][i])
    for j in range(6):
        note = root + [12,19,24,19,24,19][j]
        line(at+j/3,note,.19,.19+.05*(j%3==0),pan=.48)
    if bar!=3:
        timpani(at,73.42 if bar!=2 else 58.27,.89)
        for p in chord[:3]:
            line(at,p-12,1.23 if bar<4 else .75,.19,True,-.32)
    if bar>=2:
        for k in range(12):
            line(at+k/6,chord[-1]+(7 if k%3==0 else 0),.11,.065,pan=-.6)

for at, pitch, length in [(0,62,1.49),(1.66,60,.25),(2,58,1.7),(4,65,.87),(5,64,.24),
                          (5.33,62,.48),(6,61,.87),(7,64,.23),(7.33,67,.24),(7.66,69,.23),
                          (8,74,1.21),(9.33,72,.26),(9.66,69,.24),(10,74,1.31)]:
    line(at,pitch,length,.17,True,.31)
    line(at,pitch-12,length,.14,True,-.17)
for j in range(10):
    timpani(6.33+j/6,55,.13+j*.045)
for at in [1.66,3.67,5.33,8.66,9,9.66,10.66]:
    timpani(at,73,.48)
for at in [0,2,8,10]:
    t=np.arange(rate*2)/rate
    bell=sum(np.sin(tau*f*t)*np.exp(-t*(.84+f/800)) for f in [293.66,588,867,1233,1754,2362])
    add(at,bell*.072*np.minimum(1,t*160),-.43)
swell(2.97,1.23,.12,-.4)
swell(6.47,1.75,.29,.41)
for j in range(7):
    swell(8+j*.31,.18,.18,(-1)**j*.69)
# Diffuse stereo hall and early reflections.
for channel in range(2):
    t=np.arange(2*rate)/rate
    ir=rng.normal(size=len(t))*np.exp(-t*2.61)
    ir[:1700]=0
    ir=np.convolve(ir,np.hanning(14),mode='same')
    ir *= .18/np.linalg.norm(ir)
    size=1<<20
    mix[:,channel]+=np.fft.irfft(np.fft.rfft(mix[:,channel],size)*np.fft.rfft(ir,size))[:len(mix)]
mix=np.tanh(.83*mix)
mix[-24000:]*=np.linspace(1,0,24000)[:,None]
sys.stdout.buffer.write((mix*29200).astype('<i2').tobytes())
