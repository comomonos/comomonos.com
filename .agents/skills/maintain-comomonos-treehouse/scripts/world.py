"""The world and its level: python3 world.py <folder> writes far.png, near.png, world.png, front.png and level.json.
A brush that draws a floor or the ground also records where the courier can stand."""
import json, sys
from kit import *
from machines import cabinet
W,H=1920,1120; SEA=612
S=Layer(W,H); F=Layer(W,H); WALL=np.zeros((H,W),bool); FLOOR=np.zeros((H,W),bool)
LEVEL=dict(ladders=[],vines=[],lines=[],springs=[],bananas=[],games={},torches=[],birds=[],balls=[])
xs=np.arange(W)
def step(x0,x1,y): FLOOR[int(y)%H,np.arange(int(x0),int(x1))%W]=True
# ---- brushes
def branch(x0,x1,y,moss='leaf',v=.6):
    """a mossy bough to stand on"""
    n=lambda X:noise(X//5,y,3); end=lambda X,Y:(X-x0>=np.abs(Y-y-5)*.6)&(x1-1-X>=np.abs(Y-y-5)*.6)
    S.draw((x0,y,x1,y+11),lambda X,Y:(Y>=y+1)&(Y<y+9+(n(X)>.6))&end(X,Y),lambda X,Y:v-.075*(Y-y)+.16*((noise(X//9,Y//3,y)>.7)&(Y>y+3))-.2*(noise(X//7,Y//2,y+9)>.82),'bark',.7,'080408')
    S.draw((x0,y,x1,y+8),lambda X,Y:(Y>=y)&(Y<y+2+np.floor(noise(X//3,y,1)*4))&(X>=x0+1)&(X<x1-1),lambda X,Y:.92-.17*(Y-y)-.12*(noise(X,Y,2)>.7),moss,.5)
    for x in range(x0+4,x1-6,7):
        h=int(3+noise(x,y,5)*9)
        if noise(x,y,6)>.42: S.draw((x,y+9,x+6,y+9+h),lambda X,Y:(X>=x)&(X<x+6)&(Y>=y+9)&(Y<y+9+h-np.abs(X-x-2.5)),lambda X,Y:.55-.035*(Y-y-9)-.1*(X-x>3),moss,.6)
    step(x0+1,x1-1,y)
def mass(cx,cy,rx,ry,seed,v=.42):
    """leaves in steps of two pixels, light from above, with the pattern of an old tile"""
    def m(X,Y):
        x=X//4*4; e=np.sqrt(np.clip(1-((x-cx)/rx)**2,0,1)); up=cy-ry*e+np.floor(noise(X//8,1,seed)*4)*2; low=cy+ry*.8*e+np.floor(noise(X//6,2,seed)*7)*2-np.abs(X%6-2.5)*1.4; return (Y>=up)&(Y<low)&(np.abs(X-cx)<rx)
    def light(X,Y): r=(Y-cy+ry)/(2*ry); return v+.2-.42*r-.10*((X-cx)/rx)+.17*((noise((X+Y//6*5)//7,Y//6,seed)>.52)&((X+Y//6*5)%7<4)&(Y%6<2))-.08*(noise(X//10,Y//8,seed+3)>.65)
    S.draw((cx-rx,cy-ry-2,cx+rx,cy+ry+16),m,light,'leaf',.9,'00100c')
def ladder(x,top,bottom,rope=False):
    c,h=('f4ecc4','9088a0') if rope else ('f0a03c','c8701c')
    for y in range(top+4,bottom-1,6): S.rect(x-5,y-1,10,4,'080408'); S.rect(x-4,y,8,2,'c8701c' if rope else 'ffd890')
    for q in (-6,4): S.rect(x+q-1,top-(0 if rope else 3),4,bottom-top+(0 if rope else 3),'080408'); S.rect(x+q,top-(0 if rope else 2),1,bottom-top+(0 if rope else 2),c); S.rect(x+q+1,top-(0 if rope else 2),1,bottom-top+(0 if rope else 2),h)
    LEVEL['ladders'].append(dict(x=x,top=top,bottom=bottom))
def cap(x,ground,vy,ramp='pink',r=13,h=15):
    """a springy cap"""
    LEVEL['springs'].append(dict(x=x,y=ground-h,half=r+1,vy=vy,kind='cap',sprite='cap-'+ramp,ground=ground))   # the game draws it
def vine(x,y,length): LEVEL['vines'].append(dict(x=x,y=y,length=length))
def line(x,y,x1,y1,floor=None,soft=False):
    """a line to slide down. x and y are the edge of the floor where it starts"""
    if floor: S.bar(x1-1,y1-4,3,floor-y1+4,'bark',True); S.ball(x1,y1-4,3,3,'gold')
    way=1 if x1>x else -1; k=(y1-(y-17))/abs(x1-x); a,b=x-way*14,y-17-k*14; LEVEL['lines'].append(dict(x0=a,y0=round(b,2),x1=x1,y1=y1,soft=soft))
    S.bar(a-way*4-1,b-3,3,int(y-b+4),'bark',True); S.ball(a-way*3,b-3,3,3,'gold')
def bananas(*q): LEVEL['bananas']+=[[int(x),int(y)] for x,y in q]
def arc(x0,y0,x1,y1,high,n):
    for t in np.linspace(0,1,n): bananas((x0+(x1-x0)*t,y0+(y1-y0)*t-high*4*t*(1-t)))
def bricks(X,Y,seed,bw=16,bh=8):
    r=Y//bh; o=(r%2)*bw//2; b=(X+o)//bw; q=.12*noise(b,r,seed)-.06; e=(Y%bh==bh-1)|((X+o)%bw==bw-1); l=(Y%bh==0)|((X+o)%bw==0); return q-.26*e+.13*(l&~e)
def torch(x,y): S.rect(x-1,y,3,8,'682c08'); S.box(x-3,y-3,7,4,'gold',.5); LEVEL['torches'].append([x,y-4])
def lamp(x,y):
    glow(x,y+4,30,.42); S.rect(x,y-12,1,12,'984810'); S.box(x-3,y,7,8,'gold',.75); S.rect(x-1,y+2,3,4,'ffffff')
def glow(x,y,r,k): S.shade((x-r,y-r,x+r+1,y+r+1),lambda X,Y:(X-x)**2+(Y-y)**2<r*r,lambda X,Y:np.clip(k*(1-np.hypot(X-x,Y-y)/r)*1.6,0,1))
# ---- the land: one line for its top and one for its underside. Below it is the sky again, and the top of the tree
G=np.interp(xs,[0,22,56,200,400,424,440,458,520,640,760,860,1040,1130,1300,1389,1390,1499,1500,1545,1546,1550,1554,1646,1650,1654,1733,1734,1850,1851,1884,1885,1919],
 [626,648,694,704,694,648,616,604,600,600,595,590,590,595,600,600,5000,5000,600,600,596,592,588,588,592,596,600,470,470,534,534,600,625])
U=np.interp(xs,[0,60,200,330,440,560,700,800,930,1100,1250,1340,1389,1390,1499,1500,1560,1650,1734,1800,1862,1919],[772,778,790,776,790,806,796,812,800,818,800,762,716,0,0,712,750,786,798,776,790,772])
U=np.where(U>0,U//2*2+np.floor(noise(xs//22,5)*18*(1-np.abs(xs%22-10.5)/11.5))//2*2+np.floor(noise(xs//9,8)*10*(1-np.abs(xs%9-4)/5))//2*2,0)
def ground():
    kinds=[(1885,2340,'sand'),(420,1390,'brick'),(1500,1734,'violet'),(1734,1885,'sand')]
    for x0,x1,ramp in kinds:
        g=lambda X:G[X%W]
        S.draw((x0,460,x1,870),lambda X,Y:(X>=x0)&(X<x1)&(Y>=g(X))&(Y<U[X%W]),lambda X,Y:np.clip(.60-(Y-(np.interp(X,[1734,1800,1920],[470,480,612]) if x0==1734 else g(X)))/330.,.17,1)+bricks(X,Y,7)-.16*np.clip(1-(U[X%W]-Y)/26,0,1),ramp,.95)
        S.draw((x0,690,x1,870),lambda X,Y:(X>=x0)&(X<x1)&(Y>=U[X%W]-2)&(Y<U[X%W]),lambda X,Y:.42+.2*(noise(X//5,3)>.6),ramp,.6)   # a rim of light from below
        moss={'brick':'leaf','violet':'violet','sand':'sand'}[ramp]
        S.draw((x0,460,x1,720),lambda X,Y:(X>=x0)&(X<x1)&(Y>=g(X))&(Y<g(X)+3+np.floor(noise(X//3,4)*5)),lambda X,Y:1.-.12*(Y-g(X)),moss,.5)
    for x in range(W): WALL[int(np.ceil(G[x])):int(U[x]),x]=True
def carve(x0,y0,x1,y1,ramp='brick',ragged=True):
    """a room under the ground, with its back wall"""
    m=lambda X,Y:(X>=x0)&(X<x1)&(Y>=y0-(np.floor(noise(X//6,y0)*4)*2 if ragged else 0))&(Y<y1)
    S.draw((x0,y0-8,x1,y1),m,lambda X,Y:.17+bricks(X,Y,3)*.5-.12*(1-(Y-y0)/(y1-y0))+.05,ramp,.7,'050205'); WALL[y0:y1,np.arange(x0,x1)%W]=False
    S.rect(x0,y1,x1-x0,1,'%02x%02x%02x'%tuple(RAMPS[ramp][5])); S.rect(x0,y1+1,x1-x0,1,'%02x%02x%02x'%tuple(RAMPS[ramp][3]))
def shaft(x0,x1,y0,ramp):
    """a hole down through the land to the sky below it"""
    S.draw((x0,y0,x1,870),lambda X,Y:(X>=x0)&(X<x1)&(Y>=y0)&(Y<U[X%W]-4),lambda X,Y:.20+bricks(X,Y,3)*.5-.1*(np.minimum(X-x0,x1-1-X)<2),ramp,.7,'050205')
    for x in range(x0,x1): WALL[y0:int(U[x%W]),x%W]=False
    for y in range(y0,870):    # nothing of the wall stays below the hole
        for x in range(x0,x1):
            if y>=U[x%W]-4: S.a[y,x%W]=False
def hatch(x0,x1,y):
    """boards over a hole: a floor that lets you through"""
    S.bar(x0-3,y,x1-x0+6,5,'bark',k=1.1); [S.rect(x,y+1,1,3,'3c1c08') for x in range(x0+3,x1,6)]; step(x0-3,x1+3,y)
def cloud(a,b,w):
    S.draw((a-w//2-6,b-4,a+w//2+7,b+14),lambda X,Y:np.min([np.hypot((X-a-o),(Y-b-6)*1.5)-(w*.2+5*(1-abs(o)/w)) for o in (-w*.32,0,w*.32)],0)<0,lambda X,Y:1.02-(Y-b)*.05,'moon',1.,'141040'); step(a-w//2+2,a+w//2-1,b)
def solid(x0,y0,x1,y1,ramp='violet',teeth=False):
    S.draw((x0,y0,x1,y1),lambda X,Y:(X>=x0)&(X<x1)&(Y>=y0)&(Y<y1),lambda X,Y:.58-.2*(X-x0)/(x1-x0)+bricks(X,Y,5),ramp,.8,'080408'); S.rect(x0,y0,x1-x0,2,'%02x%02x%02x'%tuple(RAMPS[ramp][5])); WALL[y0:y1,np.arange(x0,x1)%W]=True
    if teeth: [S.box(x,y0-7,7,7,ramp,.62) for x in range(x0,x1-6,(x1-x0-7)//2)]

def sea():
    X0,X1=1885,2340+22; g=lambda X:G[X%W]
    S.draw((X0,SEA,X1,H),lambda X,Y:(Y>=SEA)&(Y<np.minimum(g(X),720)),lambda X,Y:.56-(Y-SEA)/190.+.07*((noise(X//12,Y//5)>.75)&(Y%5==0)),'water',1.)
    F.draw((X0,SEA+3,X1,H),lambda X,Y:(Y>=SEA+4)&(Y<g(X))&(X%2==0)&((Y+X//2)%2==0),lambda X,Y:.55-(Y-SEA)/170.,'water',.6)
    LEVEL['waters']=[[0,442,SEA,716],[1896,1920,SEA,716]]
    # The lake has a hole. Its water falls out of the sky, back into the lake.
    x0,x1=38,64; shaft(x0,x1,int(G[x0])-4,'sand'); LEVEL['fall']=[x0,x1,int(G[x0])+1,SEA]
    S.draw((x0,660,x1,H),lambda X,Y:(X>=x0)&(X<x1)&(Y>=g(x0)-6)&(Y<720),lambda X,Y:.24-(Y-SEA)/600.,'water',1.)
    for x,h in ((76,30),(90,18),(188,24),(300,36),(318,22),(392,26)):   # weeds
        for y in range(h): S.rect(x+np.sin(y*.5)*2,G[x]-y,2,1,('0c8c28','40c838')[y//3%2]); 
    S.box(232,G[232]-13,24,13,'gold',.4); S.box(232,G[232]-18,24,6,'gold',.6); S.rect(242,G[232]-13,4,4,'fff490')   # a chest
    for x,c in ((130,'pink'),(146,'red'),(270,'pink'),(350,'red')): [S.bar(x+q*4,G[x]-6-a*3,3,7+a*3,c,True) for q,a in ((0,1),(1,3),(2,0),(-1,2))]
    bananas((150,672),(180,676),(210,676),(244,664))
def ship():
    deck=578
    for x,top in ((124,392),(205,300)):
        S.bar(x-2,top,5,deck-top,'bark',True)
    def sail(cx,y,w,h):
        S.bar(cx-w//2-3,y,w+6,4,'bark'); step(cx-w//2-3,cx+w//2+3,y)
        b=lambda Y:np.sin((Y-y-4)/(h-1)*np.pi)*4
        S.draw((cx-w//2-6,y+4,cx+w//2+7,y+4+h),lambda X,Y:(np.abs(X-cx)<=w/2-3+b(Y))&(Y>=y+4)&(Y<y+4+h-np.floor(3*np.cos((X-cx)/w*np.pi))),lambda X,Y:.86-.46*(X-cx+w/2)/w-.12*((Y-y)/h),'red',.9,'080408')
        S.draw((cx-w//2-6,y+4,cx+w//2+7,y+4+h),lambda X,Y:(np.abs(X-cx)<=w/2-3+b(Y))&(Y>=y+4)&(Y<y+4+h-np.floor(3*np.cos((X-cx)/w*np.pi)))&((Y-y-4)//9%2==1),lambda X,Y:.98-.42*(X-cx+w/2)/w,'cream',.9)
    sail(124,500,64,44); sail(124,440,50,42); sail(205,505,84,46); sail(205,440,70,46); sail(205,375,54,46)
    S.box(188,316,35,12,'bark',.55); S.rect(188,316,35,2,'f0a03c'); step(187,224,318); S.rect(205,280,1,20,'d0c098'); [S.rect(206,281+j,14-abs(j-4)//2,1,'ec4028' if j%4<2 else 'b01818') for j in range(9)]; S.rect(209,284,4,3,'fff490')
    ladder(206,318,578)
    S.draw((70,deck-34,300,652),lambda X,Y:(Y>=deck)&(Y<646)&(X>78+(Y-deck)*.42+6*np.sin((Y-deck)*.045))&(X<270-np.clip(Y-deck,0,99)**1.5*.07)|((Y>=deck-34)&(Y<deck+2)&(X>=80)&(X<104)),lambda X,Y:.66-(Y-deck+30)/150.-.24*((Y-deck)%9==8)-.12*(noise((X+(Y-deck)//9*7)//22,(Y-deck)//9)>.6)-.16*(((X+(Y-deck)//9*7)%22)==0),'bark',.8,'080408')
    S.bar(74,deck,200,4,'bark',k=1.15); step(76,272,deck); S.bar(76,deck-35,31,4,'bark',k=1.15); step(76,107,deck-35); S.box(86,deck-22,10,10,'gold',.8); S.rect(90,deck-22,2,10,'682c08')
    for x in (130,160,190,220): S.ball(x,deck+20,5,5,'steel',.5); S.rect(x-2,deck+18,5,5,'000000')
    S.bar(270,deck-8,26,4,'bark'); 
    x=250; S.box(x-10,deck-7,20,7,'bark',.45); S.ball(x-7,deck-3,4,4,'bark',.8); S.ball(x+7,deck-3,4,4,'bark',.8)   # the cannon points at the tree
    S.draw((x-14,deck-30,x+16,deck-2),lambda X,Y:(np.abs((X-x)*.86-(deck-10-Y)*.51)<7)&((X-x)*.51+(deck-10-Y)*.86>-8)&((X-x)*.51+(deck-10-Y)*.86<17),lambda X,Y:.72-((X-x)*.86-(deck-10-Y)*.51+7)*.045,'steel',.7,'080408'); S.ball(x+9,deck-25,7,4,'steel',.25)
    LEVEL['springs'].append(dict(x=x+6,y=deck-22,half=13,vx=6.1,vy=8.8,more=1,kind='cannon')); arc(290,500,560,400,60,5); bananas((205,300),(124,484),(108,424),(140,424))
def pier():
    y=588
    for x in range(292,450,31): S.bar(x,y+6,6,int(G[x+2]-y-4),'bark',True,.8)
    S.bar(284,y,170,6,'bark',k=1.1); step(284,454,y); [S.rect(x,y+1,1,4,'3c1c08') for x in range(284,454,12)]
    game(365,y,'grimfish'); S.bar(420,y-18,3,18,'bark',True); S.box(416,y-24,11,8,'gold',.8); glow(421,y-20,22,.4); arc(300,574,335,574,14,3)
def game(x,y,name): box,screen=cabinet(S,x,y,name); LEVEL['games'][name]=dict(x=x,y=y,box=box,screen=screen)
def tree():
    c=950
    for a in ((676,262,150,58,1),(1220,268,170,56,2),(820,176,130,62,3),(1090,174,140,60,4),(955,112,170,66,5),(620,300,86,38,6),(1380,300,92,36,7),(955,232,210,60,8)): mass(*a)
    half=lambda Y:58+np.clip((Y-520)/75,0,1)**2*96+np.clip((230-Y)/110,0,1)*-22+3*np.sin(Y*.05)
    S.draw((c-170,120,c+171,604),lambda X,Y:(np.abs(X-c)<half(Y))&(Y>=120)&(Y<G[X%W]+1),lambda X,Y:.62-.42*np.abs((X-c)/half(Y)+.28)+.16*(np.sin((X-c)/half(Y)*11+np.sin(Y*.04)*1.3)>.72)-.2*(np.sin((X-c)/half(Y)*11+np.sin(Y*.04)*1.3+.7)>.86)-.10*(noise(X//3,Y//9,9)>.86),'trunk',.95,'080408')
    house()
    for a in ((655,770,545),(1150,1272,548),(590,745,440),(1185,1345,440),(640,792,385),(1130,1262,388),(545,880,330),(1040,1470,335),(800,1110,275),(700,862,222),(1050,1212,222),(860,1062,170)): branch(*a)
    S.box(918,112,76,14,'bark',.5); [S.rect(x,113,1,12,'3c1c08') for x in range(924,994,7)]; S.rect(918,112,76,2,'f0a03c'); step(917,995,113); S.bar(985,90,3,22,'bark',True); S.draw((974,82,1000,92),lambda X,Y:np.abs((Y-87)+(X-987)*.25)<3.2,lambda X,Y:.8-(Y-82)*.05,'gold',.5,'080408')   # the lookout and its telescope
    for a in ((820,490,592),(772,385,490),(700,330,385),(1150,388,490),(1222,335,388),(862,275,330),(1080,275,335),(830,222,275),(1078,222,275),(950,170,275),(952,113,170)): ladder(*a)
    vine(568,340,116); vine(628,340,100); vine(1376,345,122); vine(1450,345,122); vine(1290,345,66)
    line(546,330,287,546,588); line(1211,222,1670,424,456)
    cap(700,598,8.3); cap(1330,600,8.7); cap(494,601,10.2,'teal',15,17)
    arc(700,560,700,452,0,4); arc(494,560,494,380,0,5); arc(1330,560,1330,460,0,3); bananas((610,426),(650,426),(1240,426),(1280,426),(680,371),(720,371),(1190,374),(760,316),(800,316),(1120,321),(1170,321),(860,261),(900,261),(1010,261),(740,208),(780,208),(1110,208),(1160,208),(890,156),(1030,156),(935,99),(955,99),(975,99)); arc(1500,300,1640,395,-10,4)
    LEVEL['birds']+=[[1300,335],[600,330],[1180,222],[720,222],[1020,170]]
def house():
    x0,x1,fl=790,1136,490; ridge,eave=372,424; roof=lambda X:np.interp(X,[772,955,1150],[eave,ridge,eave])
    S.draw((x0,ridge,x1,fl),lambda X,Y:(X>=x0)&(X<x1)&(Y>=roof(X)+4)&(Y<fl),lambda X,Y:.30-.17*((X-x0)%14==0)+.07*((X-x0)%14==1)+.05*(noise((X-x0)//14,1)-.5)-.10*(noise((X-x0)//5,Y//11,4)>.88)-.09*np.clip((440-Y)/60,0,1),'bark',.9,'080408')
    for q in (x0,x1-7): S.bar(q,418,7,fl-418,'bark',True)
    S.bar(x0+4,428,x1-x0-8,5,'bark')
    S.ball(912,455,17,17,'bark',.9); S.draw((896,440,929,471),lambda X,Y:(X-912)**2+(Y-455)**2<=14.4**2,lambda X,Y:.86-(Y-441)*.022,'dusk',1.); S.ball(906,451,4,4,'moon',1.1,None); S.rect(911,441,2,29,'682c08'); S.rect(898,454,29,2,'682c08')
    for y in (440,461):    # two pictures: the moon, and a fish
        S.box(1114,y,15,13,'dusk',.35,'f0a03c')
    S.ball(1121,446,4,4,'moon',1.1,None); S.art('e..eee..\nee.eeeee\neeeeekee\nee.eeeee\ne..eee..',1118,465,dict(e='f89800',k='080408'))
    lamp(888,440); lamp(976,440); lamp(1052,440)
    S.box(1085,372,13,48,'brick',.55); S.box(1082,369,19,5,'brick',.7); LEVEL['smoke']=[1091,366]
    # the roof: tiles in rows, and a floor along it
    X,Y,r,c=S.window(764,ridge-8,1158,eave+8); t=roof(X); m=(Y>=t-1)&(Y<t+9)&(X>=768)&(X<1154); row=((Y-t+1)//5).astype(int); v=.66-.05*(Y-t)-.3*(((X+row*5)%10)==0)+.16*(((X+row*5)%10)==1)-.12*(((Y-t+1)%5)>4)
    S.draw((764,ridge-8,1158,eave+10),lambda X,Y:(Y>=roof(X)-1)&(Y<roof(X)+10)&(X>=768)&(X<1154),lambda X,Y:.72-.045*(Y-roof(X))-.3*(((X+((Y-roof(X)+1)//5)*5)%10)<1)-.22*((Y-roof(X)+1)%5>=4),'red',.6,'080408')
    for x in range(770,1152): FLOOR[int(round(roof(x)))-1,x]=True
    S.bar(752,fl,412,8,'bark',k=1.12); [S.rect(x,fl+1,1,6,'3c1c08') for x in range(766,1160,23)]; step(752,1164,fl)
    for x,q in ((800,1),(1110,-1)): S.draw((min(x,x+q*88)-3,fl+8,max(x,x+q*88)+4,fl+66),lambda X,Y:np.abs((X-x)*q*.62-(Y-fl-8))<4,lambda X,Y:.5-((X-x)*q*.62-(Y-fl-8))*.03,'bark',.6,'080408')
    S.draw((838,fl-3,1050,fl),lambda X,Y:(X>=876)&(X<1046)&(Y>=fl-2)&(Y<fl),lambda X,Y:.75-.3*((X//4)%2),'red',0)
    # the hammock is a spring, and the radio plays
    [S.bar(q,434,4,fl-434,'bark',True) for q in (806,872)]   # posts of the hammock
    LEVEL['springs'].append(dict(x=840,y=458,half=25,vy=6.4,kind='hammock'))
    S.box(921,fl-14,24,14,'steel',.42); S.rect(923,fl-12,20,2,'60f0d0'); [S.ball(x,fl-5,3,3,'steel',.5) for x in (928,938)]; S.rect(923,fl-18,14,1,'d4ecff'); S.rect(936,fl-17,1,3,'d4ecff')
    game(1088,fl,'comomonos')
def under():
    carve(545,646,1236,690); shaft(917,945,690,'brick'); hatch(917,945,690); carve(560,598,584,650,ragged=False); carve(1188,590,1212,650,ragged=False); ladder(572,600,690); ladder(1200,597,690)
    for x in (560,583,1188,1211): S.bar(x-2,592 if x<900 else 588,4,10,'steel',True)
    # Room 2: a door with light behind it, and its cabinets at the wall
    x,y=700,690; S.draw((640,646,860,690),lambda X,Y:(Y>=644)&(Y<690),lambda X,Y:.34-np.abs(X-x-40)/480.-.1*((X//16+Y//16)%2),'teal',.9); S.box(x-15,y-36,30,36,'teal',.6); LEVEL['games']['room2']=dict(x=x,y=y,box=[x-16,y-37,x+16,y],screen=[x-10,y-30,20,28]); S.draw((x-11,y-32,x+11,y),lambda X,Y:(X>=x-11)&(X<x+11)&(Y>=y-32)&(Y<y),lambda X,Y:.3+.55*(Y-y+32)/32.,'teal',1.); S.rect(x+6,y-16,2,3,'fff490')
    for i,c in enumerate(('pink','cream','leaf','violet','gold','red')): a=738+i*18; S.box(a,y-24,13,24,c,.5); S.rect(a+2,y-21,9,8,'000000'); S.rect(a+3,y-20,7,6,('d4ecff','fff490','a8f04c')[i%3]); S.rect(a+5+i%3,y-18,2,2,'000000'); S.rect(a+3,y-11,2,1,'ffffff'); S.rect(a+8,y-11,2,1,'f8c818')
    S.bar(606,580,3,20,'bark',True); S.box(599,566,17,16,'steel',.08,'00b09c'); LEVEL['posts']=[dict(name='room2',box=[598,565,617,598])]; S.rect(606,569,3,5,'60f0d0'); [S.rect(603+i,574+i,9-2*i,1,'60f0d0') for i in range(5)]   # down here
    ladder(931,690,1120+113,True)    # through the hole and the sky to the top of the tree
    for x,h in ((890,26),(930,34),(985,30),(1030,22),(1070,28)):    # roots
        for j in range(h): S.rect(x+np.sin(j*.3+x)*3-1,644+j,3-j//14,1,('48200c','643010')[j//4%2])
    for x,c in ((905,'teal'),(915,'pink'),(1100,'teal'),(1112,'violet'),(1130,'pink')): S.bar(x-1,683,3,7,'cream',True); S.ball(x,683,5,4,c,1.2,cut=lambda X,Y:Y<685); glow(x,680,14,.35)
    bananas(*[(x,678) for x in range(880,1180,24)])
def ruin():
    S.draw((1540,470,1662,600),lambda X,Y:(X>=1540)&(X<1662)&(Y>=486+np.floor(noise(X//9,5)*6)*4)&(Y<G[X%W]),lambda X,Y:.2+bricks(X,Y,11)*.7-.06*(Y<520),'violet',.8,'080408')
    for x in (1560,1636): S.draw((x-8,524,x+9,560),lambda X,Y:(np.abs(X-x)<7)&(Y>=532-np.sqrt(np.clip(49-(X-x)**2,0,49)))&(Y<556),lambda X,Y:.2+.3*(Y-524)/36.,'dusk',1.,'080408')
    solid(1508,482,1540,556,teeth=True); solid(1660,456,1700,556,teeth=True)
    for a,b in ((1508,1540),(1660,1700)): S.draw((a,556,b,600),lambda X,Y:(X>=a)&(X<b)&(Y>=556)&(Y<600)&((np.abs(X-(a+b)/2)>(b-a)/2-5)|(Y<566-np.sqrt(np.clip(1-((X-(a+b)/2)/((b-a)/2-4))**2,0,1))*8+4)),lambda X,Y:.42+bricks(X,Y,5),'violet',.8)
    S.bar(1540,506,120,8,'violet',k=.95); step(1540,1660,506); ladder(1648,506,591); torch(1552,534); torch(1625,534)
    game(1590,588,'grimgate-dx'); bananas((1570,492),(1595,492),(1620,492),(1524,466),(1680,440)); arc(1400,560,1490,560,34,4)
    for x,y,w in ((1416,640,24),(1468,610,26)):    # islands of rock with grass
        S.draw((x-w//2,y,x+w//2+1,y+22),lambda X,Y:(np.abs(X-x)<=w/2*np.sqrt(np.clip(1-((Y-y)/(15+5*noise(X//4,y)))**2,0,1)))&(Y>=y),lambda X,Y:.72-(Y-y)*.028+bricks(X,Y,y,9,5)*.9,'violet',.8,'080408'); step(x-w//2,x+w//2+1,y)
        S.draw((x-w//2,y,x+w//2+1,y+8),lambda X,Y:(np.abs(X-x)<=w/2)&(Y>=y)&(Y<y+3+np.floor(noise(X//2,y)*4)),lambda X,Y:.95-.13*(Y-y),'leaf',.5)
    bananas((1442,690),(1442,760),(1442,830),(1442,900),(1442,970),(1442,1040),(1442,1110))    # The pit has no floor: down there is the sky.
def desert():
    ladder(1724,470,600); carve(1764,556,1886,600,'sand'); WALL[556:600,np.arange(1764,1886)]=False
    for x,h,c in ((1776,16,'teal'),(1786,24,'pink'),(1798,13,'teal'),(1844,12,'violet')): S.draw((x-6,600-h,x+7,600),lambda X,Y:np.abs(X-x)<=np.minimum(5,(Y-600+h)*.8),lambda X,Y:.9-.09*(X-x+5),c,.6,'080408'); glow(x,600-h//2,20,.35)
    bananas((1810,586),(1826,586),(1866,586)); arc(1704,560,1704,480,0,4)
    for x,y in ((1752,470),(1868,534)): S.bar(x-2,y-20,5,20,'leaf',True); S.bar(x-8,y-15,4,8,'leaf',True); S.bar(x-6,y-9,6,3,'leaf'); S.bar(x+4,y-18,4,7,'leaf',True); S.bar(x+2,y-13,5,3,'leaf')
    cap(1836,470,11.7,'red',14,16)
    # the moon, near enough to climb
    x,y,r=1800,190,76; S.draw((x-r-14,y-r-14,x+r+15,y+r+15),lambda X,Y:(np.hypot(X-x,Y-y)-r)/13.<BAYER[Y%4,X%4],.5,'dusk',.8)
    S.ball(x,y,r,r,'moon',1.06,None,dither=1.2)
    for a,b,q in ((-34,-20,13),(24,10,17),(-12,34,11),(42,-26,7),(-50,16,7),(4,-10,6),(12,52,8)): S.draw((x+a-q,y+b-q,x+a+q+1,y+b+q+1),lambda X,Y:np.hypot(X-x-a,(Y-y-b)*1.25)<q,lambda X,Y:.42+.25*(Y-y-b)/q+.10*(X-x-a)/q,'moon',1.)
    for q in range(-64,65): FLOOR[int(round(y-np.sqrt(r*r-q*q))),x+q]=True
    game(x,y-r+1,'gritmoon'); ladder(1760,125,470,True); LEVEL['light']=[x,150,140]
    q=y-np.sqrt(r*r-62*62); line(1861,round(q),2122,296,soft=True)
    for q in ((1545,318,66),(1622,258,60),(1692,196,46)): cloud(*q)
    # from the moon up into the cave: more clouds, a cap, and a rope that comes out of the hole
    for q in ((1722,1086,52),(1766,1034,44),(1812,981,48),(1856,928,58)): cloud(*q)
    shaft(1850,1874,600,'sand'); hatch(1850,1874,600); ladder(1862,600,928,True); cap(1838,125,8.6,'violet',12,14)
    bananas((1722,1070),(1766,1018),(1812,965),(1840,912),(1880,912),(1838,60),(1838,20),(1838,1100))
    bananas((1545,302),(1622,242),(1692,180),(1770,96),(1836,104)); arc(1900,150,2060,250,-6,5)
def sky_ways():
    """what hangs under the land, over the top of the tree"""
    for x,l in ((1000,104),(1072,120),(1150,96),(840,110),(760,92)): vine(x,int(U[x])-2,l)
    for q in ((1236,936,60),(660,950,64),(560,1010,46),(1330,1010,52),(330,900,70),(250,980,48),(1560,900,56),(1610,1010,62)): cloud(*q)
    arc(1000,930,1236,915,16,6); arc(840,930,660,930,14,5); bananas((330,884),(250,964),(560,994),(1330,994),(1560,884),(1610,994))
    for i in range(46):    # roots, and crystals in the sand and the violet stone
        x=int(noise(i,31)*W); u=int(U[x]); 
        if not u or 30<x<74 or 905<x<957 or 1840<x<1884: continue
        if 420<x<1390:
            for j in range(int(10+noise(i,32)*26)): S.rect(x+np.sin(j*.35+i)*2.4,u-3+j,2 if j<8 else 1,1,('48200c','643010','0c8c28')[(j//4+i)%3])
        else:
            h=int(8+noise(i,33)*12); c=('teal','pink','violet')[i%3]; S.draw((x-5,u-4,x+6,u+h),lambda X,Y:np.abs(X-x)<=np.minimum(4,(u+h-Y)*.6),lambda X,Y:.85-.09*(X-x+4),c,.6,'080408')
FADE=dict(far=(520,592),near=(602,700))    # Below these rows a layer ends in a pattern, and the stars shine through.
def backdrop():
    """two dark layers behind the world. Each one is a loop of its own in both directions. Its height and the height of the
    world give its speed, so it is back in its place after one round."""
    H=800; f=Layer(960,H); X=np.arange(960)
    f.draw((0,250,960,H-1),lambda X,Y:Y>=250,lambda X,Y:np.clip((Y-250)/390.,0,1)**1.25*.86,'dusk',1.15)
    hill=lambda X,a,b,s:a+b*(np.sin(X*2*np.pi/960*2+s)+.6*np.sin(X*2*np.pi/960*5+s*2)+.3*np.sin(X*2*np.pi/960*11+s*3))
    f.draw((0,400,960,H-1),lambda X,Y:Y>=np.floor(hill(X//4*4,520,26,1.)/2)*2,lambda X,Y:.70-(Y-480)/330.,'night',1.1)
    n=Layer(1280,H)
    def trees(X): c=X//32; return 548-np.floor(noise(c,1)*5)*12-np.sqrt(np.clip(1-((X%32-16)/17.)**2,0,1))*18+np.floor(noise(X//4,2)*3)*2
    n.draw((0,430,1280,H-1),lambda X,Y:Y>=trees(X),lambda X,Y:.50-(Y-trees(X))/170.+.10*((noise((X+Y//6*5)//7,Y//6,5)>.6)&((X+Y//6*5)%7<3)&(Y%6<1)),'night',1.)
    for i in range(16): x=int(noise(i,7)*1270); y=int(545+noise(i,8)*40); n.rect(x,y,2,2,'d88000'); n.rect(x+3,y,2,2,'883c00')   # little windows
    for name,q in (('far',f),('near',n)):
        X,Y=np.meshgrid(np.arange(q.w),np.arange(H)); a,b=FADE[name]; q.a&=(Y-a)/(b-a)<BAYER[Y%4,X%4]
    # The top of the glow is not black but open, so the stars and the clouds of light reach into it.
    X,Y=np.meshgrid(np.arange(960),np.arange(H)); f.a&=~((Y<400)&(f.rgb.sum(2)==0))
    # clouds of light in the empty part of the sky
    tile=696; X,Y=np.meshgrid(np.arange(960),np.arange(H)); t=2*np.pi*X/960; u=2*np.pi*Y/tile
    light=np.sin(t*2+np.sin(u*2)*1.4)+np.sin(t*3-u*2+1.)+.7*np.sin(t*5+u*3+2.)+.5*np.sin(t*9-u*4); k=np.clip((light-.7)/2.6,0,1)*np.clip(1-(np.abs(((Y-150+tile/2)%tile)-tile/2))/190.,0,1)
    m=(~f.a)&(k*1.1>BAYER[Y%4,X%4]); c=np.select([light>2.3,light>1.5],[2,1],0); f.rgb[m]=np.array([hx('0c0630'),hx('1a0c4c'),hx('0a2c4c')],np.uint8)[c[m]]; f.a|=m
    def cut(q,top,high):
        rows=np.flatnonzero(q.a[top:top+high].any(1)); a,b=top+rows[0],top+rows[-1]+1; full=q.a[a:b].all(1); one=int(full.argmax()); two=one+int((~np.r_[full[one:],False]).argmax()); r=Layer(q.w,b-a);   # one to two: the rows without a hole
        r.rgb,r.a=q.rgb[a:b],q.a[a:b]
        return r,dict(top=int(a),high=high,full=[one,two])
    f,LEVEL['far']=cut(f,104,tile); n,LEVEL['near']=cut(n,0,944-144)
    LEVEL['near']['high']=944
    return f,n
def runs(m):
    out=[]; last=None
    for x in range(W):
        c=m[:,x]; e=np.flatnonzero(np.diff(np.r_[0,c.astype(int),0])).tolist()
        if e==last: out[-1][0]+=1
        else: out.append([1,*e]); last=e
    return out
if __name__=='__main__':
    folder=sys.argv[1]; ground(); sea(); ship(); pier(); under(); ruin(); desert(); tree(); sky_ways()
    FL=490; LEVEL['hammock']=[[809,448],[872,448],458]
    LEVEL.update(width=W,height=H,start=[968,FL],sea=SEA,music=[934,FL-20],sleep=[826,440],crab=[512,552],mist=[1390,1500,662],troop=dict(lobo=[896,FL],samu=[1036,FL],kart=[1002,433],dago=[840,464]),
        people=dict(lobo=dict(box=[884,466,908,491],head=[896,463],x=914,y=FL),samu=dict(box=[1024,468,1048,491],head=[1036,464],x=1014,y=FL),kartones=dict(box=[988,440,1018,474],head=[1002,448],x=994,y=FL),dago=dict(box=[810,444,872,474],head=[824,446],x=846,y=FL)),
        places=[['ship',78,250,275,580],['cave',1764,556,1884,602]],
        balls=[[640,560],[1290,560],[1800,440]])
    f,n=backdrop()
    FLOOR&=~WALL; LEVEL.update(wall=runs(WALL),floor=runs(FLOOR)); json.dump(LEVEL,open(f'{folder}/level.json','w'),separators=(',',':'))
    [q.image().save(f'{folder}/{name}.png') for name,q in (('world',S),('front',F),('far',f),('near',n))]
