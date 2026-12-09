"""Generate seamless tileable Indian sandstone, weathered flagstone, and baked carved frieze WebP maps.

All textures are deterministically procedural (seeded multi-octave value noise, iron-stained sedimentary
bedding, variegated ashlar blocks with hairline fractures and rounded edges, and traditional geometric
lotus/medallion relief carving), calibrated for multiplicative vertex-color lighting.
"""
import math
import random
from pathlib import Path
from PIL import Image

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
            nx, ny, nz = -dx, dy, 1.0
            inv = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            i = (y * w + x) * 3
            pixels[i] = max(0, min(255, round((nx * inv * 0.5 + 0.5) * 255)))
            pixels[i + 1] = max(0, min(255, round((ny * inv * 0.5 + 0.5) * 255)))
            pixels[i + 2] = max(0, min(255, round((nz * inv * 0.5 + 0.5) * 255)))
    Image.frombytes("RGB", (w, h), bytes(pixels)).save(dest, "WEBP", quality=92, method=6)


def generate_sandstone_ashlar(size: int = 768):
    octaves = [
        (periodic_grid(8, 101), 8, 0.40),
        (periodic_grid(16, 202), 16, 0.28),
        (periodic_grid(36, 303), 36, 0.20),
        (periodic_grid(72, 404), 72, 0.12),
    ]
    grain = periodic_grid(192, 505)
    courses_v = 4
    courses_u = 3
    rng = random.Random(77)
    block_lums = [rng.uniform(-16.0, 14.0) for _ in range(courses_v * courses_u)]
    block_warms = [rng.uniform(-0.04, 0.045) for _ in range(courses_v * courses_u)]
    row_offsets = [0.0, 0.46, 0.18, 0.68]

    albedo = bytearray(size * size * 3)
    rough = bytearray(size * size * 3)
    heights = [0.0] * (size * size)

    for y in range(size):
        v = y / size
        row_f = v * courses_v
        row = int(math.floor(row_f)) % courses_v
        fy = row_f - math.floor(row_f)
        offset = row_offsets[row]

        for x in range(size):
            u = x / size
            col_f = u * courses_u + offset
            col = int(math.floor(col_f)) % courses_u
            fx = col_f - math.floor(col_f)

            base_noise = fbm(octaves, u, v)
            fine = sample_periodic(grain, 192, u, v)
            bedding = 0.5 + 0.5 * math.sin((v * 20.0 + base_noise * 2.8 + col * 0.35) * math.pi)
            pore_pit = 1.0 if fine > 0.16 else fine / 0.16

            # Hairline natural stone crack & rounded chamfer joint profile
            wobble = (base_noise - 0.5) * 0.045 + (fine - 0.5) * 0.014
            edge_x = min(fx, 1.0 - fx) * courses_u + wobble * 0.7
            edge_y = min(fy, 1.0 - fy) * courses_v + wobble * 0.7
            dist_joint = min(edge_x, edge_y)
            joint_mask = max(0.0, min(1.0, (dist_joint - 0.025) / 0.068))
            rounded_edge = math.sin(joint_mask * math.pi * 0.5)

            crack_wave = abs((base_noise - 0.48) + 0.12 * math.sin((u + v * 0.7) * math.pi * 4.0))
            crack = 1.0 if crack_wave > 0.012 else 0.72 + (crack_wave / 0.012) * 0.28

            idx_b = row * courses_u + col
            h_val = (0.42 * base_noise + 0.28 * bedding + 0.18 * pore_pit + 0.12 * fine) * (0.18 + 0.82 * rounded_edge) * crack
            heights[y * size + x] = h_val

            lum = 212.0 + (base_noise - 0.5) * 38.0 + (bedding - 0.5) * 22.0 + block_lums[idx_b]
            lum *= (0.72 + 0.28 * rounded_edge) * (0.88 + 0.12 * pore_pit) * (0.76 + 0.24 * crack)
            warm = block_warms[idx_b] + (bedding - 0.5) * 0.03
            i = (y * size + x) * 3
            albedo[i] = max(0, min(255, round(lum * (1.03 + warm))))
            albedo[i + 1] = max(0, min(255, round(lum * (0.98 + warm * 0.2))))
            albedo[i + 2] = max(0, min(255, round(lum * (0.89 - warm * 0.7))))

            r_val = 216.0 + (1.0 - rounded_edge) * 28.0 + (0.5 - bedding) * 24.0 + (1.0 - pore_pit) * 18.0
            rv = max(138, min(248, round(r_val)))
            rough[i] = rough[i + 1] = rough[i + 2] = rv

    Image.frombytes("RGB", (size, size), bytes(albedo)).save(OUT / "sandstone-albedo.webp", "WEBP", quality=88, method=6)
    save_normal_from_height(heights, size, size, 4.4, OUT / "sandstone-normal.webp")
    Image.frombytes("RGB", (size, size), bytes(rough)).resize((256, 256), Image.Resampling.LANCZOS).save(
        OUT / "sandstone-roughness.webp", "WEBP", lossless=True, method=6
    )


def generate_flagstone_paving(size: int = 768):
    octaves = [
        (periodic_grid(8, 601), 8, 0.38),
        (periodic_grid(18, 702), 18, 0.30),
        (periodic_grid(48, 803), 48, 0.20),
        (periodic_grid(120, 904), 120, 0.12),
    ]
    slab_rows = 4
    slab_cols = 4
    rng = random.Random(88)
    slab_lums = [rng.uniform(-18.0, 16.0) for _ in range(slab_rows * slab_cols)]
    slab_warms = [rng.uniform(-0.045, 0.045) for _ in range(slab_rows * slab_cols)]
    row_offsets = [0.0, 0.38, 0.14, 0.61]

    albedo = bytearray(size * size * 3)
    rough = bytearray(size * size * 3)
    heights = [0.0] * (size * size)

    for y in range(size):
        v = y / size
        row_f = v * slab_rows
        row = int(math.floor(row_f)) % slab_rows
        fy = row_f - math.floor(row_f)
        offset = row_offsets[row]

        for x in range(size):
            u = x / size
            col_f = u * slab_cols + offset
            col = int(math.floor(col_f)) % slab_cols
            fx = col_f - math.floor(col_f)

            noise = fbm(octaves, u, v)
            wobble = (noise - 0.5) * 0.06
            edge = min(min(fx, 1.0 - fx), min(fy, 1.0 - fy)) * slab_cols + wobble
            joint = max(0.0, min(1.0, (edge - 0.032) / 0.075))
            rounded = math.sin(joint * math.pi * 0.5)
            foot_wear = max(0.0, 1.0 - math.hypot(fx - 0.5, fy - 0.5) * 1.35)

            crack_val = abs(noise - 0.52)
            crack = 1.0 if crack_val > 0.008 else 0.78 + (crack_val / 0.008) * 0.22

            idx_b = row * slab_cols + col
            heights[y * size + x] = (0.62 * noise + 0.22 * foot_wear) * (0.15 + 0.85 * rounded) * crack
            lum = 208.0 + (noise - 0.5) * 36.0 + slab_lums[idx_b] + foot_wear * 8.0
            lum *= (0.68 + 0.32 * rounded) * (0.78 + 0.22 * crack)
            warm = slab_warms[idx_b]

            i = (y * size + x) * 3
            albedo[i] = max(0, min(255, round(lum * (1.02 + warm))))
            albedo[i + 1] = max(0, min(255, round(lum * (0.985 + warm * 0.2))))
            albedo[i + 2] = max(0, min(255, round(lum * (0.91 - warm * 0.6))))

            r_val = 212.0 - foot_wear * 42.0 + (1.0 - rounded) * 34.0 + (noise - 0.5) * 20.0
            rv = max(132, min(246, round(r_val)))
            rough[i] = rough[i + 1] = rough[i + 2] = rv

    Image.frombytes("RGB", (size, size), bytes(albedo)).save(OUT / "flagstone-albedo.webp", "WEBP", quality=88, method=6)
    save_normal_from_height(heights, size, size, 4.6, OUT / "flagstone-normal.webp")
    Image.frombytes("RGB", (size, size), bytes(rough)).resize((256, 256), Image.Resampling.LANCZOS).save(
        OUT / "flagstone-roughness.webp", "WEBP", lossless=True, method=6
    )


def generate_ornament_frieze(w: int = 1024, h: int = 256):
    octaves = [
        (periodic_grid(16, 1101), 16, 0.52),
        (periodic_grid(64, 1202), 64, 0.34),
        (periodic_grid(128, 1303), 128, 0.14),
    ]
    albedo = bytearray(w * h * 3)
    rough = bytearray(w * h * 3)
    heights = [0.0] * (w * h)

    panels = 4
    for y in range(h):
        v = y / h
        for x in range(w):
            u = x / w
            pu = (u * panels) % 1.0
            pv = v
            noise = fbm(octaves, u, v)

            border_h = min(pv, 1.0 - pv)
            border_u = min(pu, 1.0 - pu)
            frame_outer = 1.0 if border_h < 0.12 or border_u < 0.065 else 0.0
            bead = math.exp(-((border_h - 0.165) * 42.0) ** 2) * (0.45 + 0.55 * math.cos(u * math.pi * 72.0))

            cx = (pu - 0.5) * 2.0
            cy = (pv - 0.5) * 2.5
            rad = math.hypot(cx, cy)
            ang = math.atan2(cy, cx)
            diamond = max(0.0, 1.0 - abs(abs(cx) + abs(cy) - 0.62) * 16.0)
            petals_outer = max(0.0, 1.0 - abs(rad - 0.36 - 0.10 * math.cos(ang * 8.0)) * 18.0)
            petals_inner = max(0.0, 1.0 - abs(rad - 0.17 - 0.04 * math.cos(ang * 8.0 + 0.39)) * 22.0)
            spandrel = max(0.0, 1.0 - math.hypot(abs(cx) - 0.68, abs(cy) - 0.68) * 5.0)
            boss = max(0.0, 1.0 - rad * 6.0)

            relief = max(
                frame_outer * 0.90,
                min(1.0, diamond * 0.85 + petals_outer * 0.92 + petals_inner * 0.85 + spandrel * 0.72 + boss + bead * 0.75),
            )
            heights[y * w + x] = relief * 0.86 + noise * 0.14

            lum = 172.0 + relief * 58.0 + (noise - 0.5) * 22.0
            i = (y * w + x) * 3
            albedo[i] = max(0, min(255, round(lum * 1.04)))
            albedo[i + 1] = max(0, min(255, round(lum * 0.97)))
            albedo[i + 2] = max(0, min(255, round(lum * 0.87)))

            rv = max(145, min(246, round(230.0 - relief * 36.0 + (noise - 0.5) * 16.0)))
            rough[i] = rough[i + 1] = rough[i + 2] = rv

    Image.frombytes("RGB", (w, h), bytes(albedo)).save(OUT / "ornament-albedo.webp", "WEBP", quality=90, method=6)
    save_normal_from_height(heights, w, h, 4.8, OUT / "ornament-normal.webp")
    Image.frombytes("RGB", (w, h), bytes(rough)).resize((256, 128), Image.Resampling.LANCZOS).save(
        OUT / "ornament-roughness.webp", "WEBP", lossless=True, method=6
    )


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    generate_sandstone_ashlar()
    generate_flagstone_paving()
    generate_ornament_frieze()
    print("Generated refined sandstone, flagstone, and carved ornament WebP sets in", OUT)
