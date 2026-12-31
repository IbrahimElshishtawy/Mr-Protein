#!/usr/bin/env python3
"""
Read-only image optimization pipeline for MR PROTEIN.
Reads original product images from `منتجات الشعر/` without modifying or deleting them,
and writes responsive WebP + JPEG fallback variants into `public/images/products/<slug>/`.
"""

import os
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SOURCE_DIR = ROOT / "منتجات الشعر"
TARGET_DIR = ROOT / "public" / "images" / "products"

MAPPING = [
    ("WhatsApp Image 2026-12-31 at 3.52.53 PM.jpeg", "butterfly-candy-collagen"),
    ("WhatsApp Image 2026-12-31 at 3.52.57 PM (1).jpeg", "melina-sunbliss-collagen-extra"),
    ("WhatsApp Image 2026-12-31 at 3.52.57 PM (2).jpeg", "melina-sunbliss-biotin-extra"),
    ("WhatsApp Image 2026-12-31 at 3.52.57 PM (3).jpeg", "melina-hairova-set"),
    ("WhatsApp Image 2026-12-31 at 3.52.57 PM.jpeg", "melina-ceramide"),
    ("WhatsApp Image 2026-12-31 at 3.52.58 PM (1).jpeg", "melina-step-one-caviar-cold-treatment"),
    ("WhatsApp Image 2026-12-31 at 3.52.58 PM (2).jpeg", "melina-clarifying-detox"),
    ("WhatsApp Image 2026-12-31 at 3.52.58 PM (3).jpeg", "melina-rootiva"),
    ("WhatsApp Image 2026-12-31 at 3.52.58 PM (4).jpeg", "melina-sweety-hair-serum"),
    ("WhatsApp Image 2026-12-31 at 3.52.58 PM (5).jpeg", "melina-hair-mist"),
    ("WhatsApp Image 2026-12-31 at 3.52.58 PM (6).jpeg", "melina-glow-max-ampoule"),
    ("WhatsApp Image 2026-12-31 at 3.52.58 PM (7).jpeg", "melina-cold-filler-ampoule"),
    ("WhatsApp Image 2026-12-31 at 3.52.58 PM.jpeg", "melina-lissia-set"),
    ("WhatsApp Image 2026-12-31 at 3.52.59 PM (1).jpeg", "melina-4x1-ampoule"),
    ("WhatsApp Image 2026-12-31 at 3.52.59 PM.jpeg", "melina-scalp-clear-ampoule"),
]

VARIANTS = [
    ("main.webp", 1200, "WEBP", 84),
    ("card.webp", 600, "WEBP", 82),
    ("thumb.webp", 300, "WEBP", 80),
    ("main.jpg", 1200, "JPEG", 85),
]


def main() -> None:
    if not SOURCE_DIR.exists():
        raise FileNotFoundError(f"Source directory not found: {SOURCE_DIR}")

    TARGET_DIR.mkdir(parents=True, exist_ok=True)
    generated = 0

    for filename, slug in MAPPING:
        src_path = SOURCE_DIR / filename
        if not src_path.exists():
            raise FileNotFoundError(f"Missing source image: {src_path}")

        out_dir = TARGET_DIR / slug
        out_dir.mkdir(parents=True, exist_ok=True)

        with Image.open(src_path) as img:
            normalized = ImageOps.exif_transpose(img).convert("RGB")
            for out_name, max_width, fmt, quality in VARIANTS:
                copy_img = normalized.copy()
                if copy_img.width > max_width:
                    ratio = max_width / float(copy_img.width)
                    new_height = int(copy_img.height * ratio)
                    copy_img = copy_img.resize((max_width, new_height), Image.Resampling.LANCZOS)

                out_path = out_dir / out_name
                save_kwargs = {"quality": quality, "optimize": True}
                if fmt == "WEBP":
                    save_kwargs["method"] = 6
                copy_img.save(out_path, format=fmt, **save_kwargs)
                generated += 1

    print(f"Optimized {len(MAPPING)} source images into {generated} asset files under {TARGET_DIR}")


if __name__ == "__main__":
    main()
