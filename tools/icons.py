# Рисует иконки: край грифа с блинами 25, 20, 15 и 5 кг
from pathlib import Path
from PIL import Image, ImageDraw

S = 2048
img = Image.new("RGB", (S, S), "#14181b")
d = ImageDraw.Draw(img)


def box(x, w, h, color, r=36):
    d.rounded_rectangle([x, S / 2 - h / 2, x + w, S / 2 + h / 2], r, fill=color)


box(-100, 1850, 110, "#a3adb5")
box(430, 80, 250, "#c9d1d6", 24)
x = 530
for w, h, c in [(250, 1180, "#d02b35"), (250, 1180, "#2f70e0"), (220, 980, "#f3bd16"), (150, 640, "#ffffff")]:
    box(x, w, h, c)
    x += w + 22

out = Path(__file__).parent.parent / "icons"
for n in (180, 192, 512):
    img.resize((n, n), Image.LANCZOS).save(out / f"icon-{n}.png", optimize=True)
