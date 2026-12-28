"""Chintu's five minutes. Vector animation with word-timed Hindi narration."""
import random, math, json, sys, subprocess as sp
from math import sin,cos,pi
from functools import lru_cache
from bisect import bisect_right
import numpy as np
from chintu_voice import folder, groups, script, roman
from audio import ROOT, BASE
from visuals import L
from lib import (circle,line,box,path,poly,stroke,grad,glow,place,end,QFontDatabase,
                 QImage,QPainter,QPainterPath,QFont,QFontMetricsF,QRectF,QPointF,Qt,QColor)
FPS=30
S=3
tempo=1.23
duration=67.5
dst=ROOT/'output/Story/Chintu-Roz-Late-Kyun-Aata-Hai.mp4'
dst.parent.mkdir(exist_ok=True)
ink='321c18';hair='251716';skin='bc7854';red='c32624';paper='fffaeb';gold='ffd449'
QFontDatabase.addApplicationFont('C:/Windows/Fonts/seguibl.ttf')
words=json.loads((folder/'words.json').read_text(encoding='utf8'))
cues=[];j=0
for i,(phrases,labels) in enumerate(zip(groups(script),groups(roman))):
    assert len(phrases)==len(labels)
    for k,(phrase,txt) in enumerate(zip(phrases,labels)):
        cues.append((words[j][0]/tempo,i,k,txt))
        j+=len(phrase.split())
assert j==len(words)
starts=[a[0] for a in cues]
begins=[a for a,i,k,_ in cues if k==0]
def ease(u):
    x=min(1,max(0,u))
    return x*x*(3-2*x)
def begin(im):
    L.paint(im,S)
def blank():
    return QImage(360*S,640*S,L.FMT)
def txt(s,x,y,size,col=ink,lim=320,edge=0):
    f=QFont('Segoe UI');f.setWeight(QFont.Weight.Black)
    f.setPixelSize(round(size*5))
    met=QFontMetricsF(f)
    scale=min(.2,lim/max(met.horizontalAdvance(s),1))
    shape=QPainterPath()
    shape.addText(QPointF(0,0),f,s)
    r=shape.boundingRect()
    place(x,y,scale)
    L.p.translate(-r.center())
    L.brush(col,ink if edge else None,edge/scale*2)
    L.p.drawPath(shape)
    if edge:
        L.brush(col);L.p.drawPath(shape)
    end()
def tag(s,x,y,size=14):
    w=max(68,len(s)*size*.68+14)
    L.brush('39221a','eeb744',1.5)
    L.p.drawRoundedRect(QRectF(x-w/2,y-13,w,26),6,6)
    txt(s,x,y,size,paper,w-10)
def pop(s,x,y,t,size=31,color=gold,limit=310):
    k=.94+.17*sin(min(1,max(0,t/.35))*pi)+.06*ease(t/.4)
    place(x,y,k,1.1*sin(t*4))
    txt(s,0,2,size,'73362b',limit,2.7)
    txt(s,0,0,size,color,limit,2.2)
    end()
def sub(s,i,k):
    accent={(0,0):0,(0,2):1,(0,3):0,(2,2):0,(2,4):0,(4,2):1,(7,3):1,
        (11,3):0,(14,3):0,(18,4):0,(15,1):1,(10,1):0}.get((i,k),max(0,len(s.split())-2))
    f=QFont('Segoe UI');f.setWeight(QFont.Weight.Black);f.setPixelSize(108)
    met=QFontMetricsF(f)
    w=met.horizontalAdvance(s)
    scale=min(.2,273/w)
    half=w*scale/2+15
    place(180,493,1,(-1 if (i+k)%2 else 1)*.67)
    r=random.Random(i*19+k)
    pts=[(-half+q*half/13,-21+r.uniform(-1.9,1.9)) for q in range(27)]
    pts+=[(half-q*half/13,21+r.uniform(-1.5,1.5)) for q in range(27)]
    place(1,3,1,0,.28);poly(pts,ink);end()
    poly(pts,paper)
    place(-w*scale/2,6,scale)
    for q,word in enumerate(s.split()):
        L.p.setFont(f);L.p.setPen(L.c(red if q==accent else '201614'))
        L.p.drawText(QPointF(0,0),word)
        L.p.translate(met.horizontalAdvance(word+' '),0)
    end();end()

def cloud(x,y,k):
    place(x,y,k,0,.68)
    for a,b,w,h in [(0,0,55,14),(22,-6,24,14),(-14,-11,25,19)]:circle(a,b,w,'fffdf5',None,1,h)
    end()
def tree(x,y,k):
    place(x,y,k)
    box(-8,-90,16,92,'81512d',ink,1.4)
    for a,b in [(0,-119),(29,-89),(-29,-89),(0,-82)]:circle(a,b,42,'439446',ink,1.4)
    end()
def window():
    box(215,94,138,169,'673f2b')
    box(224,102,120,151,grad(103,253,'72aad8','abdafa'))
    cloud(247,156,.42)
    poly([(224,102),(280,102),(224,205)],'f9eacf')
    box(282,100,5,155,'583429');box(224,174,121,5,'583429')
    box(207,254,153,14,'936340')
def clock(t,x=69,y=172,r=40,early=False):
    place(x,y,r/40)
    circle(0,0,40,'623823',ink,1.2);circle(0,0,36,'fff6e3')
    for q in range(12):
        L.p.rotate(30);line(0,-29,0,-33,ink,1.7)
    for a,h,w,col in [(180 if early else 240+t*.25,16,2.4,ink),(0 if early else 30+3*t,27,2,ink),(t*89,30,.9,red)]:
        place(0,0,1,a);line(0,0,0,-h,col,w);end()
    circle(0,0,2,ink);end()

@lru_cache(8)
def background(kind):
    im=blank();im.fill(0);begin(im)
    if kind in ('field','road','gate'):
        gate=kind=='gate'
        box(0,0,360,640,grad(0,393,*(['7a91bd','f8dca8','ffdfac'] if gate else ['86c2d6','c2e8e5','edfdc7'])))
        circle(271,225,48,'ffea9b')
        cloud(67,94,.68);cloud(254,33,.96)
        for x in [-46,269]:circle(x,451,256,'76b456',None,1,124)
        box(0,379,360,261,grad(379,640,'64a24a','4e9342'))
        for x in [8,67,309,355]:tree(x,394,.74 if x in [67,309] else .92)
        for y in range(405,640,24):line(0,y,360,y,'569346',.8)
        if kind=='road' or gate:
            poly([(95,395),(274,395),(470,642),(-66,642)],'bb9673' if gate else '817b71')
        if gate:
            box(69,203,222,189,'f3bc7f',ink,2)
            for x in [94,163,232]:box(x,246,30,70,'6c807e',ink,2)
            for x in [22,308]:
                box(x,175,30,249,'e7b378',ink,2)
                box(x-5,164,40,16,'b55436',ink,2)
            box(40,145,280,51,'6b3b30',ink,2)
            txt('SCHOOL',180,169,26,paper)
            for x in range(54,309,16):line(x,217,x,418,'3e4043',4)
            for y in [217,274,404]:box(51,y,258,9,'3b3a3a',ink,1)
            box(174,216,9,198,'343637')
    else:
        box(0,0,360,640,grad(0,640,'e5cca6','fae6c4','e4c59f'))
        for x in range(0,360,30):
            place(x,0,1,0,.045);box(0,0,15,423,'a46134');end()
        box(0,414,360,226,grad(414,640,'d4ad80','b58a66'))
        for x in range(-160,560,92):line(x,640,178+(x-178)*.53,413,'ac8664',.7)
        for y in [429,453,485,527,581]:line(0,y,360,y,'b08a68',1)
        box(0,404,360,16,'79503a')
        if kind=='door':
            box(11,156,144,266,'74442c',ink,2);box(21,168,124,253,'a1d1dd')
            box(21,327,124,94,'74ab56')
            cloud(72,229,.77)
            poly([(22,168),(73,195),(73,421),(22,421)],'ae7044',ink,2)
            circle(66,319,5,gold,ink)
            window()
        elif kind=='blackboard':
            box(27,90,306,176,'99633a',ink,2)
            box(35,98,290,159,'254e42',ink)
            box(23,263,314,9,'ab7246',ink,1)
            box(265,256,27,6,paper)
        else:window()
    L.p.end()
    # Fine paper texture stays fixed while characters move.
    data=np.frombuffer(im.bits().asarray(im.sizeInBytes()),np.uint8).reshape(1920,1080,4)
    ry,rx=np.ogrid[-1:1:1920j,-1:1:1080j]
    grain=np.random.default_rng(485).normal(0,3.4,(1920,1080))-8*(rx**2+ry**2)
    for i in range(3):data[:,:,i]=np.clip(data[:,:,i]+grain,0,255)
    return im

def person(x,y,k,role,pose,mood,t,speak=False,flip=False,lip_sync=None):
    teacher=role=='teacher';guard=role=='guard';girl=role=='girl'
    suit=role in ('dad','boss','uncle')
    clothes={'chintu':'437ac0','teacher':'a12747','guard':'b78952','girl':'e3547b','kid':'657945','dad':'68b6bc','boss':'414b74','uncle':'d98235'}[role]
    dt=t+x*.011
    place(x,y,k)
    if flip:L.p.scale(-1,1)
    place(0,0,1,0,.22);circle(0,0,48,ink,None,1,8);end()
    for side in [-1,1]:
        line(side*9,-51,side*9,-8,ink,8)
        line(side*9,-51,side*9,-8,'2e415e' if suit else skin if not guard else '816549',5)
        circle(side*12,-5,12,'311c1a',paper,1,6.7)
    bob=1.8*sin(dt*3.5)
    if mood=='laugh':bob+=3*sin(dt*14)
    place(0,bob)
    box(-5,-127,10,22,skin,ink,1.5)
    poly([(-22,-113),(22,-113),(31,-44),(-31,-44)],clothes,ink,2)
    if teacher:
        poly([(-18,-113),(-6,-113),(19,-45),(6,-45)],'f1c34f',ink,.7)
    if guard:
        box(-28,-58,56,9,hair);box(-6,-59,12,11,gold,ink)
        for h in [-99,-86,-73]:circle(0,h,2,ink)
    if suit:
        poly([(-12,-113),(0,-107),(12,-113),(7,-97),(0,-104),(-7,-97)],paper,ink,1)
        poly([(0,-107),(4,-99),(2,-96),(6,-66),(0,-60),(-6,-66),(-2,-96),(-4,-99)],'943637',ink,1)
        box(-30,-55,60,11,'2e415e',ink,1)
        box(-6,-55,12,6,gold,ink,1)
    for side in [-1,1]:
        angle={'down':4,'wave':139+10*sin(t*7),'point':91+3*sin(t*4),'ask':52,'hero':131,
          'laugh':27,'knock':90+14*sin(t*21),'think':19}.get(pose,2)
        if side<0 and pose not in ('hero','ask','laugh'):angle=5
        a=math.radians(angle+2.2*sin(dt*3))
        b=a+.16 if angle>40 else a-.14
        if pose=='think' and side==1:b=3.86
        if pose=='ask':b=1.91
        if pose=='laugh':b=2.16
        elbow=(side*(20+26*sin(a)),-107+26*cos(a))
        hand=(elbow[0]+side*25*sin(b),elbow[1]+25*cos(b))
        for w,col in [(9,ink),(5.7,skin)]:stroke([(20*side,-107),elbow,hand],col,w)
        circle(*elbow,3.4,skin,ink,1)
        circle(*hand,5,skin,ink,1.6)
    place(0,-150,1,2*sin(dt*2.5)+(7 if pose=='ask' else 0))
    if teacher:circle(0,-31,16,hair,ink,1.4)
    if girl:
        for s in (-1,1):circle(s*32,5,11,hair,ink,1,19)
    circle(0,-3,33.7,hair,paper,1.5)
    circle(0,0,30.5,skin,ink,1.7)
    for s in (-1,1):
        circle(s*30,3,5.5,skin,ink,1.7,7)
        circle(s*16,12,6.2,'d97468',None,1,3.6)
    if teacher or girl:
        path([(-29,1),(-34,-41,27,-47,30,0),(11,-11,1,-23),(-12,-9,-29,1)],hair)
        if teacher:circle(0,-12,2.8,red)
    else:
        if role=='boss':
            circle(0,-5,29,skin)
            for sign in [-1,1]:
                circle(sign*27,-11,5,'cbc3bc',ink,1,12)
            stroke([(-9,-24),(1,-28,8,-23)],'85482a',.85)
        elif role=='uncle':
            path([(-30,1),(-31,-44,32,-46,30,-1),(20,-22),(8,-10),(-15,-17),(-30,1)],hair)
            for x in [-17,-4,10,19]:circle(x,-26,9,hair)
        else:
            path([(-30,1),(-34,-44,28,-44,30,-2),(19,-18),(-16,-18),(-30,1)],hair)
        if guard:
            path([(-30,-18),(-43,-45,38,-46,31,-18)],'ae885d',ink,2)
            box(-33,-22,67,9,'634633',ink,1.5)
            diamond=[(-4,-28),(0,-34),(4,-28),(0,-23)];poly(diamond,gold)
    for s in [-1,1]:
        if mood=='laugh' or (t+.36*x)%4<.12:
            stroke([(s*11-6,2),(s*11,-8,s*11+6,2)],ink,2)
        else:
            circle(s*11,0,7.3,'fff9ee',ink,1.6,9)
            circle(s*11+1,1,4.4,hair)
            circle(s*11+2,-.5,1.65,'ffffff')
        if mood in ('angry','shock','sad'):
            dy=5 if mood=='angry' else -4
            line(s*5,-12+dy,s*19,-13-dy*.6,ink,2.2)
    if speak or mood in ('laugh','shock','angry'):
        o=4.8+3.6*sin(24*t)**2 if speak else 7
        if speak and not (lip_sync or voice_on)(t):o=1.7
        circle(0,17,8,ink,None,1,o)
        if o>3:circle(0,18+o*.52,5.5,'ee625e',None,1,o*.36)
    elif mood=='sad':stroke([(-6,20),(0,14,6,20)],ink,1.8)
    else:stroke([(-7,15),(0,22,7,15)],ink,1.8)
    if role=='dad':
        for h in [-1,1]:
            circle(12*h,0,11,None,ink,1.7)
            line(23*h,0,30*h,-3,ink,1.7)
        line(-2,0,2,0,ink,1.5)
    if role=='boss':
        for sign in [-1,1]:
            path([(0,12),(7*sign,5,14*sign,16,21*sign,9),(17*sign,21,6*sign,18,0,12)],'eee0cc',ink,.9)
    if guard or role=='dad':
        for s in [-1,1]:path([(0,12),(6*s,5,13*s,16,17*s,10),(16*s,20,5*s,19,0,12)],hair)
    end();end();end()

ws=[w[0]/tempo for w in words]
def voice_on(t):
    j=bisect_right(ws,t)-1
    return j>=0 and t<ws[j]+words[j][1]/tempo

def halo(t,x,y,r):
    for i in range(4):
        place(x,y,1,0,.35+.17*sin(4*t+i));circle(0,0,r+i*3+6*sin(t*3),None,'fff88f',1.7);end()
    for j in range(13):
        a=2*pi*j/13+t*.45
        xx=x+(r+15+8*sin(j))*cos(a);yy=y+(r+15+8*sin(j))*sin(a)
        line(xx-2,yy,xx+2,yy,'fffca5',1.5);line(xx,yy-2,xx,yy+2,'fffca5',1.5)

def ball(x,y,r,a):
    place(x,y,r/20,a)
    circle(0,0,20,paper,ink,1.5)
    for j in range(5):
        L.p.rotate(72);line(0,-5,0,-19,ink,1.2)
        poly([(-6,-18),(6,-18),(0,-12)],ink)
    poly([(7*sin(j*2*pi/5),-7*cos(j*2*pi/5)) for j in range(5)],ink)
    end()

def frame(t):
    at,i,k,s=cues[max(0,bisect_right(starts,t)-1)]
    u=t-begins[i];v=t-at
    bg=['door','room','field','blackboard','blackboard','door','room','road','road','blackboard','room','room','field','room','blackboard','gate','gate','gate','gate'][i]
    im=background(bg).copy();begin(im)
    if bg=='room':clock(t*1.4)
    def boy(x=172,pose='down',mood='smile',speak=False,sc=1,y=453):
        person(x,y,sc,'chintu',pose,mood,t,speak)
    def maam(x=265,pose='point',mood='angry',speak=True):
        person(x,453,1.15,'teacher',pose,mood,t,speak,True)
    if i==0:
        clock(t,72,80,40)
        maam(264,'point' if u>.85 else 'down','angry',False)
        boy(37+63*ease(u/.82),'wave' if u>1 else 'down','shock' if k==3 else 'smile',False,1,453-8*abs(sin(u*9))*(u<.73))
        pop('ROZ LATE?' if k<2 else '5 MIN LATE!',222,84,u if k<2 else t-1.02,30, gold if k<2 else 'ff6e5b',193)
    elif i==1:
        boy(80,'down','sad')
        maam(195,'point','angry',False)
        person(291,453,1,'kid','point','laugh',t,False,True)
        if k==2:pop('AALSI!',218,165,v,34,'ff7256')
    elif i==2:
        if k>=2:
            for j in range(4):
                person([32,94,266,328][j],443,.69,'kid' if j%2 else 'girl','wave','laugh',t)
        boy(180,'hero' if k>=3 else 'wave','laugh' if k>=3 else 'smile')
        if k>=2:pop('39 STUDENTS' if k==2 else 'KURBANI!',180,119,v,36)
        if k>=3:halo(t,180,303,88)
    elif i in (3,4,9):
        boy(168,'think' if i==3 else 'wave','smile',False,.94)
        if i==3:
            txt('CHINTU MATHS',180,133,28,paper,265)
            txt('40  -  ?  =  ?',180,201,39,gold)
        else:
            txt('MATHS',180,134,29,paper)
            txt('40 MIN' if i==4 else '40 - 5 = 35',180,185,34,gold,256)
            box(62,222,236,15,'111e26',paper,1.4)
            box(64,224,232*(1 if i==4 else 1-.125*ease(u)),11,'ee4242')
            if i==9:pop('-5 MIN',271,316,u,26,'ff7057',119)
    elif i in (5,6,10,13):
        boy(93,'wave' if i==5 else 'down','sad' if i in (6,10) else 'smile',i==5 and k==2)
        maam(264,'point' if i in (6,10) else 'down','smile' if i==13 else 'angry' if i in (6,10) else 'shock',i in (6,10) or i==13 and k==1)
        tag('MA’AM',260,210)
        if i==5:pop('MAY I COME IN?',180,86,u,29)
        if i==6 and k>0:pop('PHIR LATE?!' if k==1 else 'KYUN?',210,101,v,31,'ff715d',241)
        if i==10:
            clock(13*t);pop('10 MIN',213,119,u,32)
            if k>=2:pop('TIME WASTE!',203,169,v,24,'ff7059',229)
        if i==13:pop('FRIDAY',196,102,u,30)
    elif i in (7,8):
        boy(91,'point' if i==7 else 'ask','smile',True)
        if k>=1 or i==8:
            box(253,235,11,192,'88512d',ink,1.7)
            box(182,178,153,113,gold,ink,3)
            box(188,184,141,101,None,ink,1)
            txt('SCHOOL',258,207,23,ink,131)
            txt('AAGE HAI',258,235,18,ink,132)
            txt('DHEERE CHALEIN',258,265,16,red,129)
        if k>=3 and i==7:pop('SLOW!',181,112,v,39)
        if i==8:pop('DAUDUN KAISE?',180,106,u,30)
    elif i==11:
        for a in range(4):
            person(48+87*a,452-8*abs(sin(t*8+a)),.88,['girl','chintu','kid','girl'][a],'laugh','laugh',t)
        pop('HA HA HA!' if k<3 else '20 MIN GAYE!',181,87,u if k<3 else v,34)
        if k==3:
            box(118,195,190,25,ink,paper,1.5)
            box(122,199,91,17,'ed4248')
    elif i==12:
        boy(179,'hero','laugh',False,1.13);halo(t,178,276,104)
        pop('GENIUS!',180,110,u,42)
    elif i==14:
        maam(268,'point','smile',True)
        boy(88,'ask' if k==3 else 'down','shock' if k==3 else 'smile')
        txt('MONDAY  •  PERIOD 1',180,132,20,paper,262)
        if k<3:
            txt('MATHS',180,194,37,gold)
            if k>=2:line(104,219,258,166,'ff6159',6)
        else:
            pop('GAMES!',180,194,v,41)
            ball(177,422-104*abs(sin(v*4)),25,t*130)
    else:
        if i==15:
            clock(0,178,81,48,True)
            if k>=1:pop('6 AM',78,79,v,27)
            if k==3:
                for a in [-1,1]:
                    for z in range(3):
                        line(178+a*22,307,178+a*(39+6*sin(22*t)),284+z*23,gold,3)
                pop('THAK! THAK!',180,330,v,28,'ff775d')
        elif i==16:
            person(177,456,1.04,'guard','ask','shock',t,True)
            tag('GUARD',178,220)
            if k==1:pop('KAUN HAI?',180,99,v,35)
        elif i==17:
            if k==0:person(264,454,1.05,'guard','think','shock',t,False,True)
            else:
                boy(131,'knock','angry',True)
                ball(204,437,20,1)
                pop('CHINTU?!',180,87,v,35)
        else:
            boy(88,'point' if k>1 else 'wave','angry',True,1.05)
            person(269,456,1.04,'guard','down','shock',t,False,True)
            ball(144,435,19,4)
            if k<4:pop('JALDI KHOLO!' if k<2 else '5 MINUTE!',180,89,u,32)
            else:pop('AAP LATE HO!',180,90,v,36,'ff6757')
    sub(s,i,k)
    L.p.end()
    return im

def grid():
    picks=[1.5,5.55,10.91,13.04,16.94,20.5,22.9,29,31.6,33,37.2,41.9,44.8,47.85,51.5,55.2,57.9,60.3,62.8,66.2]
    im=QImage(5*216,4*384,L.FMT)
    p=QPainter(im);p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)
    for i,t in enumerate(picks):p.drawImage(QRectF(216*(i%5),384*(i//5),216,384),frame(t))
    p.end();im.save(str(folder/'check.jpg'),'JPEG',92)

def render(draw_frame=frame,seconds=duration,workdir=folder):
    tmp=workdir/'picture.mp4'
    cmd=BASE+['-y','-f','rawvideo','-pix_fmt','bgra','-s','1080x1920','-framerate','30','-i','pipe:0','-an',
         '-vf','scale=out_color_matrix=bt709,format=nv12','-c:v','h264_amf','-quality','balanced',
         '-rc','cqp','-qp_i','16','-qp_p','18','-g','60','-colorspace','bt709',
         '-color_primaries','bt709','-color_trc','bt709',str(tmp)]
    with sp.Popen(cmd,stdin=sp.PIPE) as proc:
        with proc.stdin as stream:
            for j in range(round(seconds*FPS)):
                im=draw_frame(j/FPS)
                stream.write(im.constBits().asarray(im.sizeInBytes()))
                if j%300==0:print(j/FPS,'seconds',flush=True)
        if proc.wait():raise RuntimeError('encode failed')
if __name__=='__main__':
    if 'grid' in sys.argv:grid()
    if 'render' in sys.argv:render()

