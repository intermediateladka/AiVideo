"""Papa Ki Cheating. Render with py -B VideoStudio/copy_case.py render."""
import json,sys,math
from math import sin,cos,pi
from bisect import bisect_right
from functools import lru_cache
import chintu as C
from chintu import (L,txt,tag,pop,sub,person,clock,halo,ease,begin,ink,gold,red,paper,
                    box,poly,circle,stroke,line,place,path,end,grad,glow,
                    QRectF,QImage,QPainter,QColor,FPS,tempo,ROOT)
from tiffin import scene_base,rect,spark,lunch,notebook,pencil,desk
from copy_voice import pairs,folder

dst=ROOT/'output'/'Story'/'Chintu-Aur-Papa-Ki-Cheating.mp4'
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

def medal(x,y,k):
    place(x,y,k)
    for s in [-1,1]:poly([(0,12),(12*s,8),(21*s,38),(8*s,32),(1*s,42)],'c73527',ink,1)
    circle(0,0,24,'ce7f1e',ink,2);circle(0,-1,20,gold,'ffef91',2)
    txt('1',0,-2,28,ink,36);end()

def paper_sheet(x,y,k,a,fold=False):
    place(x,y,k,a)
    rect(-123,-138,253,290,7,'ab3430' if not fold else '9c663b',ink,2)
    rect(-122,-144,244,288,5,paper)
    for j in range(11):line(-118,-92+21*j,118,-92+21*j,'b8d3db',.85)
    line(-101,-141,-101,142,'edada5',1)
    if not fold:
        for j in range(10):
            rect(-129,-116+j*26,16,5,2,'8b969d',ink,.9)
    else:
        poly([(122,111),(89,144),(89,111)],'efcc91',ink,1)
    end()

def envelope(x,y,k,a):
    place(x,y,k,a)
    rect(-77,-48,154,96,5,'ffeabd',ink,2)
    poly([(-76,45),(0,-8),(76,45)],'eaca94',ink,1.5)
    poly([(-76,-46),(0,14),(76,-46)],'fff5d9',ink,1.5)
    circle(0,12,12,red,ink,1.1);txt('C',0,12,13,paper)
    end()

def table(x,y,w):
    desk(x,y,w)
    rect(x+6,y+12,w-12,56,2,'a3683a')
    line(x+8,y+20,x+w-8,y+20,'784825',2)

def laptop(x,y,k):
    place(x,y,k)
    rect(-44,-51,88,51,4,'697887',ink)
    circle(0,-27,6,paper)
    rect(-50,-4,100,7,3,'acbdc9');end()

def note_at(x,y,a):
    place(x,y,1,a)
    rect(-30,-13,60,26,1,paper,ink,1)
    for j in [-7,0,7]:stroke([(-23,j),(-9,j-6,6,j+7,23,j-1)],'5376a0',1.5)
    end()

def sweats(x,y,t):
    for j in range(2):
        u=(2*t+j*.48)%1
        place(x+8*j,y+u*21,.9,0,1-u**3)
        path([(0,-6),(-13,9,11,9,0,-6)],'8ae6f3','275c80',1)
        end()

def arrow(x,y,w,color=red):
    line(x,y,x+w,y,ink,7);line(x,y,x+w,y,color,4)
    s=1 if w>0 else -1
    poly([(x+w+6*s,y),(x+w-11*s,y-9),(x+w-11*s,y+9)],color,ink,1.5)

def faceoff(t):
    for x,z in [(84,1),(275,-1)]:
        for j in [-1,0,1]:
            line(x+z*39,282+j*4,x+z*54,282+j*13,red,2.8)

@lru_cache(5)
def base(name):
    im=scene_base(name if name!='desk' else 'office').copy();begin(im)
    if name=='desk':
        box(0,0,360,640,grad(0,640,'bd8344','dfa762','9f612e'))
        for j in range(11):
            y=25+j*64
            line(0,y,360,y,'774825',1.4)
            line(0,y+2,360,y+2,'edbd83',1.5)
            for h in range(4):
                z=y+11+h*12
                stroke([(0,z),(100,z+6*sin(j),230,z+7*cos(h),360,z)],'c68d52',.75)
        pencil(328,302,1.15)
        place(46,383,.85,-22)
        rect(-29,-12,58,24,4,'ec777d');box(-10,-12,24,24,paper,ink,1)
        end()
    L.p.end()
    return im

def frame(t):
    _,i,k,caption=cues[max(0,bisect_right(starts,t)-1)]
    u=t-beats[i,0];v=t-beats[i,k]
    bg=('office room kitchen room night field blackboard blackboard room blackboard desk desk '
        'room room office office office desk office desk office office').split()[i]
    im=base(bg).copy();begin(im)
    def cast(role,x,pose='down',mood='smile',talk=False,flip=False,k=1,y=451):
        person(x,y,k,role,pose,mood,t,talk,flip,lips)
    def child(x=78,pose='down',mood='smile',talk=False,**kwargs):
        cast('chintu',x,pose,mood,talk,**kwargs)
    def head(text,col=gold,y=56,size=32,lim=303):
        pop(text,180,y,v,size,col,lim)
    def dads(caught=False):
        d=9*ease(u)
        cast('dad',99+d,'think' if not caught else 'ask','shock' if caught else 'smile',False,False,1.12)
        cast('uncle',256,'down' if caught else 'think','sad' if caught else 'smile',False,True,1.12)
        table(19,367,322)
        note_at(100,358,4);note_at(259,358,-4)
        tag('CHINTU KE PAPA',88,211,11)
        tag('GOLU KE PAPA',260,211,11)
        pencil(138+4*sin(13*t),335,.54)
        if caught:
            sweats(154,279,t);sweats(299,283,t)
        else:
            for j in range(8):
                q=(j/8-t*.67)%1
                circle(155+64*q,282-14*sin(pi*q),2.4,red,ink,.5)
    if i==0:
        dads(k==2)
        head(['PAPA?!','NAKAL?!','PAKDE GAYE!'][k],gold if k<2 else 'ff6c50',51,37)
        if k==2:
            place(179,153,1,-10)
            rect(-90,-23,180,46,3,'fff2cd',red,3)
            txt('CHEATING!',0,0,27,red,157)
            end()
    elif i==1:
        clock(t)
        child(180,'point' if k<2 else 'wave','angry' if k<2 else 'smile',False,k=1.17)
        if k<2:head('SHIKAYAT KISNE KI?',gold,69,28)
        else:
            head('CHINTU!',gold,69,41)
            envelope(273,255,.55,8*sin(t*5))
            spark(274,249,v)
    elif i==2:
        head('YAAD HAI?',gold,51)
        cast('dad',83,'ask','laugh',False,False,1.17)
        desk(146,401,201);lunch(246,359,1.39,ease(u*2),1)
        if k>0:tag('PARATHA',248,258)
    elif i==3 or i==4:
        child(65,'point','smile')
        cast('dad',288,'point','smile',False,True,1.09)
        q=ease((u-.46)/1.05) if i==3 else 1-ease((u-.64)/1.08)
        notebook(143+67*q,333-51*sin(q*pi),.81,9*sin(2*pi*q))
        head('10 SAWAAL' if i==3 else 'KAAM KHATAM!',gold,74,32)
        if i==3 and k>0:arrow(144,206,71,'ff6847')
        if i==4 and k==2:spark(145,331,v)
    elif i==5:
        cast('dad',168,'hero' if k==2 else 'ask','smile',True,False,1.29)
        if k==2:
            halo(t,168,249,90);medal(167,353,1.06)
            head('TOPPER!',gold,90,39)
        else:head('SCHOOL MEIN...',gold,91,30)
    elif i in (6,7):
        txt('MATHS',180,134,27,paper)
        if i==6:
            txt('HOMEWORK CHECK',180,181,22,gold,260)
            head('AGLE DIN',gold,51)
        else:
            txt('SAME ANSWERS?',180,174,23,paper)
            head('NAKAL KI HAI!', 'ff6851',52,32)
        jump=math.sin(pi*ease((t-beats[6,2])/.45))
        child(48,'down','sad',k=.82,y=450-15*jump)
        cast('kid',124,'down','shock',False,True,.82,450-15*jump)
        cast('teacher',272,'point','angry' if i==7 else 'sad',i==7,True,1.08)
        if i==7 and k==2:
            for a in [-1,1]:line(161,203+15*a,199,203-15*a,'ff6851',5)
    elif i in (8,9):
        child(75,'ask' if i==8 else 'down','smile' if i==8 else 'sad',i==8 and k>0)
        cast('teacher',275,'down' if i==8 else 'point','angry' if i==8 else 'smile',i==9 and k>0,True,1.14)
        if i==8:
            clock(t,61,128,33)
            head('SAME HI HOGA NA?',gold,56,27)
            if k>0:
                for x in [148,214]:
                    rect(x-24,158,49,43,5,paper);txt('4',x,180,26,ink)
                txt('=',181,180,23,red)
        else:
            txt('LAST QUESTION',180,145,24,paper)
            txt('Q. 20',180,205,39,gold)
            if k==2:notebook(181,348,.68)
    elif i in (10,11):
        head('GOLU KI COPY' if i==10 else 'CHINTU KI COPY',gold,66,32)
        place(179,284,1,-3 if i==10 else 3)
        paper_sheet(0,0,1,0)
        txt('Q. 20',0,-111,25,'24478a')
        txt('63 ÷ 7 = ?',1,-56,30,ink)
        if k==2:
            txt('Ye sawaal' if i==10 else 'Mujhe BHI',2,-5,24,'2f4f91',192)
            txt('nahi aata!',2,33,25,'2f4f91',195)
            if i==11:
                circle(46,-6,30,None,red,2.3,19)
                pop('?!',8,96,v,39,'ff8363')
            else:line(-67,54,70,52,red,2)
        else:
            for q in range(3):circle(-20+q*20,21,4+sin(t*9+q),ink)
        end()
    elif i in (12,13):
        clock(t)
        child(85,'point' if i==12 and k==2 else 'think','shock' if i==13 else 'sad',i==12 and k==2)
        cast('kid',273,'ask' if i==13 else 'down','smile' if i==13 else 'shock',i==13 and k>0,True,1)
        if i==12:
            faceoff(t);head('KISNE KIYA?',gold,75,34)
            if k==2:pop('?',185,242,v,47,'ff7650')
        else:
            head('MERE PAPA NE!' if k==1 else 'GOLU' if k==0 else 'KYUN?',gold,75)
            if k:tag('GOLU',270,223)
    elif i in (14,15,18):
        dads(i==18 and k==2)
        text=['SAMAJH AAYA!','DONO KE PAPA','EK HI OFFICE!'][k] if i==14 else 'EK HI TABLE!' if i==15 else ['SAATH BAITH KAR','PADHAI KAM...','NAKAL ZYADA!'][k]
        head(text,'ff7158' if i==18 and k==2 else gold,55,30)
        if i==15:
            arrow(172,404,-62,gold);arrow(187,404,62,gold)
        if i==18 and k==2:pop('X',183,278,v,36,'ff7855')
    elif i==16:
        cast('boss',188,'think','sad',False,False,1.22)
        table(23,362,315)
        laptop(278,358,1)
        tag('BOSS',181,398)
        envelope(-78+192*ease((u-.38)/.73),328-31*sin(pi*ease((u-.38)/.73)),.67,-7)
        head('EK CHITTHI',gold,55,35)
    elif i in (17,19):
        paper_sheet(180,277,1.06,0,True)
        head('TO THE BOSS' if i==17 else 'SIGNED BY...',gold,61)
        txt('Aadarniya Sir,',174,170,20,'294889',206)
        if k>=1 or i==19:txt('Papa ki seat',180,218,22,ink)
        if k==2 or i==19:txt('badal dijiye!',180,250,23,red)
        if i==17:pencil(283,324+2*sin(17*t),.84)
        else:
            if k>=1:txt('Aapka aagyakaari chhaatra,',179,303,15,'294889',214)
            if k==2:
                place(189,355,1,-8);txt('Chintu',0,0,33,'2d4989');line(-52,22,53,19,'2d4989',2);end()
                spark(189,348,v)
    elif i in (20,21):
        d=60*(1-ease(u*1.5)) if i==20 else 0
        cast('dad',47-d,'down','sad' if i==20 else 'shock',False,False,.9)
        cast('uncle',129-d,'down','sad' if i==20 else 'shock',False,False,.9)
        cast('boss',277,'think' if i==20 else 'point','angry',i==21,True,1.17)
        tag('BOSS',277,205)
        if i==20:
            head('BOSS NE BULAYA!',gold,55)
            envelope(194,339,.47,-12)
        else:
            head(['KAL OFFICE MEIN','MUMMY PAPA KO','LEKAR AANA!'][k],gold if k<2 else 'ff725c',54,30)
            if k>=1:
                sweats(83,312,t);sweats(165,312,t)
                pop('PTM?!',99,245,t-beats[21,1],28,gold,159)
    sub(caption,i,k)
    L.p.end()
    return im

def grid():
    moments=[2.1,5.1,7.5,10.6,14,17.91,20.64,24.17,27.2,31.5,34.8,38.1,41.95,44.2,48.84,50.45,53.25,57.01,60.98,65.31,67.1,70.48]
    im=QImage(5*189,5*336,L.FMT);im.fill(0)
    pen=QPainter(im);pen.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)
    for n,t in enumerate(moments):pen.drawImage(QRectF(n%5*189,n//5*336,189,336),frame(t))
    pen.end();im.save(str(folder/'grid.jpg'),'JPEG',93)

if __name__=='__main__':
    if 'grid' in sys.argv:grid()
    if 'render' in sys.argv:C.render(frame,duration,folder)
