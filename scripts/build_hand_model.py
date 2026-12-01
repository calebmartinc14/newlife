"""Generate the original low-poly demo mesh and its static SVG preview."""
import json
from math import cos, radians, sin, sqrt
from pathlib import Path


ASSETS = Path(__file__).resolve().parents[1] / "dist" / "assets"
PALETTE = ["#b2e5ed", "#2bbbc6", "#385872", "#6396ac", "#b5f5cd"]
vertices, faces = [], []


def part(x, y, z, width, length, depth, angle, color, *, oval=False, taper=0):
    """An extruded ring with bevels. Faces wind counterclockwise outside."""
    outline = [(cos(i * radians(45)), sin(i * radians(45))) for i in range(8)] if oval else [
        (1, 0.64), (0.64, 1), (-0.64, 1), (-1, 0.64),
        (-1, -0.64), (-0.64, -1), (0.64, -1), (1, -0.64),
    ]
    start = len(vertices)
    n = len(outline)
    a = radians(angle)
    for dz, size in [(-.5, .80), (-.30, 1), (.30, 1), (.5, .80)]:
        for u, v in outline:
            px = u * width / 2 * size * (1 + v * taper)
            py = v * length / 2 * size
            vertices.append([round(x + px * cos(a) - py * sin(a), 3),
                             round(y + px * sin(a) + py * cos(a), 3), round(z + depth * dz, 3)])
    faces.append([color, *range(start + n - 1, start - 1, -1)])
    for layer in range(3):
        row = start + layer * n
        for i in range(n):
            j = (i + 1) % n
            faces.append([color, row + i, row + j, row + n + j, row + n + i])
    faces.append([color, *range(start + 3 * n, start + 4 * n)])


def model():
    part(.06, -1.54, -.03, 1.31, .69, .65, -3, 2)
    part(.06, -1.37, -.03, 1.52, .25, .78, -3, 1)
    part(.05, -1.05, -.03, 1.13, .52, .56, -3, 3)
    part(.06, -.43, 0, 1.91, 1.54, .71, 0, 2, taper=.15)
    part(.06, -.40, .31, 1.94, 1.39, .28, 0, 0, taper=.15)
    part(.06, -.44, -.33, 1.50, 1.07, .22, 0, 3, taper=.17)
    part(.06, -.75, .45, 1.03, .15, .07, 0, 1)
    part(.06, -.45, .46, .70, .27, .06, 0, 3)
    for x in [-.15, .06, .27]:
        part(x, -.45, .495, .09, .10, .04, 0, 4, oval=True)
    # Knuckles and finger segments are visibly separate demonstration pieces.
    for x, y, z, angle, width, lengths in [
        (-.68, .29, -.03, 9, .41, [.64, .46, .41]),
        (-.18, .35, .00, 2, .42, [.74, .52, .43]),
        (.32, .32, -.02, -5, .40, [.66, .49, .42]),
        (.76, .22, -.07, -14, .37, [.49, .37, .34]),
        (-.82, -.56, .02, 62, .48, [.58, .46]),
    ]:
        for i, length in enumerate(lengths):
            direction = radians(angle)
            dx, dy = -sin(direction), cos(direction)
            part(x, y, z, width * .8, .25, width * .9, angle, 2, oval=True)
            offset = length / 2 + .085
            part(x + dx * offset, y + dy * offset, z, width, length, width, angle,
                 0 if i != len(lengths) - 1 else 1, taper=-.09)
            x += dx * (length + .13)
            y += dy * (length + .13)
            z -= .035
            width *= .94


def preview():
    yaw, tilt = .58, -.22
    points = []
    for x, y, z in vertices:
        a, b = x * cos(yaw) + z * sin(yaw), -x * sin(yaw) + z * cos(yaw)
        points.append((a, y * cos(tilt) - b * sin(tilt), y * sin(tilt) + b * cos(tilt)))
    painted = []
    for color, *indices in faces:
        ring = [points[i] for i in indices]
        a, b = ([p[i] - ring[0][i] for i in range(3)] for p in ring[1:3])
        nx, ny, nz = (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
        if nz <= 0:
            continue
        light = .62 + .38 * max(0, (-.48 * nx + .56 * ny + .66 * nz) / sqrt(nx * nx + ny * ny + nz * nz))
        fill = "#" + "".join(f"{round(int(PALETTE[color][i:i + 2], 16) * light):02x}" for i in (1, 3, 5))
        projected = " ".join(f"{360 + x * 104:.1f},{270 - y * 104:.1f}" for x, y, _ in ring)
        painted.append((sum(p[2] for p in ring) / len(ring), f'<polygon fill="{fill}" points="{projected}"/>'))
    return '\n'.join([
        '<svg xmlns="http://www.w3.org/2000/svg" width="720" height="540" viewBox="0 0 720 540">',
        '<defs><pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#86d9ee" stroke-opacity=".14"/></pattern></defs>',
        '<path fill="url(#grid)" d="M0 0h720v540H0z"/>',
        '<circle cx="360" cy="270" r="219" fill="none" stroke="#86d9ee" stroke-opacity=".28" stroke-dasharray="3 9"/>',
        '<g stroke="#0d2937" stroke-opacity=".44" stroke-width=".8" stroke-linejoin="round">',
        *(item for _, item in sorted(painted)), '</g>', '</svg>',
    ]) + '\n'


if __name__ == "__main__":
    model()
    mesh = {"vertices": vertices, "faces": faces, "palette": PALETTE}
    (ASSETS / "hand-model.json").write_text(json.dumps(mesh, separators=(",", ":")) + "\n", encoding="utf-8")
    (ASSETS / "hand-preview.svg").write_text(preview(), encoding="utf-8")
