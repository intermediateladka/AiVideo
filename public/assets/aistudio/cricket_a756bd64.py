"""Ek Ball Pe Do Out. Render with py -B VideoStudio/cricket.py render."""
import json,sys,math
from math import sin,cos,pi
from bisect import bisect_right
from functools import lru_cache
import chintu as C
from chintu import (L,txt,tag,pop,sub,person,clock,halo,ease,begin,ink,gold,red,paper,
                    box,poly,circle,stroke,line,place,path,end,grad,glow,
                    QRectF,QImage,QPainter,QColor,FPS,tempo,ROOT)
from tiffin import scene_base,rect,spark,lunch,notebook,pencil,desk
from cricket_voice import pairs,folder

dst=ROOT/'output'/'Story'/'Chintu-Ek-Ball-Pe-Do-Out.mp4'
words=json.loads((folder/'words.json').read_text(encoding='utf8'))
ws=[w[0]/tempo for w in words]
duration=round((ws[-1]+words[-1][1]/tempo+1.36)*FPS)/FPS
cues=[]
j=0
for i,(h,r) in enumerate(pairs):
    for k,(phrase,label) in enumerate(zip(h.split('|'),r.split('|'),strict=True)):
        cues.append((ws[j],i,k,label))
        j+=len(phrase.split())
assert j==len(ws)
starts=[x[0] for x in cues]
beats={(i,k):t for t,i,k,s in cues}
def lips(t):
    j=bisect_right(ws,t)-1
    return j>=0 and t<ws[j]+words[j][1]/tempo

from copy_case import sweats,arrow
navy='192442'; mint='5bf0bd'
def ball(x,y,r,a=0):
    place(x,y,r/16,a)
    circle(0,0,16,'e93736',ink,1.7)
    for d in [-2,2]:
        stroke([(d-7,-13),(d+5,-7,d-5,8,d+7,13)],paper,1.25)
    circle(-8,-6,3,'ffad8e')
    end()
def bat(x,y,k,a):
    place(x,y,k,a)
    rect(-4,-9,8,41,4,'277667',ink,1.8)
    for j in range(5):line(-3,-5+6*j,3,-4+6*j,mint,1.5)
    rect(-11,28,22,72,4,'ffce7e',ink,2)
    box(-8,34,16,22,navy);txt('7',0,44,13,gold)
    for j in [-6,0,6]:line(j,62,j,94,'dda465',1)
    end()
def wicket(x,y,k=1):
    place(x,y,k)
    for j in [-14,0,14]:
        rect(j-3,-73,6,74,2,'f3b658',ink,1.5)
        box(j-2,-61,4,16,red)
    for j in [-14,0]:rect(j,-77,14,4,1,paper,ink,1)
    end()
@lru_cache(4)
def bg(name):
    if name!='match':return scene_base(name)
    im=scene_base('field').copy();begin(im)
    for j in range(6):
        x=j*68-25;y=324-24*cos(6*j+1)-12*(j%3)
        box(x,y,72,95,['ffa983','fdce77','85c9bf'][j%3],'845342',1.4)
        box(x-3,y,78,6,paper,'784537',1)
        for a in [9,41]:
            box(x+a,y+16,19,26,'396783',paper,2)
            line(x+a+9,y+16,x+a+9,y+42,paper,1)
            line(x+a,y+31,x+a+19,y+31,paper,1)
    box(0,376,360,270,grad(376,640,'c99768','efc990','dc995e'))
    for a in range(70):
        x=a*137%355;y=382+a*71%253
        line(x,y,x+3,y-1,'ba8d65',1)
    poly([(100,385),(254,385),(430,645),(-70,645)],'ebbd82')
    line(0,438,360,438,paper,3)
    for j in range(17):
        x=j*23-16;y=99+34*sin(pi*x/360)
        h=99+34*sin(pi*(x+23)/360)
        line(x,y,x+23,h,ink,1)
        poly([(x+2,y+1),(x+11,y+19),(x+21,h+1)],['ef5940','ffd241','139b94',paper][j%4],ink,.7)
    L.p.end()
    return im
def burst(t):
    for j in range(34):
        x=(71*j+12*sin(4*t+j))%364;y=127+(j*331+119*t)%315
        place(x,y,1,t*241+j*113);box(-2,-5,4,10,[red,mint,gold,paper][j%4],ink,.6);end()
def phone(x,y,k=1,a=0):
    place(x,y,k,a);rect(-44,-25,88,50,7,navy,ink,2)
    rect(-40,-21,80,42,4,'475575')
    circle(-30,-12,6,ink,paper,.6);circle(-30,-12,3,'7792a4')
    circle(2,0,8,'8191ad');end()
def board(main,small,y=197):
    rect(60,y-39,240,79,12,navy,ink,2)
    txt(small,180,y-19,14,mint,211)
    txt(main,180,y+11,33,paper,213)
def replay(t,k):
    rect(26,166,308,264,16,navy,ink,2)
    box(36,176,288,207,'aff0e6')
    box(36,277,288,106,'e4b47c')
    line(36,339,324,339,paper,9)
    for x,y in [(102,302),(212,360)]:
        poly([(x-20,177),(x+15,177),(x+19,y-25),(x-15,y-25)],'2d4473',ink,2)
        rect(x-21,y-37,79,38,14,'7c3732',ink,2)
        rect(x-21,y-10,80,10,4,paper,ink,2)
        for j in range(3):line(x+8+j*7,y-35,x+3+j*7,y-26,paper,2)
    if k:circle(231,343,53+2*sin(t*6),None,red,4)
    txt('REPLAY',89,405,15,paper);line(140,405,308,405,'5b698b',4)
    circle(226,405,6,gold)
def frame(t):
    _,i,k,caption=cues[max(0,bisect_right(starts,t)-1)]
    u=t-beats[i,0];v=t-beats[i,k]
    im=bg('room' if i in (1,2,3,17) else 'match').copy();begin(im)
    def cast(role,x,pose='down',mood='smile',talk=False,flip=False,k=1,y=451):
        person(x,y,k,role,pose,mood,t,talk,flip,lips)
    def child(x=78,pose='down',mood='smile',talk=False,**kwargs):
        cast('chintu',x,pose,mood,talk,**kwargs)
    def head(z,c=gold):pop(z,180,62,v,34,c,304)
    def sis(x=181,y=448,s=1.24,a=148,pose='point',mood='smile',talk=False):
        cast('girl',x,pose,mood,talk,False,s,y)
        if a is not None:bat(x+70*s,y-108*s,s*.94,a)
    def duo(m='sad',p='down',jump=0):
        child(92,p,m,k=1.07,y=449-jump)
        cast('dad',258,p,m,False,True,1.25,449-jump*.73)
    if i==0:
        if k<2:
            duo('shock' if k else 'smile','ask' if k else 'down')
            q=ease(u/1.21)
            ball(181,166+195*q,46-30*q,490*t)
            if k:pop('OUT?!',180,183,v,44,'ff5940')
        else:
            halo(t,177,263,110);sis(a=155+9*sin(t*5))
            if k==3:burst(t)
        head(['1 BALL','2 LOG OUT?','AUR DIDI?','NOT OUT!'][k],mint if k==3 else gold)
    elif i in (1,2):
        cast('teacher',69,'point','smile',True,False,1.11)
        cast('dad',284,'down','smile',False,True,1.15)
        child(176,'think','sad',k=.84)
        tag('MUMMY',69,211,13)
        if i==1:
            rect(98,373,55,54,5,'df7748',ink,2)
            stroke([(109,375),(108,348,141,348,141,375)],ink,3)
            head('SUNDAY')
        else:
            head('MISSION PAHAADE')
            tag('2 x 9 = 18',178,148,17)
            notebook(186,385,.51,-8)
    elif i==3:
        cast('dad',85,'point' if k>=2 else 'hero','smile',k in (1,3),False,1.17)
        child(269,'think' if k<3 else 'hero','smile' if k<3 else 'laugh',flip=True,k=1.02)
        head(['PAPA','BILKUL!','SHHH...','BAT KAHAAN HAI?'][k])
        if k==3:bat(176,333,1.12,156+10*sin(t*7))
    elif i in (4,5):
        head(['5 MIN BAAD','GALI FINAL'][k] if i==4 else ['DIDI ON STRIKE','1 BALL','6 RUN CHAHIYE'][k])
        wicket(319,443,.8);sis(218,448,1,19+5*sin(t*6))
        child(68,'down','smile',k=.86)
        ball(91,398,8)
        board('1 BALL  /  6 RUN','GALI CUP    •    FINAL')
    elif i==6 and k<2:
        head('LAST BALL' if not k else 'DHADAAM!')
        wicket(316,445,.85)
        q=min(1,max(0,(t-24.36)/1.9));h=min(1,max(0,(t-26.26)/1.14))
        child(53,'point',k=.8)
        cast('girl',248,'point','smile',False,True,.95)
        a=140-168*ease((t-25.92)/.43)+167*ease((t-26.35)/.49)
        bat(181,346,.91,a)
        x=110+104*q-324*h;y=362+47*q+44*q*q-44*q+33*q**8-33*q**18-408*h+88*h*h
        if h>0:line(x,y,x+30,y+30,paper,5)
        ball(x,y,9,t*620)
        if 26.25<t<26.65:spark(214,411,t-26.25)
    elif i==6:
        head('AUR PAPA...' if k==2 else 'CATCH!')
        cast('dad',108,'point','smile',False,False,1.32)
        q=ease((t-27.85)/.91)
        ball(343-133*q,156+147*q,18,450*q)
        if q==1:spark(211,307,t-28.76)
    elif i==7:
        if k<2:
            duo('laugh','hero',32*abs(sin(7*t)));burst(t);head('JEET GAYE!')
        else:
            sis(s=1.39,a=None,pose='wave',mood='angry',talk=True)
            head('EK MINUTE...' if k==2 else 'RUKO!','ff6a4b')
    elif i==8 or (i==13 and not k):
        replay(t,k or i==13);head(['PAIR DEKHO!','BAHAR THA!','REVIEW!'][k] if i==8 else 'PAIR BAAHAR!')
    elif i==9:
        cast('kid',146,'point','smile',False,False,1.27)
        phone(241,313,1.1,3*sin(t*4))
        head('GOLU CAM');tag('REC',239,220,15);circle(214,220,4,red if sin(9*t)>0 else paper)
    elif i in (10,11):
        shocked=i==11 and k>=2
        child(75,'think' if shocked else 'point','shock' if shocked else 'smile',(i==10 and k>0) or (i==11 and k==2),k=1.09)
        cast('kid',282,'point','smile',i==11 and k in (1,3),True,1.02)
        phone(206,340,.74)
        head('THIRD UMPIRE?' if i==10 else ['GOLU','SENT!','KISKO?','MUMMY KO!'][k])
        if i==11 and k==1:
            q=ease(v);poly([(192,309-155*q),(233,284-155*q),(215,320-155*q)],paper,ink,2)
        if i==11 and k==3:sweats(106,290,t)
    elif i==12 and k==0:
        duo('shock');head('. . .')
        sweats(132,304,t);sweats(302,273,t)
    elif i in (12,14):
        head('VOICE MESSAGE' if i==12 else 'AUR HAAN...')
        cast('teacher',169,'point','smile',True,False,1.32,418)
        rect(31,346,298,86,16,navy,ink,2)
        txt('MUMMY',104,367,16,paper);circle(63,401,16,mint)
        poly([(58,394),(70,401),(58,408)],navy)
        for j in range(41):
            h=3+11*abs(cos(j*.61+t*8))*abs(sin(13*t+j))
            line(95+5*j,401-h,95+5*j,401+h,mint,2.7)
    elif i==13:
        sis(a=159);burst(t);head('SIX!' if k==1 else 'DIDI WINS!',mint)
        pop('6',71,231,v,80,gold)
    elif i in (15,16):
        head('REWIND' if i==15 else 'PAPA KI RECORDING')
        rect(16,157,328,306,15,navy,ink,2)
        box(26,168,308,248,'b7dbd1');box(26,371,308,45,'e6b17d')
        cast('dad',98,'point','smile',i==16,False,1.1,405)
        child(262,'down','smile',flip=True,k=.87,y=405)
        circle(45,185,5,red);txt('REC',72,185,13,navy)
        if i==15:
            for x in (161,183):poly([(x,250),(x+20,237),(x+20,263)],navy)
        elif k:tag('17 KA PAHAADA',217,210,15)
        line(43,439,312,439,'536383',5)
        circle(298-236*ease(u/1.9) if i==15 else 62+54*ease(u/4),439,7,gold)
    elif i==17:
        rect(77,88,204,365,6,'753d25',ink,3);box(91,102,176,349,'a2e6e8')
        cast('teacher',175,'think' if not k else 'point','angry' if k==2 else 'smile',k>0,False,1.41)
        head(['MUMMY!','SHABAASH!','17 x 9 = ?'][k])
    elif i in (18,19) and not (i==19 and k>=2):
        duo('shock','down')
        head('17 x 9 = ?' if i==18 else ['MUMMY BOLI...','DONO OUT!'][k],'ff6144' if i==19 else gold)
        if i==18:arrow(141 if not k else 215,203,75 if not k else -75,red)
        else:
            if k:
                for x in (92,256):pop('OUT',x,198,v,33,'ff5843')
        sweats(131,305,t);sweats(301,268,t)
    else:
        head(('KAUN BOLA?' if k==2 else '17 x 9 = 153') if i==19 else ['DIDI','BAT DO!','AGLI PAARI BHI MERI!'][k])
        sis(173,448,1.19,154+7*sin(t*6) if i==20 and k else None,talk=True)
        if i==20:burst(t)
        if i==19 and k==3:pop('153!',179,181,v,44,mint)
        if i==20 and k==2:ball(64,272+71*abs(sin(t*4)),19,t*210)
    sub(caption,i,k);L.p.end()
    return im
def grid():
    moments=[.69,1.83,5,8.4,11,16.2,21.35,26.31,29,31,33.8,36,40,49.5,53,56.5,62.2,67.2,73,75,78.8,81.98,84,86]
    im=QImage(6*160,4*284,L.FMT);im.fill(0)
    p=QPainter(im);p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)
    for n,t in enumerate(moments):p.drawImage(QRectF(n%6*160,n//6*284,160,284),frame(t))
    p.end();im.save(str(folder/'grid.jpg'),'JPEG',93)
if __name__=='__main__':
    if 'grid' in sys.argv:grid()
    if 'render' in sys.argv:C.render(frame,duration,folder)
