"""Original black-and-white animated songbook for the full local recording."""
import sys, random, time
from math import sin, cos, pi
from fractions import Fraction
from pathlib import Path
import numpy as np
import av
from audio import ROOT
from visuals import L
from lib import (path, line, circle, poly, box, place, end, grad, stroke, glow,
                 label, QImage, QPainter, QRectF, Qt, QFontMetricsF, QFont)

src=ROOT/'Music/Ramayan/50s_60s_Black_White_Romantic_Hits_Lata_Rafi_Kishore.m4a'
dst=ROOT/'output/60s'/(src.stem+'.mp4')
work=ROOT/'VideoStudio'/'retro_work'
work.mkdir(exist_ok=True)
cuts=[0,256.85,463.2,745.8,965.75,1198.35,1533.55,1824.2,2066.85,2273.55,2456.45,2674.985215]
titles=['लग जा गले','वक़्त ने किया क्या हसीं सितम','अजीब दास्ताँ है ये','अच्छा जी मैं हारी','भोली सूरत दिल के खोटे','पाँच रुपैया बारह आना','खोया खोया चाँद','किसी की मुस्कुराहटों पे','सैंया दिल में आना रे','आवारा हूँ','जाने कहाँ मेरा जिगर गया जी']
# The sequence sets a different visual motif and pace for each song.
motifs=[
'close lake rain window letter moon pier boat train roses',
'clock train window shadows rain letter lake pier close',
'boat pier roses record window train letter moon close lake',
'duet roses ride rain record close stage boat window',
'stage duet city ride roses record pier close',
'record ride duet stage clock city roses train close',
'moon road lake pier boat close window rain roses',
'road city train roses pier ride letter lake duet',
'roses stage letter duet moon rain close boat record',
'road train city ride pier clock lake window rain',
'duet ride record roses clock stage window close pier']
FPS=24
RATE=12
K='151515'; W='ebebeb'; S='bdbdbd'; G='727272'; M='343434'
rng=random.Random(2042)
stars=[(rng.uniform(6,714),rng.uniform(5,878),rng.random(),rng.uniform(0,6.28)) for _ in range(134)]

def start(im):
    L.paint(im,1.5)
    L.p.setClipRect(QRectF(0,0,720,892))

def new():
    return QImage(1080,1920,QImage.Format.Format_Grayscale8)

def diamond(x,y,k,col=W):
    poly([(x,y-k),(x+k*.65,y),(x,y+k),(x-k*.65,y)],col)

def spark(x,y,k,a=0):
    place(x,y,k,a)
    path([(0,-15),(2,-1,10,0),(1,1,0,15),(-1,1,-10,0),(-1,-1,0,-15)],W)
    end()

def flower(x,y,k,angle=0):
    place(x,y,k,angle)
    for j in range(9):
        L.p.rotate(40)
        path([(0,0),(-17,-10,-9,-32,0,-29),(10,-31,15,-8,0,0)],W,M,1)
        line(0,-3,0,-17,G,.8)
    circle(0,0,6,K,W,1)
    end()

def moon(x,y,r):
    glow(x,y,r*1.75,W,.36)
    circle(x,y,r,W)
    circle(x,y,r*1.05,None,S,.7)
    for i in range(7):
        xx,yy,k,a=stars[3+i]
        place(x+r*(xx-360)/620,y+r*(yy-390)/640,1,0,.04)
        circle(0,0,r*.1*k,G)
        end()

def hills(seed):
    for j,col in enumerate(['888888','666666','414141']):
        pts=[(x,487+j*78+64*sin(x*.008+seed+j*11)+33*cos(x*.017+j*4)) for x in range(-20,762,10)]
        poly(pts+[(750,900),(-20,900)],col)

def city(seed,y=665):
    r=random.Random(seed)
    for j,col in enumerate(['656565','3e3e3e','232323']):
        x=-15
        while x<726:
            w=r.randint(34,78)
            top=y-r.randint(120,314)+j*62
            box(x,top,w,950-top,col)
            box(x+4,top-6,w-8,7,col)
            if r.random()<.28:
                box(x+w*.38,top-22,w*.25,22,col)
                line(x+w*.5,top,x+w*.5,top-51,col,1.5)
            for a in range(x+6,x+w-6,13):
                for b in range(top+8,y,22):
                    if r.random()<.3:box(a,b,5,10,'b6b6b6' if j<2 else W)
            x+=w+2

def lamp(x,y,k):
    place(x,y,k)
    line(0,0,0,-433,K,11)
    box(-12,-103,24,104,K)
    for a in (0,-98,-394,-423):box(-16,a-4,32,10,K)
    glow(0,-464,162,W,.58)
    poly([(-30,-504),(30,-504),(19,-421),(-19,-421)],W,K,4)
    for i in [-1,1]:line(i*9,-504,i*7,-421,K,2)
    poly([(-39,-503),(0,-541),(39,-503)],K)
    circle(0,-540,6,K)
    end()

def couple_head(x,y,k,female,t,tilt=0):
    # The profile faces right. Rotation is anchored at the neck.
    place(x,y,k,tilt+1.8*sin(t*1.27+(2 if female else 0)))
    L.p.translate(0,-82)
    path([(-53,36),(-34,104,-65,109,-99,127),(10,185),(39,137),(15,114,13,98,22,65)],K)
    path([(-58,18),(-77,-71,-15,-112,43,-73),(68,-60,63,-34,66,-21),
          (63,-13,67,-6,79,4),(86,12,73,12,71,14),(66,19,77,21,71,25),
          (76,29,69,31,69,35),(75,53,65,59,49,58),(20,54,15,78,12,95),
          (-39,78),(-58,18)],K,W,1.6)
    path([(-40,17),(-44,-62,6,-71,52,-61),(67,-50,55,-21,64,-9),
          (46,-12,37,-8,37,4),(33,25,20,23,9,50),(-29,53,-40,17)],'252525')
    if female:
        circle(-70,19,47,K,'494949',1)
        path([(-58,-27),(-68,15,-104,30,-81,111),(-70,154,-160,181,-139,268),(-89,176,-28,179,-39,86),(-4,41),(-58,-27)],K)
        path([(-58,25),(-91,-80,-9,-116,46,-79),(63,-82,76,-48,61,-38),(36,-31,30,-61,21,-65),(24,-30,-32,-31,-16,32)],K)
        for i in range(4):
            stroke([(-60+i*4,-19),( -65+i*3,-61,-26,-84+i*6,9,-73+i*4)],'565656',1.3)
        for i in range(5):flower(-78+6*i,17+9*i,.34,i*18)
        circle(59,-29,2.5,W)
        path([(25,-25),(42,-36,55,-25,56,-21),(42,-26,32,-24,25,-25)],S)
        line(56,-10,66,-15,W,1.5)
    else:
        path([(-49,63),(-60,27,-101,-42,-60,-73),(-56,-101,27,-119,61,-89),
              (89,-72,63,-40,49,-45),(61,-57,49,-64,46,-63),(28,-39,-25,-52,-16,1),
              (-17,25),(-34,21)],K)
        for i in range(3):
            stroke([(-58+i*6,-54),( -37,-97+i*7,36,-104+i*7,56,-77+i*5)],'505050',1.5)
        stroke([(26,-21),(46,-31,56,-23)],G,3)
    # Eyelids, cheek highlights, ear, jewellery.
    blink=max(0,1-abs((t+(1.3 if female else 0))%4.75-2)*7)
    path([(32,-10),(46,-15-4*(1-blink),57,-10),(44,-10+7*(1-blink),32,-10)],S)
    if blink<.8:circle(49,-10,3.4*(1-blink),K)
    stroke([(53,24),(64,22,71,24)],S,1)
    stroke([(68,32),(60,34)],G,1)
    path([(-9,23),(-29,-14,-40,23,-17,36)],K,G,1.5)
    if female:
        place(-16,32,1,5*sin(t*2))
        circle(0,0,4,W)
        line(0,5,0,23,S,1.5)
        diamond(0,27,10)
        circle(0,41,3,W)
        end()
    end()

def portrait(x,y,k,female,t,face=1,tilt=0):
    place(x,y,k)
    L.p.scale(face,1)
    path([(-32,0),(-100,38,-138,43,-156,109),(-183,400),(98,400),(84,160,66,87,21,34)],K)
    if female:
        path([(-161,93),(-129,33,-77,38,-45,16),(-23,125,61,157,89,244),(97,358),(-153,353)],'414141',S,1.5)
        for i in range(3):
            stroke([(-113+i*8,52),(-85,152,25,185+i*7,66,298)],S if i!=1 else K,2.4)
        for j in range(5):
            for i in range(6):
                diamond(-115+31*i,144+j*36,3.5,G)
    else:
        poly([(-61,30),(6,4),(44,61),(64,223)],'dbdbdb')
        poly([(-65,15),(-125,61),(-68,83),(-85,107),(66,257)],M,S,1.2)
        poly([(26,65),(38,53),(50,74),(45,95),(75,220),(62,214),(32,98)],K)
    couple_head(0,0,1,female,t,tilt)
    end()

def small(x,y,k,female,t,flip=1):
    place(x,y,k)
    L.p.scale(flip,1)
    if female:
        path([(-26,-267),(-73,-242,-40,-201,-40,-160),(-42,-94,-74,-52,-97,-6),(-34,3,26,10,66,-2),(28,-99,32,-176,39,-200),(43,-243,20,-256,7,-266)],K)
        stroke([(-40,-242),(-17,-188,40,-171)],S,4)
        stroke([(-76,-17),(-27,-5,55,-15)],G,3)
        path([(-42,-233),(-66,-90,-137,-115+14*sin(t),-170,-62+11*sin(t)),(-94,-90,-50,-94,-38,-170)],M,S,1)
    else:
        for i in [-1,1]:
            poly([(i*19-21,-140),(i*19+16,-140),(i*27+8,-16),(i*27+32,-5),(i*27+34,0),(i*27-16,0)],K)
        path([(-30,-266),(-79,-248,-48,-201,-51,-121),(48,-118),(39,-245),(9,-267)],K)
        poly([(-16,-261),(24,-253),(22,-201)],S)
        line(9,-252,22,-206,K,5)
    couple_head(0,-260,.43,female,t,7 if not female else -6)
    lift=7*sin(t)
    place(63,-198+lift,1,-17+4*sin(t))
    path([(-7,-6),(5,-8,9,-14,14,-14),(17,-12,11,-8,9,-6),
          (28,-7,33,-3,26,2),(15,8,6,7,-7,6)],'373737',S,.8)
    line(14,1,24,0,G,1)
    end()
    path([(-21,-238),(-17,-195,5,-164,27,-172),(66,-191+lift),(60,-207+lift),(11,-201),(-2,-239)],K,G,1)
    end()

def record(t):
    place(360,428,1,200*t)
    circle(0,0,277,K,W,3)
    for j in range(110,274,5):circle(0,0,j,None,'444444' if j%15 else G,.8)
    circle(0,0,105,'d3d3d3',K,3)
    circle(0,0,91,None,M,2)
    for i in range(20):
        L.p.rotate(18)
        line(0,57,0,68+i%3*5,K,3)
    circle(0,0,24,M)
    circle(0,-83,6,K)
    end()
    for a in [0,180]:
        place(360,428,1,a+9*sin(t*.4),.16)
        poly([(-40,-103),(-99,-255),(-207,-179),(-87,-74)],W)
        end()
    circle(360,428,10,W)
    place(602,185,1,1.8*sin(t*.7))
    circle(0,0,58,K,S,3)
    circle(0,0,41,G,W,2)
    for col,w in [(K,23),(S,16),(W,4)]:
        stroke([(0,0),(-38,265),(-134,360)],col,w)
    place(-127,353,1,42)
    box(-20,-25,40,80,K,W,2)
    box(-17,23,34,15,S)
    end();end()

def train(t,u):
    x=604-u*1580
    place(x,650)
    for i in range(4):
        a=i*278
        box(a,-148,269,139,K)
        box(a-4,-157,277,13,K)
        line(a,-35,a+267,-35,G,3)
        for j in range(6):
            box(a+12+j*42,-125,32,58,S)
            line(a+12+j*42,-110,a+44+j*42,-110,K,3)
        for j in [37,214]:
            place(a+j,-5,1,-350*t)
            circle(0,0,27,K,G,3)
            line(-22,0,22,0,S,2)
            end()
    end()

def car(x,y,k,t):
    place(x,y+1.8*sin(t*10),k)
    path([(-169,-30),(-160,-90,-118,-63,-85,-81),(-48,-154,33,-135,74,-83),
        (159,-80,184,-63,179,-18),(-165,-13),(-169,-30)],K,S,2)
    path([(-71,-81),(-53,-134,22,-137,57,-82)],S)
    line(-6,-124,-6,-78,K,7)
    line(-151,-56,156,-56,G,3)
    circle(165,-58,10,W)
    glow(170,-58,51,W,.6)
    for i in (-105,108):
        place(i,-22,1,t*330)
        circle(0,0,36,K,S,3);circle(0,0,22,S,K,2);circle(0,0,15,K)
        line(-12,0,12,0,S,2)
        end()
    end()

def backdrop(scene,seed):
    im=new();im.fill(21);start(im)
    r=random.Random(seed)
    day=scene in ('ride','road','train','roses')
    box(0,0,720,892,grad(0,830,*(['606060','dbdbdb','818181'] if day else ['171717','595959','a1a1a1'])))
    if not day:
        for x,y,k,a in stars:
            if y<550:circle(x,y,.4+k,'a5a5a5')
    if scene in ('close','duet','shadows'):
        moon(360,380,282 if scene=='close' else 226)
    elif scene=='clock':
        moon(360,371,240)
        place(360,371)
        for i in range(60):
            L.p.rotate(6)
            line(0,193 if i%5==4 else 209,0,220,K,6 if i%5==4 else 1.4)
        end()
    elif scene!='record':
        moon(r.choice([194,512]),r.randint(157,265),r.randint(61,119))
    if scene in ('window','rain','city','ride','pier','shadows','stage'):
        city(seed)
    if scene in ('lake','train','boat','road','moon','roses'):
        hills(seed)
    if scene in ('lake','boat','pier','moon'):
        box(0,602,720,283,grad(602,889,'747474','222222'))
        for i in range(75):
            y=r.randrange(605,857);x=r.randrange(716)
            line(x,y,x+r.randrange(7,100),y,'919191',.9)
    if scene=='window':
        for x in [75,360,645]:box(x-10,0,20,795,K)
        box(0,172,720,12,K)
        box(0,711,720,184,K)
        for i in [-1,1]:
            place(360,0);L.p.scale(i,1)
            path([(246,0),(269,331,370,496,243,778),(381,786),(375,0)],'252525',S,2)
            end()
    if scene=='train':
        for y in [676,701]:line(0,y,720,y,K,10)
        for x in range(0,750,135):
            box(x,705,16,188,K)
            line(x,705,x+135,847,K,7)
            line(x,847,x+135,705,K,7)
    if scene in ('road','ride','city','rain','stage','roses','duet'):
        box(0,749,720,146,grad(749,887,'636363',K))
        for i in range(180):
            x=r.randrange(720);y=r.randrange(751,885)
            line(x,y,x+r.randrange(4,49),y,'868686',1)
        if scene in ('rain','city','duet','ride','road'):lamp(109,757,.98)
        if scene=='stage':
            for x in (0,720):
                for j in range(5):
                    circle(x,50,166-j*21,'222222',G,2,795)
            for j in range(9):
                circle(90*j,9,116,'232323',G,1.5,64)
    if scene=='pier':
        for j in range(8):box(103*j,612,15,174,K)
        box(0,613,720,14,K);box(0,759,720,120,K)
    if scene=='letter':
        place(350,435,1,-13)
        box(-237,-215,495,532,'212121')
        box(-247,-224,495,532,'dddddd')
        box(-233,-210,467,504,None,G,1)
        for i in range(7):
            a=-148+i*44
            for j in range(4 if i!=6 else 2):
                x=-188+j*98
                stroke([(x,a),(x+14,a+5,x+22,a-22,x+28,a),(x+30,a+14,x+54,a-25,x+39,a-17),(x+28,a-4,x+70,a+7,x+88,a-8)],G,1.5)
        label('तुम्हारे नाम',-60,158,32,M,226)
        end()
    if scene=='roses':
        for i in range(64):
            x=r.randrange(720);y=r.randrange(735,938)
            line(x,y,x-20,932,K,3)
            flower(x,y,r.uniform(.34,1.3),i*37)
    L.p.end()
    return im

def draw(im,t,u,scene,seed):
    start(im)
    a=sin(t*1.6)
    h=sin(pi*u)
    if scene in ('lake','moon','pier','boat'):
        for j in range(34):
            y=605+j*6
            x=360+80*sin(t*.5+j*.5)+35*sin(j+t*1.3)
            w=11+23*(1+cos(t*1.4+j*3))
            line(x-w,y,x+w,y,S,2)
        if scene in ('lake','boat'):
            place(170+360*u if scene=='boat' else 582-413*u,683+3*a,1 if scene=='boat' else .52,1.3*a)
            if scene=='boat':
                small(-87,-1,.54,False,t)
                small(73,-2,.52,True,t,-1)
            else:
                line(0,-274,0,6,K,6)
                path([(-7,-267),(-126,-188,-140,-26),(-7,-26)],W)
                poly([(9,-234),(125,-26),(9,-26)],S)
            path([(-244,-17),(-50,13,188,-2,238,-31),(184,34,94,42),(-134,41),(-207,28,-244,-17)],K,S,2)
            line(-183,12,177,12,G,1.8)
            end()
    if scene=='record':record(t)
    elif scene=='train':train(t,u)
    elif scene=='ride':car(-121+965*u,765,1.05,t)
    elif scene=='clock':
        place(360,371,1,t*34)
        line(0,21,0,-180,M,3);end()
        place(360,371,1,t*1.3)
        line(0,16,0,-126,K,8);end()
        circle(360,371,12,K,W,2)
    elif scene=='close':
        k=1.93+.15*h
        portrait(169+18*h,559,k,False,t,1,5+h*3)
        portrait(558-17*h,596,k*.94,True,t,-1,-6-h*3)
    elif scene in ('window','moon','shadows'):
        woman=scene=='window' or (scene=='shadows' and seed%2)
        portrait(440 if woman else 262,558,1.89+.17*h,woman,t,-1 if woman else 1,4*a)
    elif scene in ('duet','rain','pier','roses','stage'):
        k=1.47 if scene in ('duet','stage') else 1.16
        d=108+8*(1-h) if scene in ('duet','stage') else 99+7*(1-h)
        place(360,764,1,.7*a if scene=='stage' else 0)
        small(-d,0,k,False,t)
        small(d,0,k*.94,True,t,-1)
        end()
        if scene=='rain':
            place(355,283,1,3*a)
            line(0,-60,0,340,K,5)
            path([(0,340),(0,384,-39,366,-30,342)],None,K,5)
            path([(-283,96),(-250,-84,206,-143,283,96),(216,44,151,96),
                  (85,49,0,97),(-74,52,-144,96),(-215,51,-283,96)],K,S,2)
            for x in [-143,0,143]:stroke([(0,-48),(x*.8,-6,x,96)],G,1)
            end()
    elif scene=='city':
        car(854-1110*u,743,.8,t)
        small(313,806,1.47,True,t,1)
    elif scene=='road':
        small(328,756+3*sin(t*4),1.39,False,t)
        for j in range(3):
            x=(j*267-t*99)%810
            line(x,809,x+115,809,S,5)
    elif scene=='letter':
        place(444,635,1,13+3*a)
        stroke([(-233,188),(-130,76,-20,39,175,-137)],K,5)
        for x,y,r in [(-104,79,-110),(-44,27,14),(24,-17,122),(94,-77,6)]:
            place(x,y,1.1,r)
            path([(0,0),(-50,-18,-14,-77),(16,-46,27,-15,0,0)],M)
            end()
        flower(165,-139,2.7,t*3)
        end()
    if scene in ('rain','window'):
        for x,y,k,b in stars:
            x=(x-124*t)%764;y=(y+640*t)%927-42
            line(x,y,x-6,y+34,S,.75+k*.55)
    elif scene in ('road','lake','moon','train','boat'):
        for j in range(5):
            x=(j*51+t*39)%1030-155;y=136+j*14+11*sin(t+j)
            k=9*sin(t*4.7+j)
            stroke([(x-19,y+k),(x-6,y-4,x,y+4),(x+8,y-6,x+19,y+k)],K,2)
    elif scene in ('stage','roses','duet','letter'):
        for x,y,k,b in stars[:23]:
            place(x+34*sin(t+b),(y+45*t)%919-20,.48+.43*k,t*84+b*34)
            circle(0,0,3,W,None,1,7)
            end()
    else:
        for x,y,k,b in stars[:33]:
            if y<460 and sin(2*t+b)>.66:spark(x,y,.39*(sin(2*t+b)-.66)*4)
    L.p.setClipping(False)
    box(0,784,720,108,grad(784,886,'00151515','ff151515'))
    box(248,48,224,55,K,S,1)
    label('सुनहरे नग़मे',360,74,27,W,203)
    for x in [17,703]:line(x,18,x,1262,S,1.15)
    line(17,18,703,18,S,1.15)
    for x in (32,688):
        for y in (33,1247):
            line(x-10,y,x+10,y,S,1)
            line(x,y-10,x,y+10,S,1)
    L.p.end()

def typeset(im,n):
    L.paint(im,1.5)
    box(0,890,720,390,K)
    line(17,1262,703,1262,S,1.15)
    for s in [-1,1]:
        line(360+104*s,908,360+274*s,908,G,1.1)
        diamond(360+95*s,908,4,S)
    label(f'{n+1:02d}   /   11',360,912,28,S)
    label(titles[n],360,993,57,W,621)
    for i in [-1,1]:
        line(360+i*21,1067,360+i*89,1067,G,1)
        circle(360+i*15,1067,2,S)
    diamond(360,1067,6,W)
    L.p.end()

def timeline(n,energy):
    import bisect
    r=random.Random(n*345+1)
    a,b=round(cuts[n]*RATE),round(cuts[n+1]*RATE)
    seq=motifs[n].split()
    times=[a]
    while b-times[-1]>RATE*21:
        target=times[-1]+round(RATE*r.uniform(10,15))
        best=max(range(target-9,target+10),key=lambda i:energy[i]-energy[i-1]-.004*abs(i-target))
        times.append(best)
    times.append(b)
    scenes=[]
    while len(scenes)<len(times)-1:
        if scenes:
            r.shuffle(seq)
            while seq[0] in scenes[-2:]:r.shuffle(seq)
        scenes.extend(seq)
    return list(zip(times,times[1:],scenes))

def soundtrack():
    import subprocess as sp
    from audio import BASE
    # Calculate RMS exactly once per exposure using the decoded soundtrack.
    with sp.Popen(BASE+['-i',str(src),'-map','0:a:0','-ar','12000','-ac','1','-f','f32le','-'],stdout=sp.PIPE) as proc:
        parts=[]
        while data:=proc.stdout.read(4000000):
            z=np.frombuffer(data,dtype='<f4')
            z=np.pad(z,(0,-len(z)%1000))
            parts.append(np.sqrt(np.mean(z.reshape(-1,1000)**2,axis=1)))
        if proc.wait():raise RuntimeError('Audio read failed')
    level=np.concatenate(parts)
    return np.clip(level/np.percentile(level,95),0,1)**1.45

def meter(im,energy,j,a,b):
    L.paint(im,1.5)
    for q in range(-33,34):
        x=360+8*q
        index=j+q
        v=energy[index] if a<=index<b and index<len(energy) else 0
        y=1.7+30*v
        line(x,1134-y,x,1134+y,W if q<=0 else G,3.4)
    v=(j-a)/max(1,b-a-1)
    x=96+528*v
    line(96,1204,624,1204,G,1.5)
    line(96,1204,x,1204,W,2.5)
    circle(x,1204,5,W)
    L.p.end()

def gallery():
    seq='close rain boat roses record window train shadows ride city road letter lake pier stage clock moon duet'.split()
    im=QImage(270*5,480*4,QImage.Format.Format_RGB32);im.fill(0)
    p=QPainter(im);p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)
    for j,scene in enumerate(seq):
        temp=backdrop(scene,j)
        typeset(temp,j%11)
        draw(temp,j+.7,.52,scene,j)
        meter(temp,np.array([abs(sin(i*.47)*cos(i*.26)) for i in range(120)]),55,0,120)
        p.drawImage(QRectF((j%5)*270,(j//5)*480,270,480),temp)
    p.end()
    im.save(str(work/'plan.jpg'),'JPEG',92)

def encode(n,energy):
    target=work/f'roll{n}.mp4'
    if target.exists():return
    tmp=work/f'roll{n}.tmp.mp4'
    seq=timeline(n,energy)
    first,last=seq[0][0],seq[-1][1]
    print(n,'shots',len(seq),'frames',2*(last-first),flush=True)
    started=time.perf_counter()
    tb=Fraction(1,FPS)
    with av.open(str(tmp),'w') as f:
        v=f.add_stream('h264_amf',rate=FPS)
        v.width=1080;v.height=1920;v.pix_fmt='nv12'
        v.options={'quality':'balanced','rc':'cqp','qp_i':'16','qp_p':'18'}
        v.codec_context.gop_size=48
        for i,(a,b,scene) in enumerate(seq):
            seed=67*n+i
            base=backdrop(scene,seed);typeset(base,n)
            for j in range(a,b):
                # Allocate a fresh NV12 frame. Qt draws straight into its luma plane.
                buf=np.empty((2880,1080),np.uint8)
                buf[1920:]=128
                buf[:1920]=np.frombuffer(base.constBits().asarray(1920*1080),np.uint8).reshape(1920,1080)
                im=QImage(buf.ctypes.data,1080,1920,1080,QImage.Format.Format_Grayscale8)
                draw(im,j/RATE,(j-a)/(b-a),scene,seed)
                meter(im,energy,j,first,last)
                frame=av.VideoFrame.from_numpy_buffer(buf,format='nv12')
                for p in [2*(j-first),2*(j-first)+1]:
                    frame.pts=p;frame.time_base=tb
                    f.mux(v.encode(frame))
            if i%4==0:print(n,i,scene,round(time.perf_counter()-started,1),flush=True)
        f.mux(v.encode())
    with av.open(str(tmp)) as f:
        v=f.streams.video[0]
        assert v.frames==2*(last-first) and v.average_rate==FPS
    tmp.rename(target)
    print('Done',n,round(time.perf_counter()-started,1),flush=True)

if __name__=='__main__':
    if 'gallery' in sys.argv:gallery()
    if 'render' in sys.argv:
        energy=soundtrack()
        for n in range(len(titles)):encode(n,energy)

