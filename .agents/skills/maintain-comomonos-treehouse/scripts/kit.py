"""Ramps, dither, letters and brushes for the arcade pictures of the treehouse. One unit is one pixel.
A Layer is a loop in both directions: what leaves it on the right comes back on the left, and what leaves it below comes back at the top."""
import re
from pathlib import Path
import numpy as np
from PIL import Image
GAME=Path(__file__).resolve().parents[4]/'games/comomonos/treehouse'
def hx(c): return tuple(int(c[i:i+2],16) for i in (0,2,4))
RAMPS={k:np.array([hx(c) for c in v.split()],np.uint8) for k,v in dict(
 moss='0d1814 1d2d22 33402c 495e37 8ea14e c1cf6f', iron='100c19 241827 402031 743030 c45428 ff9850',
 sunset='701058 b82888 ec4028 f89800 f8c818 fff490', ice='041030 102458 18448c 2878bc 40bcc8 a0fff8',
 bark='1c0c08 3c1c08 682c08 984810 c8701c f0a03c', trunk='0c0406 1c0c08 301408 48200c 643010 804418', leaf='00180c 003418 005c1c 0c8c28 40c838 a8f04c',
 brick='180608 3c0c08 6c1c08 9c3410 cc5c24 f09048', violet='0c0420 200c44 3c187c 6430b8 9860f0 d8b0ff', sand='241008 502c10 88541c c08830 ecbc58 fff0a8',
 water='00062c 001460 0830a8 1064e8 28b0f8 b0f8ff', moon='282440 585070 9088a0 ccc0b0 f4ecc4 ffffff', red='2c0008 680810 b01818 ec4028 ff9464 ffd8b0', teal='001820 003c44 00706c 00b09c 60f0d0 e0fff0',
 cream='201c24 584c48 908068 d0c098 f8ecc8 ffffff', steel='0c1424 24345c 4c6498 84a4d0 d4ecff ffffff', gold='381400 883c00 d88000 f8c818 fff490 ffffff', pink='300428 701058 b82888 f060b0 ffb0d8 ffffff',
 dusk='000000 05031a 0c0630 1a0c4c 341468 5c1c7c 902c80 c84878', night='000008 04081c 081030 0c1a48 142860 1c3c80').items()}
BAYER=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16+1/32
def noise(x,y,seed=0):
    """a number from 0 to 1 for each cell, always the same"""
    q=np.sin((np.asarray(x)*127.1+np.asarray(y)*311.7+seed*74.7))*43758.5453; return q-np.floor(q)
class Layer:
    def __init__(s,w,h): s.w,s.h=w,h; s.rgb=np.zeros((h,w,3),np.uint8); s.a=np.zeros((h,w),bool)
    def window(s,x0,y0,x1,y1):
        X,Y=np.meshgrid(np.arange(int(x0),int(x1)),np.arange(int(y0),int(y1))); return X,Y,Y%s.h,X%s.w
    def draw(s,box,mask,v,ramp,dither=.8,line=None):
        """mask and v are functions of x and y. v goes from 0, dark, to 1. Between two colours of the ramp the pixels mix in a pattern."""
        x0,y0,x1,y1=box; X,Y,r,c=s.window(x0-1,y0-1,x1+1,y1+1)
        if not X.size: return
        m=np.broadcast_to(mask(X,Y) if callable(mask) else mask,X.shape)
        if line:
            o=m.copy(); o[1:]|=m[:-1]; o[:-1]|=m[1:]; o[:,1:]|=m[:,:-1]; o[:,:-1]|=m[:,1:]; o&=~m; s.rgb[r[o],c[o]]=hx(line); s.a[r[o],c[o]]=True
        t=RAMPS[ramp]; q=np.broadcast_to(np.asarray(v(X,Y) if callable(v) else v,float),X.shape); i=np.clip(np.floor(q*len(t)+(BAYER[Y%4,X%4]-.5)*dither),0,len(t)-1).astype(int)
        s.rgb[r[m],c[m]]=t[i[m]]; s.a[r[m],c[m]]=True
    def shade(s,box,mask,k):
        """darker or brighter, in the same pattern"""
        X,Y,r,c=s.window(*box); m=np.broadcast_to(mask(X,Y),X.shape)&s.a[r,c]; q=k(X,Y) if callable(k) else np.full(X.shape,float(k)); f=np.where(BAYER[Y%4,X%4]<np.abs(q),np.where(q<0,.55,1.35),1.); s.rgb[r[m],c[m]]=np.clip(s.rgb[r[m],c[m]]*f[m][:,None],0,255).astype(np.uint8)
    def rect(s,x,y,w,h,c):
        if w<=0 or h<=0: return
        X,Y,r,q=s.window(round(x),round(y),round(x)+int(w),round(y)+int(h)); s.rgb[r,q]=hx(c); s.a[r,q]=True
    def bar(s,x,y,w,h,ramp='bark',up=False,k=1.,line='080408'):
        """a round beam"""
        s.draw((x,y,x+w,y+h),lambda X,Y:(X>=x)&(X<x+w)&(Y>=y)&(Y<y+h),lambda X,Y:k*(.86-.62*(((X-x)/w) if up else (Y-y)/h)),ramp,.5,line)
    def box(s,x,y,w,h,ramp,v=.5,line='080408'):
        s.draw((x,y,x+w,y+h),lambda X,Y:(X>=x)&(X<x+w)&(Y>=y)&(Y<y+h),lambda X,Y:v+.2*((X==x)|(Y==y))-.2*((X==x+w-1)|(Y==y+h-1)),ramp,.4,line)
    def ball(s,x,y,rx,ry=None,ramp='gold',k=1.,line='080408',cut=None,dither=.8):
        ry=ry or rx
        def light(X,Y): nx,ny=(X-x)/(rx+.5),(Y-y)/(ry+.5); return k*(.16+.8*np.clip(-.5*nx-.55*ny+.62*np.sqrt(np.clip(1-nx*nx-ny*ny,0,1)),0,1))
        s.draw((x-rx-1,y-ry-1,x+rx+2,y+ry+2),lambda X,Y:(((X-x)/(rx+.4))**2+((Y-y)/(ry+.4))**2<=1)&(True if cut is None else cut(X,Y)),light,ramp,dither,line)
    def art(s,rows,x,y,pal,flip=False):
        for j,r in enumerate(rows.strip('\n').split('\n')):
            r=r[::-1] if flip else r
            for i,ch in enumerate(r):
                if ch not in '. ': s.rect(x+i,y+j,1,1,pal[ch])
    def small(s,t,x,y,c,k=1):
        for ch in t:
            for j,r in enumerate(SMALL[ch]):
                for i,q in enumerate(r):
                    if q=='#': s.rect(x+i*k,y+j*k,k,k,c)
            x+=(len(SMALL[ch][0])+1)*k
    def image(s): return Image.fromarray(np.dstack([s.rgb,np.where(s.a,255,0).astype(np.uint8)])*np.where(s.a,1,0)[...,None].astype(np.uint8))
SMALL={k:v.split('/') for k,v in dict(A='.#./#.#/###/#.#/#.#',C='.##/#../#../#../.##',D='##./#.#/#.#/#.#/##.',E='###/#../##./#../###',F='###/#../##./#../#..',G='.##/#../#.#/#.#/.##',H='#.#/#.#/###/#.#/#.#',I='#/#/#/#/#',
 M='#...#/##.##/#.#.#/#...#/#...#',N='#..#/##.#/#.##/#..#/#..#',O='###/#.#/#.#/#.#/###',R='##./#.#/##./#.#/#.#',S='.##/#../.#./..#/##.',T='###/.#./.#./.#./.#.',X='#.#/#.#/.#./#.#/#.#').items()}
SMALL['2']='##./..#/.#./#../###'.split('/'); SMALL[' ']=['..']*5
SMALL['L']='#../#../#../#../###'.split('/')
def wide(t): return sum(len(SMALL[c][0])+1 for c in t)-1
