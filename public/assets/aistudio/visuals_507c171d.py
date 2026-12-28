"""Reusable 9:16 compositions. Only drawing primitives come from the previous film."""
import os, sys
from math import sin, cos
from audio import ROOT
old = os.getcwd()
sys.path.insert(0, str(ROOT/'Sunderkand_01'))
try:
    import lib as L
finally:
    os.chdir(old)
    sys.path.pop(0)

# Qt may defer reading the font until after the working directory changes.
if L.QFontDatabase.addApplicationFont(str(L.D/'NotoSerifDevanagari.ttf')) < 0:
    raise RuntimeError('Cannot load NotoSerifDevanagari.ttf')

SCENES = {'Ramayan': ('river','devotion','court','forest','prayer'),
          '60s': ('record','sunset')}
def draw_text(text,x,y,size,color,width=604):
    if text:
        L.label(text,x,y,size,color,width,True)

def ramayan(t,scene,pulse):
    L.box(0,0,720,1280,L.grad(0,1280,'731f20','440f21','190f23'))
    L.place()
    L.p.setClipRect(L.QRectF(0,0,720,825))
    L.place(360,424,1.046+.013*sin(t*.79))
    L.p.translate(-360,-400)
    if scene in ('river','forest'):
        L.landscape(scene=='river',.65)
    else:
        L.cosmos(1 if scene=='prayer' else 0)
    L.dais(670)
    swing = .56+.28*sin(1.86*t)
    if scene in ('river','court'):
        L.standing(210,690,1.31,'ram',swing,5)
        L.standing(506,692,1.26,'sita',.57+.25*cos(t*1.4),6,.13,-1)
    elif scene in ('devotion','prayer'):
        L.standing(207,692,1.33,'ram',swing,6)
        L.kneel(477,707,1.16,.58+.29*sin(1.72*t),.73,.57)
    else:
        L.standing(355,670,1.39,'ram',swing,5)
        L.lotus_throne(355,683,1.68)
    L.lamps(.85)
    L.dust(39)
    L.petals(18)
    L.garland(793)
    L.end()
    L.end()
    L.glow(360,900,368,'ffaf36',.13+.05*pulse)
    for x in (16,704):
        L.line(x,24,x,1256,L.gold,1.6)
        L.line(x+(4 if x==16 else -4),24,x+(4 if x==16 else -4),1256,L.gold,.6)
    for y in (22,817,1255):
        L.line(16,y,704,y,L.gold,2)
        for x in (19,701): L.rosette(x,y,16)
    for sign in (-1,1):
        L.line(360+sign*34,901,360+sign*202,901,'c08d53',1.4)
        L.circle(360+sign*211,901,3,L.gold)
    L.rosette(360,901,19+1.8*pulse,t*6)
    for x in (88,632): L.diya(x,1175,.68,False,x)

def record(t,pulse,paper):
    L.box(0,0,720,1280,L.grad(0,1280,'123f42','10252d'))
    for i,co in enumerate(('d75632','e98543','efb959','ebd698')):
        L.line(-100,153+i*31,820,602+i*31,co,31)
    L.place(335,522,1+.006*pulse)
    L.circle(5,14,274,'11191c')
    L.circle(0,0,274,'080f19',paper,2.5)
    for j in range(111,270,4):
        L.circle(0,0,j,None,'30404a' if j%16!=3 else '506066',.85)
    for a in (0,180):
        L.place(0,0,1,a+6*sin(t),.12)
        L.poly([(0,0),(-176,-189),(-99,-243)],paper)
        L.end()
    L.place(0,0,1,200*t)
    L.circle(0,0,104,'b9412b','e29b51',3)
    L.circle(0,0,91,None,paper,1.2)
    for j in range(24):
        L.p.rotate(15)
        L.line(0,44,0,58+j%3*7,paper,2)
    L.circle(0,-78,5,paper)
    L.circle(0,0,27,'e9ae55',paper,2)
    L.circle(0,0,9,'12262e',L.ink,2)
    L.end()
    L.end()
    L.circle(602,266,48,'17222b',paper,3)
    L.circle(602,266,34,'db9c50',L.ink,3)
    L.place(602,266,1,1.6*sin(t*.52))
    for col,width in [('111b22',20),('cea16c',14),('ffefca',4)]:
        L.stroke([(0,0),(-23,247),(-103,314)],col,width)
    L.place(-100,314,1,49)
    L.box(-17,-12,34,66,'181b23',paper,2)
    L.box(-16,30,32,19,'d7542d')
    L.end()
    L.end()

def sunset(t,pulse,paper):
    L.box(0,0,720,1280,L.grad(0,1280,'37162c','ac4244','ffad56','582537','281629'))
    L.glow(388,454,303,'ffca73',.38+.13*pulse)
    L.circle(388,454,147,paper)
    for j in range(3):
        y = 539 + 34*j
        ridge = [(i,y-47*sin(i*.011+j*2+t*.04)-20*cos(i*.027+j)) for i in range(0,741,10)]
        L.poly(ridge+[(740,690),(0,690)],['cd5542','943446','502337'][j])
    L.box(0,629,720,651,L.grad(629,1160,'c35946','502137','281629'))
    for i in range(36):
        x = 388+sin(7*i+2*t)*(36+i*2)
        w = 11+22*(1+cos(5*i+t))
        L.line(x-w,636+i*5,x+w,636+i*5,'ffbd70',2.5)
    for j in range(5):
        L.place((117+29*t+53*j)%910-94,260+36*sin(j*.83+t*.4),.65+.09*j)
        dy = 12+8*sin(3*t+j)
        L.stroke([(-25,-dy),(-6,-dy,0,0),(6,-dy,25,-dy)],'37162c',4)
        L.end()
    L.place(212+83*sin(.16*t),720+4*sin(2*t),1,2*cos(1.35*t))
    L.line(0,-151,0,1,'281629',5)
    L.path([(-6,-144),(-76,-80,-91,-16),(-6,-16)],paper)
    L.poly([(7,-117),(61,-16),(7,-16)],'e48c45')
    L.poly([(-118,-8),(102,-8),(73,16),(-83,16)],'281629')
    L.end()

def retro(t,scene,pulse,energy,index):
    paper = 'ffe5ae'
    (record if scene=='record' else sunset)(t,pulse,paper)
    for inset in (22,28):
        L.box(inset,inset,720-2*inset,1280-2*inset,None,'d4ac70',1)
    draw_text('सुनहरे नग़मे',360,124,45,paper)
    for i in range(57):
        k=index+(i-28)*2
        h=2+min(1,max(0,energy[k] if 0<=k<len(energy) else 0))**1.6*32
        L.line(108+i*9,884-h,108+i*9,884+h,'f8b655' if i<29 else 'efd49e',3.8)

def frame(t,mode,shot,energy):
    i = min(len(energy)-1, round(t*30))
    pulse = float(energy[i])
    L.t=t
    img = L.blank(720,1280)
    L.paint(img,L.S)
    try:
        if mode=='Ramayan':
            ramayan(t,shot['scene'],pulse)
        else:
            retro(t,shot['scene'],pulse,energy,i)
        lines = shot['title'].split('|')
        for n,line in enumerate(lines):
            draw_text(line,360,1017+(n-(len(lines)-1)/2)*69,62,'ffdb90')
        draw_text(shot.get('caption',''),360,1136,34,'fff3dc',514)
    finally:
        L.p.end()
    return img
