"""Render the magazine's share cards locally, without network requests."""
import io
import json
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

S = 2
FONTS = Path(__file__).resolve().parents[1] / 'public' / 'fonts'
PAPER = '#f7f4ee'
WINE = '#6f263d'
GOLD = '#c19c77'


def font(size, serif=False, bold=False):
    family = 'SourceSerif4' if serif else 'SourceSans3'
    style = 'Semibold' if bold else 'Regular'
    return ImageFont.truetype(str(FONTS / f'{family}-{style}.ttf'), round(size * S))


def wrap(text, face, width):
    lines, line = [], ''
    for word in text.split():
        candidate = f'{line} {word}'.strip()
        if face.getlength(candidate) <= width * S:
            line = candidate
            continue
        if line:
            lines.append(line)
            line = ''
        for letter in word:
            if line and face.getlength(line + letter) > width * S:
                lines.append(line)
                line = ''
            line += letter
    if line:
        lines.append(line)
    return lines


def render(data):
    canvas = Image.new('RGB', (1200 * S, 630 * S), PAPER)
    draw = ImageDraw.Draw(canvas)

    def text(x, y, value, size, color=WINE, serif=False, bold=False):
        draw.text((x * S, y * S), value, font=font(size, serif, bold), fill=color, anchor='mm')

    def line(points, color, width=1):
        draw.line([(round(x*S), round(y*S)) for x, y in points], fill=color, width=round(width*S))

    def rect(box, fill, radius=0):
        draw.rounded_rectangle(tuple(round(n*S) for n in box), radius=round(radius*S), fill=fill)

    def polygon(points, fill):
        draw.polygon([(round(x*S), round(y*S)) for x, y in points], fill=fill)

    def mark(x, y, radius, color, stroke):
        draw.arc(((x-radius)*S, (y-radius)*S, (x+radius)*S, (y+radius)*S), 45, 315, fill=color, width=round(stroke*S))
        line([(x+radius*.33, y+radius*.33), (x+radius*1.12, y+radius*1.12)], color, stroke)

    text(600, 62, 'OZQARA', 43, serif=True, bold=True)
    text(600, 109, data['signature'], 19)
    line([(470, 139), (730, 139)], GOLD)

    if data['kind'] == 'invitation':
        shadow = Image.new('RGBA', canvas.size)
        sd = ImageDraw.Draw(shadow)
        sd.rounded_rectangle((160*S, 195*S, 1040*S, 546*S), radius=8*S, fill=(56, 37, 36, 45))
        canvas.paste(shadow.filter(ImageFilter.GaussianBlur(14*S)), (0, 0), shadow.filter(ImageFilter.GaussianBlur(14*S)))
        draw = ImageDraw.Draw(canvas)
        rect((160, 176, 1040, 536), WINE, 7)
        polygon([(160, 536), (160, 184), (600, 365)], '#752a42')
        polygon([(1040, 536), (1040, 184), (600, 365)], '#672238')
        polygon([(164, 176), (600, 365), (1036, 176)], '#81334b')
        line([(166, 181), (600, 370), (1034, 181)], '#b88873', 1)
        line([(164, 532), (460, 412)], '#96536a', 1)
        line([(1036, 532), (740, 412)], '#96536a', 1)
        text(600, 235, data['eyebrow'], 21, '#f0d9c0', bold=True)
        draw.ellipse((560*S, 329*S, 640*S, 409*S), fill='#8a354f', outline=GOLD, width=S)
        draw.ellipse((566*S, 335*S, 634*S, 403*S), outline='#a45368', width=S)
        mark(598, 367, 16, '#f0d9c0', 3)
        name = ' '.join(data['name'].split())
        for size in range(54, 17, -2):
            lines = wrap(name, font(size, True, True), 760)
            if len(lines) * size * 1.18 <= 108:
                break
        for index, value in enumerate(lines):
            y = 470 + (index - (len(lines)-1)/2) * size * 1.18
            text(600, y, value, size, PAPER, serif=True, bold=True)
    else:
        rect((172, 179, 437, 557), '#e4d9ca', 2)
        rect((156, 165, 421, 543), WINE, 2)
        text(289, 205, 'OZQARA', 30, PAPER, serif=True, bold=True)
        mark(284, 316, 65, GOLD, 13)
        for index, value in enumerate(data['coverTitle']):
            text(289, 438 + index*34, value, 26, PAPER, serif=True)
        for index, value in enumerate(data['coverTitle']):
            text(765, 272 + index*70, value, 54, serif=True)
        text(765, 410, data['signature'], 23)
        line([(550, 455), (980, 455)], GOLD)

    text(600, 590, data['footer'], 21, bold=True)
    output = io.BytesIO()
    canvas.resize((1200, 630), Image.Resampling.LANCZOS).save(output, format='PNG', optimize=True)
    return output.getvalue()


if __name__ == '__main__':
    sys.stdout.buffer.write(render(json.load(sys.stdin)))
