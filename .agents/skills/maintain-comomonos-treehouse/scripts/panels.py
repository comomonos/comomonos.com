"""The close view of each cabinet: python3 panels.py <folder> writes panel-<game>.png.
Each sheet holds a tile that repeats, the frame around the screen, a cross and round and small buttons, at rest and pressed."""
import sys
from kit import *
from machines import CASES, details
T=96; B=12; DARK='080408'
def tile(s,ramp,f,dither=.8): s.draw((0,0,T,T),lambda X,Y:(X>=0)&(X<T)&(Y>=0)&(Y<T),f,ramp,dither)
def near(X,Y,x,y): return np.hypot((X-x+T/2)%T-T/2,(Y-y+T/2)%T-T/2)
def ring(s,ramp,w,h,rivet=None,joint=0,k=.62):
    """the frame around a screen of w x h pixels, light from above"""
    x,y=100,0; W,H=w+2*B,h+2*B; hole=lambda X,Y,g=0:(X>=x+B-g)&(X<x+W-B+g)&(Y>=y+B-g)&(Y<y+H-B+g)
    def m(X,Y): c=np.minimum(np.minimum(X-x,x+W-1-X)+np.minimum(Y-y,y+H-1-Y),99); return (X>=x)&(X<x+W)&(Y>=y)&(Y<y+H)&(c>=4)&~hole(X,Y)
    def v(X,Y):
        a,b=np.minimum(X-x,Y-y),np.minimum(x+W-1-X,y+H-1-Y); lit=(a<b); d=np.minimum(a,b); q=k+np.where(lit,.16,-.16)-.02*d
        if joint: q=q-.22*((np.where((Y<y+B)|(Y>=y+H-B),X-x,Y-y)%joint)==0)
        return q
    s.draw((x,y,x+W,y+H),m,v,ramp,.8); s.draw((x,y,x+W,y+H),lambda X,Y:m(X,Y)&((X==x)|(Y==y)|(X==x+W-1)|(Y==y+H-1)|(np.minimum(X-x,x+W-1-X)+np.minimum(Y-y,y+H-1-Y)==4)),0.,ramp,0)
    s.draw((x,y,x+W,y+H),lambda X,Y:hole(X,Y,4)&~hole(X,Y),lambda X,Y:np.where((Y<y+B)|(X<x+B),.12,.42),ramp,0); s.draw((x,y,x+W,y+H),lambda X,Y:hole(X,Y,1)&~hole(X,Y),0.,'steel',0)
    if rivet:
        for px in np.linspace(x+6,x+W-7,6).round(): [s.ball(px,q,1.4,1.4,rivet,1.2,DARK) for q in (y+4,y+H-5)]
        for py in np.linspace(y+6,y+H-7,5)[1:-1].round(): [s.ball(q,py,1.4,1.4,rivet,1.2,DARK) for q in (x+4,x+W-5)]
def controls(s,cross,a,b,small,mark,offset=0):
    for down in (0,1):
        x=316+offset; y=56*down; l=.14*down; g=lambda X,Y:((np.abs(X-x)<=9)&(np.abs(Y-y-26)<=24))|((np.abs(X-x)<=24)&(np.abs(Y-y-26)<=9))
        s.draw((x-26,y,x+27,y+53),g,lambda X,Y:.56+l-.006*(X-x)-.008*(Y-y-26)-.18*(np.hypot(X-x,Y-y-26)<6),cross,.7,DARK)
        for dx,dy in ((0,-1),(0,1),(-1,0),(1,0)):   # an arrow on each arm
            s.draw((x-26,y,x+27,y+53),lambda X,Y:((X-x)*dx+(Y-y-26)*dy>=14)&((X-x)*dx+(Y-y-26)*dy<=19)&(np.abs((X-x)*dy+(Y-y-26)*dx)<=19-((X-x)*dx+(Y-y-26)*dy)),1. if down else .2,cross,0)
        s.ball(x+48,y+14+down,12,12,'steel',.5,DARK); s.ball(x+48,y+13+2*down,10,10,a,1.+.35*down,DARK)
        s.box(x+98,y+4,26,10,small,.55+l,DARK); [s.rect(x+104+i*5,y+7+down,2,4,mark) for i in range(3)]
        if offset:
            for i,letter in enumerate('LR'):
                row=y+23+i*16
                s.box(x+88,row,36,13,small,.55+l,DARK)
                s.small(letter,x+105,row+4+down,mark)
def grimfish(s):
    # scales, row over row
    def f(X,Y):
        r=Y//12; x=(X+(r%2)*8)%16-8; d=np.hypot(x+.5,(Y%12)*.9); return .36+.10*(d<8)-.24*((d>=8)&(d<9.4))+.12*((d>=6.4)&(d<8)&(x<0))+.05*noise((X+(r%2)*8)//16%6,r%8,3)
    tile(s,'teal',f); ring(s,'teal',160,144,'gold'); controls(s,'gold','red','red','cream','682c08')
def grimgate(s):
    def f(X,Y): r=Y//16; o=(r%2)*16; b=((X+o)//32)%3; e=(Y%16==15)|((X+o)%32==31); q=(Y%16==0)|((X+o)%32==0); return .34+.14*noise(b,r%6,4)-.24*e+.14*(q&~e)
    tile(s,'violet',f); ring(s,'violet',160,144,'gold',28); controls(s,'steel','violet','violet','violet','d8b0ff')
def gritmoon(s):
    def f(X,Y): e=(X%48==47)|(Y%48==47); q=(X%48==0)|(Y%48==0); return .56-.004*(Y%48)-.26*e+.14*(q&~e)-.16*((noise(X%48//3,Y%48//2,7)>.93))
    tile(s,'sand',f); [s.ball(x+a,y+b,1.6,1.6,'steel',1.2,DARK) for x in (0,48) for y in (0,48) for a in (6,41) for b in (6,41)]; ring(s,'steel',160,144,'sand'); controls(s,'steel','gold','gold','steel','fff0a8')
def comomonos(s):
    # the planks of a desk
    def f(X,Y): r=Y//24; return .40+.10*noise(r%4,2)-.26*(Y%24==23)+.14*(Y%24==0)-.09*(np.sin(Y%24*1.1+np.sin(X*2*np.pi/T+r*2)*1.7)>.75)-.26*((X+r*37)%T==0)
    tile(s,'bark',f); ring(s,'cream',320,200,'steel',k=.66)
GAMES=dict(comomonos=comomonos,grimfish=grimfish,**{'grimgate-dx':grimgate},gritmoon=gritmoon)
def experiment(s,name):
    case=CASES[name]; advance=details(name)['device']=='advance'
    def pattern(X,Y):
        x,y=X%24,Y%24
        if name=='catmouflage': # pairs of eyes
            return .22+.18*((np.abs(x-12)>2)&(np.abs(x-12)<7)&(np.abs(y-12)<3))-.1*(np.abs(x-12)==4)
        if name=='gbacity': return .36-.16*((x<5)|(y<5))+.16*((x%6==0)&(y%6==0))
        if name=='gutshift': return .27+.17*((X-abs(y-12))%24<5)
        if name=='chop-chop-mf': return .35+.22*((X+Y)%32<5)-.12*((X+Y)%32<2)
        return .34+.12*noise(X//24,Y//12)-.19*(((X+Y//12*12)%24==0)|(Y%12==0))
    tile(s,case,pattern)
    ring(s,case,240 if advance else 160,160 if advance else 144,'gold',0 if advance else 24)
    controls(s,'steel','gold' if case!='gold' else 'red',case,'steel','ffffff',80 if advance else 0)
if __name__=='__main__':
    for n in CASES:
        s=Layer(540,232)
        if n in GAMES: GAMES[n](s)
        else: experiment(s,n)
        q=s.image(); q.crop(q.getbbox()).save(f'{sys.argv[1]}/panel-{n}.png')
