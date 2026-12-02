from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public"
BG = "#0f0e17"
PANEL = "#1a1a2e"
CELL = "#16213e"
LINE = "#2a2a4a"
GOLD = "#ff8906"
PINK = "#e53170"
GREEN = "#2cb67d"
IVORY = "#fffffe"


def draw_icon(size: int) -> Image.Image:
    # Draw at 4x and downsample once for crisp, consistent platform variants.
    scale = 4
    canvas = Image.new("RGB", (size * scale, size * scale), BG)
    draw = ImageDraw.Draw(canvas)
    s = size * scale
    px = lambda n: round(n * s / 512)

    # Pixel frame and 4x4 Quarto board.
    draw.rectangle((px(28), px(28), px(483), px(483)), fill=PINK)
    draw.rectangle((px(40), px(40), px(471), px(471)), fill=GOLD)
    draw.rectangle((px(54), px(54), px(457), px(457)), fill=PANEL)
    grid_x, grid_y, grid_size, gap = px(72), px(72), px(368), px(8)
    cell = (grid_size - 3 * gap) // 4
    draw.rectangle((grid_x - px(8), grid_y - px(8), grid_x + grid_size + px(8), grid_y + grid_size + px(8)), fill=LINE)

    for row in range(4):
        for col in range(4):
            x = grid_x + col * (cell + gap)
            y = grid_y + row * (cell + gap)
            highlighted = row == 1
            draw.rectangle((x, y, x + cell, y + cell), fill=GOLD if highlighted else CELL)
            # Four hollow rings share the highlighted winning property.
            if highlighted:
                color = IVORY
                inset = px(19)
                draw.ellipse((x + inset, y + inset, x + cell - inset, y + cell - inset), fill=IVORY)
                hole = px(10)
                draw.ellipse((x + inset + hole, y + inset + hole,
                              x + cell - inset - hole, y + cell - inset - hole), fill=GOLD)
            elif (row + col) % 2 == 0:
                # Subtle pieces keep the board recognizable at Home Screen size.
                color = PINK if (row * 4 + col) % 3 == 0 else GREEN
                inset = px(25)
                draw.rectangle((x + inset, y + inset, x + cell - inset, y + cell - inset), fill=color)
                hole = px(8)
                draw.rectangle((x + inset + hole, y + inset + hole,
                                x + cell - inset - hole, y + cell - inset - hole), fill=CELL)
    return canvas.resize((size, size), Image.Resampling.LANCZOS)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for size, name in [(32, "favicon.png"), (180, "apple-touch-icon.png"),
                       (192, "icon-192.png"), (512, "icon-512.png")]:
        draw_icon(size).save(OUT / name, format="PNG", optimize=True)
