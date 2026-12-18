"""
Cuts the white background out of the generated logo icon (flood fill from the edges, so the
white document inside the icon stays solid) and saves a transparent, tightly cropped PNG.

Usage: python scripts/make-logo-icon.py <raw-image> <out.png>
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

src, out = sys.argv[1], sys.argv[2]

rgb = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
h, w, _ = rgb.shape

# Background = off-white pixels that are connected to the image border.
near_white = rgb.min(axis=2) >= 232
labels, _ = ndimage.label(near_white)
border = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
border = border[border != 0]
bg = np.isin(labels, border)

# Soft edge: in a thin band next to the background, work out partial transparency
# (colour-to-alpha against white) so the outline has no white halo on dark backgrounds.
band = ndimage.binary_dilation(bg, iterations=3) & ~bg
alpha = np.ones((h, w), dtype=np.float32)
alpha[bg] = 0.0

lowest = rgb.min(axis=2)
band_alpha = np.clip((255.0 - lowest) / (255.0 - 150.0), 0.0, 1.0)  # 150 = typical darkest edge channel
alpha[band] = np.maximum(band_alpha[band], 0.0)

a = np.clip(alpha, 1e-3, 1.0)[..., None]
colour = np.where(
    (alpha < 1.0)[..., None],
    np.clip((rgb - 255.0 * (1.0 - a)) / a, 0, 255),
    rgb,
)

result = np.dstack([colour, alpha * 255.0]).astype(np.uint8)
img = Image.fromarray(result, "RGBA")
img = img.crop(img.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
img.save(out)
print(out, img.size)
