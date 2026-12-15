# Звуки фильма «Последний рейс». Запуск: python scripts/tram-film/tram_sfx.py src/assets/quest/theme/tram-sounds.aac (нужны numpy и ffmpeg).
import sys; import os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from tram_sfx_kit import *
B=60/91; HIT=16*B; INSIDE=4*B; BRAKE=8*B; DARK=5.86; MIRROR=HIT-6*B; FLIGHT=HIT+2*B; CAB=HIT+8*B; STOP=HIT+16*B; LAST=26.69; END=LAST+2
b=buf(END+0.3)
# street: wind and the tram coming
put(b,0,swell(3.0,150,900),0.25)
n=int(SR*2.8); r=band(rng.standard_normal(n),30,220)*np.linspace(0.1,1,n)**2; put(b,0,r,0.5)
bell=lambda: tone([(1320,1),(2640,.5),(3960,.25)],1.4,dec=0.45)
put(b,0.9,bell(),0.35); put(b,1.28,bell(),0.3)
# inside: wheels on the joints, rumble
n=int(SR*(DARK-INSIDE)); put(b,INSIDE,band(rng.standard_normal(n),30,160)*0.6*np.ones(n),0.35)
k=0
while INSIDE+k*B<BRAKE+0.3:
    t0=INSIDE+k*B
    put(b,t0,noise(0.1,400,2500,dec=0.02),0.35,-0.3); put(b,t0+0.13,noise(0.1,400,2500,dec=0.02),0.3,0.3); k+=1
# brakes and the red beep
n=int(SR*0.55); t=np.arange(n)/SR
sq=np.sin(2*np.pi*np.cumsum(2600-300*t/0.55+40*np.sin(2*np.pi*9*t))/SR)*np.sin(np.pi*t/0.55)
put(b,BRAKE,sq,0.12)
put(b,BRAKE+0.32,tone([(700,1),(1400,.3)],0.18,dec=0.08),0.25)
# silence, then a lamp passes on every beat
for i in range(6):
    put(b,MIRROR+i*B-0.12,swell(0.7,300,3000),0.22,-0.8+i*0.32)
put(b,HIT-B+0.05,tone([(1500,1),(3000,.2)],0.2,dec=0.09),0.3)
# the punch
put(b,HIT,tone([(90,1)],0.6,dec=0.14,glide=0.6),0.9)
put(b,HIT,noise(0.3,900,9000,dec=0.05),0.8)
put(b,HIT+0.01,tone([(3200,1),(4700,.5)],0.6,dec=0.18),0.25)
put(b,HIT+0.12,noise(0.5,1500,6000,att=0.02,dec=0.12),0.3)
# flight: wind and lamps
put(b,FLIGHT,swell(CAB-FLIGHT+0.6,150,1800),0.45)
for i in range(6):
    put(b,FLIGHT+i*B,swell(0.45,500,4000),0.25,(-1)**i*0.6)
# cab: wipers on every second beat, the catch
k=0
while CAB+k*B<STOP:
    put(b,CAB+k*B,swell(0.38,900,5000),0.16,-0.4 if k%2 else 0.4); k+=2
put(b,CAB+2*B,noise(0.2,200,1500,dec=0.04),0.6)
put(b,CAB+2*B+0.02,noise(0.15,2000,7000,dec=0.03),0.35)
# the stop: a far bell, the tram rolls away, wind
put(b,STOP+0.3,bell(),0.12,-0.3)
n=int(SR*4.5); put(b,STOP,band(rng.standard_normal(n),30,200)*np.linspace(1,0,n)**2,0.4)
put(b,STOP,swell(LAST-STOP+0.4,200,1200),0.22)
# last hit
put(b,LAST,tone([(880,1),(1760,.5),(2640,.2)],2.0,dec=0.8),0.3)
put(b,LAST+0.05,noise(0.3,1500,6000,att=0.01,dec=0.08),0.35)
save(b,sys.argv[1])
