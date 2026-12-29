# Gera icons/*.png e mobile/assets/*.png (requer Pillow: pip install pillow)
from PIL import Image, ImageDraw
import os, random
for size, path in [(192,'icons/icon-192.png'),(512,'icons/icon-512.png'),(180,'icons/apple-touch-icon.png'),(512,'mobile/assets/icon.png'),(512,'mobile/assets/adaptive-icon.png'),(512,'mobile/assets/splash.png')]:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im=Image.new('RGB',(size,size),(7,21,39)); d=ImageDraw.Draw(im); m=size*0.14
    d.rounded_rectangle([m,m,size-m,size-m],radius=size*0.12,fill=(255,255,255))
    x,y,h,w=m+size*0.10,m+size*0.12,size*0.34,size*0.52; random.seed(7); cx=x
    while cx<x+w:
        bw=random.choice([2,3,5,8])*size/512
        d.rectangle([cx,y,cx+bw,y+h],fill=(7,21,39)); cx+=bw+random.choice([2,4])*size/512
    d.rounded_rectangle([x,y+h+size*0.08,x+w*0.55,y+h+size*0.20],radius=size*0.03,fill=(34,211,238))
    d.rectangle([x,y+h+size*0.26,x+w,y+h+size*0.30],fill=(180,200,215))
    im.save(path)
print('icones gerados')
