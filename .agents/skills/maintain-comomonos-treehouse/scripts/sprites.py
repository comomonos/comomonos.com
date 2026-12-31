"""The moving figures on one sheet: python3 sprites.py <folder> writes sprites.png and sprites.json. Each frame is [x, y, width, height].
A figure is a drawing with flat letters. Every colour has three tones, and the edges get the light one or the dark one."""
import json, sys
from kit import *
INK='101030'
#        light, middle, dark
TONES={k:tuple(hx(c) for c in v.split()) for k,v in dict(
 b='78a8ff 2c60f0 1838a8', p='6078d0 3448a0 202c70', y='fff098 f8b810 b06808', s='ffd8b0 f8b080 c87048', h='90481c 682c10 401808', e='ffb060 e07020 903810', o='c87818 985008 602c04',
 g='90f050 38a828 187018', f='c06c30 984c1c 602c10', t='ffe4b0 f8c488 d08850', m='a03020 802010 501008', w='ffffff f0f0f8 b0b8d8', B='a87028 785018 503008', U='fff4c0 f0d890 b89040', u='f0b050 d08c38 905818',
 r='ff7850 e03018 981010', v='c878ff 9038d0 581c90', j='6080e0 3050a8 1c2c70', Y='fffcc0 f8d818 c08800', c='b0fff0 30d0b0 087868', q='ffc0e0 f060a8 a02070', l='f0fff8 b0e0ff 6090d0').items()}
FLAT={k:hx(c) for k,c in dict(k=INK,x='101018',W='ffffff',M='802010',R='d82010',n='a05838').items()}
def grid(text): r=text.strip('\n').split('\n'); w=max(map(len,r)); return [list(q.ljust(w,'.').replace(' ','.')) for q in r]
def put(base,text,x,y,flip=False):
    """parts over each other. A comma leaves a hole"""
    for j,row in enumerate(grid(text)):
        for i,c in enumerate(row[::-1] if flip else row):
            if c!='.' and 0<=y+j<len(base) and 0<=x+i<len(base[0]): base[y+j][x+i]='.' if c==',' else c
def paint(g,line=True,shade=True):
    """letters to colours, with the outline around them"""
    h,w=len(g)+2,len(g[0])+2; G=[['.']*w]+[['.',*r,'.'] for r in g]+[['.']*w]; at=lambda x,y:G[y][x] if 0<=x<w and 0<=y<h else '.'
    o=np.zeros((h,w,4),np.uint8)
    for y in range(h):
        for x in range(w):
            c=G[y][x]
            if c=='.':
                if line and any(at(x+a,y+b) not in '.k' for a,b in ((1,0),(-1,0),(0,1),(0,-1))): o[y,x]=(*hx(INK),255)
                continue
            if c in FLAT: o[y,x]=(*FLAT[c],255); continue
            up,left,low,right=at(x,y-1),at(x-1,y),at(x,y+1),at(x+1,y); far=lambda q:q!=c and q not in 'xWMRn'
            tone=0 if shade and (far(up) or far(left)) and not (far(low) or far(right)) else 2 if shade and (far(low) or far(right)) and not far(up) else 1
            o[y,x]=(*TONES[c][tone],255)
    return o
def trim(a):
    m=a[...,3]>0; x=np.flatnonzero(m.any(0)); return a[:,x[0]:x[-1]+1]
# ---- the courier, in parts
HEAD='''
..bbbbb....
.bbbbbbb...
.bbbbbyyb..
.bbbbbbbbbb
.hhsssssss.
.hhssxsxs..
.hsssxsxs..
..ssssssss.
...sssss...'''
BLINK='..........\n.....s.s..\n.....x.x..'; TALK='......MM..'
BACK='''
..bbbbb..
.bbbbbbb.
.bbbbbbb.
.bbbbbbb.
.hhhhhhh.
.hhhhhhh.
..hhhhh..
...sss...'''
TORSO='''
bbbbbb
bobbbb
bbobbb
bbbobb
pppppp'''
BAG='''
.yyyy
yyyyy
yyyyy
yooyy
yyyyy
.yyy.'''
def new(): return [['.']*26 for _ in range(26)]
def body(legs,lx=0,arm=None,head=(0,0),torso=(0,0),bag=(0,0),face=None,far=None):
    """the feet stand on the last row"""
    g=new(); tx,ty=9+torso[0],16+torso[1]; hx_,hy=tx-2+head[0],ty-9+head[1]
    if far: put(g,far[0],tx+far[1],ty+far[2])
    put(g,BAG,tx-4+bag[0],ty-1+bag[1]); put(g,legs,9+lx,21); put(g,TORSO,tx,ty); put(g,HEAD,hx_,hy)
    if face: put(g,face,hx_,hy+(4 if face is BLINK else 8))
    if arm: put(g,arm[0],tx+arm[1],ty+arm[2])
    return g
STAND='''
.pppp.
.pp.pp
.pp.pp
.pp.pp
.eeeee'''
RUN=['''
.pppp.....
.ppppppp..
pp...pppee
pp.....ee.
ee........''','''
..pppp...
..ppppp..
.pp..ppp.
eep...ppe
e......ee''','''
..ppp..
..pppp.
.eppp..
.ee.pp.
....eee''','''
.pppp.
ppppp.
eppp..
ee.pp.
...eee''','''
..pppp...
.pppppp..
pp...ppp.
eee...ppe
.......ee''','''
...ppp..
..pppp..
eeppppe.
e..p.ee.
...eee..''']
ARM_DOWN=('bb\nbb\nss',2,1)
ARMS=[('bb..\n.bss\n.ss.',3,1),('bb.\n.bb\n.ss',3,1),('bb\nbb\nss',2,1),('.bb\nbb.\nss.',0,1),('..bb\nssb.\nss..',-1,1),('.bb\nbb.\nss.',0,1)]
def run(i): bob=(0,-1,0,0,-1,0)[i]; return body(RUN[i],(-1,-1,0,0,-1,-1)[i],ARMS[i],head=(1,0),torso=(0,bob),bag=(-1,(0,1,0,0,1,0)[i]))
def ball():
    g=new(); put(g,'''
....bbbbb...
..bbbbbbbb..
.bbbbyybbbb.
.bbbbbbbbss.
yybbhhsssss.
yyybhhsxsxs.
yyybbsssssss
yyybbbssspp.
.yyybbbpppp.
.yyyyppppee.
..yyyppeee..
....yeee....''',7,14); return g
def climb(i):
    g=new(); up=i==0; put(g,'pp..pp\npp..pp\nee..pp\n....ee' if up else 'pp..pp\npp..pp\npp..ee\nee....',10,22); put(g,'bbbbbb\nbbbbbb\nbbbbbb\nbbbbbb\npppppp',10,17); put(g,'.yyyy.\nyyyyyy\nyyyyyy\nyooooy\nyyyyyy\n.yyyy.',10,16)
    put(g,BACK,8,8); put(g,'ss.\nbb.\n.bb\n.bb',7,12 if up else 16); put(g,'.ss\n.bb\nbb.\nbb.',16,16 if up else 12); return g
def hang(legs,lx):
    g=new(); put(g,'....ssss....\n....ssss....\n...bb..bb...\n..bb....bb..\n.bb......bb.\n.bb......bb.\n.bb......bb.\n.bb......bb.\n.bb......bb.\n..bb....bb..\n..bbb..bbb..',6,3); put(g,BAG,5,15); put(g,legs,9+lx,20); put(g,TORSO,9,15); put(g,HEAD,7,7); return g
def swim(i):
    g=new(); put(g,BAG,3,14); put(g,('ppp\npppp\n..pppee\n....eee','..pppee\npppppee\npppp\n.pppee')[i],1 if i else 2,20,True); put(g,'bbbbbbb\nbobbbbb\nbbobbbb\n.bbbbb.',7,17); put(g,HEAD,11,9); put(g,('.ssss\nbbb..','bb\n.bb\n..ss\n..ss')[i],14,18); return g
def small(): return grid('uuuYuuu\nuuuYuuu\nYYYYYYY\nuuuYuuu\nuuuYuuu\nuuuYuuu')
COURIER={'stand':body(STAND,0,ARM_DOWN),'breath':body(STAND,0,ARM_DOWN,head=(0,1)),'blink':body(STAND,0,ARM_DOWN,face=BLINK),'talk':body(STAND,0,('bb..\n.bss\n..ss',3,1),face=TALK),
 'hold':body(STAND,0,('bbb.\n..ss',3,2)),'cheer':body(STAND,0,('..ss\n..ss\n..bb\n.bb.\nbb..',5,-5),far=('ss..\nss..\nbb..\n.bb.\n..bb',-4,-5),bag=(0,1)),
 **{f'run{i}':run(i) for i in range(6)},'skid':body('..ppp......\n.pppppp....\n.pp..pppp..\npp......pee\nee......ee.',-1,('..ss\nbbb.',3,0),head=(-1,0),torso=(-1,0),bag=(-1,0)),
 'jump':body('.pppp..\n.pp.ppp\npp...ee\npp...e.\nee.....',-1,('..ss\n.bb.\nbb..',3,-2),head=(0,0),torso=(0,-1),bag=(0,1)),
 'top':body('.ppppp.\n.pp.ppe\nppp..ee\nee.....',0,('bbss\nb.ss',4,0),torso=(0,0),bag=(-1,-1)),
 'fall':body('.ppppp.\npp...pp\nee...pp\n.....ee',0,('..ss\nbbb.',4,-1),far=('ss..\nbbb.',-3,-1),torso=(0,0),bag=(-1,-2)),
 'land':body('.ppppp.\neep.pee',-0,('..bb.\n.bss.',3,1),torso=(0,2),head=(0,1),bag=(-1,1)),
 'climb0':climb(0),'climb1':climb(1),'hang':hang('.pppp.\n.pppp.\n.pp.pp\n.ee.pp\n....ee',0),'hang-back':hang('..pppp.\n.ppppp.\npppp...\neepp...\n..ee...',-1),'hang-front':hang('.pppp...\n.pppppp.\n....pppe\n.....pee',0),
 'wall':body('..pppp.\n..pp.pee\n..pp..e.\n.ppee...\n..ee....',0,('.ss\n.ss\nbb.\nbb.',5,-3),head=(-1,0),bag=(-1,0)),
 'dash':body('eeppppppppp..\ne..pppppppppp\n..ee......ppp\n..........pee\n..........eee',-6,('ssbbbbb',-5,1),head=(4,2),torso=(2,0),bag=(-2,-2)),
 'stride0':body('..pppppee\n.pppp..ee\nppp......\n.pp......\n.ee......',0,('..ss\n.bb.\nbb..',4,-3),head=(-2,0),bag=(-1,0)),
 'stride1':body('.ppp..\n.pppp.\n..ppppp\n.p...ee\nee....',0,('ssbb\n..bb',-2,1),head=(-2,0),bag=(-1,0),far=('..ss\n.bb.\nbb..',4,-4)),
 'swim0':swim(0),'swim1':swim(1)}
for i in (1,2): COURIER['land'][20+i]=COURIER['land'][20+i]
# ---- the troop and the animals
# a monkey: a round ear, fur around two bright arches with the eyes, and a wide muzzle
FACE='''
.ff.ffttfttf..
fttffttxttxt..
fttffttxttxt..
.ff.ftttttttt.
....ttntnttttt
....tttttttttt
.....tttttttt.'''
SMILE='M...M\n.MMM.'; OPEN='MMMMM\n.MMM.'; TAIL='.ff...\nf..f..\n...f..\n....f.\n....ff'
def monkey(hat,torso,mouth=SMILE,*more):
    g=[['.']*24 for _ in range(26)]; put(g,TAIL,0,18); put(g,torso,6,15); put(g,FACE,4,9); put(g,hat,6,4); put(g,mouth,10,14)
    for part,x,y in more: put(g,part,x,y)
    return g
SAMU_HAT='....gggg\n..gggggggg\n.gggggggggg\n.gggggggggg\n.kkkkkkkkkkkk'
SAMU_BODY='''
...gggggg
..gggggggg
.ggggggggg
.gggggggggff
.ffggggggfff
..fgggggg
...jjjjjj
..jjj..jjj
..ff....ff
..fff...fff'''
MUG='www..\nwwwww\nwww.w\nwwwww\nwww..'
def samu(mouth=SMILE,sip=False): return monkey(SAMU_HAT,SAMU_BODY,mouth,(MUG,17,16) if not sip else (MUG,16,11),*([('.ff\nff.\nf..',14,15)] if sip else []))
KART_HAT='....UUUU\n..UUUUUUUU\n..UUUUUUUU\n..BBBBBBBB\nUUUUUUUUUUUUUU'
KART_BODY='''
...uuuuuu
..uuuuuuuu
.uuuuuuuuu
.uuuuuuuuuff
.ffuuuuuufff
..fBBBBBB
...uuuuuu
...uu..uu
...ff..ff
...ff..ff'''
MAP='wwwwww\nwRwwRw\nwwRRww\nwRwwRw\nwwwwww'
def kart(mouth=SMILE): return monkey(KART_HAT,KART_BODY,mouth,(MAP,16,16))
LOBO='''
.....rrrrrrr.....
...rrkkkkkkkrr...
..rkfffffffffkr..
.rrfffttfttfffrr.
.rrrffxttxtffrrr.
.rrrftxttxttfrrr.
.rr.ttttttttt.rr.
....tttntnttt....
....ttMMMMMtt....
.....ttMMMtt.....
......vvvvv......
....vvvvvvvvv....
....vvYYYYvvv....
....vvvYYvvvv....
.....vvvYvvv.....
.....vvYvvvv.....
.....jjjjjjj.....
.....jjj.jjj.....
....jjj...jjj....
....fff...fff....
...ffff...ffff...'''
LOBO_UP='..tt.\n..ff.\n..ff.\n.ff..\nff...'; LOBO_OUT='....ff\ntffff.\ntff...'
def lobo(low,left):
    g=[['.']*27 for _ in range(26)]; rows=grid(LOBO); rows=rows[:16]+rows[17:] if low else rows; y=26-len(rows)
    for q in (True,False):
        if q==left: put(g,LOBO_UP,17 if not q else 5,y+7,q)
        else: put(g,LOBO_OUT,16 if not q else 5,y+11,not q)
    put(g,'\n'.join(''.join(r) for r in rows),5,y); return g
def change(text,*parts):
    g=grid(text)
    for part,x,y in parts: put(g,part,x,y)
    return g
def blink(g):
    rows=[j for j,r in enumerate(g) if 'x' in r]; g[rows[0]]=['t' if c=='x' else c for c in g[rows[0]]]; return g
def down(g): return g[::-1]
DAGO='''
....rrrr....................................
..rrrrrrrr..................................
rrrrrrrrrr........ccccccccc.................
..ffttfttff...ccccccccccccccccc.............
.tfttttttffttcccwwcccccwwcccccwwcccc........
.tfxxtxxtffttcccwwcccccwwcccccwwcccccwwfff..
.ttttttttttffcccwwcccccwwcccccwwcccccwwffff.
..tntntttttffcccwwcccccwwcccccwwcccccwwfff..
..tttttttt.ffcccwwcccccwwcccccwwcccccww.....'''
def hammock(deep=0,mouth=False):
    """Dago in a striped hammock. The ropes are lines that life.js draws."""
    w=56; g=[['.']*w for _ in range(28)]; rows=grid(DAGO); sag=lambda x:8*np.sin(x/(w-1)*np.pi)
    if deep: rows=[[c if i<13 else (rows[j+1][i] if j+1<len(rows) else rows[j][i]) for i,c in enumerate(q)] for j,q in enumerate(rows)]
    if mouth: rows[8][3:6]='MMM'
    band=lambda a,b:[g[int(round(sag(x)))+7+q].__setitem__(x,'rw'[(x//5)%2]) for x in range(w) for q in range(a,b)]
    band(0,6)
    for x in range(len(rows[0])):
        d=int(round(sag(x+6)))-(3 if x>12 else 3)
        for y,q in enumerate(rows):
            if q[x]!='.': g[y+d][x+6]=q[x]
    band(3,6); return g
CRAB='''
rr........rr
r.r.x..x.r.r
.rr.x..x.rr.
...rrrrrr...
.rrrrrrrrrr.
rrrRRrrRRrrr
.rrrrrrrrrr.
r.r.r..r.r.r'''
BANANA='.....B\n.....Y\n....YY\n...YYY\n.YYYYY\nYYYYY.\n.YYY..'
BIRD='...cc..\n..ccxc.\n..ccccY\nccccc..\n.cccc..\n..ccc..\n...Y...'
FLY=('c...c..\ncc.cc..\n.ccccxc\n..cccccY\n...cc...','..ccc...\n.ccccxc.\ncccccccY\n.cc.....\ncc......')
FISH='e...eee..\nee.eeeee.\neeeeeexee\nee.eeeee.\ne...eee..'
def layer(w,h,f):
    s=Layer(w,h); f(s); return np.dstack([s.rgb,np.where(s.a,255,0).astype(np.uint8)])*np.where(s.a,1,0)[...,None].astype(np.uint8)
def cap(ramp,r,h):
    """a springy cap. The game squeezes it"""
    def f(s): x=r+2; s.bar(x-3,h-7,7,8,'cream',True); s.ball(x,9,r,8,ramp,.9,cut=lambda X,Y:Y<10); [s.rect(x+a,b,3,2,'ffffff') for a,b in ((-7,5),(0,3),(6,6))]
    return layer(2*r+5,h+1,f)
def chute(s):
    """the parachute from the bag"""
    s.draw((1,1,40,18),lambda X,Y:(((X-20)/19.4)**2+((Y-16)/14.6)**2<=1)&(Y<14+np.floor(2.4*np.abs(np.cos((X-20)/39*np.pi*5)))),lambda X,Y:.95-.018*X-.02*np.abs(Y-5),'gold',.8,INK)
    s.draw((1,1,40,18),lambda X,Y:(((X-20)/19.4)**2+((Y-16)/14.6)**2<=1)&(Y<14+np.floor(2.4*np.abs(np.cos((X-20)/39*np.pi*5))))&(np.floor((X-20)/np.sqrt(np.clip(1-((Y-16)/14.6)**2,.02,1))/7.8+2.5)%2==1),lambda X,Y:.95-.016*X,'cream',.8)
def beach(s):
    s.ball(7,7,6,6,'cream',1.1,INK); s.draw((0,0,15,15),lambda X,Y:((X-7)**2+(Y-7)**2<=41)&(np.floor((np.arctan2(Y-7,X-7)+.3)/(np.pi/3))%2==0),lambda X,Y:.75-.03*(X-1)-.02*Y,'red',.6); s.rect(6,6,2,2,'ffffff')
FRAMES={**{k:trim(paint(g)) for k,g in COURIER.items()},'parcel':paint(small()),
 'samu':trim(paint(samu())),'samu-blink':trim(paint(blink(samu()))),'samu-talk':trim(paint(samu(OPEN))),'samu-sip':trim(paint(samu(sip=True))),
 'kart':trim(paint(down(kart()))),'kart-blink':trim(paint(down(blink(kart())))),'kart-talk':trim(paint(down(kart(OPEN)))),
 **{n+('-low' if l else ''):trim(paint(lobo(l,f))) for n,f in (('lobo',False),('lobo-flip',True)) for l in (False,True)},
 'dago':trim(paint(hammock())),'dago-breath':trim(paint(hammock(1))),'dago-talk':trim(paint(hammock(0,True))),
 'crab':paint(grid(CRAB)),'crab2':paint(change(CRAB,('.r.r....r.r.',0,7),(',',0,7),(',',11,7))),'banana':paint(grid(BANANA)),'bird':paint(grid(BIRD)),'fly0':paint(grid(FLY[0])),'fly1':paint(grid(FLY[1])),'fish':paint(grid(FISH)),
 'cap-pink':cap('pink',13,15),'cap-teal':cap('teal',15,17),'cap-red':cap('red',14,16),'cap-violet':cap('violet',12,14),'chute':layer(41,20,chute),**{f'beach{i}':np.rot90(layer(15,15,beach),-i) for i in range(4)}}
def train(s):
    s.box(1,1,46,16,'steel',.68)
    for dx in (4,13,22,31):
        s.rect(dx,4,7,6,'041030'); s.rect(dx,4,7,2,'fff490')
    s.rect(1,13,46,2,'ec4028')
    for dx in (8,36): s.ball(dx,17,2,2,'steel')
def fan(s,i):
    s.draw((0,0,37,37),lambda X,Y: (np.hypot(X-18,Y-18)<18)&
           (np.sin(np.arctan2(Y-18,X-18)*6+np.hypot(X-18,Y-18)*.13+i*np.pi/4)>0),.5,'red')
    s.ball(18,18,5,5,'steel')
def crop(a): y=np.flatnonzero((a[...,3]>0).any(1)); return a[y[0]:y[-1]+1]
FRAMES={k:crop(a) for k,a in FRAMES.items()}; spin=trim(crop(paint(ball()))); FRAMES.update({f'ball{i}':np.rot90(spin,-i) for i in range(4)})
FRAMES['train']=layer(48,21,train)
for i in range(8): FRAMES['fan'+str(i)]=layer(37,37,lambda s:fan(s,i))
if __name__=='__main__':
    folder=sys.argv[1]; w=256; x=y=row=0; places={}
    for n,a in FRAMES.items():
        h,q=a.shape[:2]
        if x+q>w: x=0; y+=row+1; row=0
        places[n]=[x,y,q,h]; x+=q+1; row=max(row,h)
    sheet=np.zeros((y+row,w,4),np.uint8)
    for n,a in FRAMES.items(): x,y,q,h=places[n]; sheet[y:y+h,x:x+q]=a
    Image.fromarray(sheet).save(f'{folder}/sprites.png'); json.dump(places,open(f'{folder}/sprites.json','w'),separators=(',',':'))
