"""生成 tabBar 图标（81x81 PNG），4 倍超采样后缩放以获得平滑边缘。
用法: python tools/make-tabbar-icons.py
输出: static/tabbar/{home,recipe,exercise,plan,user}.png 与 *_active.png
"""
from PIL import Image, ImageDraw
import os

SIZE = 81
SS = 4                      # 超采样倍数
W = SIZE * SS
GRAY = (153, 153, 153, 255)
PURPLE = (102, 126, 234, 255)
STROKE = int(W * 0.075)     # 线宽

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'static', 'tabbar')
os.makedirs(OUT, exist_ok=True)


def new_canvas():
    img = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    return img, ImageDraw.Draw(img)


def home(d, c):
    # 屋顶
    d.line([(0.13 * W, 0.48 * W), (0.5 * W, 0.14 * W), (0.87 * W, 0.48 * W)],
           fill=c, width=STROKE, joint='curve')
    # 墙体
    d.line([(0.22 * W, 0.44 * W), (0.22 * W, 0.85 * W), (0.78 * W, 0.85 * W), (0.78 * W, 0.44 * W)],
           fill=c, width=STROKE, joint='curve')
    # 门
    d.line([(0.42 * W, 0.85 * W), (0.42 * W, 0.63 * W), (0.58 * W, 0.63 * W), (0.58 * W, 0.85 * W)],
           fill=c, width=STROKE, joint='curve')


def recipe(d, c):
    # 碗
    d.arc([(0.15 * W), (0.30 * W), (0.85 * W), (0.95 * W)], start=0, end=180, fill=c, width=STROKE)
    d.line([(0.15 * W, 0.62 * W), (0.85 * W, 0.62 * W)], fill=c, width=STROKE)
    # 热气
    d.arc([(0.32 * W), (0.12 * W), (0.44 * W), (0.32 * W)], start=200, end=20, fill=c, width=STROKE)
    d.arc([(0.50 * W), (0.10 * W), (0.62 * W), (0.30 * W)], start=200, end=20, fill=c, width=STROKE)
    d.arc([(0.68 * W), (0.12 * W), (0.80 * W), (0.32 * W)], start=200, end=20, fill=c, width=STROKE)


def exercise(d, c):
    # 哑铃：中间横杆 + 两侧配重
    d.line([(0.26 * W, 0.5 * W), (0.74 * W, 0.5 * W)], fill=c, width=STROKE)
    d.rounded_rectangle([(0.14 * W), (0.36 * W), (0.27 * W), (0.64 * W)], radius=STROKE * 0.6,
                        outline=c, width=STROKE)
    d.rounded_rectangle([(0.73 * W), (0.36 * W), (0.86 * W), (0.64 * W)], radius=STROKE * 0.6,
                        outline=c, width=STROKE)
    d.rounded_rectangle([(0.07 * W), (0.43 * W), (0.15 * W), (0.57 * W)], radius=STROKE * 0.5,
                        outline=c, width=STROKE)
    d.rounded_rectangle([(0.85 * W), (0.43 * W), (0.93 * W), (0.57 * W)], radius=STROKE * 0.5,
                        outline=c, width=STROKE)


def plan(d, c):
    # 夹板
    d.rounded_rectangle([(0.18 * W), (0.17 * W), (0.82 * W), (0.88 * W)], radius=STROKE,
                        outline=c, width=STROKE)
    # 顶部夹子
    d.rounded_rectangle([(0.37 * W), (0.09 * W), (0.63 * W), (0.24 * W)], radius=STROKE * 0.5,
                        outline=c, width=STROKE)
    # 三条待办
    for y in (0.42, 0.56, 0.70):
        d.line([(0.32 * W, y * W), (0.68 * W, y * W)], fill=c, width=int(STROKE * 0.8))


def user(d, c):
    # 头
    d.ellipse([(0.34 * W), (0.14 * W), (0.66 * W), (0.46 * W)], outline=c, width=STROKE)
    # 肩
    d.arc([(0.18 * W), (0.46 * W), (0.82 * W), (1.12 * W)], start=180, end=360, fill=c, width=STROKE)


ICONS = {'home': home, 'recipe': recipe, 'exercise': exercise, 'plan': plan, 'user': user}

for name, fn in ICONS.items():
    for suffix, color in (('', GRAY), ('_active', PURPLE)):
        img, d = new_canvas()
        fn(d, color)
        img = img.resize((SIZE, SIZE), Image.LANCZOS)
        path = os.path.join(OUT, f'{name}{suffix}.png')
        img.save(path)
        print('written', path)
