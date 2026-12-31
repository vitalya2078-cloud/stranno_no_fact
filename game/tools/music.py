#!/usr/bin/env python3
"""Музыка игры: гусли (струна Карплуса — Стронга), бурдон и бубен. Своя, без чужих прав. python3 tools/music.py"""
import numpy as np, os, subprocess, tempfile
SR=44100; rng=np.random.default_rng(7); OUT=os.path.join(os.path.dirname(__file__),'../web/audio')
def pluck(f,d,g=1.,bright=.5):
    n=int(SR*d); p=int(SR/f); b=rng.uniform(-1,1,p); b=np.convolve(np.r_[b,b,b],np.ones(3)/3,'same')[p:2*p]*bright+b*(1-bright)*.35
    out=np.empty(n); damp=.5**(1/(f*max(.6,2.6-f/500)))
    for i in range(0,n,p):
        m=min(p,n-i); out[i:i+m]=b[:m]; b=damp*.5*(b+np.roll(b,1))
    return out*g*np.minimum(1,np.arange(n)/60)*np.minimum(1,(n-np.arange(n))/2000)
def drum(g):
    n=int(SR*.45); t=np.arange(n)/SR; return g*(np.sin(2*np.pi*(78*t+14*(1-np.exp(-t*22))/2.2))*np.exp(-t*11)+.16*rng.normal(size=n)*np.exp(-t*45))
hz=lambda m:440*2**((m-69)/12)
MODE=[0,2,3,5,7,9,10]                                     # дорийский лад от ре
deg=lambda d,o=62:o+12*(d//7)+MODE[d%7]
def track(name,bpm,bars,mel,bass,dr,seed):
    global rng; rng=np.random.default_rng(seed); beat=60/bpm; L=int(SR*beat*4*bars); x=np.zeros((2,L))
    def put(s,t,pan):                                     # хвост переносится в начало — петля без шва
        i=int(t*SR)%L; idx=(i+np.arange(len(s)))%L; np.add.at(x[0],idx,s*np.sqrt(1-pan)); np.add.at(x[1],idx,s*np.sqrt(pan))
    for b in range(bars):
        t0=b*4*beat; r=bass[b%len(bass)]
        for k,q in enumerate((0,2)): put(pluck(hz(deg(r,38)),beat*4,.42,.8),t0+q*beat,.45)
        for k in range(8): put(pluck(hz(deg(r+[0,2,4,7,4,2,4,2][k],50)),beat*2.4,.17+.05*(k==0),.7),t0+k*beat/2+rng.normal(0,.006),.3+.05*k)
        for (q,d,l) in mel[b%len(mel)]:
            put(pluck(hz(deg(d)),beat*max(2.2,l*1.6),.4,.45),t0+q*beat+rng.normal(0,.006),.6)
            if l>=2: put(pluck(hz(deg(d+2)),beat*2.5,.16,.5),t0+q*beat+.03,.68)
        for (q,g) in dr: put(drum(g),t0+q*beat,.5)
    t=np.arange(L)/SR; k=round(hz(38)*L/SR)*SR/L          # бурдон кратен длине петли
    pad=.035*(np.sin(2*np.pi*k*t)+.5*np.sin(2*np.pi*2*k*t)); x+=pad
    wet=np.zeros_like(x)
    for d,g in ((.031,.3),(.047,.25),(.071,.2),(.113,.15),(.167,.1)): wet+=g*np.roll(x[::-1],int(d*SR),axis=1)
    x=x+wet; x=np.tanh(x/np.abs(x).max()*1.3)*.72
    w=tempfile.mktemp('.raw'); x.T.astype('<f4').tofile(w)
    subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','2','-i',w,'-af','volume=-5dB','-c:a','libvorbis','-q:a','2',f'{OUT}/{name}.ogg'],check=True); os.remove(w); print(name,round(L/SR,1),'с')
A=[[(0,4,1.5),(1.5,5,.5),(2,4,2)],[(0,2,1),(1,3,1),(2,1,2)],[(0,0,1),(1,2,1),(2,4,1),(3,3,1)],[(0,2,3)],[(0,7,1.5),(1.5,6,.5),(2,4,2)],[(0,5,1),(1,4,1),(2,3,2)],[(0,2,1),(1,1,1),(2,-1,1),(3,1,1)],[(0,0,3)]]
B=[[(0,4,.5),(.5,4,.5),(1,5,.5),(1.5,4,.5),(2,2,1),(3,4,1)],[(0,3,.5),(.5,3,.5),(1,4,.5),(1.5,3,.5),(2,1,1),(3,3,1)],[(0,2,.5),(.5,3,.5),(1,4,1),(2,7,1),(3,6,1)],[(0,4,1),(1,3,.5),(1.5,1,.5),(2,0,2)]]
C=[[(0,7,1),(1,6,.5),(1.5,7,.5),(2,4,2)],[(0,5,.5),(.5,4,.5),(1,3,1),(2,5,2)],[(0,4,.5),(.5,3,.5),(1,2,.5),(1.5,1,.5),(2,2,1),(3,-1,1)],[(0,0,3)]]
track('music_menu',72,16,A+A[:4]+[[(1,4,1),(2,2,2)],[(0,3,1),(1,1,2)],[(0,2,1),(2,1,1)],[(0,0,3)]],[0,3,0,4,0,3,4,0],[],3)
track('music_battle',104,24,B+B+C+B+C+C,[0,-1,0,4],[(0,.34),(1.5,.17),(2,.26),(3,.13),(3.5,.17)],5)
