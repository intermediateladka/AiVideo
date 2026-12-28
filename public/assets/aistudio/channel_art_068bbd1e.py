"""Channel graphics rendered from the original Chintu series vector cast."""
from dhakkan_art import L,player,box,poly,grad,circle,path,line,place,end,star,ball,rect,ROOT
from math import sin,cos,pi
from random import Random
out=ROOT/'output'/'Story'/'Channel'
out.mkdir(exist_ok=True)
navy='16234b'; cream='fffbe7'; ruby='d62d43'; gold='ffce35'
def start(w,h,s=1):
 im=L.QImage(round(w*s),round(h*s),L.FMT);L.paint(im,s);return im
def save(im,name):
 L.p.end()
 assert im.save(str(out/(name+'.png')))
def rays(x,y,n,r,col,alpha):
 for i in range(n):
  place(x,y,1,i*360/n,alpha)
  poly([(0,0),(-r*1.46/n,-r),(r*1.46/n,-r)],col);end()
def glyph(s,size):
 f=L.QFont('Noto Serif Devanagari');f.setPixelSize(size)
 f.setVariableAxis(L.QFont.Tag('wght'),900)
 q=L.QPainterPath();q.addText(L.QPointF(0,0),f,s)
 return q.translated(-q.boundingRect().center())
def letter(s,x,y,w,h,fg):
 q=glyph(s,220)
 place(x,y)
 L.p.scale(w/q.boundingRect().width(),h/q.boundingRect().height())
 for dy,fill,stroke,pen in [(14,navy,navy,35),(0,cream,navy,34),(0,cream,cream,26),(0,fg,fg,1.8)]:
  place(0,dy);L.brush(fill,stroke,pen);L.p.drawPath(q);end()
 end()
def fleck(x,y,r,col):
 place(x,y,r)
 path([(0,-1.4),(.13,-.23,1,0),(.12,.24,0,1.4),(-.14,.22,-1,0),(-.13,-.23,0,-1.4)],col);end()
def mascot(who,x,y,s,rot,flip=False):
 place(x,y,s,rot)
 player(who,0,153,1,.5,'wave','smile',.94 if who=='chintu' else .65,flip)
 end()
def avatar():
 im=start(1000,1000)
 box(0,0,1000,1000,grad(0,1000,'ffed69','ffbd1d','ff7522'))
 rays(500,510,16,980,'fff3a4',.38)
 circle(500,500,476,None,navy,49);circle(500,500,444,None,cream,15)
 mascot('chintu',464,444,9.05,-8)
 for x,y,r in [(810,236,46),(143,400,29),(751,784,24)]:fleck(x,y,r,cream)
 save(im,'Chintu-Avatar')
def house(x,y,w,fill,shadow,side):
 place(x,y,w/300)
 box(0,0,300,960,fill,navy,6)
 box(0,0,300,29,shadow)
 for i in range(5):
  if i==0:box(48,-70,124,70,fill,navy,6);box(39,-78,142,16,cream,navy,5)
  y=i*198
  rect(-13,y-9,326,21,4,cream,navy,6)
  for j in range(2):
   ax=39+j*147
   rect(ax,y+49,77,117,7,shadow,None)
   rect(ax-5,y+39,77,117,7,'287897',cream,9)
   for dy in [57,78]:line(ax+9,y+dy+19,ax+26,y+dy,'7ed8da',6)
   line(ax+34,y+39,ax+34,y+156,cream,6)
   line(ax-4,y+87,ax+72,y+87,cream,6)
   rect(ax-14,y+149,98,16,6,cream,navy,4)
  if i%2==side:
   for m in range(10):line(15+m*30,y+131,15+m*30,y+193,navy,5)
   line(8,y+127,292,y+127,navy,9)
 end()
def flags(x,y,w,dy,n):
 place(x,y)
 for i in range(n):
  step=w/n
  a,b=i*step,(i+1)*step
  h,v=(dy*t/w+95*sin(pi*t/w) for t in (a,b))
  line(a,h,b,v,navy,5)
  poly([(a+6,h+1),(a+step*.44,(h+v)/2+step*.86),(b-6,v+1)],[ruby,cream,'17c5ac','4062c5'][i%4],navy,3)
 end()
def banner(preview=False):
 im=start(2560,428,.5) if preview else start(2560,1440)
 if preview:L.p.translate(0,-506)
 box(0,0,2560,1440,grad(0,1350,'ff883d','ffd632','ffed8e','ffab26'))
 rays(1280,735,24,1980,'fff6b0',.36)
 for x,y,s in [(530,405,1),(1980,282,1.33),(1310,147,.76),(1570,1070,1.22),(825,987,.6)]:
  place(x,y,s,0,.68)
  for a,b,r in [(-110,0,55),(-48,-32,77),(43,-12,62),(120,10,44)]:circle(a,b,r,cream)
  rect(-166,-2,333,57,27,cream,None);end()
 for x,y,w,c,d in [(306,792,272,'51c3bb','2a969a'),(1960,820,287,'fa8864','da564d'),(133,595,280,'ff9465','d45454'),(2150,618,316,'59c8c7','2487a7'),(-142,387,360,'438bbe','267098'),(2390,423,316,'f47259','cc4b51')]:
  house(x,y,w,c,d,1)
 flags(-25,447,660,128,10);flags(1945,558,660,-170,10)
 flags(0,125,1260,-155,13);flags(1260,-30,1300,160,14)
 for x,y,r in [(472,703,22),(2033,699,27),(836,600,22),(1715,565,20),(903,849,18),(1654,870,21),(1053,419,39),(1552,275,29),(1270,1003,42)]:
  fleck(x,y,r,cream)
 for x,y,r,a in [(533,805,28,-14),(2038,572,30,22),(1702,810,26,-10),(881,549,19,10),(850,721,14,18),(1985,998,37,20)]:star(x,y,r,ruby,a)
 ball(459,626,42,-32)
 for i in range(3):line(333+i*19,698+i*9,397+i*10,646+i*11,cream,7)
 mascot('chintu',686,702,3.98,-8,True)
 mascot('meena',1865,702,3.8,7)
 place(1280,673,1,-3)
 letter('चिंटू',-245,-1,304,196,ruby)
 letter('की गली',173,0,463,178,navy)
 end()
 place(1280,847,1,-2)
 for d in [-1,1]:
  place();L.p.scale(d,1)
  poly([(232,-19),(333,-19),(311,14),(333,51),(232,51)],'273e75',navy,5)
  poly([(235,24),(268,24),(235,51)],navy);end()
 rect(-274,-40,548,80,19,navy,cream,4)
 q=glyph('मस्ती भरी हिंदी कहानियाँ',46)
 L.brush(cream);L.p.drawPath(q)
 end()
 for i,(x,y) in enumerate([(1020,1225),(1510,1300),(1281,1135),(147,164),(2290,207)]):star(x,y,22+i*4,cream,12*i)
 save(im,'Chintu-Desktop-Preview' if preview else 'Chintu-Banner')
if __name__=='__main__':
 avatar();banner();banner(True)
