from PIL import Image, ImageDraw

for size in (192, 512):
    img = Image.new('RGB', (size, size), (21, 128, 61))
    d = ImageDraw.Draw(img)
    s = size / 512
    d.rounded_rectangle((0, 0, size - 1, size - 1), radius=int(112 * s), fill=(21, 128, 61))
    d.polygon([
        (416 * s, 96 * s), (208 * s, 96 * s), (96 * s, 192 * s),
        (96 * s, 352 * s), (96 * s, 416 * s), (160 * s, 416 * s), (416 * s, 416 * s),
    ], fill=(220, 252, 231))
    d.line([(96 * s, 416 * s), (304 * s, 240 * s)], fill=(21, 128, 61), width=max(2, int(22 * s)))
    img.save(f'public/icon-{size}.png')
print('icons created')
