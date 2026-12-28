"""Illustrated frames for the supplied Ravindra Jain compilation."""
import sys, time, math, subprocess as sp
from pathlib import Path
from functools import lru_cache
from math import sin,cos,pi
import audio
from visuals import L
sys.path.insert(0,str(L.D))
from lib import *
import drama as D
D.__dict__.update({k:v for k,v in vars(L).items() if not k.startswith('_') and k not in D.__dict__})
ROOT=audio.ROOT
work=ROOT/'VideoStudio'/'vol2_work'
work.mkdir(exist_ok=True)
song=ROOT/'Music'/'Ramayan'/'Hits_Of_Ravindra_Jain_Vol.2_Ramayan_Tilak_Bhajnawali.m4a'
out=ROOT/'output'/'Ramayan'/(song.stem+'.mp4')
duration=1237.043084
bounds=[0,251.4,526.1,793.5,1033.5,1114.6,duration]
chapters=['भरत की यात्रा','वनवास','रामकथा','नंदिग्राम','विरह','नियति']
def begin(im,t):
    L.t=D.t=t
    paint(im,1.5)
    D.p=L.p

def grove(x,y,k):
    place(x,y,k)
    draw([(-42,0),(-4,-80,-29,-174,-12,-227),(-79,-306),(-8,-258),(28,-400),(18,-255),(118,-323),(20,-200),(15,-90,45,0)],'8c4728',2)
    for j in range(7):
        xx,yy=(j-3)*52,-352+12*(j-3)**2
        circle(xx,yy,89,['19443b','236151','376846'][j%3],ink,2,79)
        for q in range(8):
            a=q*2.4
            place(xx+57*cos(a),yy+52*sin(a),.78,q*54)
            path([(-1,0),(-24,-16,-4,-38),(15,-22,-1,0)],'82a044',ink,1)
            line(0,-3,-4,-28,gold,1)
            if q%3==0:rosette(9,0,13)
            end()
    end()

def paduka(x,y,k):
    place(x,y,k)
    glow(0,0,155,'ffde61',.6)
    for i in [-1,1]:
        place(40*i,0,1,12*i)
        for d,f in [(9,'934424'),(0,'e9a049'),(-4,'ffc569')]:
            path([(-24,49+d),(-14,2+d,-36,-12+d,-31,-49+d),(-26,-85+d,33,-83+d,34,-47+d),(35,-15+d,18,11+d,26,48+d),(31,83+d,-34,85+d,-24,49+d)],f,ink,2)
        rosette(0,42,15)
        for h in [-1,1]:
            for j in range(6):circle(h*(14+j*1.7),18-j*11,2,red)
        box(-6,-55,12,27,'b36424',ink,1.5)
        circle(0,-56,14,gold,ink,2,10)
        circle(0,-58,7,ruby,ink,1,5)
        end()
    end()

def throne(x,y,k):
    place(x,y,k)
    for j in range(3):
        box(-119+6*j,-4-14*j,238-12*j,19,'cc7333',ink,2)
        line(-115+6*j,-14*j,115-6*j,-14*j,gold,4)
    circle(0,-34,116,'ad1823',gold,4,34)
    for i in range(-5,6):circle(i*19,-14,3,sun)
    paduka(0,-67,.76)
    end()

@lru_cache(10)
def backdrop(bg):
    im=blank(720,1280)
    begin(im,1)
    box(0,0,720,1280,grad(0,1280,'481629','650f20','210d23'))
    place()
    L.p.setClipRect(QRectF(0,0,720,840))
    L.p.scale(1,1.05)
    if bg in ('gold','peacock','rose'):cosmos(['gold','peacock','rose'].index(bg))
    elif bg=='court':D.court()
    else:
        landscape(bg in ('day','grove','hut'),.44)
        if bg in ('grove','night','hut','storm'):
            grove(10,652,1.3)
            grove(710,649,1.18)
        if bg=='hut':
            box(234,475,252,193,'ab5a32',ink,3)
            box(319,504,84,160,'39192b',gold,3)
            for x in [245,288,429,473]:line(x,486,x,657,gold,4)
            poly([(172,481),(361,352),(548,481)],'d78536',ink,3)
            for j in range(19):line(360+4*(j-9),385,180+20*j,480,'ffe790',2)
    dais(685)
    garland(795)
    end()
    glow(360,883,354,'ff9a3d',.14)
    for x in [14,706]:
        line(x,16,x,1262,gold,2)
        line(x+(5 if x<100 else -5),20,x+(5 if x<100 else -5),1259,'c18750',.85)
    for y in [16,837,1263]:
        line(14,y,706,y,gold,2)
        for x in [17,703]:rosette(x,y,16)
    for sign in [-1,1]:
        line(360+sign*24,1163,360+sign*175,1163,'d69d59',1.5)
        circle(360+sign*182,1163,3,gold)
    L.p.end()
    return im

def figures(scene,t,u):
    q=.52+.32*sin(t*1.75)
    h=sin(t*1.42)
    def ram(x=202,k=1.31):standing(x,704,k,'ram',q,5+2*h)
    def bharat(x=500,k=1.28):D.king('lak',x,708,k,-1,.67+.17*h,7+3*h,True)
    def pair():
        ram()
        standing(509,705,1.27,'sita',.6+.25*h,7,.12,-1)
    if scene in ('pair','arti'):pair()
    elif scene=='brothers':ram();bharat()
    elif scene=='gift':
        ram(192,1.24);bharat(534,1.24);throne(360,725,.85)
    elif scene=='carry':
        x=407-90*u
        y=714+3*sin(t*5)
        D.king('lak',x,y,1.23,-1,.9,1,True)
        circle(x+6,y-481,94,'ab1824',gold,4,17)
        paduka(x+6,y-512,.76)
    elif scene=='worship':
        throne(207,667,1.25);bharat(507,1.29)
        vision(194,242,137)
    elif scene=='solitude':
        bharat(469,1.43);vision(198,263,134)
    elif scene=='relic':
        glow(360,344,315,'ffcf58',.41)
        vision(360,245,166)
        throne(360,683,1.77)
        for x in (97,623):diya(x,697,1.34,False,x)
    elif scene=='ram':
        ram(354,1.38);lotus_throne(354,713,1.55)
    elif scene=='trio':
        D.king('lak',129,697,1.02,1,.7+.2*h,3)
        ram(352,1.22)
        standing(574,705,1.04,'sita',q,5,.24,-1)
    elif scene=='queen':
        D.king('elder',179,703,1.27,1,q,7)
        D.king('queen',513,707,1.28,-1,1-q,0)
    elif scene=='mother':
        D.king('queen',214,701,1.27,1,q,4)
        bharat()
    elif scene=='king':
        D.king('elder',520,705,1.27,-1,q,6)
        ram(205,1.29)
    elif scene=='sage':
        author(286,689,1.32);vision(502,190,119)
    elif scene=='han':
        ram(208,1.3);kneel(466,720,1.15,.48+.32*h,.65,.54)
    elif scene=='message':
        D.sita(182,434,1.32,.56,q)
        kneel(494,708,1.02,.57+.31*h,.75,.34)
        vision(358,202,133)
    elif scene=='sita':
        D.sita(320,402,1.54,.93,.16)
        vision(508,200,113)
    elif scene=='abduct':
        D.sita(148,440,1.21,.84,.45)
        D.king('ravan',514,707,1.03,-1,q,2)
    elif scene=='wedding':
        pair()
        for i in range(-2,3):
            flame(360+i*18,688,1.83-.35*abs(i),i)
        box(283,686,154,37,'b94a28',gold,3)
    elif scene=='bow':
        ram(242)
        place(468,457,1,6*sin(t))
        for s in [-1,1]:
            place(0,0,1,s*(3+15*q))
            for col,w in [(ink,15),(gold,10),(red,3)]:
                stroke([(0,10*s),(18,150*s,90,155*s,74,220*s)],col,w)
            rosette(0,13*s,14)
            end()
        end()
    elif scene=='portrait':
        vision(360,374,250);lotus_throne(360,679,1.85)
    else:raise ValueError(scene)

def read_chapter(n):
    cues=[]
    for row in (ROOT/'VideoStudio'/f'vol2_{n}.txt').read_text(encoding='utf-8-sig').splitlines():
        if row.strip():
            a,b,c,d=row.split(maxsplit=3)
            cues.append((float(a),b,c,d))
    assert cues[0][0]==bounds[n]
    return cues

def caption(im,txt,n):
    begin(im,0)
    if n==0 and txt.startswith('रामायण|'):
        label('भजनावली   •   भाग २',360,910,33,'f8bc70')
        label('रामायण',360,1000,81,'ffdb89')
        label('रवीन्द्र जैन',360,1100,43,ivory)
    else:
        label('रामायण   •   '+chapters[n],360,909,33,'f4b964',550)
        title,body=txt.split('|')
        label(title,360,994,56,'ffdb89',613)
        label(body,360,1085,40,ivory,604)
    L.p.end()

def frame(base,t,u,bg,scene,energy):
    im=base.copy()
    begin(im,t)
    place()
    L.p.setClipRect(QRectF(20,20,680,806))
    if bg=='storm':
        f=max(0,cos(t*2.1))**36
        if f>.03:
            place(0,0,1,0,f*.69)
            box(0,0,720,832,'f9ecda')
            stroke([(515,0),(403,118),(448,112),(370,236)],'fff9d0',7)
            end()
    if bg!='court':lamps(.76)
    figures(scene,t,u)
    if scene in ('arti','relic'):aarti(360,739,.76,1.29*t)
    if bg=='storm':
        for x,y,k,r in seeds:
            a=(x-t*103)%720;b=(y+t*570)%832
            line(a,b,a-4,b+25,'a1afcb',.65+k)
    else:
        dust(29)
        petals(12 if bg in ('gold','rose','court','grove') else 6)
    end()
    for x in [84,636]:diya(x,1186,.71,False,x)
    j=int(t*30)
    for i in range(-24,25):
        z=energy[min(len(energy)-1,max(0,j+i))]
        h=1.6+z**1.65*19*(1-.5*abs(i)/24)
        line(360+9*i,1212-h,360+9*i,1212+h,'efb359' if i<1 else 'ffdc98',3.6)
    rosette(360,1163,16+energy[min(j,len(energy)-1)]*2,12*t)
    L.p.end()
    return im

def gallery(n):
    cues=read_chapter(n)
    sheet=QImage(5*194,345*math.ceil(len(cues)/5),FMT)
    sheet.fill(0)
    pen=QPainter(sheet);pen.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)
    for i,(t,bg,scene,txt) in enumerate(cues):
        base=backdrop(bg).copy()
        caption(base,txt,n)
        pen.drawImage(QRectF(i%5*194,i//5*345,194,345),frame(base,t,.5,bg,scene,[.53]*60))
    pen.end()
    sheet.save(str(work/f'gallery{n}.jpg'),'JPEG',91)

def render(n,energy):
    cues=read_chapter(n)
    start=time.perf_counter()
    tmp=work/f'part{n}.tmp.mp4'
    dest=work/f'part{n}.mp4'
    if dest.exists():return
    cmd=audio.BASE+['-y','-f','rawvideo','-pix_fmt','bgra','-s','1080x1920','-framerate','15','-i','pipe:0','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=nv12,fps=30','-c:v','h264_amf','-quality','balanced','-rc','cqp','-qp_i','16','-qp_p','18','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',str(tmp)]
    first=round(bounds[n]*15)
    last=round(bounds[n+1]*15)
    with sp.Popen(cmd,stdin=sp.PIPE) as proc:
        with proc.stdin as pipe:
            for i,(t,bg,scene,txt) in enumerate(cues):
                base=backdrop(bg).copy()
                caption(base,txt,n)
                a=round(t*15)
                b=round(cues[i+1][0]*15) if i+1<len(cues) else last
                assert a<b
                for j in range(a,b):
                    im=frame(base,j/15,(j-a)/(b-a),bg,scene,energy)
                    pipe.write(im.constBits().asarray(im.sizeInBytes()))
                print(n,b-first,last-first,round(time.perf_counter()-start,1),flush=True)
        if proc.wait():raise RuntimeError('encoder')
    tmp.rename(dest)

if __name__=='__main__':
    nums=list(map(int,sys.argv[2:]))
    if sys.argv[1]=='gallery':
        for n in nums:gallery(n)
    elif sys.argv[1]=='render':
        energy=audio.analyse(song,0,None)[1]
        for n in nums:render(n,energy)
