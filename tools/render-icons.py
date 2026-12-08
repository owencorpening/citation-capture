#!/usr/bin/env python3
"""Rebuild the icon PNGs and the preview sheet from the SVG sources.

Only needed when an icon SVG changes. Needs cairosvg and Pillow
(python3 -m pip install cairosvg Pillow). Run from the repo root:

    python3 tools/render-icons.py

Sources (extension/icons/):
  icon.svg        master tile from the brand kit, used for 48, 128 and the store logo
  icon-small.svg  hand-tuned tile for 32 px
  icon-16.svg     pixel-drawn tile for 16 px
Outputs: extension/icons/icon-{16,32,48,128}.png,
         docs/store/edge-logo-300.png, docs/store/icon-preview.png
"""
import os
import cairosvg
from PIL import Image, ImageDraw, ImageFont

ICONS = "extension/icons/"
STORE = "docs/store/"


def render():
    jobs = [("icon-16.svg", ICONS + "icon-16.png", 16),
            ("icon-small.svg", ICONS + "icon-32.png", 32),
            ("icon.svg", ICONS + "icon-48.png", 48),
            ("icon.svg", ICONS + "icon-128.png", 128),
            ("icon.svg", STORE + "edge-logo-300.png", 300)]
    os.makedirs(STORE, exist_ok=True)
    for src, out, size in jobs:
        cairosvg.svg2png(url=ICONS + src, write_to=out, output_width=size, output_height=size)


def font(size):
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def preview():
    icons = {s: Image.open(f"{ICONS}icon-{s}.png").convert("RGBA") for s in (16, 32, 48, 128)}
    logo = Image.open(STORE + "edge-logo-300.png").convert("RGBA")
    big, small = font(16), font(13)
    bgs = [("Light toolbar", "#FFFFFF", "#1F1F1F"), ("Light grey toolbar", "#DEE1E6", "#1F1F1F"),
           ("Dark toolbar", "#35363A", "#E8EAED"), ("Dark page", "#202124", "#E8EAED")]
    W, rowh = 1280, 200
    sheet = Image.new("RGBA", (W, 60 + rowh * len(bgs) + 340), "#F4F1EA")
    dr = ImageDraw.Draw(sheet)
    dr.text((24, 18), "Citation Capture icons: actual size, then 16 and 32 px enlarged", fill="#1E2226", font=big)
    y = 60
    for name, bg, fg in bgs:
        dr.rectangle([0, y, W, y + rowh - 10], fill=bg)
        dr.text((24, y + 10), name, fill=fg, font=small)
        x = 24
        for s in (16, 32, 48, 128):
            sheet.alpha_composite(icons[s], (x, y + 40 + (128 - s)))
            dr.text((x, y + 176), f"{s} px", fill=fg, font=small)
            x += max(s, 40) + 40
        for k, (s, label) in enumerate([(16, "16 px x8"), (32, "32 px x4")]):
            sheet.alpha_composite(icons[s].resize((128, 128), Image.NEAREST), (x + 20 + 160 * k, y + 40))
            dr.text((x + 20 + 160 * k, y + 176), label, fill=fg, font=small)
        tx = x + 360
        dr.rounded_rectangle([tx, y + 80, tx + 300, y + 116], radius=18, fill=bg, outline=fg)
        for i in range(4):
            cx = tx + 30 + i * 60
            if i == 2:
                sheet.alpha_composite(icons[16], (cx, y + 90))
            else:
                dr.ellipse([cx + 3, y + 93, cx + 13, y + 103], fill=fg)
        dr.text((tx, y + 124), "in a row of toolbar icons", fill=fg, font=small)
        y += rowh
    dr.text((24, y + 6), "Edge Add-ons store logo, 300 x 300", fill="#1E2226", font=small)
    sheet.alpha_composite(logo, (24, y + 30))
    dr.text((360, y + 6), "Popup header (32 px file shown at 20 px)", fill="#1E2226", font=small)
    sheet.alpha_composite(icons[32].resize((20, 20), Image.LANCZOS), (360, y + 34))
    dr.text((388, y + 35), "Citation Capture", fill="#1E2226", font=big)
    sheet.convert("RGB").save(STORE + "icon-preview.png")


if __name__ == "__main__":
    render()
    preview()
