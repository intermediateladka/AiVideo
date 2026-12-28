"""Original Chintu Christmas animation with matched speech cues."""
from cricket import (C,rect,ink,gold,paper,red,navy,mint,begin,end,L,txt,tag,pop,sub,person,place,stroke,
                     line,poly,box,circle,path,grad,halo,spark,bat,wicket,burst,bg,ease,QImage,QPainter,QRectF,FPS,ROOT)
import json,math,sys,re
from math import pi,sin,cos
from bisect import bisect_right
from functools import lru_cache
from christmas_voice import folder,script
dst=ROOT/'output'/'Story'/'Chintu-Santa-Aur-Adhura-Over.mp4'
tempo=1.
duration=84.2
words=json.loads((folder/'words.json').read_text(encoding='utf8'))
tokens=script.split()
assert len(tokens)==len(words)==198
ws=[x[0] for x in words]
def seconds(stamp):
    h,m,s=stamp.replace(',','.').split(':')
    return int(h)*3600+int(m)*60+float(s)
def aligned():
    # Only accept Whisper breaks that agree with a real pause in the recorded words.
    cuts=[]
    for name in ('whisper_raw.srt','whisper9.srt'):
        file=folder/name
        if file.is_file():
            cuts.extend(seconds(x.split(' --> ')[0]) for x in file.read_text(encoding='utf8').splitlines() if ' --> ' in x)
    assert cuts
    times=list(ws)
    for j,w in enumerate(ws):
        cut=min(cuts,key=lambda x:abs(x-w))
        if -.2<=cut-w<=.025 and (j==0 or cut>ws[j-1]+words[j-1][1]+.045):
            times[j]=cut
    return times
T=aligned()
parts="""0 Christmas ki subah
3 Chintu ne Papa ka phone
8 gift pack karke
11 ped ke neeche rakh diya.
16 Upar parchi chipka di,
20 Santa ji,
22 ise apne saath le jaana!
27 Papa ne poochha,
30 Kyun bhai?
32 Mere phone ne kya bigaada?
37 Chintu ek puraani
40 tennis ball le aaya.
44 Us par pencil se
48 ek chhoti si lakeer bani thi.
54 Chintu ne poochha,
57 Yaad hai Papa?
60 Pichhle Christmas
62 aapne kaha tha,
65 Chal, ek over khelte hain.
70 Papa hanskar bole,
73 Haan, pehli ball par
77 tune chauka maara tha!
81 Chintu bola, haan.
84 Phir aapka phone baja tha.
89 Papa ne ball ghumakar dekhi.
94 Baaki 5 lakeeron ki jagah
99 ab bhi khaali thi.
103 Unhone phone wahin chhoda,
107 aasteen chadhaayi aur bole,
111 Bat utha!
113 Aaj poora over khatm karenge!
118 Doosri ball par 2 run.
123 Teesri par chauka!
126 Chauthi par Chintu...
129 BOWLED!
130 Papa ne stump uthaaya.
134 Chintu bola, arre!
137 Do ball abhi baaki hain!
142 Tabhi Didi laal topi
146 pehenkar aayin.
148 Bolin, NO BALL!
151 Papa ne poochha,
154 Mera pair kahaan baahar tha?
159 Didi bolin,
161 Pair nahi, Papa!
164 Pehli aur doosri ball ke beech
170 aapka ek saal ka
174 TIME OUT tha!
177 Ped ke neeche
180 phone phir baja.
183 Is baar Papa ne
187 awaaz lagaayi,
189 Santa ji, uthaana mat!
193 Abhi mera over baaki hai!"""
labels={int(l.split()[0]):l.split(' ',1)[1] for l in parts.splitlines()}
cuts=list(labels)
scenes=[0,8,16,27,37,44,54,60,70,81,89,94,103,111,118,123,126,130,134,142,151,159,164,170,177,183,193]
def stamp(t):
    m,ms=divmod(round(t*1000),1000)
    return f'00:{m//60:02}:{m%60:02},{ms:03}'
def subs():
    rows=[]
    for j,(a,b) in enumerate(zip(cuts,cuts[1:]+[198])):
        body=' '.join(tokens[a:b])
        rows.append(f'{j+1}\n{stamp(T[a])} --> {stamp(T[b] if b!=198 else duration)}\n{body}\n')
    dst.with_suffix('.hi.srt').write_text('\n'.join(rows),encoding='utf-8-sig')
    print('Whisper boundaries accepted:',sum(ws[n]!=T[n] for n in cuts))
def lips(t):
    j=bisect_right(ws,t)-1
    return j>=0 and t<ws[j]+words[j][1]

def tree(x,y,k):
    place(x,y,k)
    rect(-18,-62,36,63,3,'905337',ink,2)
    for j in range(4):
        w=96-16*j;b=-29-j*52
        poly([(-w,b),(0,b-116),(w,b),(w*.6,b-6),(0,b+5),(-w*.65,b-5)],['155548','19735c','228762','35a66f'][j],ink,2)
        stroke([(-w*.78,b-21),(0,b+5,w*.78,b-21)],gold,2.3)
        for a in range(-2,3):
            h=a*w*.31;z=b-10-a*a*2
            circle(h,z,6,['f25343',gold,'fcf0c9','78dcd9','ff755b'][(a+j+2)%5],ink,1)
            circle(h-1,z-2,1.7,paper)
    poly([(sin(i*pi/5)*(23 if i%2==0 else 11),-295-cos(i*pi/5)*(23 if i%2==0 else 11)) for i in range(10)],gold,ink,2)
    end()
@lru_cache(2)
def home():
    im=C.blank();im.fill(0);begin(im)
    box(0,0,360,650,grad(0,460,'16324a','25626c','358374'))
    for j in range(0,360,24):line(j,0,j,400,'28636a',1)
    rect(23,134,104,190,7,'a65139',ink,2)
    box(31,142,88,173,grad(140,310,'476895','eea365','ffdb82'))
    circle(86,253,23,'fff2a7')
    for x in [31,50,77,90]:box(x,282-15*sin(x),26,50,'394869')
    box(31,307,88,14,'914629')
    box(71,140,7,172,'874939');box(29,221,92,7,'874939')
    rect(14,315,121,11,4,'ae6743',ink,1.5)
    box(0,393,360,250,grad(394,640,'a35b3c','d79653','d99854'))
    for j in range(8):line(0,402+j*34,360,402+j*34,'86462f',1)
    circle(180,443,164,'b13536',ink,2,38);circle(180,443,146,None,'fad98c',2,31)
    tree(239,420,.93)
    for x in range(0,361,18):
        y=94+30*sin(pi*x/180)**2
        line(x,y,x+18,94+30*sin(pi*(x+18)/180)**2,ink,1.9)
        circle(x,y+4,4.5,[gold,'ff7164',mint,paper][x//18%4],ink,1)
    L.p.end()
    return im
def gift(x,y,k,a=0):
    place(x,y,k,a)
    rect(-51,-63,102,65,6,'d33738',ink,2)
    rect(-57,-71,114,18,4,'ed4843',ink,2);box(-9,-70,18,71,gold,ink,1.3)
    for s in (-1,1):
        path([(0,-72),(42*s,-128,46*s,-63,0,-72)],gold,ink,2)
    circle(0,-76,7,'ffc349',ink,1)
    end()
def cell(x,y,k,a=0,ring=False):
    place(x,y,k,a)
    rect(-25,-47,50,94,8,navy,ink,2);rect(-20,-41,40,79,5,'387d90',paper,1)
    circle(0,-16,8,paper);circle(0,1,11,paper,None,1,7)
    circle(-9,24,5,'e94b41');circle(9,24,5,mint)
    if ring:
        for d in (-1,1):
            for j in (-1,0,1):line(d*30,j*10,d*45,j*21,gold,4)
    end()
def tennis(x,y,r,a=0,mark=True):
    place(x,y,r/25,a)
    circle(0,0,25,'b7cd47',ink,1.9);circle(-2,-4,20,'ddeb58')
    for j in [-1,1]:stroke([(-19,15*j),(0,6*j,19,15*j)],paper,2.3)
    if mark:line(-2,6,2,-6,'4d463a',2.3)
    end()
def cap(x,y,k):
    place(x,y,k,6)
    path([(-31,3),(-24,-38,11,-67,58,-11),(31,-23,33,3)],'de3934',ink,2)
    rect(-35,-5,70,13,6,paper,ink,1.5)
    circle(57,-11,10,paper,ink,1.6);end()
def sign(z,x=180,y=183):
    rect(x-113,y-27,226,54,12,navy,ink,1.7)
    txt(z,x,y,25,paper,204)
def frame(t):
    j=max(0,bisect_right(T,t)-1)
    n=cuts[bisect_right(cuts,j)-1];s=scenes[bisect_right(scenes,j)-1]
    u=t-T[s];v=t-T[n]
    field=s in [60,70,111,118,123,126,130,134,142,151,159,164,170,183,193]
    im=(bg('match') if field else home()).copy();begin(im)
    def actor(role,x,p='down',m='smile',talk=False,flip=False,k=1,y=450):
        person(x,y,k,role,p,m,t,talk,flip,lips)
        if role=='girl':cap(x,y-176*k+1.6*sin(t*3.5+x*.011),k)
    def title(z,col=gold):pop(z,180,59,v,32,col,308)
    def pair(happy=False):
        actor('chintu',74,'point' if s==54 else 'ask' if s==134 else 'down','smile' if happy else 'sad',s in (54,81,134),False,1.03)
        actor('dad',276,'point' if s in (27,111,183) else 'think','smile' if happy else 'sad',s in (27,111,183),True,1.2)
    if s==0:
        actor('chintu',81,'point','smile',k=1.14)
        title('PAPA KA PHONE?')
        cell(199,305+3*sin(t*5),1.15,-9+5*sin(t*5),True)
        gift(218,448,1.17)
    elif s==8:
        q=ease(u/.62)
        cell(171,208+159*q,1.45,11*(1-q))
        gift(171,442-10*sin(q*pi),2.35,4*sin(u*5))
        title('GIFT PACK!')
        if q==1:spark(172,278,u-.57)
    elif s==16:
        title('SANTA JI...')
        place(180,283,1,-5)
        rect(-120,-101,240,199,8,paper,ink,2)
        for y in [-40,-5,30,65]:line(-108,y,108,y,'e3cda0',1)
        txt('Dear Santa,',0,-65,24,red)
        if n>=20:txt('Papa ka phone',0,-23,23,ink)
        if n>=22:txt('le jaana!',0,13,28,ink);txt('— Chintu',38,68,17,'437ac0')
        end()
        gift(67,441,.84,6)
    elif s in (27,54,81,103,111,134,183):
        pair(s in (27,103,111,183))
        title({27:'MERA PHONE?',54:'YAAD HAI?',81:'PHIR...',103:'PHONE SIDE MEIN!',111:'BAT UTHA!',134:'2 BALL BAAKI!',183:'SANTA JI!'}[s])
        if s==27:gift(148,447,.88);pop('?',190,242,u,46,gold)
        if s==54:tennis(151,336,18)
        if s==81:cell(181,304,1.07,7*sin(t*23),n>=84)
        if s==103:
            q=ease(u/1.18);cell(189-50*q,317+111*q,.88,85*q)
        if s==111:bat(175,384,1.22,165+10*sin(t*4));sign('1 OVER')
        if s==134:sign('4 / 6 BALLS')
        if s==183:
            for j1 in [-1,0,1]:line(169,279+5*j1,196,279+16*j1,gold,3)
            if n==189:sign('UTHAANA MAT!')
    elif s==37:
        actor('chintu',113,'point','smile',k=1.29)
        tennis(222,306,31+2*sin(t*4),u*53)
        title('PURAANI BALL')
    elif s in (44,89,94):
        title({44:'EK LAKEER',89:'EK HI BALL?',94:'5 BALL BAAKI'}[s])
        tennis(180,267,88,(-55+77*ease(u/2)) if s==89 else 0,n!=44)
        if s==44:
            from tiffin import pencil
            pencil(228-12*ease(u),268,.86)
        for b in range(6):
            x=64+b*46
            circle(x,411,18,navy,paper,1.4)
            if b==0:txt('4',x,410,19,gold)
            else:txt('?',x,410,16,paper)
    elif s in (60,70,118,123,126):
        title({60:'PICHHLA CHRISTMAS',70:'PEHLI BALL',118:'DOOSRI BALL',123:'TEESRI BALL',126:'CHAUTHI BALL'}[s])
        duration1={60:2.55,70:4.42,118:2.3,123:1.96,126:2.06}[s]
        progress=min(1,max(0,u/duration1))
        q=min(1,progress*1.75);h=max(0,(progress-1/1.75)/(1-1/1.75))
        if s==60:q=h=0
        miss=s==126
        actor('dad',56,'point','smile',s in (60,70),False,.9)
        actor('chintu',244,'point','shock' if miss and h else 'smile',False,True,1.)
        place(319,445,1,68*ease(h*2) if miss else 0)
        wicket(0,0,.92);end()
        a=149-170*ease((progress-.30)/.25)+146*ease((progress-.6)/.32)
        bat(176,343,1,151 if s==60 else a if not miss else 160)
        x=121+78*q+(168 if miss else -245)*h
        y=350+64*q-20*sin(pi*q)-(0 if miss else 252*h-101*h*h)
        if h and not miss:line(x,y,x+29,y+16,paper,5)
        tennis(x,y,10,580*u if s!=60 else 0)
        if h and miss:pop('BOWLED!',180,184,h*.6,32,'ff623e')
        elif h:pop('2 RUN' if s==118 else '4 RUN!',180,184,h*.6,33,mint)
        elif s in (60,70):sign('25 DEC 2025')
    elif s==130:
        actor('dad',120,'point','smile',k=1.24)
        q=ease(u/.85)
        place(252-32*q,440-103*q,1,-17*q)
        rect(-4,-58,8,103,3,'f9b864',ink,2);end()
        title('OVER KHATM?')
    elif s==142:
        actor('girl',175,'wave','smile',True,False,1.28,450+42*(1-ease(u*2.5)))
        title('DIDI KI ENTRY!' if n<148 else 'NO BALL!','ff7156' if n==148 else gold)
        if n==148:burst(t)
    elif s in (151,159):
        actor('dad',78,'ask' if s==151 else 'down','shock',s==151,False,1.17)
        actor('girl',270,'point','smile',s==159,True,1.03)
        title('PAIR BAAHAR?' if s==151 else 'PAIR NAHI!')
        if s==151:
            for x in [63,92]:circle(x,445,18,None,red,2)
        else:pop('!',176,217,u,42,'ff6842')
    elif s in (164,170):
        title('DONO BALL KE BEECH' if s==164 else 'TIME OUT!')
        for x,year,num in [(103,2025,1),(257,2026,2)]:
            place(x,279,1,-5 if num==1 else 5)
            rect(-67,-82,134,165,9,paper,ink,2)
            rect(-67,-82,134,39,6,'bc302c',ink,1.6)
            txt('DEC',0,-62,21,paper)
            txt('25',0,-4,47,ink);txt(str(year),0,43,24,'327063')
            end();tag('BALL '+str(num),x,399)
        if s==170:pop('1 SAAL!',180,155,u,33,mint)
    elif s==177:
        title('PHIR SE CALL!')
        cell(144,266,1.82,8*sin(t*25),True)
        gift(249,445,.96)
    else:
        title('OVER BAAKI HAI!')
        actor('dad',74,'hero','laugh',True,False,1.05)
        actor('chintu',182,'point','smile',k=.91)
        actor('girl',290,'wave','laugh',False,True,.94)
        bat(242,354,.86,163)
        burst(t);sign('AB KHELENGE!')
    sub(labels[n],s,n)
    L.p.end()
    return im

def grid():
    sheet=QImage(6*150,5*267,L.FMT);sheet.fill(0)
    p=QPainter(sheet);p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)
    for idx,j in enumerate(scenes):
        a=T[j];b=T[scenes[idx+1]] if idx+1<len(scenes) else duration
        p.drawImage(QRectF(idx%6*150,idx//6*267,150,267),frame(.3*a+.7*b))
    p.end();sheet.save(str(folder/'grid.jpg'),'JPEG',91)
if __name__=='__main__':
    subs()
    if 'grid' in sys.argv:grid()
    if 'render' in sys.argv:C.render(frame,duration,folder)
