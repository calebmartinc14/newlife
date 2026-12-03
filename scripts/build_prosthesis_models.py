"""Export shaded, display-only meshes from the sources in docs/ASSET_CREDITS.md."""
import argparse
import json
from pathlib import Path

import numpy as np
import trimesh
from OCP.BRep import BRep_Tool
from OCP.BRepLib import BRepLib_ToolTriangulatedShape
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.IFSelect import IFSelect_RetDone
from OCP.STEPControl import STEPControl_Reader
from OCP.TopAbs import TopAbs_FACE, TopAbs_REVERSED, TopAbs_SOLID
from OCP.TopExp import TopExp_Explorer
from OCP.TopLoc import TopLoc_Location
from OCP.TopoDS import TopoDS

ASSETS = Path(__file__).resolve().parents[1] / "dist" / "assets"


def shapes(shape, kind):
    explorer = TopExp_Explorer(shape, kind)
    while explorer.More():
        yield explorer.Current()
        explorer.Next()


def raptor_parts(step_file):
    reader = STEPControl_Reader()
    if reader.ReadFile(str(step_file)) != IFSelect_RetDone:
        raise ValueError(f"Unable to read STEP assembly: {step_file}")
    reader.TransferRoots()
    assembly = reader.OneShape()
    solids = list(shapes(assembly, TopAbs_SOLID))
    if len(solids) != 31:
        raise ValueError("Expected the pinned Raptor Reloaded assembly (31 solids)")
    BRepMesh_IncrementalMesh(assembly, .36, False, .50)

    for index, solid in enumerate(solids):
        vertices, normals, triangles = [], [], []
        for shape in shapes(solid, TopAbs_FACE):
            face = TopoDS.Face(shape)
            location = TopLoc_Location()
            mesh = BRep_Tool.Triangulation_s(face, location)
            if mesh is None:
                continue
            BRepLib_ToolTriangulatedShape.ComputeNormals_s(face, mesh)
            transform = location.Transformation()
            reversed_face = face.Orientation() == TopAbs_REVERSED
            first = len(vertices)
            for i in range(1, mesh.NbNodes() + 1):
                vertices.append(mesh.Node(i).Transformed(transform).Coord())
                normal = mesh.Normal(i).Transformed(transform)
                normals.append((normal.Reversed() if reversed_face else normal).Coord())
            for i in range(1, mesh.NbTriangles() + 1):
                a, b, c = mesh.Triangle(i).Get()
                triangles.append([first + j - 1 for j in ((a, c, b) if reversed_face else (a, b, c))])
        # The STEP assembly contains two wrist pins and their caps, a cuff and its tensioner,
        # a palm, then the finger links, tips, and pins. Keep the cuff group transformable.
        cuff = index in {0, 3, 4, 5, 8, 9, 10, 11}
        if index in {0, 12, 16, 17, 18, 19, 20}:
            color = "#d2e3e5"
        elif index in {21, 23, 25, 27, 29}:
            color = "#49bdb3"
        else:
            color = "#526c7c"
        yield np.array(vertices), np.array(normals), np.array(triangles), color, cuff, index == 0


def kwawu_parts(upper, lower):
    for file, color, movable in [(upper, "#d2e3e5", False), (lower, "#49bdb3", True)]:
        mesh = trimesh.load_mesh(file).smooth_shaded
        # OpenSCAD's -Z points towards the wrist. Show the wrist at the top.
        axes = [0, 2, 1]
        signs = [1, -1, 1]
        yield (
            mesh.vertices[:, axes] * signs, mesh.vertex_normals[:, axes] * signs,
            mesh.faces, color, movable, movable,
        )


def export(name, parts):
    parts = list(parts)
    points = np.concatenate([part[0] for part in parts])
    low, high = points.min(axis=0), points.max(axis=0)
    center = (low + high) / 2
    scale = 3.65 / (high[1] - low[1])
    data = []
    for vertices, normals, indices, color, movable, revisable in parts:
        if len(vertices) > 65536:
            raise ValueError("A part exceeds the renderer's 16-bit index range")
        # Interleave per-vertex position and normal for a single GPU buffer.
        attributes = np.column_stack(((vertices - center) * scale, normals))
        data.append({
            "attributes": attributes.round(4).ravel().tolist(),
            "indices": indices.ravel().tolist(),
            "color": color,
            "movable": movable,
            "revisable": revisable,
        })
    (ASSETS / f"{name}-model.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("raptor_step", type=Path)
    parser.add_argument("kwawu_upper_stl", type=Path)
    parser.add_argument("kwawu_lower_stl", type=Path)
    args = parser.parse_args()
    export("hand", raptor_parts(args.raptor_step))
    export("forearm", kwawu_parts(args.kwawu_upper_stl, args.kwawu_lower_stl))
