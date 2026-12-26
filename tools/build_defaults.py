"""art-src/의 원본 그림을 잘라 assets/sample/의 견본 그림과 js/samples.js를 만듭니다.

    python3 tools/build_defaults.py

- hero.png      : 포즈 5개가 가로로 놓인 캐릭터 시트 (흰 바탕)
- obstacles.png : 장애물 4개가 가로로 놓인 시트 (흰 바탕)
- items.png     : 아이템 2개(점수, 회복)가 가로로 놓인 시트 (흰 바탕)
- bg-*.png      : 배경 그림
"""
import base64, io, json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'art-src')
POSES = ['idle', 'attack', 'jump', 'crouch', 'dodge']
OBS = ['attack', 'jump', 'crouch', 'dodge']
RUN_TOTAL = 7          # hero-run.png에 그려진 장 수
RUN_PICK = [0, 1, 2, 6]  # 그중 쓰는 장 (뻗기, 디딤, 모으기, 밀기)


def cut_white(im, tol=42, hole_tol=14, hole_min=750):
    """가장자리에서 이어진 흰 바탕을 지우고, 안쪽에 갇힌 큰 순백 구멍도 지웁니다.

    눈 흰자나 이처럼 작은 흰 부분(hole_min보다 작은 것)은 그림의 일부라서 남깁니다.
    """
    a = np.asarray(im.convert('RGB')).astype(np.int32)
    dist = np.sqrt(((a - 255) ** 2).sum(axis=2))
    near = dist < tol
    lab, n = ndimage.label(near)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    gone = np.isin(lab, border[border > 0])
    # 팔 사이처럼 갇힌 순백
    pure = (dist < hole_tol) & ~gone
    lab2, n2 = ndimage.label(pure)
    if n2:
        sizes = ndimage.sum(pure, lab2, range(1, n2 + 1))
        big = np.where(sizes >= hole_min)[0] + 1
        gone |= np.isin(lab2, big)
    alpha = np.where(gone, 0, 255).astype(np.float32)
    # 테두리 한 줄은 바탕과의 거리만큼만 남겨 흰 테가 생기지 않게
    edge = ndimage.binary_dilation(gone, iterations=2) & ~gone
    alpha[edge] = np.clip(dist[edge] / (tol * 2.4), 0.2, 1) * 255
    out = np.dstack([a.astype(np.uint8), alpha.astype(np.uint8)])
    return Image.fromarray(out)


def pieces(im, want, grow=None):
    """떨어져 있는 덩어리를 왼쪽부터 want개 찾아 상자로 돌려줍니다."""
    alpha = np.asarray(im)[:, :, 3] > 60
    grow = grow or max(3, im.width // 260)
    lab, n = ndimage.label(ndimage.binary_dilation(alpha, iterations=grow))
    boxes = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        ys, xs = sl
        part = alpha[sl] & (lab[sl] == i + 1)
        if not part.any():
            continue
        yy, xx = np.where(part)
        boxes.append([xs.start + xx.min(), ys.start + yy.min(), xs.start + xx.max() + 1, ys.start + yy.max() + 1, int(part.sum())])
    boxes.sort(key=lambda b: -b[4])
    boxes = sorted(boxes[:want], key=lambda b: b[0])
    if len(boxes) != want:
        sys.exit('조각 %d개를 찾아야 하는데 %d개를 찾았습니다.' % (want, len(boxes)))
    return boxes


def png_url(im):
    buf = io.BytesIO()
    im.save(buf, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


def crop(im, box, max_h):
    c = im.crop(box[:4])
    k = min(1, max_h / c.height, max_h * 2.4 / c.width)
    if k < 1:
        c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
    return c


OUT = os.path.join(ROOT, 'assets', 'sample')


def sheet(name, prefix, keys, max_h, hole_min=750):
    im = cut_white(Image.open(os.path.join(SRC, name)), hole_min=hole_min)
    out = {}
    for key, box in zip(keys, pieces(im, len(keys))):
        c = crop(im, box, max_h)
        fn = '%s-%s.png' % (prefix, key)
        c.save(os.path.join(OUT, fn), 'PNG', optimize=True)
        out[key] = {'file': fn, 'sh': int(box[3] - box[1])}
        print(name, key, [int(v) for v in box[:4]], c.size)
    return out


# 배경: (파일, 이름, 땅이 시작하는 높이 비율, 색)
BGS = [
    ('bg-city', '네온 시티', 522 / 714, {'sky1': '#1b1440', 'sky2': '#c2528b', 'ground': '#2a2338', 'accent': '#d8a4ff'}),
    ('bg-forest', '숲길', 535 / 714, {'sky1': '#5db7f5', 'sky2': '#d9f1ff', 'ground': '#a9773f', 'accent': '#ffd84a'}),
    ('bg-space', '달 기지', 541 / 714, {'sky1': '#070b1c', 'sky2': '#12314a', 'ground': '#2c2f36', 'accent': '#4fe3d6'}),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    m = {
        'hero': sheet('hero.png', 'hero', POSES, 320),
        'obstacles': sheet('obstacles.png', 'ob', OBS, 210),
        'items': sheet('items.png', 'item', ['score', 'heal'], 150, hole_min=10 ** 9),
        'bgs': [],
    }
    # 달리기 동작: 두 줄로 나온 시트에서 동작이 이어지는 장만 골라, 머리 높이를 맞춰 자름
    run = cut_white(Image.open(os.path.join(SRC, 'hero-run.png')))
    boxes = pieces(run, RUN_TOTAL, 2)
    mid = run.height / 2
    rows = [sorted([b for b in boxes if b[1] < mid], key=lambda b: b[0]), sorted([b for b in boxes if b[1] >= mid], key=lambda b: b[0])]
    order = rows[0] + rows[1]
    tops = {id(b): min(q[1] for q in row) for row in rows for b in row}
    picked = [order[i] for i in RUN_PICK]
    span = max(b[3] - tops[id(b)] for b in picked)
    m['run'] = []
    strip = []
    for i, b in enumerate(picked):
        t = tops[id(b)]
        c = crop(run, [b[0], t, b[2], t + span], 320)
        fn = 'hero-run-%d.png' % (i + 1)
        c.save(os.path.join(OUT, fn), 'PNG', optimize=True)
        m['run'].append(fn)
        strip.append(run.crop((b[0], t, b[2], t + span)))
    m['runScale'] = round(span / max(b[3] - b[1] for b in picked), 3)
    print('run', len(picked), m['runScale'])
    # 가이드용 달리기 견본 시트 (고른 장을 한 줄로)
    sw, sh2 = 2752, 1548
    sheet_im = Image.new('RGB', (sw, sh2), (255, 255, 255))
    cell = sw // len(strip)
    for i, c in enumerate(strip):
        k = min((cell - 80) / c.width, (sh2 - 500) / c.height)
        c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
        sheet_im.paste(c, (i * cell + (cell - c.width) // 2, (sh2 - c.height) // 2), c)
    os.makedirs(os.path.join(ROOT, 'assets', 'guide'), exist_ok=True)
    sheet_im.resize((1376, 774), Image.LANCZOS).save(os.path.join(ROOT, 'assets', 'guide', 'run-sheet.jpg'), 'JPEG', quality=84, optimize=True)
    for name, label, frac, colors in BGS:
        bg = Image.open(os.path.join(SRC, name + '.png')).convert('RGB')
        # 땅이 시작하는 줄이 화면 높이의 77.8%(540 중 420)에 오도록 아래를 잘라 냄
        keep = min(bg.height, round(bg.height * frac / (420 / 540)))
        bg = bg.crop((0, 0, bg.width, keep))
        bg = bg.resize((round(bg.width * 1080 / bg.height), 1080), Image.LANCZOS)
        bg.save(os.path.join(OUT, name + '.jpg'), 'JPEG', quality=86, optimize=True, progressive=True)
        bg.resize((320, 180), Image.LANCZOS).save(os.path.join(OUT, name + '-thumb.jpg'), 'JPEG', quality=80)
        m['bgs'].append(dict(id=name, name=label, file=name + '.jpg', thumb=name + '-thumb.jpg', **colors))
        print(name, bg.size)
    # 가이드에 보여 줄 견본 시트
    gdir = os.path.join(ROOT, 'assets', 'guide')
    os.makedirs(gdir, exist_ok=True)
    for name, src in [('hero', 'hero'), ('obstacles', 'obstacles'), ('items', 'items')]:
        im = Image.open(os.path.join(SRC, src + '.png')).convert('RGB')
        im.resize((1376, round(im.height * 1376 / im.width)), Image.LANCZOS).save(os.path.join(gdir, name + '-sheet.jpg'), 'JPEG', quality=84, optimize=True)
    path = os.path.join(ROOT, 'js', 'samples.js')
    with open(path, 'w', encoding='utf-8') as f:
        f.write('/* tools/build_defaults.py가 만든 파일입니다. 직접 고치지 마세요. */\nwindow.SAMPLES = ')
        json.dump(m, f, ensure_ascii=False, indent=1)
        f.write(';\n')
    print('wrote', path)


if __name__ == '__main__':
    main()
