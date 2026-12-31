#!/usr/bin/env python3
"""
MATHERA avatar konseptleri.

Harf formları uydurma değil: kanalın kendi banner'ındaki MATHERA
wordmark'ından piksel seviyesinde ölçülüp temiz vektöre çevrildi.
Ölçülen değerler (cap yüksekliği 100 birime normalize):

  gövde kalınlığı   17.1
  M genişliği      103.7     M diyagonal eğimi 0.90 (dx/dy)
  M iç çentik ucu   %52.2     M kama ucu        %79.3
  Λ genişliği      103.7     Λ iç çentik       %33.8
  ≡ çubuk kalınlığı 15.9     aralık 26.1       genişlik 89.0

Marka renkleri (ekran görüntüsünden örneklendi):
  mavi #0058BE   siyah #26292E   krem #FAF5EA

Not: koordinatlar Python'da ölçeklenip konumlandırılır, SVG `transform`
kullanılmaz. SVG'de `clip-path` elemanın kendi transform'undan etkilenir;
transform'u kaldırmak bölünmüş/aksanlı varyantları güvenilir kılar.
"""

import json
import subprocess
import tempfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path("/home/user/bunadak/brand/avatar")
SCRATCH = Path("/tmp/claude-0/s/450502474065/scratchpad")
CHROME = "/opt/pw-browsers/chromium"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

BLUE, INK, CREAM, GRID = "#0058BE", "#26292E", "#FAF5EA", "#D9C9C2"

# ------------------------------------------------------- ölçülmüş formlar
M_W = A_W = 103.66
E_W = 89.0
DIAG = 0.90                 # M diyagonal eğimi dx/dy
NOTCH_Y, WEDGE_Y = 52.20, 79.27
STEM = 17.07

M_PTS = [(0, 0), (4.88, 0), (51.83, NOTCH_Y), (98.78, 0), (103.66, 0),
         (103.66, 100), (86.59, 100), (86.59, 40.65), (51.83, WEDGE_Y),
         (17.07, 40.65), (17.07, 100), (0, 100)]

A_PTS = [(51.83, 0), (103.66, 100), (87.32, 100), (51.83, 33.78),
         (16.34, 100), (0, 100)]

E_BARS = [(0.0, 15.9), (42.05, 15.9), (84.1, 15.9)]

SIZE = 1024
C = SIZE / 2


def place(pts, tx, ty, s):
    """Normalize noktaları tuval koordinatına taşı -> SVG path."""
    d = " ".join(f"{'M' if i == 0 else 'L'}{tx + x * s:.2f},{ty + y * s:.2f}"
                 for i, (x, y) in enumerate(pts))
    return d + " Z"


def bars_svg(fill, tx, ty, s, w=E_W):
    return "\n  ".join(
        f'<rect x="{tx:.2f}" y="{ty + by * s:.2f}" '
        f'width="{w * s:.2f}" height="{bh * s:.2f}" fill="{fill}"/>'
        for by, bh in E_BARS)


def frame(bg, body, grid=False):
    gr = ""
    if grid:
        step = SIZE / 16
        ls = "".join(
            f'<line x1="{i*step:.1f}" y1="0" x2="{i*step:.1f}" y2="{SIZE}"/>'
            f'<line x1="0" y1="{i*step:.1f}" x2="{SIZE}" y2="{i*step:.1f}"/>'
            for i in range(1, 16))
        gr = f'<g stroke="{GRID}" stroke-width="2" opacity="0.5">{ls}</g>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}" '
            f'width="{SIZE}" height="{SIZE}">\n'
            f'  <rect width="{SIZE}" height="{SIZE}" fill="{bg}"/>\n'
            f'  {gr}\n  {body}\n</svg>\n')


def m_geom(cap_frac=0.50):
    cap = SIZE * cap_frac
    s = cap / 100
    return s, cap, C - M_W * s / 2, C - cap / 2


# ------------------------------------------------------------- konseptler
def c_m_solid(bg=CREAM, ink=INK, grid=False):
    s, cap, tx, ty = m_geom()
    return frame(bg, f'<path d="{place(M_PTS, tx, ty, s)}" fill="{ink}"/>', grid)


def c_m_split():
    """Sol siyah / sağ mavi — mevcut avatarın bölünmüş M fikrini sadeleştirir."""
    s, cap, tx, ty = m_geom()
    d = place(M_PTS, tx, ty, s)
    return frame(CREAM,
                 f'<defs>'
                 f'<clipPath id="L"><rect x="0" y="0" width="{C}" height="{SIZE}"/></clipPath>'
                 f'<clipPath id="R"><rect x="{C}" y="0" width="{C}" height="{SIZE}"/></clipPath>'
                 f'</defs>\n  '
                 f'<path d="{d}" fill="{INK}" clip-path="url(#L)"/>\n  '
                 f'<path d="{d}" fill="{BLUE}" clip-path="url(#R)"/>')


def c_m_wedge():
    """M'nin orta kaması mavi — harf saf kalır, marka rengi girer."""
    s, cap, tx, ty = m_geom()
    d = place(M_PTS, tx, ty, s)
    # kama: çentik ucunun biraz üstünden kama ucuna inen üçgen, M'ye kırpılı
    top = ty + (NOTCH_Y - 14) * s
    half = 26 * s
    tri = (f"M{C - half:.2f},{top:.2f} L{C + half:.2f},{top:.2f} "
           f"L{tx + 51.83 * s:.2f},{ty + WEDGE_Y * s:.2f} Z")
    return frame(CREAM,
                 f'<defs><clipPath id="M"><path d="{d}"/></clipPath></defs>\n  '
                 f'<path d="{d}" fill="{INK}"/>\n  '
                 f'<path d="{tri}" fill="{BLUE}" clip-path="url(#M)"/>')


def c_ma():
    """MΛ bağı — adın ilk iki harfi; Λ markanın imza işareti."""
    cap = SIZE * 0.40
    s = cap / 100
    gap = 10 * s
    total = M_W * s + gap + A_W * s
    x, y = C - total / 2, C - cap / 2
    return frame(CREAM,
                 f'<path d="{place(M_PTS, x, y, s)}" fill="{INK}"/>\n  '
                 f'<path d="{place(A_PTS, x + M_W * s + gap, y, s)}" fill="{BLUE}"/>')


def c_m_bars():
    """M + ≡ : siyah M, altında markanın mavi özdeşlik çubukları."""
    cap = SIZE * 0.42
    s = cap / 100
    bs = (M_W * s) / E_W * 0.84
    bh = 100 * bs
    blk = cap + 0.15 * cap + bh
    y = C - blk / 2
    return frame(CREAM,
                 f'<path d="{place(M_PTS, C - M_W * s / 2, y, s)}" fill="{INK}"/>\n  '
                 + bars_svg(BLUE, C - E_W * bs / 2, y + cap + 0.15 * cap, bs))


CONCEPTS = {
    "1-m-krem":     (c_m_solid, "Sade M - siyah/krem"),
    "2-m-mavi":     (lambda: c_m_solid(bg=BLUE, ink=CREAM), "Sade M - krem/mavi"),
    "3-m-bolunmus": (c_m_split, "Bolunmus M - siyah+mavi"),
    "4-m-kama":     (c_m_wedge, "M - mavi orta kama"),
    "5-ma":         (c_ma, "MA bagi (M + mavi lambda)"),
    "6-m-cubuk":    (c_m_bars, "M + mavi denklik cubuklari"),
}

SIZES = [800, 176, 48, 24]


def render(svgs):
    with tempfile.TemporaryDirectory() as td:
        jobs = []
        for name, svg in svgs.items():
            p = Path(td) / f"{name}.svg"
            p.write_text(svg)
            for sz in SIZES:
                jobs.append({"svg": str(p), "size": sz,
                             "out": str(SCRATCH / f"r-{name}-{sz}.png")})
        js = Path(td) / "r.js"
        js.write_text("""
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const b = await chromium.launch({ executablePath: process.env.CHROME,
                                    args: ['--no-sandbox'] });
  for (const j of jobs) {
    const p = await b.newPage({ viewport: { width: j.size, height: j.size } });
    const svg = fs.readFileSync(j.svg, 'utf8')
      .replace(/width="\\d+" height="\\d+"/, `width="${j.size}" height="${j.size}"`);
    await p.setContent(`<body style="margin:0">${svg}</body>`);
    await p.screenshot({ path: j.out });
    await p.close();
  }
  await b.close();
})();
""")
        jp = Path(td) / "jobs.json"
        jp.write_text(json.dumps(jobs))
        subprocess.run(["node", str(js), str(jp)], check=True,
                       env={"NODE_PATH": "/opt/node-tools/node_modules",
                            "PLAYWRIGHT_BROWSERS_PATH": "/opt/pw-browsers",
                            "CHROME": CHROME,
                            "PATH": "/usr/bin:/bin:/usr/local/bin:/opt/node22/bin"})


def circle(img):
    m = Image.new("L", img.size, 0)
    ImageDraw.Draw(m).ellipse([0, 0, img.size[0] - 1, img.size[1] - 1], fill=255)
    return m


def contact_sheet():
    cell, pad, strip = 300, 36, 210
    cols = 3
    rows = (len(CONCEPTS) + cols - 1) // cols
    Wd = cols * (cell + strip + pad) + pad
    Ht = rows * (cell + 62) + pad
    sheet = Image.new("RGB", (Wd, Ht), (24, 24, 27))
    d = ImageDraw.Draw(sheet)
    f = ImageFont.truetype(FONT, 17)
    fs = ImageFont.truetype(FONT, 14)

    for i, (name, (_, label)) in enumerate(CONCEPTS.items()):
        cx = pad + (i % cols) * (cell + strip + pad)
        cy = pad + (i // cols) * (cell + 62)

        big = Image.open(SCRATCH / f"r-{name}-800.png").resize((cell, cell), Image.LANCZOS)
        sheet.paste(big, (cx, cy), circle(big))
        d.text((cx + 2, cy + cell + 16), f"{name}  -  {label}", fill=(225, 225, 230), font=f)

        sy = cy + 18
        for sz, cap in [(176, "176 px  kanal sayfasi"),
                        (48, "48 px  video alti"),
                        (24, "24 px  yorum")]:
            im = Image.open(SCRATCH / f"r-{name}-{sz}.png")
            sheet.paste(im, (cx + cell + 26, sy), circle(im))
            d.text((cx + cell + 26 + sz + 12, sy + sz // 2 - 8), cap,
                   fill=(155, 155, 163), font=fs)
            sy += sz + 20

    sheet.save(OUT / "00-kontakt-sayfasi.png")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    SCRATCH.mkdir(parents=True, exist_ok=True)
    svgs = {n: fn() for n, (fn, _) in CONCEPTS.items()}
    for n, svg in svgs.items():
        (OUT / f"{n}.svg").write_text(svg)
    render(svgs)
    for n in svgs:
        Image.open(SCRATCH / f"r-{n}-800.png").save(OUT / f"{n}.png")
    contact_sheet()
    print(f"{len(CONCEPTS)} konsept + kontakt sayfasi -> {OUT}")


if __name__ == "__main__":
    main()
