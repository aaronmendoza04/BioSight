from PIL import Image, ImageDraw, ImageFont
import os

items = [
 ('14 Login Page', 'figures_extracted/p062_1.png'),
 ('15 Admin Dashboard', 'figures_extracted/p063_1.png'),
 ('16 Learning Analytics', 'figures_extracted/p064_1.png'),
 ('17 User Management', 'figures_extracted/p065_1.png'),
 ('18 Data Verification', 'figures_extracted/p066_1.png'),
 ('19 Scan Database', 'figures_extracted/p067_1.png'),
 ('20 AI Intelligence', 'figures_extracted/p068_1.jpg'),
 ('21 Events', 'figures_extracted/p068_2.jpg'),
 ('22 Content Manager', 'figures_extracted/p069_1.jpg'),
 ('23 Reported Content', 'figures_extracted/p070_1.jpg'),
 ('24 Landing Page', 'figures_extracted/p071_1.jpg'),
 ('25 Login / Auth Gateway', 'figures_extracted/p071_2.jpg'),
 ('26 User Dashboard', 'figures_extracted/p072_1.jpg'),
 ('27 AI Wildlife Scanner Lens', 'figures_extracted/p073_1.jpg'),
 ('28 Conservation & Biodiversity Map', 'figures_extracted/p074_1.jpg'),
 ('29 BioSight Academy', 'figures_extracted/p075_1.jpg'),
 ('30 Community Engagement', 'figures_extracted/p076_1.jpg'),
 ('31 Offline Library', 'figures_extracted/p077_1.jpg'),
 ('32 Support Us & Donation', 'figures_extracted/p078_1.jpg'),
 ('33 Educator Portal Login', 'figures_extracted/p079_1.jpg'),
 ('34 Educator Command Center', 'figures_extracted/p080_1.jpg'),
 ('35 Create Classroom Modal', 'figures_extracted/p080_2.jpg'),
 ('36 Class Roster & Student Tracking', 'figures_extracted/p081_1.png'),
 ('37 Curriculum Builder', 'figures_extracted/p081_2.jpg'),
 ('38 Class Group Chat', 'figures_extracted/p082_1.jpg'),
 ('39 Live Session Launcher', 'figures_extracted/p083_1.jpg'),
]

def sheet(batch, out):
    cols, rows = 2, 3
    cw, ch = 680, 430
    W, H = cols*cw, rows*(ch+34)
    canvas = Image.new('RGB', (W,H), 'white')
    d = ImageDraw.Draw(canvas)
    try:
        font = ImageFont.truetype('arial.ttf', 22)
    except:
        font = ImageFont.load_default()
    for idx,(label,path) in enumerate(batch):
        im = Image.open(path).convert('RGB')
        im.thumbnail((cw-16, ch-10))
        col = idx % cols; row = idx // cols
        x = col*cw; y = row*(ch+34)
        d.text((x+8, y+4), label, fill='black', font=font)
        canvas.paste(im, (x + (cw-im.width)//2, y+34 + (ch-im.height)//2))
    canvas.save(out, quality=88)
    print(out, canvas.size)

for i in range(0, len(items), 6):
    sheet(items[i:i+6], f'contact_{i//6+1}.jpg')
