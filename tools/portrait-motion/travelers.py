"""Render the four illustrated performances from their 648 x 864 portrait masters.

Usage: python tools/portrait-motion/travelers.py --ffmpeg /path/to/ffmpeg
Requires Python, numpy, Pillow and opencv-python. The game only ships the encoded loops.
"""
import argparse
import math
import shutil
import subprocess
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ART = Path(__file__).resolve().parent / "art"
PORTRAITS = ROOT / "frontend/public/portraits"
WIDTH, HEIGHT = 648, 864
FPS = 20
X, Y = np.meshgrid(np.arange(WIDTH, dtype=np.float32), np.arange(HEIGHT, dtype=np.float32))


def load_rgb(path):
    with Image.open(path) as image:
        return np.array(image.convert("RGB"))


def smooth(value):
    value = np.clip(value, 0, 1)
    return value * value * (3 - 2 * value)


def beat(t, rise, peak, fall, end):
    """An animator's held pose, with independent ease in and ease out."""
    return smooth((t - rise) / (peak - rise)) * (1 - smooth((t - fall) / (end - fall)))


def ellipse(x, y, rx, ry):
    radius = ((X - x) / rx) ** 2 + ((Y - y) / ry) ** 2
    return smooth(1 - radius)


def sample(image, dx, dy):
    return cv2.remap(image, (X - dx).astype(np.float32), (Y - dy).astype(np.float32),
                     cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def compose(under, over, opacity):
    return np.uint8(np.clip(under + (over.astype(np.float32) - under) * opacity[..., None], 0, 255))


def lia(base):
    arm = np.zeros((HEIGHT, WIDTH), dtype=np.uint8)
    arm[145:493, :232] = np.array(Image.open(ART / "lia-arm.png"))
    plate = base.copy()
    plate[145:493, :232] = load_rgb(ART / "lia-background.webp")
    eye_cel = base.copy()
    eye_cel[150:210, 284:435] = load_rgb(ART / "lia-eyelids.png")
    eyes = np.maximum(ellipse(316, 191, 39, 19), ellipse(399, 169, 40, 17))
    eye_matte = smooth(eyes * 4)
    # Pin the elbow. The palm and cup move as a rigid piece above the wrist.
    joint = smooth((480 - Y) / 174)
    forearm = arm.astype(np.float32) / 255
    # Clear the original ink contour as well as its fill when the wrist moves away.
    cleanup = cv2.dilate(arm, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) / 255
    clean = compose(base, plate, cleanup * smooth(joint * 4))
    premultiplied = base.astype(np.float32) * forearm[..., None]

    def draw(t):
        lift = beat(t, .08, 1.03, 1.51, 2.64)
        settle = beat(t, 2.35, 2.67, 2.70, 3.15)
        border = smooth(X / 50)
        dx = joint * (12 * lift - settle + (Y - 228) * .030 * lift) * border
        dy = joint * (-38 * lift + 2 * settle - (X - 100) * .030 * lift) * (1 - smooth((Y - 300) / 65) * (1 - border))
        if lift or settle:
            moving_alpha = sample(forearm, dx, dy)
            moving_color = sample(premultiplied, dx, dy)
            exposed = min(1, 4 * (lift + settle))
            background = cv2.addWeighted(base, 1 - exposed, clean, exposed, 0)
            frame = np.uint8(np.clip(background * (1 - moving_alpha[..., None]) + moving_color, 0, 255))
        else:
            frame = base
        blink = max(beat(t, .82, .91, 1.00, 1.10), beat(t, 3.45, 3.53, 3.60, 3.70))
        if blink:
            frame = compose(frame, eye_cel, eye_matte * blink)
        return frame
    return draw


def chosen(base):
    # Anchor the ink from the hairline through both ears and the jaw. The roots
    # ease into the free tips so the wind never stretches a lash or eyebrow.
    free = np.ones((HEIGHT, WIDTH), dtype=np.uint8)
    face = [(195, 158), (219, 131), (265, 80), (312, 65), (355, 77),
            (382, 113), (397, 164), (418, 187), (416, 241), (383, 261),
            (352, 302), (342, 371), (242, 319), (225, 276), (186, 253),
            (183, 210), (194, 189)]
    cv2.fillPoly(free, [np.array(face, dtype=np.int32)], 0)
    hair_weight = smooth(cv2.distanceTransform(free, cv2.DIST_L2, cv2.DIST_MASK_PRECISE) / 46)

    # Different delays for the silver forelock, the shorter tips and the two cloth tails.
    tips = ellipse(80, 146, 185, 173) * hair_weight
    fringe = ellipse(163, 120, 120, 118) * hair_weight
    nape = ellipse(100, 248, 106, 57) * hair_weight
    behind_ear = ellipse(445, 175, 64, 106) * hair_weight
    knot = ellipse(553, 518, 119, 125)
    pennant = ellipse(500, 162, 79, 107)

    def draw(t):
        phase = t * 2 * math.pi / 5.1
        gust = math.sin(phase) + .27 * math.sin(2 * phase)
        trailing = math.sin(phase) - .40 * math.sin(2 * phase)
        ripple = math.sin(2 * phase) - .22 * math.sin(3 * phase)
        dx = (-19 * gust * tips - 8 * trailing * fringe - 14 * trailing * nape
              + 8 * ripple * behind_ear + 13 * trailing * knot - 8 * gust * pennant)
        dy = (-14 * trailing * tips + 6 * ripple * fringe - 9 * gust * nape
              - 5 * gust * behind_ear - 15 * gust * knot + 7 * trailing * pennant)
        return sample(base, dx, dy)
    return draw


def lara(base):
    brow = ellipse(304, 140, 53, 25)
    chin = ellipse(310, 206, 158, 178)
    hand = ellipse(237, 536, 63, 37)
    tassel = ellipse(167, 182, 29, 57)

    def draw(t):
        look = beat(t, .16, 1.03, 1.58, 2.69)
        tap = beat(t, .40, .70, .82, 1.19) + .70 * beat(t, 1.26, 1.50, 1.54, 1.93)
        swing = math.sin(2 * math.pi * t / 4.8) * 3.8
        dx = chin * (3.5 * look) + hand * (-6 * tap) + tassel * swing
        dy = chin * (-4.1 * look) + brow * (-5.2 * look) + hand * (-8.5 * tap)
        return sample(base, dx, dy)
    return draw


def lyana(base):
    # The lower fold rests on the table. She lifts the free sheet with the two hands;
    # the upper corner curls late. The astrolabe remains still in the foreground.
    paper = ellipse(435, 480, 276, 241)
    top_corner = ellipse(591, 381, 101, 111)
    left_hand = ellipse(245, 619, 108, 86)
    bottom_anchor = smooth((747 - Y) / 105)
    protect_brass = 1 - smooth((X - 452) / 95) * smooth((Y - 540) / 87)

    def draw(t):
        turn = beat(t, .12, 1.39, 1.73, 3.37)
        curl = beat(t, .42, 1.67, 1.84, 3.61)
        dx = (paper * (-7 * turn) + top_corner * (-8 * curl) + left_hand * (5 * turn))
        dy = paper * (-19 * turn) + top_corner * (-15 * curl) + left_hand * (-10 * turn)
        return sample(base, dx * bottom_anchor * protect_brass, dy * bottom_anchor * protect_brass)
    return draw


RIGS = {"lia": (lia, 4.7), "chosen": (chosen, 5.1), "lara": (lara, 4.8), "lyana": (lyana, 4.85)}


def render(character, ffmpeg):
    rig, seconds = RIGS[character]
    draw = rig(load_rgb(PORTRAITS / (character + ".webp")))
    output = PORTRAITS / "motion" / (character + ".mp4")
    output.parent.mkdir(exist_ok=True)
    args = [ffmpeg, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
            "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264",
            "-threads", "3", "-preset", "slow", "-crf", "23" if character in {"chosen", "lyana"} else "19",
            "-pix_fmt", "yuv420p",
            "-movflags", "+faststart", str(output)]
    with subprocess.Popen(args, stdin=subprocess.PIPE) as encoder:
        for index in range(round(seconds * FPS)):
            encoder.stdin.write(draw(index / FPS).tobytes())
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError(f"Failed to encode {character}")
    print(f"{character}: {output.stat().st_size // 1024} KiB", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", default=shutil.which("ffmpeg") or "ffmpeg")
    parser.add_argument("ids", nargs="*")
    args = parser.parse_args()
    for name in args.ids or RIGS:
        if name not in RIGS:
            parser.error(f"Unknown portrait: {name}")
        render(name, args.ffmpeg)
