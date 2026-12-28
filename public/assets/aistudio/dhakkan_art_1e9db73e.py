"""Original illustrated cast and sets for Das Dhakkan."""
from cricket import (C,rect,ink,gold,paper,red,navy,mint,begin,end,L,txt,tag,pop,place,stroke,
                     line,poly,box,circle,path,grad,halo,spark,bat,ball,wicket,burst,ease,QImage,QPainter,QRectF,FPS,ROOT,sweats)
from math import pi,sin,cos,radians
from functools import lru_cache
from random import Random
from pathlib import Path
folder=Path(__file__).resolve().parent/'dhakkan'
out=ROOT/'output'/'Story'
folder.mkdir(exist_ok=True)
teal='087e82';sun='ffcf37';violet='663678';cherry='e23043';blue='1b5ec1';dark='201b32'
skin='ce845b';hair='28192a'
def hi(s,x,y,size=23,color=paper,limit=300):
    place(x,y,.25)
    L.label(s,0,-size*.18,4*size,color,4*limit,False)
    end()
def star(x,y,k,co=gold,a=0):
    place(x,y,k,a)
    poly([(sin(j*pi/5)*(1 if j%2==0 else .48),-cos(j*pi/5)*(1 if j%2==0 else .48)) for j in range(10)],co)
    end()
def cap(x,y,k=1,c=blue,angle=0):
    place(x,y,k,angle)
    for a in range(14):
        place(0,0,1,a*360/14)
        rect(-3.5,-18,7,9,2,c,dark,1.2);end()
    circle(0,0,15,c,dark,1.1)
    circle(0,0,12,None,paper,1)
    star(0,0,9,paper)
    end()
def limbs(pts,co=skin):
    for w,c in [(10,ink),(6.6,co)]:stroke(pts,c,w)
def player(who,x,y,s,t,move='still',face='smile',talk=0,flip=False,lean=0):
    uniform={'chintu':blue,'meena':'dc365c','golu':'198668','didi':navy,'mom':'913982'}[who]
    accent={'chintu':gold,'meena':'ffe28c','golu':'aaffb0','didi':paper,'mom':'ffb13b'}[who]
    lady=who in ('meena','mom','didi')
    running=move=='run'
    phase=t*17.9
    wobble=(abs(cos(phase))*7 if running else 1.7*sin(t*4.1+(2 if flip else 0)))
    if face=='laugh':wobble+=3*sin(t*16)
    place(x,y,s)
    if flip:L.p.scale(-1,1)
    place(0,0,1,0,.21)
    circle(0,1,40,dark,None,1,7);end()
    for d in [-1,1]:
        stride=sin(phase)*d if running else 0
        lift=10+11*cos(phase)*d if running else 0
        foot=(d*10+stride*30,-6-lift)
        limbs([(d*10,-49-wobble),(d*11+stride*18+lift*.74,-27-lift*.5),foot],navy)
        place(*foot,1,(27 if stride<0 else -13) if running else 0)
        rect(-8,-5,22,11,5,'fb653d' if who=='meena' else dark,ink,1.3)
        line(-7,4,12,4,paper,2.4);line(1,-4,4,-2,paper,1.2);end()
    place(0,-49-wobble,1,lean+(10 if running else 0))
    box(-6,-78,12,21,skin,ink,1.4)
    poly([(-20,-63),(20,-63),(30,2),(-30,2)],uniform,ink,2.1)
    poly([(-20,-63),(0,-51),(20,-63),(10,-63),(0,-58),(-10,-63)],accent)
    line(-26,-4,26,-4,accent,2.1)
    if who=='mom':poly([(14,-63),(23,-58),(-14,2),(-26,2)],accent,ink,.8)
    elif who=='didi':
        stroke([(-11,-59),(0,-27),(11,-59)],gold,2)
        rect(-4,-30,13,9,4,paper,ink,1)
    else:
        place()
        if flip:L.p.scale(-1,1)
        txt({'chintu':'7','meena':'10','golu':'3'}[who],1,-29,23,paper,41,.82)
        end()
    for d in (-1,1):
        a,b={'still':(12,-4),'point':(92,91),'wave':(111,165+12*sin(t*9)),
             'open':(48,104),'cheer':(134,154),'wide':(90,90),'think':(30,204),
             'carry':(24,138),'swing':(42,68),'hug':(70,115)}.get(move,(8,0))
        if d<0 and move in ('point','wave','think','carry','hug'):a,b=10,-1
        if running:a,b=(10-d*sin(phase)*70,88-d*sin(phase)*67)
        a,b=radians(a),radians(b)
        E=(d*(19+25*sin(a)),-56+25*cos(a))
        H=(E[0]+d*23*sin(b),E[1]+23*cos(b))
        limbs([(d*19,-56),E,H])
        place(d*19,-56,1,-d*a*180/pi)
        rect(-7,-5,14,22,4,uniform,ink,1.4);line(-6,12,6,12,accent,2.4);end()
        circle(*H,5.9,skin,ink,1.6)
    place(0,-102,1,2*sin(t*3)+(8 if move=='open' else -4 if move=='think' else 0))
    if who=='meena':
        for d in (-1,1):
            place(d*31,-2,1,-d*(18+8*sin(t*(14 if running else 5))))
            circle(0,8,10,hair,ink,1.5,20)
            rect(-6,-8,12,6,2,gold,ink,1);end()
    if who=='mom':circle(-14,-32,15,hair,ink,2)
    circle(0,-4,34,hair,paper,1.65,35)
    for d in (-1,1):
        circle(d*31,4,6,skin,ink,1.6,7)
        if lady:circle(d*32,11,3,gold,ink,.9)
    circle(0,1,31,grad(-22,29,'e49b6d','d58d62','bc6b4d'),ink,1.9,32)
    if lady:
        path([(-31,1),(-36,-43,32,-51,31,0),(15,-8,5,-25),(-4,-12,-31,1)],hair)
        if who=='mom':circle(0,-12,2.4,red)
        if who=='meena':star(-22,-18,6,sun,18)
    else:
        path([(-31,1),(-37,-39,24,-53,32,-2),(18,-20),(9,-14),(5,-19),(-14,-12),(-9,-21),(-29,-10)],hair)
        if who=='golu':
            for d in (-2,-1,0,1,2):circle(d*12,-24-5*cos(d),10,hair)
        else:
            stroke([(-25,-24),(-14,-35,3,-31)],'513142',2)
    if who=='didi':
        path([(-35,-19),(-31,-53,23,-52,32,-18)],paper,ink,2)
        rect(-43,-24,87,9,4,paper,ink,2);box(-31,-29,60,6,navy)
    for d in [-1,1]:
        ex=d*11.5
        circle(d*19,12,5.6,'df755d',None,1,3.7)
        if face=='laugh' or (t+.33*len(who)+.01*x)%4.35<.115:
            stroke([(ex-6,3),(ex,-6,ex+6,3)],ink,2.2)
        else:
            circle(ex,1,7.6,paper,dark,1.45,9.7)
            circle(ex+1.55,1,4.95,dark)
            circle(ex+3,-1,1.8,'ffffff')
        h=4 if face=='angry' else -3.5 if face in ('shock','sad') else 0
        stroke([(d*5,-11+h),(ex,-15,d*18,-12-h*.8)],ink,2)
        if who=='golu':circle(ex,1,10.4,None,navy,1.75,11)
    if who=='golu':line(-2,0,2,0,navy,2)
    if talk or face in ('laugh','shock','tired'):
        r=2+6*talk if talk else 6.1
        circle(1,18,7.6,ink,None,1,r)
        if r>3:circle(1,18+.5*r,5,'ff6b73',None,1,r*.38)
    elif face in ('angry','sad'):stroke([(-6,21),(0,15,7,21)],ink,2.2)
    else:stroke([(-7,15),(0,23,8,15)],ink,2.1)
    end();end();end()
def packet(x,y,k=1,angle=0):
    place(x,y,k,angle)
    path([(-20,-26),(19,-26),(14,0,19,26),(-20,26),(-13,0,-20,-26)],paper,navy,1.8)
    for b in (-25,23):box(-20,b,39,3,blue)
    box(-16,-9,33,17,blue)
    hi('दूध',0,0,12,paper,30);end()
def bicycle(x,y,k,t):
    place(x,y,k)
    for xx in (-57,54):
        place(xx,0,1,t*175)
        circle(0,0,35,None,ink,6);circle(0,0,32,None,paper,2.5)
        for a in range(10):
            line(0,0,31*sin(a*pi/5),31*cos(a*pi/5),navy,1)
        end()
    for a,c in [(7,ink),(4,teal)]:
        stroke([(-57,0),(-19,-51),(38,-51),(-9,0),(-57,0)],c,a)
        line(-9,0,-25,-68,c,a);line(54,0,31,-85,c,a)
    stroke([(26,-87),(40,-92),(52,-82)],ink,5)
    rect(-40,-70,33,8,4,ink)
    circle(-9,0,9,paper,navy,3)
    rect(-89,-89,42,49,7,'d3e3e9',navy,2)
    rect(-86,-95,37,7,3,navy);hi('दूध',-68,-65,17,blue,36)
    circle(37,-97,8,gold,ink,2)
    end()

def balcony(x,y,w,t,who=None,talk=0):
    box(x+6,y-80,w-12,80,'864451',ink,1.7)
    for j in [12,w-29]:
        box(x+j,y-71,17,65,'71babc',navy,1.4)
        line(x+j+2,y-55,x+j+13,y-66,paper,1)
    if who:player(who,x+w/2,y+5,.56,t,'wave','smile',talk)
    box(x-3,y-6,w+6,7,'ffdda2',ink,1.1)
    for j in range(3,int(w),10):line(x+j,y-6,x+j,y-31,navy,1.75)
    line(x,y-31,x+w,y-31,navy,3)
def bunting(y):
    for i in range(-1,17):
        a=i*23; b=a+23
        h=y+31*sin(pi*a/360);v=y+31*sin(pi*b/360)
        line(a,h,b,v,ink,1.3)
        poly([(a+2,h+1),(a+10,h+16),(b-2,v+1)],['ff5341',gold,'0caaa3',paper][i%4],ink,.85)
@lru_cache(8)
def background(mode):
    im=C.blank();begin(im)
    box(0,0,360,640,grad(0,385,'46b1d7','a5e6f3','ffe6b6'))
    circle(285,175,50,'ffeaaa');L.glow(285,175,95,'fff8bd',.6)
    for x,y,k in [(80,130,.83),(238,68,.5),(250,185,.62)]:C.cloud(x,y,k)
    rng=Random(307)
    if mode=='burst':
        box(0,0,360,640,grad(0,600,'ec522e','fbb531','ff743c'))
        for i in range(20):
            place(180,300,1,18*i,.28)
            poly([(0,0),(-38,-430),(39,-430)],'fff8c8');end()
    else:
        for i in range(10):
            x=i*43-15
            h=rng.randint(34,120)
            box(x,372-h,42,h,'a0c9bd');box(x+10,357-h,17,19,'96c7c3')
            for j in range(3):
                box(x+6+11*j,384-h,5,8,'7facb3')
        for x,b in [(-66,225),(269,242),(32,300),(191,290)]:
            box(x,b,104,180,['ffc170','fc9f83','80d0bc','fcd487'][x%4],'935857',1.6)
            rect(x-4,b-5,112,7,2,paper,'875364',1.7)
            for j in range(2):
                for k in range(2):
                    l=x+12+47*k;h=b+14+j*57
                    box(l,h,29,37,'407d98','ffe6ac',3);line(l+15,h,l+15,h+37,'fae6bc',2.1)
                    line(l,h+14,l+29,h+14,'fae6bc',2)
        for x in [-20,93,258,368]:
            box(x-5,320,10,88,'814035',ink)
            for a,b,r in [(-19,0,25),(12,0,27),(1,-21,25)]:
                circle(x+a,325+b,r,'328968','236253',1)
                circle(x+a-6,315+b,r*.65,'55af6b')
        box(0,378,360,263,grad(378,640,'ebb274','ffd693','e79664'))
        poly([(133,384),(213,384),(436,640),(-79,640)],'ffd398')
        for x in range(97):
            a=rng.randrange(360);b=rng.randrange(381,641)
            line(a,b,a+rng.randrange(2,11),b,'d69960',1.25)
        if mode=='building':
            box(92,105,171,333,'e88059',ink,2)
            box(94,104,16,331,'ffbe78')
            for j in range(3):
                balcony(117,202+94*j,125,0)
                box(85,202+94*j,186,6,paper,ink,1)
            box(80,97,194,10,paper,ink,1.7)
            rect(152,394,58,44,3,'643044')
        if mode=='match':
            line(0,427,360,427,paper,4)
        if mode=='side':
            box(0,391,360,100,'ebb679')
            for i in [55,305]:line(i,393,i,478,paper,4)
        if mode not in ('building','street'):bunting(91)
    L.p.end()
    return im
def floorclock(x,y,t):
    place(x,y,.95)
    circle(0,0,43,'1a3758',ink,2);circle(0,0,37,paper)
    for i in range(12):
        line(30*sin(pi*i/6),30*cos(pi*i/6),34*sin(pi*i/6),34*cos(pi*i/6),ink,2)
    txt('12',0,-23,10);txt('6',0,23,10)
    line(0,0,10,17,ink,5);line(0,0,0,-28,cherry,2.6);circle(0,0,3,navy)
    end()
def caption(label):
    f=C.QFont('Nirmala UI');f.setPixelSize(88);f.setWeight(C.QFont.Weight.Bold)
    w=min(301,C.QFontMetricsF(f).horizontalAdvance(label)*.25+30)
    rect(177-w/2,490,w,45,10,navy,ink,1.6)
    rect(177-w/2,487,w,45,10,paper,ink,1.7)
    hi(label,177,510,22,ink,w-18)
def header(s,y=70,k=1):
    place(180,y,k)
    w=min(310,28+len(s)*14)
    rect(-w/2,-21,w,45,11,dark,ink,1.2)
    rect(-w/2,-24,w,44,11,sun,ink,2)
    hi(s,0,-2.5,24,ink,w-19)
    end()
def panel(top,bottom,x=180,y=177):
    place(x,y)
    rect(-103,-41,206,82,13,navy,ink,2)
    hi(top,0,-21,15,mint,177);hi(bottom,0,11,30,paper,189)
    end()

