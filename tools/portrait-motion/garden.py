"""Render four manga performances from their approved WebP portraits.

Run with Python, numpy, OpenCV and FFmpeg (ffmpeg on PATH or FFMPEG_BINARY).
Coordinates are in the original 648 x 864 drawing, measured from the top left.
"""
import os
from pathlib import Path
import shutil
import subprocess

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
PORTRAITS = ROOT / "frontend/public/portraits"
FPS = 18
FRAMES = 90
W, H = 648, 864
Y, X = np.indices((H, W), dtype=np.float32)
TAU = 2 * np.pi


def area(points, feather):
    """Weight one inked part, with a soft transition outside the contour."""
    mask = np.zeros((H, W), dtype=np.uint8)
    cv2.fillPoly(mask, [np.asarray(points, dtype=np.int32)], 1)
    distance = cv2.distanceTransform(1 - mask, cv2.DIST_L2, 5)
    u = np.clip(1 - distance / feather, 0, 1)
    return u * u * (3 - 2 * u)


def ramp(value, start, end):
    u = np.clip((value - start) / (end - start), 0, 1)
    return u * u * (3 - 2 * u)


def beat(t, start, end):
    if not start < t < end:
        return 0
    return np.sin(np.pi * (t - start) / (end - start)) ** 2


class Pose:
    def __init__(self):
        self.x = X.copy()
        self.y = Y.copy()

    def slide(self, weight, dx, dy):
        self.x -= weight * dx
        self.y -= weight * dy

    def hinge(self, weight, pivot, degrees):
        a = np.deg2rad(-degrees)
        dx, dy = X - pivot[0], Y - pivot[1]
        self.x += weight * ((np.cos(a) - 1) * dx - np.sin(a) * dy)
        self.y += weight * (np.sin(a) * dx + (np.cos(a) - 1) * dy)


class Mizuki:
    # Both hands and the ceramic body tip together around her supporting wrist.
    pitcher = area([(263,529),(285,458),(371,402),(430,387),(488,427),(496,467),
                    (527,507),(529,552),(496,568),(477,630),(450,716),(420,738),
                    (357,719),(274,695),(259,661),(269,602)], 48)
    stream = area([(497,529),(518,533),(540,568),(553,623),(568,743),
                   (572,812),(551,815),(537,697),(530,625),(518,570)], 12)
    top = (1 - ramp(Y, 537, 803)) * ramp(X, 480, 505)
    # Interpolate along the actual ribbon of water printed on the original panel.
    water_y = [537,555,581,620,664,730,774,813]
    water_x = [507,522,531,538,544,552,558,564]

    def render(self, image, t):
        pour = beat(t, .035, .89)
        pose = Pose()
        pose.hinge(self.pitcher, (322,685), 4.0 * pour)
        # At the lip, the drawn water follows the vessel. At the pool it stays pinned.
        free_stream = self.stream * (1 - self.pitcher)
        pose.slide(free_stream * self.top, 10.2 * pour, 12.1 * pour)
        travelling = self.stream * ramp(Y, 548, 608) * (1 - ramp(Y, 786, 829))
        pose.slide(travelling, 2.3 * np.sin(Y / 41 - TAU * 4 * t) * pour,
                   2.8 * np.sin(Y / 29 - TAU * 6 * t) * pour)
        frame = cv2.remap(image, pose.x, pose.y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        # A handful of glints descend on the running water; they follow the new spout.
        if pour > .01:
            ink = frame.copy()
            for offset in (.06, .31, .63, .86):
                level = (t * 3.1 + offset) % 1
                y = 555 + level * 240
                lane = 3.0 * np.sin(offset * 28)
                def point(at):
                    x = np.interp(at, self.water_y, self.water_x)
                    follow = 1 - ramp(at, 537, 803)
                    return (round(x + lane + 10.2 * pour * follow), round(at + 12.1 * pour * follow))
                cv2.line(ink, point(y), point(y + 8), (230,248,247), 2, cv2.LINE_AA)
            frame = cv2.addWeighted(ink, .70 * pour, frame, 1 - .70 * pour, 0)
        return frame


class Haruki:
    # His extended index bends at the knuckle. The beetle scoots just beyond it.
    finger = area([(355,498),(384,484),(414,482),(439,489),(462,509),(489,530),
                   (489,541),(476,545),(455,529),(434,519),(409,524),(369,520)], 18)
    head = area([(226,248),(239,173),(326,117),(462,110),(527,164),(552,252),
                 (537,334),(488,373),(455,417),(414,450),(358,454),(302,416),(258,365)], 40)
    beetle = area([(484,558),(499,553),(520,552),(534,557),(539,581),
                   (534,590),(486,593),(482,583)], 21)
    left_pupil = area([(365,347),(375,346),(378,353),(375,362),(366,363)], 5)
    right_pupil = area([(424,353),(434,347),(438,352),(436,360),(425,366)], 4)

    def render(self, image, t):
        reach = beat(t, .10, .84)
        crawl = beat(t, .22, .94)
        pose = Pose()
        pose.hinge(self.head, (333,439), 2.7 * reach)
        pose.hinge(self.finger, (365,503), 8.0 * reach)
        pose.slide(self.beetle, 15 * crawl, -6 * crawl + .9 * np.sin(TAU * 13 * t) * crawl)
        pose.slide(self.left_pupil + self.right_pupil, 1.6 * crawl, .9 * reach)
        return cv2.remap(image, pose.x, pose.y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


class Ranmaru:
    # First a lopsided nod, then a quiet double tap of the wrapped hand on his knee.
    head = area([(194,111),(222,48),(301,26),(376,12),(424,69),(429,139),
                 (449,168),(437,218),(422,246),(391,278),(351,304),(293,289),
                 (247,252),(229,218)], 42)
    grin = area([(355,217),(377,207),(391,194),(400,193),(397,209),
                 (384,225),(369,233),(357,230)], 15)
    hand = area([(292,656),(337,642),(352,645),(368,679),(383,736),
                 (397,768),(398,831),(379,855),(351,863),(313,854),(275,826),
                 (272,802),(292,787),(304,751),(287,718)], 32)
    weighted_fingers = ramp(Y, 664, 817)

    def render(self, image, t):
        nod = beat(t, .04, .58)
        taps = beat(t, .40, .66) + .84 * beat(t, .68, .91)
        pose = Pose()
        pose.hinge(self.head, (369,318), -3.0 * nod)
        pose.slide(self.head, 0, 6.3 * nod)
        pose.slide(self.grin, 2.9 * nod, -2.8 * nod)
        pose.hinge(self.hand, (330,651), 5.2 * taps)
        pose.slide(self.hand * self.weighted_fingers, -2 * taps, -9 * taps)
        return cv2.remap(image, pose.x, pose.y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


class Kyoya:
    # The gust ripples out from his collar. A second fold lifts after the first.
    scarf = area([(0,466),(85,428),(184,395),(282,351),(353,291),
                  (378,275),(327,360),(290,410),(240,461),(191,482),
                  (145,526),(121,592),(103,666),(75,691),(64,746),
                  (32,789),(0,840)], 22)
    hair = area([(55,152),(77,108),(115,77),(143,65),(166,65),
                 (195,81),(185,180),(161,230),(147,280),(131,235),(93,214)], 18)
    head = area([(176,35),(228,8),(293,15),(348,48),(376,97),
                 (360,177),(327,228),(292,251),(263,263),(213,239),
                 (180,208),(153,143)], 31)
    loose = ramp(327 - X, 0, 308)
    lock = ramp(181 - X, 0, 116)

    def render(self, image, t):
        gust = beat(t, .05, .93)
        turn = beat(t, .15, .77)
        wave = np.sin(TAU * (2.1 * t + X / 590) - .35)
        pose = Pose()
        pose.slide(self.scarf * self.loose, -5.4 * gust,
                   (-14.8 + 10.0 * wave) * gust)
        pose.slide(self.hair * self.lock, -4 * gust, -5.2 * gust)
        pose.hinge(self.head, (264,260), 2.2 * turn)
        return cv2.remap(image, pose.x, pose.y, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def encode(name, performance, encoder):
    image = cv2.imread(str(PORTRAITS / (name + ".webp")))
    out = PORTRAITS / "motion" / (name + ".mp4")
    out.parent.mkdir(exist_ok=True)
    command = [encoder, "-hide_banner", "-loglevel", "error", "-y",
               "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
               "-r", str(FPS), "-i", "pipe:0", "-an", "-c:v", "libx264",
               "-pix_fmt", "yuv420p", "-crf", "22", "-preset", "slow",
               "-threads", "3", "-movflags", "+faststart", str(out)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as process:
        for i in range(FRAMES):
            process.stdin.write(performance.render(image, i / (FRAMES - 1)).tobytes())
        process.stdin.close()
        if process.wait():
            raise RuntimeError(f"FFmpeg failed to encode {name}")
    print(f"{name}: {out.stat().st_size:,} bytes", flush=True)


if __name__ == "__main__":
    cv2.setNumThreads(2)
    ffmpeg = os.environ.get("FFMPEG_BINARY") or shutil.which("ffmpeg")
    if not ffmpeg:
        raise SystemExit("Add ffmpeg to PATH or set FFMPEG_BINARY.")
    for role, actor in (("mizuki", Mizuki()), ("haruki", Haruki()),
                        ("ranmaru", Ranmaru()), ("kyoya", Kyoya())):
        encode(role, actor, ffmpeg)
