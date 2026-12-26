import zlib, struct, sys
from collections import deque
def read_png(p):
    d=open(p,'rb').read(); assert d[:8]==b'\x89PNG\r\n\x1a\n'; i=8; idat=b''
    while i<len(d):
        n=struct.unpack('>I',d[i:i+4])[0]; t=d[i+4:i+8]; c=d[i+8:i+8+n]; i+=12+n
        if t==b'IHDR': w,h,bd,ct,_,_,il=struct.unpack('>IIBBBBB',c)
        elif t==b'IDAT': idat+=c
    assert bd==8 and il==0 and ct in (2,6), (bd,ct,il)
    bpp=4 if ct==6 else 3; raw=zlib.decompress(idat); stride=w*bpp; out=[]; prev=bytearray(stride); p=0
    for y in range(h):
        f=raw[p]; p+=1; line=bytearray(raw[p:p+stride]); p+=stride
        for x in range(stride):
            a=line[x-bpp] if x>=bpp else 0; b=prev[x]; c=prev[x-bpp] if x>=bpp else 0
            if f==1: line[x]=(line[x]+a)&255
            elif f==2: line[x]=(line[x]+b)&255
            elif f==3: line[x]=(line[x]+((a+b)>>1))&255
            elif f==4:
                pa=abs(b-c); pb=abs(a-c); pc=abs(a+b-2*c)
                pr=a if pa<=pb and pa<=pc else (b if pb<=pc else c); line[x]=(line[x]+pr)&255
        out.append(line); prev=line
    px=[[list(out[y][x*bpp:x*bpp+bpp])+([255] if bpp==3 else []) for x in range(w)] for y in range(h)]
    return w,h,px
def write_png(p,w,h,px):
    raw=b''.join(b'\x00'+bytes(v for x in range(w) for v in px[y][x]) for y in range(h))
    ch=lambda t,c: struct.pack('>I',len(c))+t+c+struct.pack('>I',zlib.crc32(t+c)&0xffffffff)
    open(p,'wb').write(b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,6,0,0,0))+ch(b'IDAT',zlib.compress(raw,9))+ch(b'IEND',b''))
w,h,px=read_png(sys.argv[1]); ICON=int(sys.argv[3])
def unwhite(q):
    r,g,b,_=q; m=min(r,g,b); a=(255-m)/255.0
    if a<=0.02: return [0,0,0,0]
    a=min(1.0,a*1.15)
    f=lambda c: max(0,min(255,round((c-255*(1-a))/a)))
    return [f(r),f(g),f(b),round(a*255)]
# text zone: unblend everything against white
for y in range(h):
    for x in range(ICON,w): px[y][x]=unwhite(px[y][x])
# icon zone: flood fill near-white from the borders only (keeps the white house inside the circle)
seen=set(); dq=deque()
for y in range(h):
    for x in range(ICON):
        if (x==0 or y==0 or y==h-1 or x==ICON-1) and min(px[y][x][:3])>200: dq.append((x,y)); seen.add((x,y))
while dq:
    x,y=dq.popleft(); px[y][x]=unwhite(px[y][x])
    for nx,ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
        if 0<=nx<ICON and 0<=ny<h and (nx,ny) not in seen and min(px[ny][nx][:3])>140:
            seen.add((nx,ny)); dq.append((nx,ny))
write_png(sys.argv[2],w,h,px); print('ok',w,h)
