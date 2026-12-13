"""Find callout numbers in exploded-view WebPs: digit-sized blobs -> tokens -> tesseract per token.

Writes each figure's `callouts` ({ref: [[x, y], ...]}, normalized 0-1) into the catalogue JSON.
Requires: tesseract, numpy, pillow, scipy.  Usage: python3 scripts/callouts.py [FIG ...]"""
import json, subprocess, sys, os, tempfile
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage

D = os.path.join(os.path.dirname(__file__), '..', 'public', 'data', 'partes')
CAT = os.path.join(os.path.dirname(__file__), '..', 'public', 'data', 'catalogo-partes.parts.json')
TMP = tempfile.mkdtemp(prefix='callouts-')


def tokens(img):
    a = np.asarray(img.convert('L')) < 140
    # Detach digits from leader lines: drop long thin horizontal/vertical runs.
    lines = ndimage.binary_opening(a, structure=np.ones((1, 17))) | ndimage.binary_opening(a, structure=np.ones((26, 1)))
    a = a & ~lines
    lab, n = ndimage.label(a, structure=np.ones((3, 3)))
    boxes = []
    for i, sl in enumerate(ndimage.find_objects(lab), 1):
        h = sl[0].stop - sl[0].start
        w = sl[1].stop - sl[1].start
        if 11 <= h <= 30 and 3 <= w <= 24:
            fill = (lab[sl] == i).mean()
            if 0.15 <= fill <= 0.85:
                boxes.append([sl[1].start, sl[0].start, sl[1].stop, sl[0].stop])
    boxes.sort()
    groups = []
    for b in boxes:
        for g in groups:
            x0, y0, x1, y1 = g
            ov = min(y1, b[3]) - max(y0, b[1])
            if ov > 0.6 * min(y1 - y0, b[3] - b[1]) and -2 <= b[0] - x1 <= 7:
                g[:] = [x0, min(y0, b[1]), max(x1, b[2]), max(y1, b[3])]
                break
        else:
            groups.append(list(b))
    return [g for g in groups if g[2] - g[0] <= 60]


def ocr(img, g, key, refs):
    x0, y0, x1, y1 = g
    p = 6
    crop = img.convert('L').crop((x0 - p, y0 - p, x1 + p, y1 + p))
    crop = crop.resize((crop.width * 4, crop.height * 4), Image.LANCZOS)
    path = os.path.join(TMP, key + '.png')
    crop.save(path)
    out = ''
    for psm in ('7', '8', '10'):  # line, word, then single character: bold lone digits often need 10
        out = subprocess.run(['tesseract', path, '-', '--psm', psm, '-c', 'tessedit_char_whitelist=0123456789'],
                             capture_output=True, text=True).stdout.strip()
        if out in refs:
            break
    return out


def figure(fig):
    img = Image.open(os.path.join(D, fig['fig'] + '.webp')).convert('RGB')
    W, H = img.size
    # Variant refs like "3-1" are drawn as plain "3", so accept the base number too.
    refs = {it['ref'] for it in fig['items']} | {it['ref'].split('-')[0] for it in fig['items']}
    found = {}
    for k, g in enumerate(tokens(img)):
        txt = ocr(img, g, f"{fig['fig']}-{k}", refs)
        w, h = g[2] - g[0], g[3] - g[1]
        if len(txt) == 1 and w > 0.85 * h:  # a lone digit is taller than wide (drops letters like FWD's D)
            continue
        if txt in refs:
            cx, cy = (g[0] + g[2]) / 2 / W, (g[1] + g[3]) / 2 / H
            found.setdefault(txt, []).append([round(cx, 4), round(cy, 4)])
    return fig['fig'], found, len(refs)


if __name__ == '__main__':
    cat = json.load(open(CAT))
    only = sys.argv[1:]
    figs = [f for f in cat['figures'] if not only or f['fig'] in only]
    with ThreadPoolExecutor(8) as ex:
        res = list(ex.map(figure, figs))
    out = {}
    for fig, found, nrefs in res:
        out[fig] = found
        print(f"{fig}: {len(found)}/{nrefs} refs  {sorted(found, key=lambda r: (len(r), r))}", file=sys.stderr)
    for f in cat['figures']:
        if f['fig'] in out:
            f['callouts'] = out[f['fig']]
    json.dump(cat, open(CAT, 'w'), ensure_ascii=False, separators=(',', ':'))
