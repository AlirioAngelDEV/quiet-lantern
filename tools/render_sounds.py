"""Render the Quiet Lantern trio from scratch. NumPy, SciPy, FFmpeg (libopus).
No samples or third-party recordings. Optional: the rendered loops are in web/public.
"""
from pathlib import Path
import subprocess
import re
import sys
import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
TAU = np.pi * 2
LENGTH = 64
FADE = 4
N = (LENGTH + FADE) * SR
OUT = Path(__file__).resolve().parents[1] / "web/public"
rng = np.random.default_rng()
scene = np.zeros((N, 2))

def noise(n, low, high):
    sos = butter(2, (low, high), btype="bandpass", fs=SR, output="sos")
    samples = sosfilt(sos, rng.standard_normal(n))
    return samples / max(1e-8, np.std(samples))

def envelope(period):
    steps = np.arange(0, LENGTH + FADE + period, period)
    knots = rng.uniform(.45, 1, len(steps))
    return np.interp(np.arange(N) / SR, steps, knots)

def air(low, high, amount, period):
    # A quiet, correlated centre with slowly moving independent edges.
    contour = envelope(period)
    mid = noise(N, low, high)
    for channel in range(2):
        scene[:, channel] += amount * contour * (.71*mid + .54*noise(N, low, high))

def place(at, samples, pan, gain):
    start = int(at*SR)
    if start >= N:
        return
    n = min(len(samples), N-start)
    stereo = np.sqrt([1-pan, 1+pan])
    scene[start:start+n] += samples[:n,None] * (stereo*gain)

def times(duration):
    return np.arange(int(duration*SR))/SR

def drizzle():
    # Soft rain seen through a half-open window; no bass swell or thunder.
    air(380, 1360, .14, 7)
    air(1150, 3400, .085, 5)
    air(2300, 5100, .037, 3)
    # Distant patter against foliage. Vary impact, resonance and distance.
    for _ in range(6100):
        decay = rng.uniform(.004, .014)
        t = times(decay*5)
        f = rng.uniform(690, 1920)
        hiss = rng.standard_normal(len(t))
        body = np.sin(TAU*f*t*(1+.013*t/decay))
        hit = (.35*body + .6*hiss)*(1-np.exp(-1600*t))*np.exp(-t/decay)
        place(rng.uniform(0, N/SR), hit, rng.uniform(-.91,.91), rng.uniform(.09,.32))
    # Occasional larger droplets in a small pool at the sill.
    for _ in range(92):
        t = times(.16)
        f = rng.uniform(590, 1400)
        bubble = np.sin(TAU*f*t*(1+1.6*t))*(1-np.exp(-490*t))*np.exp(-98*t)
        place(rng.uniform(0,N/SR), bubble, rng.uniform(-.8,.8), rng.uniform(.11,.29))

def fireplace():
    # Warm hearth, not a series of full-scale impulses.
    air(95, 235, .16, 2.8)
    air(190, 468, .137, .7)
    air(390, 1080, .078, 1.1)
    air(1280, 3260, .027, 3)
    for _ in range(74):
        base, pan = rng.uniform(0, N/SR), rng.uniform(-.83,.83)
        mass = rng.uniform(.33,1.3)
        for j in range(rng.integers(2,10)):
            at = base+rng.exponential(.24)
            t = times(.13)
            f = rng.uniform(330,1010)
            wood = np.sin(TAU*f*t)*np.exp(-141*t)
            bark = noise(len(t), 580, 4700)*np.exp(-rng.uniform(200,630)*t)
            pop = (.54*wood+1.1*bark)*(1-np.exp(-4100*t))
            place(at,pop,pan,mass*rng.uniform(.13,.83))
    # Flecks of ash falling in irregular groups.
    for _ in range(2400):
        t=times(.045)
        fleck=rng.standard_normal(len(t))*np.exp(-t*205)*(1-np.exp(-9000*t))
        place(rng.uniform(0,N/SR),fleck,rng.uniform(-.85,.85),rng.uniform(.045,.32))

def forest():
    # Layers of leaves, with ample space between distant calls.
    air(185,435,.029,6)
    air(430,1280,.024,4)
    air(1320,3640,.009,2.1)
    # Each insect has its own bearing and tempo. Leave large quiet gaps.
    for f, pan in [(3285, -.64), (3670, .72), (4020, .15)]:
        for i in range(13):
            base = rng.uniform(0, N/SR)
            gap = rng.uniform(.21,.41)
            for j in range(rng.integers(3,8)):
                t=times(.145)
                pulse=(.5+.5*np.sin(TAU*33*t))**2 * np.sin(np.pi*t/.145)
                voice=pulse*np.sin(TAU*((f+rng.uniform(-12,12))*t+100*t*t))
                place(base+gap*j,voice,pan,rng.uniform(.018,.055))
    for at in (4,22,44):
        pan = rng.choice([-.58,.52])
        f = rng.uniform(342,390)
        for dt, duration, level in [(0,.38,.28),(.60,.17,.13),(.98,.93,.35)]:
            t=times(duration)
            contour=np.sin(np.pi*t/duration)**1.7
            trill=np.sin(TAU*(f*t+3*np.sin(3*t)+.06*np.sin(28*t)))
            call=.37*contour*trill
            place(at+dt,call,pan,level)
            place(at+dt+.18,call,-pan,.13*level)
    for base in (1,9,24,31,44,51,60):
        pan=rng.uniform(-.83,.83)
        f=rng.uniform(1810,2590)
        for j in range(rng.integers(3,8)):
            t=times(.35)
            pulse=np.sin(np.pi*t/.35)**2 * (.57+.43*np.sin(TAU*23*t))
            chirp=pulse*np.sin(TAU*(f*t+17*t*t+ .12*np.sin(31*t)))
            place(base+.72*j,chirp,pan,rng.uniform(.013,.029))
    for base in (13,28,47):
        f=rng.uniform(1100,1380)
        for j in range(3):
            t=times(.24)
            whistle=np.sin(TAU*(f*t+350*t*t+ .32*np.sin(30*t)))*np.sin(np.pi*t/.24)**2
            place(base+.32*j,whistle,-.31,.039/(1+j*.35))
            f*=.91

def encode(name, target):
    overlap=FADE*SR
    angle=np.linspace(0,np.pi/2,overlap)[:,None]
    data=scene[:-overlap].copy()
    data[:overlap]=np.sin(angle)*data[:overlap]+np.cos(angle)*scene[-overlap:]
    data=sosfilt(butter(3,5800,fs=SR,output="sos"), data, axis=0)
    # Start on a nearby quiet transition rather than fading to silence.
    cost=np.max(np.abs(np.diff(data[-SR:],axis=0)),axis=1)
    data=np.roll(data,SR-1-int(np.argmin(cost)),axis=0)
    data=.65*np.tanh(data/1.9)
    raw=data.astype('<f4').tobytes()
    command=['ffmpeg','-hide_banner','-nostdin','-f','f32le','-ar',str(SR),'-ac','2','-i','-']
    log=subprocess.run(command+['-af','ebur128=peak=true','-f','null','-'],input=raw,
                       capture_output=True,check=True).stderr.decode()
    loudness=float(re.findall(r'I:\s+(-?[0-9.]+) LUFS',log)[-1])
    peak=float(re.findall(r'Peak:\s+(-?[0-9.]+) dBFS',log)[-1])
    gain=min(target-loudness, -15-peak)
    subprocess.run(command+['-loglevel','error','-af',f'volume={gain}dB','-c:a','libopus',
        '-b:a','112k','-vbr','on','-y',str(OUT/(name+'.ogg'))],input=raw,check=True)
    print(f'{name} {loudness+gain:.1f} LUFS, {peak+gain:.1f} dBTP')

if __name__ == '__main__':
    for name, sound, seed, loudness in [('rain',drizzle,103,-37),('fire',fireplace,211,-34),
                                         ('forest',forest,319,-37)]:
        if len(sys.argv)>1 and name not in sys.argv[1:]:
            continue
        rng=np.random.default_rng(seed)
        scene.fill(0)
        sound()
        encode(name,loudness)
