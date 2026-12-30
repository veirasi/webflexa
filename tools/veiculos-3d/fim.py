from PIL import Image
import os
from PIL import ImageFilter,ImageChops
def contorno(m,r=9):
    a=m.getchannel('A').point(lambda v:255 if v>200 else 0)
    o=a.filter(ImageFilter.MaxFilter(2*r+1)).filter(ImageFilter.GaussianBlur(3)).point(lambda v:int(v*.8))
    f=Image.new('RGBA',m.size,(34,24,66,0)); f.putalpha(o); return Image.alpha_composite(f,m)
T=['bicicleta','patinete','scooter','moto','carro','van','caminhao']
f=Image.new('RGB',(1600,800),(236,234,244))
for k,n in enumerate(T):
    m=Image.open(f'out/{n}-topo.png').convert('RGBA'); m=contorno(m); m.resize((192,192),Image.LANCZOS).save(f'fim/{n}-topo.webp',quality=90,method=6)
    p=m.resize((400,400),Image.LANCZOS); f.paste(p,(k%4*400,k//4*400),p)
f.save('out/topos.png')
for n in T: Image.open(f'out/{n}.png').convert('RGBA').resize((320,320),Image.LANCZOS).save(f'fim/{n}.webp',quality=88,method=6)
