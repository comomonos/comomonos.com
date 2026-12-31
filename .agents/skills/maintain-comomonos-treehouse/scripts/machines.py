"""The cabinets. Each one is built from the world of its game."""
from kit import *
import json

# Read the catalogue when drawing the cabinets. No gallery or second room to load at play time.
CASES={'comomonos':'cream','grimfish':'teal','grimgate-dx':'violet','gritmoon':'sand',
       'catmouflage':'gold','gbacity':'water','gutshift':'pink','chop-chop-mf':'red',
       'ashgate-gb':'leaf','ashgate-gbc':'brick','gravebell':'steel'}
def details(name):
    data=json.loads((GAME.parents[1]/name/'metadata.json').read_text())
    return {k:data[k] for k in ('title','device','warning') if k in data}

def miniature(s,x,y,name):
    """Tiny scenes for the machines in the attic, subway and vaults."""
    def rect(a,b,w,h,c): s.rect(x+a,y+b,w,h,c)
    if name=='catmouflage':
        rect(0,0,24,16,'f8c818')
        s.art('kk......kk\nkkk....kkk\nkkkkkkkkkk\nkkkkkkkkkk\nkyykkkkyyk\nkyykkkkyyk\nkkkkkkkkkk\n.kkkkkkkk.',x+7,y+4,dict(k='101018',y='fff490'))
        for i in range(3): rect(2,3+i*4,2,1,'ffffff')
    elif name=='gbacity':
        rect(0,0,24,16,'1064e8')
        s.ball(x+17,y+5,3,3,'gold')
        for i,h in enumerate((7,13,9,6,8)):
            rect(i*5,16-h,4,h,'0c1424')
            for j in range(17-h,16,3): rect(i*5+1,j,2,1,'fff490' if (i+j)%3 else '28b0f8')
    elif name=='gutshift':
        rect(0,0,24,16,'701058')
        s.ball(x+12,y+5,4,4,'gold')
        for j in range(9):
            rect(9-j,7+j,6+2*j,1,'0c1424')
            for way in (-1,1): rect(12+way*(3+j),7+j,1,1,'60f0d0')
        rect(9,10,7,5,'b01818'); rect(10,10,5,2,'28b0f8')
        for a in (9,14): rect(a,13,2,1,'fff490')
    elif name=='chop-chop-mf':
        rect(0,0,24,16,'2c0008')
        for i in range(15):
            rect(i,14-i,4,1,'ec4028'); rect(i+2,14-i,2,1,'fff490')
            rect(i+6,15-i,2,1,'ffffff')
    else:
        # A corridor in perspective, with a supply crate or the bell at its end.
        ramp=RAMPS[CASES[name]]
        for j in range(6):
            shade='%02x%02x%02x'%tuple(ramp[4-j//2])
            rect(j*2,j,24-j*4,16-2*j,shade)
            for a in (j*2,23-j*2): rect(a,j,1,16-2*j,'101018')
        if name=='gravebell':
            s.ball(x+12,y+7,4,5,'gold'); rect(7,10,11,2,'fff490'); rect(11,12,3,2,'d88000')
        else:
            rect(5,9,5,6,'101018')
            for j in (10,12): rect(5,j,5,1,'fff490' if name=='ashgate-gbc' else 'a8f04c')
            rect(14,11,3,5,'101018'); rect(15,10,1,3,'ffffff')

def screen(s,x,y,name):
    """24 x 16 pixels of the game"""
    r=s.rect
    if name not in ('comomonos','grimfish','grimgate-dx','gritmoon'): miniature(s,x,y,name)
    if name=='comomonos':
        s.draw((x,y,x+24,y+16),lambda X,Y:(X>=x)&(X<x+24)&(Y>=y)&(Y<y+16),lambda X,Y:.42-(Y-y)*.01,'steel'); r(x,y+11,24,5,'682c08'); r(x,y+11,24,1,'c8701c'); r(x+3,y+2,7,6,'001460'); r(x+4,y+3,5,4,'28b0f8'); r(x+7,y+3,2,2,'ffffff'); r(x+17,y+2,3,3,'fff490'); r(x+18,y+7,4,5,'c8701c'); r(x+12,y+5,3,2,'2458d8'); r(x+12,y+7,3,2,'f8b890'); r(x+12,y+9,3,4,'2458d8'); r(x+10,y+9,2,3,'f8c818')
    if name=='grimfish':
        s.draw((x,y,x+24,y+16),lambda X,Y:(X>=x)&(X<x+24)&(Y>=y)&(Y<y+16),lambda X,Y:.5+(Y-y)*.03,'gold'); r(x+17,y+5,5,5,'ffffff'); r(x+18,y+4,3,7,'ffffff'); s.draw((x,y+10,x+24,y+16),lambda X,Y:(X>=x)&(X<x+24)&(Y>=y+10)&(Y<y+16),lambda X,Y:.72-(Y-y-10)*.09,'water')
        r(x+4,y+3,7,8,'d83020'); r(x+5,y+2,5,1,'d83020'); r(x+5,y+3,2,2,'ff9464'); r(x+5,y+6,2,2,'ffffff'); r(x+8,y+6,2,2,'ffffff'); r(x+6,y+7,1,1,'000000'); r(x+9,y+7,1,1,'000000'); [r(x+3+i*3,y+10,2,4-i%2,'b01818') for i in range(3)]
    if name=='grimgate-dx':
        s.draw((x,y,x+24,y+16),lambda X,Y:(X>=x)&(X<x+24)&(Y>=y)&(Y<y+16),lambda X,Y:.62-np.hypot(X-x-11.5,(Y-y-7.5)*1.3)*.045,'violet'); s.draw((x+2,y+2,x+22,y+14),lambda X,Y:np.abs(Y-y-7.5)<5.2*np.cos(np.clip((X-x-11.5)/10.5,-1,1)*np.pi/2),1.,'cream',0,'0c0420'); s.ball(x+11.5,y+7.5,4,4,'violet',1.1,None); r(x+11,y+4,2,8,'000000'); r(x+13,y+5,1,1,'ffffff')
    if name=='gritmoon':
        s.draw((x,y,x+24,y+16),lambda X,Y:(X>=x)&(X<x+24)&(Y>=y)&(Y<y+16),lambda X,Y:.62+(Y-y)*.02,'sand'); r(x,y+10,24,6,'c08830'); [r(x+i*7%23,y+11+i%5,3,1,'88541c') for i in range(7)]; s.ball(x+18,y+4,3,3,'moon',1.1,None); r(x+3,y+7,8,5,'1064e8'); r(x+5,y+5,5,2,'28b0f8'); r(x+10,y+6,5,1,'e0fff0'); r(x+3,y+11,8,1,'001460'); r(x+17,y+9,3,2,'502c10')
def cabinet(s,x,y,name):
    """x is the middle and y the floor. Returns the box around it and the box of the screen"""
    body=CASES[name]; a=x-17; r=s.rect; t=RAMPS[body]; col=lambda i:'%02x%02x%02x'%tuple(t[i])
    top=y-40
    if name=='catmouflage':
        for q in (-1,1):
            for i in range(10): r(x+q*12-i//2,y-50+i,i+1,1,'101018')
            r(x+q*12-1,y-45,3,5,'f060b0')
        top=y-50
    if name=='gbacity':
        for i,h in enumerate((5,11,7,15,9)):
            s.box(a+2+6*i,y-40-h,5,h,body,.45)
            for j in range(2,h,4): r(a+3+6*i,y-40-h+j,3,2,'fff490')
        top=y-55
    if name in ('gutshift','chop-chop-mf'):
        s.bar(a-2,y-44,38,4,'steel')
        for i in range(5): r(a+1+7*i,y-43,4,2,'60f0d0' if name=='gutshift' else 'fff490')
        top=y-45
    if name.startswith('ashgate'):
        for i in range(4): s.box(a+1+i*9,y-46,5,6,body,.62)
        top=y-46
    if name=='gravebell':
        s.ball(x,y-45,7,8,'gold'); s.bar(x-10,y-43,21,3,'gold')
        top=y-53
    if name=='grimfish':
        for q in (-1,1):
            s.draw((x-31,y-34,x+32,y-12),lambda X,Y:((X-x)*q>=16)&((X-x)*q<28-np.abs(Y-y+24)*.9-2*((Y-y)%4==0))&(np.abs(Y-y+24)<11),lambda X,Y:.75-.25*((Y-y)%4<2),'gold',.3,'080408')
        for i in range(5): s.ball(a+4+i*6.5,y-41,3,5+(2-abs(i-2))*2,'gold')
        top=y-50
    if name=='grimgate-dx':
        for q in (a-3,a+31):
            s.box(q,y-46,6,46,'violet',.45); [r(q+1,y-46+i,4,1,col(1)) for i in range(6,46,7)]; s.ball(q+3,y-49,3,2,'gold')
        for i in range(4): s.box(a+3+i*8,y-46,5,7,'violet',.6)
        top=y-52
    if name=='gritmoon':
        for q in (-1,1): s.bar(x+q*15-2,y-9,4,9,'steel',True); s.box(x+q*18-5,y-2,10,2,'steel',.6)
        s.ball(x,y-38,17,11,body); s.bar(x-1,y-56,2,8,'steel',True); s.ball(x,y-57,2,2,'red',1.2); top=y-59
    if name=='comomonos':
        s.box(a+2,y-43,30,4,'cream',.6); s.ball(x+9,y-46,4,3,'gold'); r(x+6,y-47,2,1,'883c00'); top=y-50   # a banana on the top
    low=y-(6 if name=='gritmoon' else 0)
    s.draw((a,y-40,a+34,low),lambda X,Y:(X>=a)&(X<a+34)&(Y>=y-40)&(Y<low),lambda X,Y:.78-.013*(X-a)-.004*(Y-y+40),body,.9,'080408'); r(a,y-40,1,low-y+40,col(5)); r(a+32,y-39,2,low-y+39,col(1))
    r(a+3,y-38,28,20,'000000'); r(a+3,y-18,28,1,col(4)); screen(s,x-12,y-36,name)
    s.draw((a+2,y-16,a+32,y-10),lambda X,Y:(X>=a+2)&(X<a+32)&(Y>=y-16)&(Y<y-10),lambda X,Y:.4-.03*(Y-y+16),body,.5); r(a+6,y-15,1,3,'ffffff'); r(a+5,y-16,3,2,'ec4028'); s.rect(a+17,y-14,3,2,'f8c818'); s.rect(a+22,y-14,3,2,'60f0d0'); s.rect(a+27,y-14,2,2,'ec4028')
    if name!='gritmoon': s.box(a+5,y-8,24,7,body,.3,col(1)); r(a+14,y-6,7,4,'000000'); r(a+16,y-5,1,2,'f8c818'); r(a+18,y-5,1,2,'f8c818')
    # The page writes the name over the box.
    return [a-(4 if name=='grimgate-dx' else 0),top-1,a+35+(3 if name=='grimgate-dx' else 0),y+1],[x-12,y-36,24,16]
