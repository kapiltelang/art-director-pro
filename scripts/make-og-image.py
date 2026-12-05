#!/usr/bin/env python3
"""Compose public/og-image.jpg (1200x630) from the real AI sample thumbnails."""
from __future__ import annotations

from pathlib import Path

from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "og-image.jpg"
W, H = 1200, 630
BG = (13, 12, 16)
GOLD = (217, 178, 111)
GOLD2 = (240, 213, 156)
CREAM = (239, 230, 214)
MUTED = (196, 188, 176)
SHADOW = (0, 0, 0)

# A colourful, globally mixed, clearly SFW set that reads well at card size.
TILES = [
    "style/style.ukiyoe.webp",
    "style/style.artdeco.webp",
    "artist/artist.klimt.webp",
    "artist/artist.hokusai.webp",
    "artist/artist.vangogh.webp",
    "style/style.alebrije.webp",
    "artist/artist.mucha.webp",
    "artist/artist.okeeffe.webp",
    "preset/diwali.webp",
]

FONT_DIR = Path("/usr/share/fonts/truetype/sand-box/google")
TMP = Path("/tmp/adp-og-fonts")


def inst(src: Path, dest: Path, **axes: float) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if not dest.exists():
        font = TTFont(str(src))
        instantiateVariableFont(font, axes, inplace=True)
        font.save(str(dest))
    return dest


def fonts():
    cg = FONT_DIR / "Cormorant Garamond" / "CormorantGaramond-VariableFont_wght.ttf"
    inter = FONT_DIR / "Inter" / "Inter-VariableFont_opsz,wght.ttf"
    display = ImageFont.truetype(str(inst(cg, TMP / "cg-700.ttf", wght=700)), 152)
    subtitle = ImageFont.truetype(str(inst(inter, TMP / "inter-500.ttf", wght=500, opsz=24)), 28)
    return display, subtitle


def rounded(im: Image.Image, radius: int) -> Image.Image:
    im = im.convert("RGBA")
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, *im.size), radius=radius, fill=255)
    im.putalpha(mask)
    return im


def drop_shadow(im: Image.Image, blur: int = 18, offset: tuple[int, int] = (0, 10), alpha: int = 160) -> Image.Image:
    w, h = im.size
    pad = blur * 2 + max(abs(offset[0]), abs(offset[1])) + 4
    canvas = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    sh = Image.new("RGBA", im.size, (0, 0, 0, alpha))
    sh.putalpha(im.split()[-1].point(lambda p: int(p * alpha / 255)))
    canvas.paste(sh, (pad + offset[0], pad + offset[1]), sh)
    canvas = canvas.filter(ImageFilter.GaussianBlur(blur))
    canvas.alpha_composite(im, (pad, pad))
    return canvas


def spaced(draw: ImageDraw.ImageDraw, xy, text: str, font, fill, tracking: float, stroke_fill=None, stroke_width=0):
    """Draw text with added letter-spacing (pixels between glyphs). Returns the right edge."""
    x, y = xy
    for i, ch in enumerate(text):
        draw.text((x, y), ch, font=font, fill=fill, stroke_fill=stroke_fill, stroke_width=stroke_width)
        x += font.getlength(ch) + tracking
    return x


def text_width(font, text: str, tracking: float) -> float:
    if not text:
        return 0
    return sum(font.getlength(ch) for ch in text) + tracking * (len(text) - 1)


def glow_text(base: Image.Image, xy, text, font, fill, tracking, glow_color, glow=18):
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    spaced(d, xy, text, font, glow_color + (255,), tracking)
    layer = layer.filter(ImageFilter.GaussianBlur(glow))
    # intensify glow by compositing twice
    base.alpha_composite(layer)
    base.alpha_composite(layer)
    d = ImageDraw.Draw(base)
    spaced(d, xy, text, font, fill, tracking)


def main():
    display, subtitle = fonts()
    canvas = Image.new("RGBA", (W, H), BG + (255,))

    # Soft gold glow behind the wordmark, very faint radial wash on the right.
    wash = Image.new("RGB", (W, H), BG)
    wd = ImageDraw.Draw(wash)
    # approximate radials with ellipses
    for i, (box, color) in enumerate([
        ((-120, 80, 620, 560), (32, 27, 22)),
        ((540, -40, 1320, 720), (24, 20, 26)),
    ]):
        overlay = Image.new("RGB", (W, H), BG)
        ImageDraw.Draw(overlay).ellipse(box, fill=color)
        overlay = overlay.filter(ImageFilter.GaussianBlur(90))
        wash = Image.blend(wash, overlay, 0.55)
    canvas = Image.composite(wash.convert("RGBA"), canvas, Image.new("L", (W, H), 255)).convert("RGBA")

    # --- collage, right side ---
    cols, rows = 3, 3
    tile = 196
    gap = 14
    radius = 22
    grid_w = cols * tile + (cols - 1) * gap
    grid_h = rows * tile + (rows - 1) * gap
    right_margin = 48
    top = (H - grid_h) // 2
    left = W - right_margin - grid_w

    # gold hairline frame behind the grid
    frame = Image.new("RGBA", (grid_w + 28, grid_h + 28), (0, 0, 0, 0))
    fd = ImageDraw.Draw(frame)
    fd.rounded_rectangle((0, 0, frame.size[0] - 1, frame.size[1] - 1), radius=28, outline=GOLD + (70,), width=1)
    canvas.alpha_composite(frame, (left - 14, top - 14))

    for i, rel in enumerate(TILES):
        r, c = divmod(i, cols)
        # wait, I used divmod backwards if i goes row-major: row = i // cols, col = i % cols
        r, c = i // cols, i % cols
        path = ROOT / "public" / "thumbs" / rel
        im = Image.open(path).convert("RGB")
        # cover-crop to square
        side = min(im.size)
        cx, cy = im.size[0] // 2, im.size[1] // 2
        im = im.crop((cx - side // 2, cy - side // 2, cx - side // 2 + side, cy - side // 2 + side))
        im = im.resize((tile, tile), Image.Resampling.LANCZOS)
        im = rounded(im, radius)
        # inner gold rim
        rim = Image.new("RGBA", (tile, tile), (0, 0, 0, 0))
        ImageDraw.Draw(rim).rounded_rectangle((0, 0, tile - 1, tile - 1), radius=radius, outline=GOLD + (110,), width=2)
        im = Image.alpha_composite(im, rim)
        card = drop_shadow(im, blur=16, offset=(0, 8), alpha=150)
        # drop_shadow pads the image; align so the tile itself sits at (left, top)
        pad = (card.size[0] - tile) // 2
        x = left + c * (tile + gap) - pad
        y = top + r * (tile + gap) - pad
        canvas.alpha_composite(card, (x, y))

    # Soft fade so the leftmost tiles dissolve into the typography panel
    fade_w = 220
    fade = Image.new("L", (fade_w, H), 0)
    fd = ImageDraw.Draw(fade)
    for x in range(fade_w):
        # 255 = keep dark panel, 0 = show collage
        t = x / (fade_w - 1)
        # smootherstep
        s = t * t * (3 - 2 * t)
        fd.line([(x, 0), (x, H)], fill=int(255 * (1 - s)))
    panel = Image.new("RGBA", (W, H), BG + (255,))
    # only apply fade in the overlap zone starting a bit left of the grid
    origin = max(0, left - 80)
    mask = Image.new("L", (W, H), 0)
    mask.paste(fade, (origin, 0))
    # left of origin is fully the dark panel; right of origin+fade_w is fully collage
    ImageDraw.Draw(mask).rectangle((0, 0, origin, H), fill=255)
    canvas = Image.composite(panel, canvas, mask)

    # --- typography ---
    d = ImageDraw.Draw(canvas)
    pad_x = 72
    # Measure block to vertically center it in the left panel (up to the fade)
    tracking_art = 6
    art_w = text_width(display, "Art", tracking_art)
    x_w = text_width(display, "X", 0)
    word_w = art_w + 2 + x_w  # 2 px between t and X
    # ascent for display font
    _ascent, _descent = display.getmetrics()
    art_h = _ascent + _descent

    line1 = "Art Director Pro · Free AI art prompt studio"
    # Two lines so the subtitle stays readable at WhatsApp/X card size.
    line1, line2 = "Art Director Pro", "Free AI art prompt studio"
    gap_sub = 8

    # diamond + wordmark + rule + two-line subtitle
    diamond = 22
    block_h = 18 + diamond + 22 + art_h + 18 + 2 + 22 + 15 + 28 + gap_sub + 28
    # The left panel usable width is ~ left (grid) minus fade; typography lives in 0..520
    by = (H - block_h) // 2 - 6

    # diamond mark with glow
    dy = by
    cx, cy = pad_x + 11, dy + 14
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    pts = [(cx, cy - 14), (cx + 14, cy), (cx, cy + 14), (cx - 14, cy)]
    gd.polygon(pts, fill=GOLD + (255,))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(10)))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(4)))
    ImageDraw.Draw(canvas).polygon(pts, fill=GOLD + (255,))

    # Wordmark
    ty = dy + 18 + diamond + 10
    glow_text(canvas, (pad_x, ty), "Art", display, CREAM + (255,), tracking_art, (239, 230, 214), glow=8)
    # X in gold, slightly tighter against t
    xx = pad_x + art_w + 2
    glow_text(canvas, (xx, ty), "X", display, GOLD + (255,), 0, GOLD, glow=14)

    # gold rule
    rule_y = ty + art_h + 10
    ImageDraw.Draw(canvas).rectangle((pad_x, rule_y, pad_x + 72, rule_y + 2), fill=GOLD + (220,))

    # subtitle
    sy = rule_y + 22
    d = ImageDraw.Draw(canvas)
    d.text((pad_x, sy), line1, font=subtitle, fill=CREAM + (235,))
    d.text((pad_x, sy + 28 + gap_sub), line2, font=subtitle, fill=MUTED + (255,))

    # hairline border around the whole card
    inset = 0
    ImageDraw.Draw(canvas).rectangle((inset, inset, W - 1 - inset, H - 1 - inset), outline=(217, 178, 111, 50), width=1)

    rgb = canvas.convert("RGB")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    rgb.save(OUT, "JPEG", quality=90, optimize=True, subsampling=0)
    size = OUT.stat().st_size
    print(f"wrote {OUT} {W}x{H} {size} bytes ({size/1024:.1f} KB)")
    # also a png preview for visual QA (not shipped)
    rgb.save("/tmp/og-image-preview.png")


if __name__ == "__main__":
    main()
