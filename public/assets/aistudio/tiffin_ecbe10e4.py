"""Chintu's second short. Run with grid, render, or mix."""
import sys,json,random,math,subprocess as sp
from bisect import bisect_right
from math import sin,cos,pi
from functools import lru_cache
import numpy as np
import chintu as C
from chintu import (L,txt,tag,pop,sub,person,clock,halo,ease,begin,blank,background,ink,gold,
                    red,paper,skin,hair,box,poly,circle,stroke,line,place,path,end,grad,glow,
                    QRectF,QImage,QPainter,QColor,FPS,tempo,ROOT,BASE)
from tiffin_voice import script,roman,groups,folder

dst=ROOT/'output/Story/Chintu-Aur-Tiffin-Chor.mp4'
duration=72.6
words=json.loads((folder/'words.json').read_text(encoding='utf8'))
ws=[x[0]/tempo for x in words]
cues=[];j=0
for n,(h,r) in enumerate(zip(groups(script),groups(roman),strict=True)):
    for q,(phrase,label) in enumerate(zip(h,r,strict=True)):
        cues.append((ws[j],n,q,label))
        j+=len(phrase.split())
assert len(words)==j
starts=[a for a,_,_,_ in cues]
beat={(i,k):at for at,i,k,_ in cues}
def lips(t):
    i=bisect_right(ws,t)-1
    return i>=0 and t<ws[i]+words[i][1]/tempo

def rect(x,y,w,h,r,color,border=ink,weight=1.5):
    L.brush(color,border,weight)
    L.p.drawRoundedRect(QRectF(x,y,w,h),r,r)

def roti(x,y,k=1,angle=0):
    place(x,y,k,angle)
    circle(0,0,33,'c47428',ink,1.5)
    circle(0,-1,30,'f5bb55','ffdc7f',1.4)
    for i in range(19):
        a=i*2.4;r=6+19*(i%7)/7
        place(r*sin(a),r*cos(a),1,i*39)
        circle(0,0,1.6+i%4*.63,'ad5224' if i%3 else 'cd7927',None,1,1.1+i%2)
        end()
    rect(-6,-8,12,10,2,'ffed99','e39d29',.9)
    end()

def bell(x,y,k,t,ring=False):
    place(x,y,k,16*sin(t*48) if ring else 0)
    line(-15,-4,-26,-14,ink,3)
    circle(-26,-14,4,ink)
    path([(-20,5),(-21,-22,20,-23,20,5)],'f4bf38',ink,1.6)
    rect(-23,3,46,7,3,'ab6a27')
    circle(0,-16,3,ink)
    stroke([(-12,-3),(-11,-10,-3,-11)],paper,2)
    if ring:
        for s in [-1,1]:
            line(30*s,-8,41*s,-14,gold,3)
            line(31*s,1,44*s,5,gold,3)
    end()

def lunch(x,y,k=1,opened=0,qty=1,alarm=False,t=0,ring=False):
    place(x,y,k)
    rect(-57,-19,114,48,11,'2e817a')
    rect(-57,-31,114,47,10,'9edecc')
    rect(-51,-26,102,36,8,'fff2cf')
    if qty:
        place(-15 if qty==2 else 0,-8,.82);L.p.scale(1,.65);roti(0,0);end()
    if qty==2:
        place(19,-8,.82);L.p.scale(1,.65);roti(0,0,1,32);end()
    rect(-10,14,20,11,3,'f9c74e')
    if opened<1 or alarm:
        place(-17*opened,-96*opened,1,-7*opened,1 if alarm else 1-opened**4)
        rect(-60,-31,120,51,10,'993c24')
        rect(-60,-36,120,50,10,'f46f42')
        rect(-53,-31,106,39,8,'fc9861','ad4126',1.1)
        if alarm:
            line(-55,-14,56,-14,'b33028',2)
            bell(0,-17,.8,t,ring)
        else:txt('CHINTU',0,-11,15,ink,84)
        end()
    end()

def desk(x,y,w):
    for z in [x+9,x+w-22]:box(z,y+8,13,448-y,'825237',ink,1.6)
    rect(x,y,w,15,3,'b57742')
    line(x+5,y+4,x+w-5,y+4,'e8ad68',2)

def bag(x,y):
    rect(x-13,y,26,21,5,None,ink,4)
    rect(x-32,y+9,64,45,5,'98502d',ink,2)
    rect(x-32,y+10,64,20,4,'b7653b')
    rect(x-5,y+25,10,11,2,gold)
    for d in [-1,1]:line(x+20*d,y+12,x+20*d,y+51,ink,2)

def spark(x,y,u):
    for j in range(12):
        a=j*pi/6+.3
        d=15+63*ease(u*2)
        place(x+d*cos(a),y+d*sin(a),max(.01,1-ease(u-.16)),j*17)
        poly([(0,-9),(3,-2),(8,0),(2,2),(0,9),(-2,2),(-8,0),(-3,-2)],gold,'bf6421',1)
        end()

def bike(x,y,move):
    place(x,y,.92)
    for a in [-61,61]:
        circle(a,0,39,None,ink,6)
        circle(a,0,33,None,'d2e0ec',2)
        for j in range(10):line(a,0,a+33*cos(j*.628),33*sin(j*.628),'acb5ce',1)
    for color,w in [(ink,8),('f25944',4)]:
        stroke([(-61,0),(-29,-55),(45,-55),(0,0),(-61,0)],color,w)
        line(-36,-68,0,0,color,w)
        stroke([(61,0),(37,-89),(21,-92)],color,w)
    rect(-55,-75,36,8,3,ink)
    circle(0,0,9,'bbc7cd',ink,2);line(0,0,12,12,ink,3)
    line(8,12,19,12,ink,4)
    bell(26-132*move,-98-22*move,.75,0)
    end()

def magnifier(x,y,k,t):
    place(x,y,k,18+6*sin(t*5))
    line(0,9,0,48,ink,11);line(0,9,0,48,'a65629',6)
    place(0,0,1,0,.42);circle(0,0,24,'c7f8ff');end()
    circle(0,0,24,None,ink,4)
    stroke([(-16,-5),(-13,-14,-6,-16)],paper,3)
    end()

@lru_cache(8)
def scene_base(name):
    im=background('room' if name in ['kitchen','office','night'] else name).copy()
    begin(im)
    if name=='kitchen':
        for x in range(-10,362,32):
            for y in range(270,403,27):box(x,y,32,27,'f1d498','d8ba82',.8)
        for x in [0,90]:
            rect(x+4,99,81,108,3,'925236')
            rect(x+11,108,67,89,2,'b66c49','813d20',1)
            circle(x+69,154,3,gold,ink,1)
        line(14,222,166,222,ink,3)
        for x in [37,83,129]:
            line(x,222,x,252,ink,3)
            circle(x,253,7,'abbdc4',ink,1.4,9)
        for x in range(0,360,90):
            rect(x,346,90,76,2,'915236')
            rect(x+5,351,80,64,1,'ae6d4b')
            line(x+30,364,x+60,364,'f7d48b',3)
        box(0,334,360,13,'754838',ink,1)
        rect(13,324,74,10,2,'63717e')
        rect(26,298,51,27,6,'c6d4d6')
        rect(22,293,59,6,2,'858c97')
        circle(51,289,5,ink)
    if name=='office':
        rect(8,101,158,106,6,'77513a')
        box(15,108,144,92,'e2e2d3')
        for i,h in enumerate([13,21,35,29,56,65]):box(28+i*20,186-h,12,h,'368d8c')
        stroke([(24,165),(58,142),(96,151),(142,117)],red,3)
        for i in range(6):
            box(291+10*i,317,9,85,['b3472b','486c99','4d8a72'][i%3],ink,.8)
        box(282,400,78,11,'6d4331',ink,1)
    if name=='night':
        box(0,0,360,640,QColor(22,24,78,167))
        box(224,102,120,151,'19264c')
        circle(302,140,23,paper)
        for j in range(18):circle(232+(j*71)%104,108+(j*43)%138,1,paper)
        box(282,100,5,155,'583429');box(224,174,121,5,'583429')
    L.p.end()
    return im

def notebook(x,y,k=1,a=-5):
    place(x,y,k,a)
    rect(-47,-60,94,120,6,'ab2828')
    rect(-44,-59,90,115,4,'db4843')
    line(-34,-57,-34,54,ink,2)
    rect(-25,-31,62,32,2,paper)
    txt('MATHS',6,-15,13,ink,53)
    end()
def pencil(x,y,k=1):
    place(x,y,k,24)
    box(-5,-46,10,79,'ffcc35',ink,1.2)
    box(-5,-51,10,10,'dc6664',ink,1)
    poly([(-5,33),(0,47),(5,33)],'ffc88f',ink,1)
    poly([(-2,41),(0,47),(2,41)],ink)
    end()

def frame(t):
    at,i,k,s=cues[max(0,bisect_right(starts,t)-1)]
    u=t-beat[i,0];v=t-at
    bg=['room','kitchen','blackboard','room','room','field','gate','gate','blackboard',
        'night','kitchen','kitchen','kitchen','kitchen','kitchen','room','room',
        'office','office','office','office'][i]
    if i==17 and k==0:bg='room'
    im=scene_base(bg).copy();begin(im)
    def kid(x=80,pose='down',mood='smile',talk=False,scale=.98,flip=False,y=450):
        person(x,y,scale,'chintu',pose,mood,t,talk,flip,lips)
    def dad(x=265,pose='ask',mood='smile',talk=False,scale=1.17,flip=True):
        person(x,451,scale,'dad',pose,mood,t,talk,flip,lips)
    def banner(text,color=gold,y=95,size=30):
        pop(text,180,y,v,size,color,308)
    if i==0:
        clock(t)
        kid(77,'ask' if k==2 else 'point','shock' if k==2 else 'smile')
        desk(139,383,202)
        lunch(238,337,1.46,1,1 if k==2 else 2)
        if k==2:
            spark(258,319,v);pop('?!',251,231,v,43,'ff6848')
        banner('TIFFIN CHOR?!' if k<2 else 'GAYAB!',gold if k<2 else 'ff7554',75,35)
    elif i==1:
        person(92,452,1.1,'teacher','point','smile',t)
        desk(143,395,206);lunch(243,349,1.54,1,2 if k else 1)
        if k: spark(268,338,v)
        banner('2 PARATHE!',gold,56)
        tag('MUMMY',89,209)
    elif i==2:
        txt('LUNCH BREAK',180,146,31,paper,264)
        txt('12 : 30',180,202,27,gold)
        kid(82,'ask' if k==2 else 'down','shock' if k==2 else 'smile')
        desk(140,394,206);lunch(245,352,1.39,ease((u-.6)*2),1)
        if k==2:pop('SIRF 1?',245,286,v,27,'ff7455')
    elif i in (3,4):
        clock(t)
        kid(83,'think' if i==3 and k==0 else 'point' if i==3 else 'ask','angry' if i==3 else 'shock')
        person(270,452,1.02,'kid','ask' if i==4 else 'down','smile' if i==4 else 'sad',t,i==4,True,lips)
        if i==3:
            banner('SHAQ!' if k<2 else 'GOLU?!','ff7954',82,35)
            if k==2:tag('GOLU',268,225)
        else:
            banner('BHAI...' if k<2 else 'ACHAAR!' if k==2 else 'PARATHA NAHI!',gold,91)
            if k>=2:
                place(178,362,1,4*sin(t*4))
                rect(-19,-26,38,54,9,'be4f21')
                rect(-16,-32,32,9,2,gold)
                box(-18,-11,36,22,paper)
                txt('ACHAAR',0,0,8,red,33);end()
    elif i==5:
        halo(t,180,258,96)
        kid(180,'point','smile',False,1.27)
        magnifier(235,265,1.36,t);banner('JASOOS CHINTU',gold,96,34)
    elif i in (6,7):
        kid(77,'down' if i==6 else 'ask','smile' if i==6 else 'shock',i==7 and k==0)
        desk(140,401,210)
        lunch(244,356,1.5,ease((t-beat[6,2])/.46),1)
        banner('AGLE DIN' if i==6 else 'PHIR GAYAB!',gold if i==6 else 'ff7054',87,34)
        if i==7:pop('1',253,254,u,41)
    elif i==8:
        txt('SCHOOL',181,139,30,paper)
        line(106,151,254,123,'fc7363',5)
        if k:pop('GHAR!',180,211,v,38)
        kid(175,'wave','smile',False,.94)
    elif i==9:
        clock(t,61,150,33)
        bike(244,406,ease((u-1.77)*2.1))
        kid(78,'point')
        banner('PLAN B' if k<2 else 'CYCLE KI GHANTI',gold,68)
        if k==2:glow(147,296,54,'fff783',.52)
    elif i in (10,11):
        if i==10:
            if k<2:person(78,451,1.11,'teacher','point','smile',t)
            else:kid(78,'point','smile')
            banner('SUBAH' if k<2 else 'TRAP READY!',gold,52)
        else:
            kid(92-51*ease(u/1.4),'down','smile')
            path([(0,80),(105,80),(47,254,53,361,81,454),(0,459)],'942f41',ink,2)
            for x in [8,22,38,53,71]:stroke([(x,81),(x*.51,241,x*.56,338,x*.89,451)],'c45453',3)
            banner('SHHH...',gold,52)
        desk(128,397,216)
        lunch(239,352-50*(1-ease(u/.85))*(i==10),1.48,0,1,i==11 or k>=3,t)
        if i==10 and k==3:spark(239,325,v)
    elif i==12:
        desk(20,416,320)
        lift=ease((u-1.78)/.54)
        lunch(180,352,2.1,lift,2,True,t,k==2)
        xx=402-159*ease(u/1.5)-43*lift;yy=294-200*lift
        for w,col in [(27,ink),(22,skin)]:line(395,yy-24,xx,yy,col,w)
        circle(xx,yy,15,skin,ink,2)
        if k==2:pop('TRRINNG!',180,217,v,37)
        else:pop('KAUN HAI?',179,56,u,29)
    elif i in (13,14):
        dad(184,'ask','shock',False,1.23,False)
        if i==13:
            halo(t,184,269,85);banner('PAPA?!','ff7855',78,44)
        else:
            banner('OFFICE BAG' if k<2 else 'PARATHA!',gold,60,33)
            bag(96,329)
            if k>=2:
                roti(277,311,1.07,-14)
                for q in range(3):
                    x=262+15*q
                    stroke([(x,273),(x+13*sin(7*t+q),253,x,236)],paper,2)
    elif i in (15,16):
        dad(269,'ask' if i==16 else 'point','smile',True)
        kid(74,'think' if i==16 else 'down','smile' if i==16 else 'shock')
        banner('BEST FRIENDS?' if i==15 else 'AADHA AADHA!',gold,75)
        if i==16:
            d=31*ease(u-1.1)
            for h in [-1,1]:
                place(172+d*h,188,1.42)
                L.p.setClipRect(QRectF(0 if h>0 else -36,-36,36,72))
                roti(0,0);line(0,-33,0,33,ink,1)
                end()
    elif i==17 and k==0:
        kid(175,'think','smile',False,1.36)
        glow(237,164,76,'fff783',.8)
        circle(236,153,21,gold,ink,2);rect(226,170,20,12,3,'999999')
        banner('IDEA!',gold,73,39)
    elif i==17:
        dad(95,'point','smile',False,1.1,False)
        desk(135,399,214);lunch(245,354,1.5,ease((t-beat[17,3])*2),1)
        banner('NEXT MORNING' if k==1 else 'PAPA KA OFFICE',gold,54,30)
    elif i==18:
        desk(11,422,338);banner('TIFFIN MEIN...',gold,58)
        if k>=1:roti(73,362,1.47)
        if k>=2:pencil(165,350,1.18)
        if k>=3:notebook(264,338,1.19);spark(264,309,v)
    elif i==19:
        place(180,276,1,-3+1.1*sin(t*2))
        rect(-135,-145,276,310,8,'a03638')
        rect(-131,-151,266,306,5,paper)
        for j in range(12):line(-123,-112+22*j,128,-112+22*j,'a0c1d7',.7)
        line(-106,-144,-106,149,'d98a84',1)
        txt('Dear Best Friend,',4,-85,23,'294589',208)
        if k>=2:txt('20 SAWAAL',5,-25,29,ink,208)
        if k>=3:
            txt('10 DONE!',5,34,32,'278048',208)
            txt('– Chintu',52,108,19,'294589')
        end()
        banner('EK CHITTHI!',gold,60)
    else:
        dad(247,'ask','shock',False,1.23)
        desk(16,411,173);notebook(91,351,.96);pencil(153,364,.82)
        banner('BAAKI 10?' if k<2 else 'AADHA AADHA!',gold if k<2 else 'ff7650',69,34)
        if k==2:
            for h in [-1,1]:
                x=248+51*h
                line(x,252,x+10*h,240,'ee493c',4)
                line(x,260,x+14*h,259,'ee493c',4)
    sub(s,i,k)
    L.p.end()
    return im

def grid():
    im=QImage(5*198,5*352,L.FMT);im.fill(0)
    p=QPainter(im);p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)
    for j,t in enumerate([2.3,5.4,8.5,11.6,14.7,18,21.55,24,26.6,30.33,35.2,37.83,40,42.55,43.6,47.43,50.7,54.43,55.95,59.3,62.6,67.2,69.12,71.39,32.44]):
        p.drawImage(QRectF(198*(j%5),352*(j//5),198,352),frame(t))
    p.end();im.save(str(folder/'grid.jpg'),'JPEG',93)
if __name__=='__main__':
    if 'grid' in sys.argv:grid()
    if 'render' in sys.argv:C.render(frame,duration,folder)
