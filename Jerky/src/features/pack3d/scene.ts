import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
  type Texture,
} from "three";

const assets = "/catalog/pack3d";

/**
 * pouch.bin holds three grids of points, one after another: the front film, the back film and the bottom fold.
 * Each grid has its positions (int16, 1.2 units at full range), normals (int8) and light in the creases (uint8).
 * The shape comes from a cloth simulation of a filled stand-up pouch.
 */
const grids = [
  { rows: 119, columns: 81, reversed: false },
  { rows: 119, columns: 81, reversed: true },
  { rows: 39, columns: 81, reversed: true },
] as const;
const unit = 1.2 / 32767;

/** The front of the pack fills this box, which has the shape of the pictures in /catalog/cutout. */
const box = { width: 1.476, height: 2.132, centerY: -0.004, fov: 17 };

function readGrids(data: ArrayBuffer) {
  let offset = 0;
  return grids.map(({ rows, columns, reversed }) => {
    const count = rows * columns;
    const packed = new Int16Array(data.slice(offset, offset + count * 6));
    offset += count * 6;
    const normals = new Int8Array(data.slice(offset, offset + count * 3));
    offset += count * 3;
    const crease = new Uint8Array(data.slice(offset, offset + count));
    offset += count;

    const uv = new Float32Array(count * 2);
    const index: number[] = [];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const at = row * columns + column;
        const across = column / (columns - 1);
        uv[at * 2] = reversed ? 1 - across : across;
        uv[at * 2 + 1] = row / (rows - 1);
        if (row === rows - 1 || column === columns - 1) continue;
        const right = at + 1;
        const up = at + columns;
        if (reversed) index.push(at, up, right, right, up, up + 1);
        else index.push(at, right, up, right, up + 1, up);
      }
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(Float32Array.from(packed, (value) => value * unit), 3));
    geometry.setAttribute("normal", new BufferAttribute(normals, 3, true));
    geometry.setAttribute("crease", new BufferAttribute(crease, 1, true));
    geometry.setAttribute("uv", new BufferAttribute(uv, 2));
    geometry.setIndex(index);
    return geometry;
  });
}

/** A dark photo studio with a few soft lamps. The film reflects it, and that is what shows the volume. */
function studio() {
  const scene = new Scene();
  scene.background = new Color(0x1a1817);
  const lamp = (width: number, height: number, x: number, y: number, z: number, strength: number, color: number) => {
    const material = new MeshBasicMaterial({ color: new Color(color).multiplyScalar(strength), side: DoubleSide });
    const mesh = new Mesh(new PlaneGeometry(width, height), material);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    scene.add(mesh);
  };
  lamp(2.6, 7, -6, 1.2, 2.6, 7.5, 0xfff8f0);
  lamp(1.5, 6, 6, 0.8, 1.2, 6, 0xffeede);
  lamp(6, 2.2, 0, 6, 2.5, 4.5, 0xfffaf5);
  lamp(3, 1.4, 1.5, -0.5, 8, 1.1, 0xfff6ee);
  lamp(3, 5, 1, 1, -7, 2.2, 0xffe8d4);
  return scene;
}

export type PackScene = {
  /** Turn in radians. Zero looks at the front. */
  render: (turn: number, tilt: number, label: number) => void;
  /** Size of the pack box in CSS pixels, and how far the canvas reaches past it on each side. */
  resize: (width: number, height: number, sideRoom: number, topRoom: number) => void;
  dispose: () => void;
};

export async function createPackScene(canvas: HTMLCanvasElement, labels: string[], pixelRatio: number): Promise<PackScene> {
  const loader = new TextureLoader();
  const picture = async (name: string, color: boolean) => {
    const texture = await loader.loadAsync(`${assets}/${name}.webp`);
    if (color) texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  };
  const [data, seal, back, ...fronts] = await Promise.all([
    fetch(`${assets}/pouch.bin`).then((response) => {
      if (!response.ok) throw new Error("The pack shape did not load");
      return response.arrayBuffer();
    }),
    picture("seal-normal", false),
    picture("back", true),
    ...labels.map((label) => picture(label, true)),
  ]);

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(pixelRatio);
  renderer.setClearColor(0x000000, 0);

  const generator = new PMREMGenerator(renderer);
  const light = generator.fromScene(studio(), 0.02);
  generator.dispose();

  const film = (map: Texture | null) => {
    const material = new MeshPhysicalMaterial({
      map,
      color: map ? 0xffffff : 0x141313,
      // The print keeps a little of its own light, so it stays readable when the pack turns away from the lamps.
      emissive: map ? 0xffffff : 0x000000,
      emissiveMap: map,
      emissiveIntensity: 0.22,
      normalMap: map ? seal : null,
      roughness: 0.46,
      metalness: 0,
      envMap: light.texture,
      envMapIntensity: 1.15,
      side: DoubleSide,
    });
    // The creases get less of the studio light, on the film and in its shine.
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float crease;\nvarying float vCrease;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvCrease = crease;");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vCrease;")
        .replace("#include <opaque_fragment>", "outgoingLight *= mix(0.12, 1.0, vCrease);\n#include <opaque_fragment>");
    };
    return material;
  };

  const materials = [film(fronts[0]), film(back), film(null)];
  const geometries = readGrids(data);
  const pack = new Group();
  geometries.forEach((geometry, index) => pack.add(new Mesh(geometry, materials[index])));
  const scene = new Scene();
  scene.add(pack);

  const camera = new PerspectiveCamera(box.fov, box.width / box.height, 0.1, 30);
  camera.position.set(0, box.centerY, box.height / 2 / Math.tan((box.fov * Math.PI) / 360));

  return {
    render(turn, tilt, label) {
      pack.rotation.set(tilt, turn, 0);
      const front = fronts[label] ?? fronts[0];
      materials[0].map = front;
      materials[0].emissiveMap = front;
      renderer.render(scene, camera);
    },
    resize(width, height, sideRoom, topRoom) {
      renderer.setSize(width + sideRoom * 2, height + topRoom * 2, false);
      camera.setViewOffset(width, height, -sideRoom, -topRoom, width + sideRoom * 2, height + topRoom * 2);
    },
    dispose() {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      [seal, back, ...fronts].forEach((texture) => texture.dispose());
      light.dispose();
      renderer.dispose();
    },
  };
}
