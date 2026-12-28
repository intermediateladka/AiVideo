"""Das Dhakkan. Vertical animated short for the Chintu series."""
from dhakkan_art import *
from bisect import bisect_right
import sys,json
info=json.loads((folder/'timing.json').read_text(encoding='utf8'))
T,amps,cues=[info[k] for k in ('points','amp','cues')]
starts=[v[0] for v in cues]
def frame(t,cover=False):
    i=min(32,max(0,bisect_right(T,t)-1))
    u=t-T[i];p=u/(T[i+1]-T[i])
    def span(a,b):return L.clamp((t-T[a])/(T[b+1]-T[a]))
    lip=amps[min(round(30*t),len(amps)-1)]*(.3+.7*sin(24*t)**2)
    mode=('burst' if i in (3,8,14,18,20,24,26,32) or cover else
          'building' if i in (4,5,30,31) or (i==6 and p<.57) else
          'side' if i in (15,16,17,19) else 'street' if i>=27 else 'match')
    im=background(mode).copy();begin(im)
    def who(name,x,move='still',look='smile',speaks=False,k=1.12,y=450,flip=None,lean=0):
        player(name,x,y,k,t,move,look,lip if speaks else 0,x>180 if flip is None else flip,lean)
    def title(z):header(z,70,1+.03*sin(min(u*6,pi)))
    def impact(s,x=180,y=178,c=gold,w=289):
        pop(s,x,y,u,34,c,w)
    if i in [0,1]:
        q=span(0,1)
        title('दसों ढक्कन किसके लिए?' if i==0 else 'दसों ढक्कन मीना पर!')
        # Capitals slide from both sides to the auction desk.
        rect(138,342,84,26,4,'a35442',ink,1.5)
        rect(131,339,98,8,3,'ffc067',ink,1.5)
        who('meena',180,'wave' if i==1 else 'still','smile',k=.86,y=340-18*sin(pi*p) if i==1 else 340)
        who('chintu',65,'point' if i or p>.42 else 'think',k=1.11,y=423)
        who('golu',292,'open','shock',k=1.05,y=423)
        poly([(35,357),(325,357),(395,472),(-35,472)],'d98a48',ink,2)
        for a in range(4):line(30-16*a,370+29*a,330+16*a,370+29*a,'b66233',1.3)
        rect(-4,450,368,29,5,'a04b2e',ink,2)
        for j in range(10):
            v=ease((q-.5-j*.021)/.15) if not cover else 1
            x=46+22*(j%5)+52*v
            y=385+(j//5)*33-27*sin(v*pi)
            cap(x,y,.65 if not v else .83,blue,28*j+v*175)
        for j in range(2):cap(280+j*24,404,.69,teal,21*j)
        if i==1 or cover:
            impact('10',68,169,gold,82);impact('2',289,169,mint,62)
            if p>.4:spark(185,371,u-.9)
        else:
            impact('10 vs 2',180,156,gold,213)
        if cover:
            rect(27,498,306,58,11,navy,ink,2)
            hi('चिंटू की सबसे बड़ी बोली',180,527,27,paper,285)
    elif i==2:
        title('हर बार बीच में छुट्टी?')
        who('golu',260,'point','angry',True,1.36)
        who('chintu',85,'think',k=1.08)
        who('meena',176-270*ease((p-.2)/.75),'run',k=.62,y=337,flip=True)
        pop('?!',251,146,u,42)
    elif i==3:
        title('चिंटू की चाल')
        who('chintu',162,'think' if p<.45 else 'point','smile',True,1.52,y=455)
        cap(277,252+5*sin(u*5),1.25,blue,105*u)
        if p>.47:spark(276,250,u-.8)
    elif i in (4,5):
        q=span(4,5)
        title('हर शाम पाँच बजे')
        balcony(117,202,125,t,'mom',lip if i==5 else 0)
        floorclock(54,218,t)
        who('meena',243,'still' if i==4 else 'wave',k=.81,y=460)
        if i==5:
            rect(36,251,174,44,13,paper,ink,2);hi('मीना!',123,274,26,ink)
            bicycle(388-295*ease(p*1.5),433,.52,t)
    elif i==6:
        if p<.57:
            title('तीन मंज़िल ऊपर!')
            if p<.30:
                for j in range(3):
                    cap(35+j*25,330-15*sin(u*5+j),.77,'f49826',j*40+u*120)
                who('mom',261,'think','sad',k=1.1)
                who('meena',91,'carry',k=.88)
                packet(110,409,.54,8)
            else:
                z=L.clamp((p-.30)/.26)
                rect(89,110,184,342,5,'a75547',ink,2)
                box(100,114,161,331,'874754')
                for level in range(3):
                    for step in range(10):
                        xx=105+14*(step if level!=1 else 9-step)
                        yy=437-(level*10+step)*8
                        box(xx,yy,15,11,'ee9d54',ink,1)
                        line(xx,yy,xx+15,yy,paper,3)
                xx=110+126*(1-abs((z*3)%2-1))
                yy=437-z*235
                for j in range(4):
                    place(0,0,1,0,.6-j*.13)
                    line(xx-20+j*12,yy+11,xx-20+j*12,yy+35+j*5,paper,3);end()
                who('meena',xx,'run',k=.61,y=yy,flip=int(z*3)==1)
                packet(xx+19,yy-42,.45,15)
                for j in range(3):
                    if z*3>j+.4:
                        circle(54,381-j*89,18,navy,paper,2)
                        txt(str(j+1),54,381-j*89,20,gold)
        else:
            title('सीधा फ़्रिज में!')
            rect(177,152,139,297,12,'d4f0f1',ink,3)
            rect(190,175,112,250,9,'67b4d4',navy,2)
            for y in [252,330,392]:box(190,y,112,6,paper,navy,1)
            for x in [210,244,275]:circle(x,310,14,cherry,ink,1.4);line(x,298,x+6,291,teal,3)
            who('meena',94,'point',k=1.13)
            z=ease((p-.585)/.24)
            packet(153+93*z,325-102*z-31*sin(z*pi),.94,-15*(1-z))
            if p>.81:spark(245,224,(p-.81)*4)
    elif i==7:
        title('आज मम्मी भी मैदान में')
        who('mom',240,'wave','smile',k=1.31)
        who('meena',100,'cheer','laugh',k=.98,y=451-11*abs(sin(6*t)))
        ball(165,400,13,90*t)
    elif i==8:
        title('आखिरी गेंद')
        panel('जीत के लिए','2 रन',180,170)
        ball(179,326+30*sin(t*4),62,u*238)
        for d in [-1,1]:wicket(57 if d==-1 else 303,437,1.25)
    elif i in (9,10):
        title('स्ट्राइक पर चिंटू' if i==9 else 'दूसरे छोर पर मीना')
        k1,k2=(1.20,.74) if i==9 else (.78,1.22)
        who('chintu',91,'point','smile',k=k1)
        bat(91+66*k1,450-106*k1,k1,9+6*sin(5*t))
        who('meena',271,'point','smile',k=k2)
        bat(271-66*k2,450-106*k2,k2,-11)
        wicket(31,451,.8);wicket(330,451,.8)
        pop('7' if i==9 else '10',91 if i==9 else 271,162,u,28,mint)
    elif i in (11,12,13):
        title(['गोलू की गेंद','पूरा ज़ोर लगा दिया!','बस दो कदम?!'][i-11])
        z=ease((p-.18)/.82) if i==11 else 1
        who('golu',59,'wave' if z<.25 else 'point','angry',k=.85)
        who('chintu',266,'point','shock' if i==13 else 'smile',k=1.06)
        wicket(323,449,.88)
        swing=p if i==12 else int(i==13)
        bat(194,342,.98,153-145*ease((swing-.16)/.34)-69*ease((swing-.50)/.35))
        if i==11:
            x=105+69*z;y=320+90*z-61*sin(z*pi)
        elif i==12:
            h=ease((p-.5)*2)
            x=174+12*p-30*h;y=409-9*sin(pi*p)-32*sin(h*pi)+23*h
            if .49<p<.95:spark(187,405,(p-.49)*1.85)
        else:
            x=156-10*ease(p*2);y=432-10*abs(sin(9*p))*(1-p)
            if p>.25:
                sweats(224,280,t)
                pop('?',140,262,u,57,gold)
        ball(x,y,12,350*t)
    elif i==14:
        title('मीना चिल्लाई')
        who('meena',170,'wave','angry',True,1.38)
        impact('BHAAG!',180,154,paper)
    elif i in (15,16,17,19):
        k=span(15,15) if i==15 else 1
        z=0 if i<17 else .61*ease(p*1.72) if i==17 else .61+.39*ease(p*1.35)
        j=ease(p*.88) if i==19 else 0
        title('पहला रन' if i<17 else 'मीना की रफ़्तार!')
        for x in (24,336):wicket(x,452,.69)
        panel('अभी चाहिए','1 रन' if i>15 or p>.91 else '2 रन',y=170)
        mx=305-258*k+262*z
        cx=52+258*k-226*j
        who('meena',mx,'run' if i!=16 else 'still',k=.73,y=412,flip=i==15)
        who('chintu',cx,'open' if i in (16,17) else 'run','shock' if i!=15 else 'smile',k=.86,y=459,flip=i!=15)
        bat(cx+(-22 if i!=15 else 19),405,.61,42 if i!=15 else -50)
        if i==17:sweats(268,326,t)
        if i==19:
            for n in range(5):line(cx+28,382+n*11,cx+59+n*4,382+n*11,paper,2)
    elif i==18:
        title('दूसरा भी?!')
        who('chintu',178,'open','shock',True,1.51)
        sweats(110,205,t);sweats(231,205,t)
        pop('?!',261,150,u,49,paper)
    elif i==20:
        title('पहले बल्ला या गेंद?')
        rect(12,185,336,264,18,navy,ink,2)
        rect(22,201,316,229,11,'df9f65',ink,1.6)
        box(148,202,11,226,paper)
        wicket(62,386,1.55)
        a=ease((p-.05)/.48);b=ease((p-.44)/.25);d=ease((p-.69)/.30)
        bat(342-115*a,356,1.25,81)
        ball(328-254*b,297,14,t*600)
        if d>0:
            box(31,259,61,13,'df9f65')
            for e in [-1,1]:
                place(61+e*49*d,261-97*sin(2*d)+71*d,1,660*e*d)
                rect(-12,-3,24,6,2,paper);end()
            circle(121,378,31,None,teal,4)
        if a>.96:tag('SAFE!',253,243,19)
        else:tag('REPLAY',250,243)
    elif i==21:
        title('दीदी का इशारा')
        who('didi',180,'wide' if p>.39 else 'still','smile',k=1.37)
        if p>.4:
            for x in [65,295]:spark(x,302,(p-.4)*1.5)
    elif i in [22,23]:
        title('वाइड कैसे?')
        who('golu',92,'open','angry',True,1.19)
        who('didi',266,'wide' if i==22 else 'still',k=1.07)
        if i==23:
            bat(183,298,.86,-13);ball(199,359,11,400*t);spark(199,359,u)
        else:impact('WIDE?',180,159,cherry)
    elif i==24:
        title('दीदी हँस पड़ीं')
        who('didi',180,'open','laugh',k=1.51)
        for k in (-1,1):pop('HA!',180+91*k,214+8*sin(t*6),u,24,paper)
    elif i in [25,26]:
        title('गले लग जाओ!' if i==25 else 'दोनों रन पूरे!')
        z=ease((span(25,26)-.14)/.44)
        who('didi',245-37*z,'wide' if z<.69 else 'hug','laugh',True,1.23)
        who('meena',51+95*z,'run' if z<.72 else 'hug','laugh',k=1.04,flip=False)
        if z>.84:
            limbs([(185,325),(190,348),(155,357)])
            circle(155,357,6,skin,ink,1)
        if i==26:burst(t);impact('WIN!',178,153,paper)
    elif i==27:
        title('तभी गली में…')
        bicycle(343-176*ease(p*1.72),391,1.43,min(p,.58)*3)
        if p>.5:
            impact('TRING!',172,166,gold)
            for k in [0,1,2]:
                place(220,250,1,44*k-46);line(0,-23,0,-46,paper,4);end()
    elif i in [28,29]:
        title('आज किसकी बारी?')
        who('meena',61,'still','smile',k=.76,y=454-(27*sin(pi*p)**2 if i==28 else 0))
        who('mom',169,'point' if i==29 else 'carry','smile',i==29,1.27,flip=i==28)
        who('chintu',290,'open' if i==29 else 'still','shock' if i==29 else 'smile',k=.92)
        if i==29:
            packet(230,285-10*sin(u*6),.95,6)
            sweats(249,320,t)
        else:rect(23,450,76,12,3,'905533')
    elif i in [30,31]:
        title('तीन मंज़िल?!')
        for j in range(3):
            v=ease((span(30,31)-j*.14)/.14)
            if v:
                circle(56,346-95*j,20*v,navy,paper,2)
                txt(str(j+1),56,346-95*j,23*v,gold)
        who('chintu',270,'carry','tired',i==31,1.02,y=454,lean=8)
        packet(231,390,1,-8);sweats(304,299,t)
    elif i==32:
        title('चिंटू की शर्त')
        who('chintu',180,'open','shock',True,1.43)
        sweats(111,199,t);sweats(248,201,t)
        if p>.5:pop('?!',277,167,u,45,paper)
    if not cover:
        a,b,label=cues[max(0,bisect_right(starts,t)-1)]
        caption(label.replace('“','').replace('”',''))
        rect(41,547,270,3,1.5,'9b624f',None)
        rect(41,547,270*t/T[-1],3,1.5,paper,None)
        ball(41+270*t/T[-1],548,5,280*t)
    L.p.end()
    return im

def grid():
    sheet=QImage(6*165,6*294,L.FMT);sheet.fill(L.c(navy))
    p=QPainter(sheet);p.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)
    for j in range(33):
        p.drawImage(QRectF(j%6*165,j//6*294,165,294),frame(.32*T[j]+.68*T[j+1]))
    p.end();sheet.save(str(folder/'grid.jpg'),'JPEG',93)
    frame(T[1]+1.5,True).save(str(out/'Chintu-Dus-Dhakkan-Cover.jpg'),'JPEG',96)
if __name__=='__main__':
    if 'grid' in sys.argv:grid()
    if 'render' in sys.argv:
        assert not info['missing']
        C.render(frame,T[-1],folder)
