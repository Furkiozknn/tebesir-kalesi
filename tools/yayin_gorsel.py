# Yayın görselleri: ekran/ham-*.png -> yayin-gorsel/ (kapak 630x500, ikon 512, afiş 1280x640, ekran-1..4 1280x720)
# Kullanım: önce bash tools/kilitli.sh bash tools/sahneler.sh ham ; sonra python tools/yayin_gorsel.py
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, random

K = os.path.join(os.path.dirname(__file__), '..')
HAM = os.path.join(K, 'ekran')
OUT = os.path.join(K, 'yayin-gorsel')
os.makedirs(OUT, exist_ok=True)
TAHTA = (34, 51, 47)
TEBESIR = (238, 234, 223)
YOL = (243, 220, 107)
MAVI = (143, 211, 255)
KIRMIZI = (255, 159, 138)


def ham(n):
    return Image.open(os.path.join(HAM, 'ham-%s.png' % n)).convert('RGB')


def font(size):
    for f in ['C:/Windows/Fonts/segoeprb.ttf', 'C:/Windows/Fonts/comicbd.ttf']:
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def chalk_text(img, xy, text, size, col=TEBESIR):
    f = font(size)
    d = ImageDraw.Draw(img)
    x, y = xy
    d.text((x + 4, y + 5), text, font=f, fill=(0, 0, 0), anchor='mm')
    soft = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(soft).text((x, y), text, font=f, fill=col + (120,), anchor='mm')
    soft = soft.filter(ImageFilter.GaussianBlur(2))
    img.paste(soft, (0, 0), soft)
    d.text((x, y), text, font=f, fill=col, anchor='mm')


def chalk_line(img, pts, col, w):
    d = ImageDraw.Draw(img)
    rnd = random.Random(5)
    for k in range(2):
        q = [(x + rnd.uniform(-1.5, 1.5), y + rnd.uniform(-1.5, 1.5)) for x, y in pts]
        d.line(q, fill=col, width=w if k == 0 else max(1, w // 2), joint='curve')


def band(img, y0, y1, alpha=205):
    lay = Image.new('RGBA', img.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).rectangle((0, y0, img.size[0], y1), fill=(20, 32, 29, alpha))
    img.paste(lay, (0, 0), lay)


# ekranlar
for i, n in enumerate(['oyun', 'oyun2', 'menu', 'yardim'], 1):
    ham(n).save(os.path.join(OUT, 'ekran-%d.png' % i))

# afiş 1280x640
a = ham('oyun').crop((0, 40, 1280, 680))
band(a, 230, 410)
chalk_text(a, (640, 300), 'TEBEŞİR KALESİ', 96)
chalk_line(a, [(330 + i * 31, 360 + (6 if i % 2 else -4)) for i in range(21)], YOL, 5)
chalk_text(a, (640, 388), 'Yolu sen çiz, kaleyi sen yık. Ama yol herkesi kaydırır.', 26, (200, 214, 206))
a.save(os.path.join(OUT, 'afis.png'))

# kapak 630x500
src = ham('oyun2')
k = src.crop((180, 70, 1100, 800 - 70)).resize((630, 500), Image.LANCZOS) if False else src.resize((889, 500), Image.LANCZOS).crop((130, 0, 760, 500))
band(k, 330, 470, 215)
chalk_text(k, (315, 385), 'TEBEŞİR KALESİ', 58)
chalk_text(k, (315, 438), 'çiz · kay · yık · 2 kişi tek klavye', 22, YOL)
k.save(os.path.join(OUT, 'kapak.png'))

# ikon 512: tahta, kale burcu, sarı yol, gülle
s = 512
ic = Image.new('RGB', (s, s), TAHTA)
d = ImageDraw.Draw(ic)
d.rectangle((0, 0, s - 1, s - 1), outline=(90, 67, 48), width=22)
d.rectangle((300, 150, 420, 400), fill=(138, 74, 62))
for y in range(150, 400, 62):
    d.rectangle((300, y + 4, 420, y + 58), outline=KIRMIZI, width=7)
for j in range(3):
    d.rectangle((282, 170 + j * 70, 300, 210 + j * 70), outline=KIRMIZI, width=5)
d.line((350, 150, 350, 96), fill=TEBESIR, width=7)
d.polygon([(350, 96), (402, 110), (350, 124)], fill=KIRMIZI)
pts = [(70, 360), (120, 330), (175, 300), (225, 285), (270, 280)]
chalk_line(ic, pts, YOL, 9)
for i in range(1, len(pts)):
    x, y = pts[i]
    d.line((x - 14, y - 10, x, y, x - 14, y + 12), fill=YOL, width=6)
d.ellipse((195, 225, 255, 285), fill=(77, 90, 84), outline=MAVI, width=8)
ic.save(os.path.join(OUT, 'ikon.png'))

for f in sorted(x for x in os.listdir(OUT) if x.endswith('.png')):
    print(f, Image.open(os.path.join(OUT, f)).size)
