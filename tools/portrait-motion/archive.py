"""Render four hand-keyed manga portrait loops from the approved WebP illustrations.

Usage: python archive.py --ffmpeg /path/to/ffmpeg
Requires OpenCV and NumPy. The coordinates are in the original 648 × 864 drawings.
"""

import argparse
import math
import shutil
import subprocess
from pathlib import Path

import cv2
import numpy as np


ROOT = Path(__file__).resolve().parents[2]
PORTRAITS = ROOT / "frontend/public/portraits"
WIDTH, HEIGHT = 648, 864
FPS = 20
X, Y = np.meshgrid(np.arange(WIDTH, dtype=np.float32), np.arange(HEIGHT, dtype=np.float32))


def smooth(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def ellipse(cx, cy, rx, ry, core=0.30):
    radius = np.sqrt(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2)
    return smooth((1 - radius) / (1 - core))


def shape(points, feather=8):
    mask = np.zeros((HEIGHT, WIDTH), np.uint8)
    cv2.fillPoly(mask, [np.array(points, np.int32)], 255)
    return cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), feather)


def keys(t, points):
    if t <= points[0][0]:
        return points[0][1]
    for (t0, a), (t1, b) in zip(points, points[1:]):
        if t <= t1:
            return a + (b - a) * smooth((t - t0) / (t1 - t0))
    return points[-1][1]


def wave(t, phase=0):
    return math.sin(2 * math.pi * (t - phase)) - math.sin(-2 * math.pi * phase)


class Rig:
    """Inverse sampling offsets with separate weights for linked pieces of ink."""

    def __init__(self):
        self.parts = []

    def move(self, name, weight, dx=0, dy=0):
        self.parts.append((name, weight * dx, weight * dy))

    def turn(self, name, weight, pivot, degrees):
        # Tangents keep tiny joint rotations exactly registered at zero.
        theta = math.radians(degrees)
        self.move(name, weight, -(Y - pivot[1]) * theta, (X - pivot[0]) * theta)

    def draw(self, original, pose):
        map_x, map_y = X.copy(), Y.copy()
        for name, dx, dy in self.parts:
            amount = pose[name]
            if amount != 0:
                map_x -= dx * amount
                map_y -= dy * amount
        return cv2.remap(original, map_x, map_y, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def iwao():
    rig = Rig()
    head = shape([(172,277),(176,178),(195,152),(177,145),(193,68),(234,39),
                  (312,32),(329,97),(394,97),(450,125),(469,193),(431,219),
                  (412,313),(378,336),(255,294)], 12)
    rig.turn("salute", head, (273,307), 2.7)
    rig.move("brow", ellipse(360,158,45,26,.45), -1,-8)
    rig.move("smile", ellipse(345,235,28,21), -2,-4)
    forearms = shape([(167,506),(388,474),(513,499),(620,527),(645,594),
                      (625,672),(498,704),(372,733),(225,707)], 24)
    rig.move("brace", forearms, -2,-8)
    # The wind reaches the narrow tip of the ochre scarf after the front fold.
    tail = shape([(13,499),(66,402),(127,338),(172,326),(128,463),(127,592),
                  (123,758),(120,849),(5,864),(0,807),(0,695)], 12)
    rig.move("scarf", tail * smooth((Y - 395) / 390), 12,-4)
    rig.move("tip", tail * smooth((Y - 570) / 235), 9,2)

    def pose(t):
        salute = keys(t, [(0,0),(.12,0),(.31,1),(.43,.82),(.68,0),(1,0)])
        return dict(salute=salute, brace=salute,
                    brow=keys(t,[(0,0),(.05,0),(.15,1),(.38,1),(.53,0),(1,0)]),
                    smile=salute, scarf=wave(t), tip=wave(t*2,.1)*.65)
    return rig, pose, 4.6


def setsuna():
    rig = Rig()
    # The cuff, knuckles and fingertips are articulated separately; the katana stays sheathed.
    fingers = shape([(191,577),(218,542),(258,534),(292,541),(279,588),
                     (266,655),(235,673),(187,652)], 6)
    rig.turn("tap", fingers * smooth((Y - 535) / 84), (242,548), -9)
    rig.move("tap", fingers * smooth((Y - 550) / 68), 0,-9)
    rig.move("little", ellipse(200,629,18,43,.46), -4,4)
    rig.move("wrist", ellipse(310,553,103,58,.38), -1.5,-3.5)
    ribbon = shape([(4,410),(30,342),(120,290),(106,284),(167,260),
                    (198,259),(214,278),(123,327),(71,378)], 7)
    rig.move("ribbon", ribbon * smooth((199-X)/156), 3,13)
    rig.move("loose", ellipse(72,430,68,64), -6,4)

    def pose(t):
        tap = keys(t,[(0,0),(.09,0),(.23,1),(.27,1),(.33,0),
                      (.46,0),(.55,.74),(.62,0),(1,0)])
        return dict(tap=tap, little=keys(t,[(0,0),(.16,0),(.28,1),(.37,0),(.47,0),(.59,.7),(.69,0),(1,0)]),
                    wrist=tap,ribbon=wave(t,.10),loose=wave(t,.20))
    return rig, pose, 4.25


def tsumugi():
    rig = Rig()
    hand = shape([(0,502),(28,451),(45,400),(47,368),(77,337),(136,329),
                  (179,365),(192,382),(183,402),(147,427),(111,447),
                  (80,469),(57,545),(0,618)], 9)
    rig.move("pull", hand * (.28+.72*smooth((565-Y)/133)), -14,-15)
    # The silk follows her pinch, then lags in the open span above the collar.
    strand = shape([(165,373),(203,392),(260,452),(301,509),(355,536),(381,554),
                    (359,561),(298,535),(266,510),(210,429),(176,405)], 8)
    rig.move("pull", strand * smooth((348-X)/169), -14,-15)
    rig.move("bow", ellipse(264,475,84,70), 2,-9)
    loop = shape([(0,201),(96,200),(145,238),(136,260),(91,233),(53,230),
                  (20,246),(0,287)], 8)
    rig.move("loop", loop, 0,-12)
    rig.move("loop", ellipse(22,366,51,47), -3,-5)
    spindle = shape([(244,864),(258,793),(272,748),(255,733),(252,681),(288,649),
                     (271,629),(266,600),(308,581),(333,545),(384,477),(405,470),
                     (381,566),(388,637),(416,681),(457,726),(460,805),(380,806),
                     (323,765),(280,849)], 8)
    rig.turn("spindle", spindle, (346,700), -4.2)
    rig.move("spindle", ellipse(417,635,86,48), -4,-3)
    rig.move("silk", ellipse(546,632,105,38,.4), 0,-9)
    rig.move("silk", ellipse(614,732,57,86,.4), -10,0)

    def pose(t):
        pull = keys(t,[(0,0),(.075,0),(.29,1),(.43,.93),(.70,0),(1,0)])
        return dict(pull=pull,spindle=keys(t,[(0,0),(.12,0),(.34,1),(.51,.95),(.75,0),(1,0)]),
                    bow=pull,loop=keys(t,[(0,0),(.11,0),(.34,1),(.49,.82),(.78,0),(1,0)]),
                    silk=wave(t*2,.12)*.26+pull)
    return rig, pose, 4.8


def raizo():
    rig = Rig()
    face = shape([(163,195),(218,124),(273,93),(352,78),(411,113),(453,163),
                  (475,245),(446,310),(413,318),(373,403),(336,424),
                  (294,398),(258,359),(236,303),(187,267)], 11)
    # A deliberate bow on the exhale: the goatee travels farther than the hair tie.
    rig.move("bow", face * (.42+.58*smooth((Y-130)/210)), -3,14)
    rig.turn("bow",face,(341,115),1.2)
    rig.move("brows",ellipse(350,270,73,21,.48),0,3)
    rig.move("breath",ellipse(148,338,159,100,.25),1,-6.5)
    rig.move("breath",ellipse(466,341,100,92,.22),-1,-5)
    fingers = shape([(202,677),(254,671),(282,714),(314,808),(298,858),
                     (273,863),(211,852),(204,837),(215,795)], 7)
    rig.turn("hand", fingers * smooth((Y-688)/131), (245,704), 3)
    rig.move("hand", fingers * smooth((Y-722)/109),-3,5)
    lock = ellipse(223,166,58,65)
    rig.move("strand", lock, -4,3)

    def pose(t):
        inhale = keys(t,[(0,0),(.32,1),(.43,.98),(.75,-.15),(1,0)])
        bow = keys(t,[(0,0),(.22,-.17),(.39,-.14),(.64,1),(.75,.88),(1,0)])
        return dict(breath=inhale,bow=bow,brows=bow,hand=bow,strand=wave(t)*.75)
    return rig,pose,5.0


PORTRAIT_RIGS = {"iwao":iwao, "setsuna":setsuna, "tsumugi":tsumugi, "raizo":raizo}


def render(name, ffmpeg):
    source = cv2.imread(str(PORTRAITS / f"{name}.webp"))
    rig, pose, seconds = PORTRAIT_RIGS[name]()
    output = PORTRAITS / "motion" / f"{name}.mp4"
    output.parent.mkdir(parents=True, exist_ok=True)
    count = round(FPS * seconds)
    command = [ffmpeg, "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24",
               "-s", f"{WIDTH}x{HEIGHT}", "-r", str(FPS), "-i", "-", "-an", "-c:v",
               "libx264", "-threads", "3", "-preset", "slow", "-crf",
               "24" if name == "iwao" else "20", "-pix_fmt",
               "yuv420p", "-movflags", "+faststart", str(output)]
    with subprocess.Popen(command, stdin=subprocess.PIPE) as enc:
        for i in range(count):
            frame = rig.draw(source, pose(i/(count-1)))
            enc.stdin.write(frame.tobytes())
        enc.stdin.close()
        if enc.wait():
            raise RuntimeError(f"FFmpeg failed on {name}")
    print(f"{name}: {count} frames; {output.stat().st_size:,} bytes", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ffmpeg", default=shutil.which("ffmpeg") or "ffmpeg")
    parser.add_argument("names", nargs="*", default=list(PORTRAIT_RIGS))
    args = parser.parse_args()
    for char in args.names:
        render(char, args.ffmpeg)

