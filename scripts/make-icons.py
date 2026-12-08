# Desenha o ícone do Meu Dia (lua crescente + dois pontos) em PNG, sem bibliotecas externas.
import zlib, struct, math, sys
BG=(0x2d,0x3c,0x9c); PEACH=(0xf6,0xb8,0x9a); SUN=(0xf2,0xc1,0x4e)
# geometria no quadro de 512
SHAPES=[('moon',(245,255,140),(300,215,112),PEACH),('dot',(358,143,16),None,SUN),('dot',(380,368,26),None,SUN)]
def cov(r,d): return max(0.0,min(1.0,r-d+0.5))
def png(path,W,H,bg,scale,cx,cy):
    # scale: px por unidade do quadro 512; (cx,cy): onde fica o centro (256,256)
    sh=[]
    for kind,a,b,col in SHAPES:
        A=(cx+(a[0]-256)*scale,cy+(a[1]-256)*scale,a[2]*scale)
        B=(cx+(b[0]-256)*scale,cy+(b[1]-256)*scale,b[2]*scale) if b else None
        sh.append((A,B,col))
    x0=int(min(s[0][0]-s[0][2] for s in sh))-2; x1=int(max(s[0][0]+s[0][2] for s in sh))+2
    y0=int(min(s[0][1]-s[0][2] for s in sh))-2; y1=int(max(s[0][1]+s[0][2] for s in sh))+2
    alpha=bg is None; ch=4 if alpha else 3
    bgpx=bytes((0,0,0,0)) if alpha else bytes(bg)
    plain=b'\x00'+bgpx*W
    rows=[]
    for y in range(H):
        if y<y0 or y>y1: rows.append(plain); continue
        row=bytearray(bgpx*W)
        for x in range(max(0,x0),min(W,x1+1)):
            px,py=x+.5,y+.5
            r,g,bb,al=(0,0,0,0.0) if alpha else (*bg,1.0)
            for A,B,col in sh:
                c=cov(A[2],math.hypot(px-A[0],py-A[1]))
                if B and c>0: c*=1-cov(B[2],math.hypot(px-B[0],py-B[1]))
                if c<=0: continue
                if alpha:
                    na=c+al*(1-c)
                    r=(col[0]*c+r*al*(1-c))/na; g=(col[1]*c+g*al*(1-c))/na; bb=(col[2]*c+bb*al*(1-c))/na; al=na
                else:
                    r=col[0]*c+r*(1-c); g=col[1]*c+g*(1-c); bb=col[2]*c+bb*(1-c)
            o=x*ch
            row[o:o+3]=bytes((round(r),round(g),round(bb)))
            if alpha: row[o+3]=round(al*255)
        rows.append(b'\x00'+bytes(row))
    raw=b''.join(rows)
    def chunk(t,d): return struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    ihdr=struct.pack('>IIBBBBB',W,H,8,6 if alpha else 2,0,0,0)
    open(path,'wb').write(b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',ihdr)+chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b''))
    print(path)
png('assets/icon-only.png',1024,1024,BG,2,512,512)
png('assets/icon-foreground.png',1024,1024,None,1.35,512,512)
png('assets/icon-background.png',1024,1024,BG,0.001,-5000,-5000)
png('assets/splash.png',2732,2732,BG,1.4,1366,1366)
png('assets/splash-dark.png',2732,2732,(0x11,0x14,0x2a),1.4,1366,1366)
