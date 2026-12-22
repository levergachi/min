#!/usr/bin/env python3
"""평단 아파트 비주얼용 알파 컷아웃 에셋 생성 (assets/top3/apt/*.webp).

원본 `assets/top3/` WebP 20종은 크림 단색 배경(#F9F2DF 계열)이라 밤하늘 네이비(#1E2D4F)
위에 그대로 얹으면 크림 사각형이 남습니다. 가장자리와 이어진 크림 배경만 지워 알파를 만들고,
창문(05a/05b)은 카드 테두리를 잘라 낸 안쪽 창틀만 남깁니다.

  python3 tools/cutout_apt.py [--src ../../work/antcity2d_assets_top3/png] [--out assets/top3/apt]
"""
import argparse, os
import numpy as np
from PIL import Image
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
JOBS = [
    # (원본, 결과, 안쪽 크롭 비율, 목표 너비 px)
    ('03_apt_elevator_car.png', 'elevator_car.webp', 0.0, 128),
    ('04_apt_rooftop_bonjeon_port.png', 'rooftop_port.webp', 0.0, 200),
    ('06_boat_bonjeon_main.png', 'boat.webp', 0.0, 140),
    ('05a_apt_window_on.png', 'window_on.webp', 0.16, 96),
    ('05b_apt_window_off.png', 'window_off.webp', 0.16, 96),
]


def cutout(im, margin=0.0, tol=38.0):
    arr = np.array(im.convert('RGB')).astype(np.int16)
    h, w, _ = arr.shape
    mx, my = int(w * margin), int(h * margin)
    a = arr[my:h - my, mx:w - mx]
    bgc = np.median(np.concatenate([a[0, :], a[-1, :], a[:, 0], a[:, -1]]), axis=0).astype(np.int16)
    dist = np.sqrt(((a.astype(float) - bgc) ** 2).sum(axis=2))
    near = dist < tol
    lbl, _ = ndimage.label(near)
    border = np.unique(np.concatenate([lbl[0, :], lbl[-1, :], lbl[:, 0], lbl[:, -1]]))
    border = border[border != 0]
    mask = np.isin(lbl, border)
    alpha = np.where(mask, 0, 255).astype(np.uint8)
    out = Image.fromarray(np.dstack([a.astype(np.uint8), alpha]), 'RGBA')
    bb = out.getbbox()
    return out.crop(bb) if bb else out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', default=os.path.join(HERE, '..', '..', '..', 'work', 'antcity2d_assets_top3', 'png'))
    ap.add_argument('--out', default=os.path.join(HERE, '..', 'assets', 'top3', 'apt'))
    args = ap.parse_args()
    os.makedirs(args.out, exist_ok=True)
    for src_name, out_name, margin, tw in JOBS:
        path = os.path.join(args.src, src_name)
        if not os.path.exists(path):
            path = os.path.join(HERE, '..', 'assets', 'top3', src_name.replace('.png', '.webp'))
        im = Image.open(path)
        cut = cutout(im, margin)
        if cut.width > tw:
            cut = cut.resize((tw, max(1, round(cut.height * tw / cut.width))), Image.LANCZOS)
        dst = os.path.join(args.out, out_name)
        cut.save(dst, 'WEBP', quality=88, method=6)
        print(f'{out_name}: {cut.size[0]}x{cut.size[1]} · {os.path.getsize(dst)}B')


if __name__ == '__main__':
    main()
