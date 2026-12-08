"""Generate seamless tileable Indian sandstone, worn flagstone, and carved frieze WebP maps.

All textures are deterministically procedural (seeded value noise, sedimentary bedding,
running-bond ashlar seams, and traditional geometric lotus/diamond frieze relief),
recentered cleanly for multiplicative vertex-color shading matching MATERIAL_PIPELINE.md.
"""
import math
import random
from pathlib import Path
from PIL import Image, ImageFilter

OUT = Path("src/assets/materials")


def periodic_grid(size: int, seed: int) -> list[float]:
    rng = random.Random(seed)
    return [rng.random() for _ in range(size * size)]


def sample_periodic(grid: list[float], gsize: int, u: float, v: float) -> float:
    x = (u % 1.0) * gsize
    y = (v % 1.0) * gsize
    x0 = int(math.floor(x)) % gsize
    y0 = int(math.floor(y)) % gsize
    x1 = (x0 + 1) % gsize
    y1 = (y0 + 1) % gsize
    fx = x - math.floor(x)
    fy = y - math.floor(y)
    sx = fx * fx * (3.0 - 2.0 * fx)
    sy = fy * fy * (3.0 - 2.0 * fy)
    v00 = grid[y0 * gsize + x0]
    v10 = grid[y0 * gsize + x1]
    v01 = grid[y1 * gsize + x0]
    v11 = grid[y1 * gsize + x1]
    return (v00 * (1 - sx) + v10 * sx) * (1 - sy) + (v01 * (1 - sx) + v11 * sx) * sy


def fbm(grids: list[tuple[list[float], int, float]], u: float, v: float) -> float:
    total = 0.0
    norm = 0.0
    for grid, gsize, weight in grids:
        total += sample_periodic(grid, gsize, u, v) * weight
        norm += weight
    return total / norm


def wrap_index(idx: int, limit: int) -> int:
    return (idx % limit + limit) % limit


def save_normal_from_height(heights: list[float], w: int, h: int, strength: float, dest: Path):
    pixels = bytearray(w * h * 3)
    for y in range(h):
        ym = wrap_index(y - 1, h)
        yp = wrap_index(y + 1, h)
        for x in range(w):
            xm = wrap_index(x - 1, w)
            xp = wrap_index(x + 1, w)
            dx = (heights[y * w + xp] - heights[y * w + xm]) * strength
            dy = (heights[yp * w + x] - heights[ym * w + x]) * strength
            # OpenGL tangent-space (+Y up = -dy screen v? wait: Pillow y increases downward, so +Y up is -dy)
            nx, ny, nz = -dx, dy, 1.0
            inv = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            i = (y * w + x) * 3
            pixels[i] = max(0, min(255, round((nx * inv * 0.5 + 0.5) * 255)))
            pixels[i + 1] = max(0, min(255, round((ny * inv * 0.5 + 0.5) * 255)))
            pixels[i + 2] = max(0, min(255, round((nz * inv * 0.5 + 0.5) * 255)))
    img = Image.frombytes("RGB", (w, h), bytes(pixels))
    img.save(dest, "WEBP", lossless=True, method=6)


def generate_sandstone_ashlar(size: int = 512):
    octaves = [
        (periodic_grid(8, 101), 8, 0.42),
        (periodic_grid(16, 202), 16, 0.28),
        (periodic_grid(32, 303), 32, 0.18),
        (periodic_grid(64, 404), 64, 0.12),
    ]
    pores = periodic_grid(128, 505)
    courses_v = 4
    courses_u = 3
    rng = random.Random(77)
    block_tones = [rng.uniform(-0.045, 0.045) for _ in range(courses_v * courses_u)]

    albedo = bytearray(size * size * 3)
    rough = bytearray(size * size * 3)
    heights = [0.0] * (size * size)

    for y in range(size):
        v = y / size
        row_f = v * courses_v
        row = int(math.floor(row_f)) % courses_v
        fy = row_f - math.floor(row_f)
        offset = 0.5 if (row % 2) else 0.0

        for x in range(size):
            u = x / size
            col_f = u * courses_u + offset
            col = int(math.floor(col_f)) % courses_u
            fx = col_f - math.floor(col_f)

            base_noise = fbm(octaves, u, v)
            # Horizontal sedimentary sandstone bedding layers
            bedding = 0.5 + 0.5 * math.sin((v * 18.0 + base_noise * 2.2) * math.pi)
            pore = sample_periodic(pores, 128, u, v)
            pore_pit = 1.0 if pore > 0.14 else pore / 0.14

            # Subtle masonry joint groove & chipped chamfer edge
            edge_x = min(fx, 1.0 - fx) * courses_u
            edge_y = min(fy, 1.0 - fy) * courses_v
            wobble = (base_noise - 0.5) * 0.032
            joint_dist = min(edge_x + wobble * 0.6, edge_y + wobble * 0.6)
            joint_mask = max(0.0, min(1.0, (joint_dist - 0.022) / 0.045))

            block_tint = block_tones[row * courses_u + col]
            h_val = (0.45 * base_noise + 0.25 * bedding + 0.20 * pore_pit) * (0.28 + 0.72 * joint_mask)
            heights[y * size + x] = h_val

            # Centered around ~216 luminance with warm ochre mineral hue so vertex tint multiplies richly
            lum = 216.0 + (base_noise - 0.5) * 26.0 + (bedding - 0.5) * 14.0 + block_tint * 140.0
            lum *= (0.79 + 0.21 * joint_mask) * (0.91 + 0.09 * pore_pit)
            r = max(0, min(255, round(lum * 1.02)))
            g = max(0, min(255, round(lum * 0.99)))
            b = max(0, min(255, round(lum * 0.93)))
            i = (y * size + x) * 3
            albedo[i] = r
            albedo[i + 1] = g
            albedo[i + 2] = b

            r_val = 218.0 + (1.0 - joint_mask) * 26.0 + (0.5 - bedding) * 18.0 + (1.0 - pore_pit) * 14.0
            rv = max(145, min(248, round(r_val)))
            rough[i] = rough[i + 1] = rough[i + 2] = rv

    Image.frombytes("RGB", (size, size), bytes(albedo)).save(OUT / "sandstone-albedo.webp", "WEBP", quality=87, method=6)
    save_normal_from_height(heights, size, size, 2.8, OUT / "sandstone-normal.webp")
    rough_img = Image.frombytes("RGB", (size, size), bytes(rough)).resize((256, 256), Image.Resampling.LANCZOS)
    rough_img.save(OUT / "sandstone-roughness.webp", "WEBP", lossless=True, method=6)


def generate_flagstone_paving(size: int = 512):
    octaves = [
        (periodic_grid(8, 601), 8, 0.40),
        (periodic_grid(16, 702), 16, 0.30),
        (periodic_grid(48, 803), 48, 0.20),
        (periodic_grid(96, 904), 96, 0.10),
    ]
    slab_grid = 4
    rng = random.Random(88)
    slab_tones = [rng.uniform(-0.055, 0.055) for _ in range(slab_grid * slab_grid)]

    albedo = bytearray(size * size * 3)
    rough = bytearray(size * size * 3)
    heights = [0.0] * (size * size)

    for y in range(size):
        v = y / size
        row_f = v * slab_grid
        row = int(math.floor(row_f)) % slab_grid
        fy = row_f - math.floor(row_f)
        offset = 0.35 if (row % 2) else 0.0
        for x in range(size):
            u = x / size
            col_f = u * slab_grid + offset
            col = int(math.floor(col_f)) % slab_grid
            fx = col_f - math.floor(col_f)

            noise = fbm(octaves, u, v)
            wobble = (noise - 0.5) * 0.04
            edge = min(min(fx, 1.0 - fx), min(fy, 1.0 - fy)) * slab_grid + wobble
            joint = max(0.0, min(1.0, (edge - 0.035) / 0.055))
            foot_wear = max(0.0, 1.0 - math.hypot(fx - 0.5, fy - 0.5) * 1.4)

            heights[y * size + x] = (0.65 * noise + 0.20 * foot_wear) * (0.25 + 0.75 * joint)
            lum = 212.0 + (noise - 0.5) * 28.0 + slab_tones[row * slab_grid + col] * 145.0
            lum *= 0.76 + 0.24 * joint
            i = (y * size + x) * 3
            albedo[i] = max(0, min(255, round(lum * 1.02)))
            albedo[i + 1] = max(0, min(255, round(lum * 0.99)))
            albedo[i + 2] = max(0, min(255, round(lum * 0.94)))

            # Center of worn slabs is gently polished, joints remain rough
            r_val = 214.0 - foot_wear * 32.0 + (1.0 - joint) * 30.0 + (noise - 0.5) * 14.0
            rv = max(145, min(246, round(r_val)))
            rough[i] = rough[i + 1] = rough[i + 2] = rv

    Image.frombytes("RGB", (size, size), bytes(albedo)).save(OUT / "flagstone-albedo.webp", "WEBP", quality=87, method=6)
    save_normal_from_height(heights, size, size, 3.0, OUT / "flagstone-normal.webp")
    rough_img = Image.frombytes("RGB", (size, size), bytes(rough)).resize((256, 256), Image.Resampling.LANCZOS)
    rough_img.save(OUT / "flagstone-roughness.webp", "WEBP", lossless=True, method=6)


def generate_ornament_frieze(w: int = 512, h: int = 256):
    octaves = [
        (periodic_grid(16, 1101), 16, 0.55),
        (periodic_grid(48, 1202), 48, 0.45),
    ]
    albedo = bytearray(w * h * 3)
    rough = bytearray(w * h * 3)
    heights = [0.0] * (w * h)

    panels = 4
    for y in range(h):
        v = y / h  # 0..1 vertical strip
        for x in range(w):
            u = x / w
            pu = (u * panels) % 1.0
            pv = v
            noise = fbm(octaves, u, v)

            # Frame borders (top & bottom horizontal moldings + beaded inner frame)
            border_h = min(pv, 1.0 - pv)
            border_u = min(pu, 1.0 - pu)
            frame_ridge = 1.0 if border_h < 0.14 or border_u < 0.08 else 0.0
            bead = math.exp(-((border_h - 0.175) * 36.0) ** 2) * (0.5 + 0.5 * math.cos(u * math.pi * 64.0))

            # Central carved geometric rosette / lotus inside panel
            cx = (pu - 0.5) * 2.0
            cy = (pv - 0.5) * 2.4
            rad = math.hypot(cx, cy)
            ang = math.atan2(cy, cx)
            diamond = max(0.0, 1.0 - abs(abs(cx) + abs(cy) - 0.58) * 14.0)
            petals = max(0.0, 1.0 - abs(rad - 0.28 - 0.08 * math.cos(ang * 8.0)) * 16.0)
            boss = max(0.0, 1.0 - rad * 5.2)

            relief = max(frame_ridge * 0.85, min(1.0, diamond * 0.85 + petals * 0.90 + boss * 0.95 + bead * 0.65))
            h_val = relief * 0.8 + noise * 0.18
            heights[y * w + x] = h_val

            lum = 198.0 + relief * 36.0 + (noise - 0.5) * 20.0
            i = (y * w + x) * 3
            albedo[i] = max(0, min(255, round(lum * 1.03)))
            albedo[i + 1] = max(0, min(255, round(lum * 0.98)))
            albedo[i + 2] = max(0, min(255, round(lum * 0.91)))

            rv = max(155, min(245, round(224.0 - relief * 26.0 + (noise - 0.5) * 14.0)))
            rough[i] = rough[i + 1] = rough[i + 2] = rv

    img = Image.frombytes("RGB", (w, h), bytes(albedo)).filter(ImageFilter.SMOOTH_MORE)
    img.save(OUT / "ornament-albedo.webp", "WEBP", quality=87, method=6)
    save_normal_from_height(heights, w, h, 3.6, OUT / "ornament-normal.webp")
    rough_img = Image.frombytes("RGB", (w, h), bytes(rough)).resize((256, 128), Image.Resampling.LANCZOS)
    rough_img.save(OUT / "ornament-roughness.webp", "WEBP", lossless=True, method=6)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    generate_sandstone_ashlar()
    generate_flagstone_paving()
    generate_ornament_frieze()
    print("Generated sandstone, flagstone, and ornament WebP sets in", OUT)
