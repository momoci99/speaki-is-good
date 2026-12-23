// three.js 로 그리는 손실 언덕과 종이 인형 스피키
import {
  AmbientLight, BufferGeometry, CanvasTexture, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, Group, Line, LineBasicMaterial, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { loadFace, type Face } from '../lib/assets.ts';
import { EDGE, height, LOWEST } from '../lib/hill.ts';

const BANDS = ['#8fbfa6', '#a9cbb4', '#c5dfc6', '#e6ecc9', '#f4dcae', '#f3bf9a', '#ff9f9f', '#e58a9a', '#c98fb0', '#a98bbd'];
const TALL = 1.4; // 스피키의 키

export class HillScene {
  onPick: ((x: number, z: number) => void) | null = null;
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(38, 1, 0.1, 60);
  private controls: OrbitControls;
  private ground: Mesh;
  private doll = new Group();
  private card = new Group();
  private skins = new Map<Face, CanvasTexture>();
  private front: MeshBasicMaterial;
  private trail: Line;
  private dots = new Group();
  private host: HTMLElement;
  private size: ResizeObserver;
  private dead = false;
  private stop: (() => void) | null = null;

  constructor(host: HTMLElement) {
    this.host = host;
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    host.replaceChildren(this.renderer.domElement);
    this.camera.position.set(1.2, 10.6, 6.2);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.6, 0.35);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 15;
    this.controls.maxPolarAngle = 1.45;

    this.renderer.domElement.style.touchAction = 'pan-y'; // 세로로 밀면 페이지가 움직인다
    this.doll.rotation.order = 'YXZ';

    // 땅: 높이마다 색이 달라 등고선처럼 읽힌다
    const N = 150, geo = new PlaneGeometry(EDGE * 2, EDGE * 2, N, N).rotateX(-Math.PI / 2), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)));
    const flat = geo.toNonIndexed(), p = flat.attributes.position, colors: number[] = [], c = new Color();
    let top = -Infinity;
    for (let i = 0; i < p.count; i++) top = Math.max(top, p.getY(i));
    for (let i = 0; i < p.count; i += 3) {
      const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, k = Math.sqrt((y - LOWEST.y) / (top - LOWEST.y));
      c.set(BANDS[Math.min(BANDS.length - 1, Math.floor(k * BANDS.length))]);
      for (let v = 0; v < 3; v++) colors.push(c.r, c.g, c.b);
    }
    flat.setAttribute('color', new Float32BufferAttribute(colors, 3));
    flat.computeVertexNormals();
    this.ground = new Mesh(flat, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
    this.scene.add(this.ground, new AmbientLight('#ffffff', 2));
    const sun = new DirectionalLight('#fff4e0', 1.7);
    sun.position.set(-4, 7, 3);
    this.scene.add(sun);

    // 종이 인형: 흰 종이를 여러 겹 겹쳐 두께를 만들고 맨 앞에 그림을 붙인다
    this.front = new MeshBasicMaterial({ transparent: true, alphaTest: 0.4, side: DoubleSide });
    this.doll.add(this.card);
    this.scene.add(this.doll);

    this.trail = new Line(new BufferGeometry(), new LineBasicMaterial({ color: '#3b2a3c' }));
    this.scene.add(this.trail, this.dots);

    let sx = 0, sy = 0;
    const el = this.renderer.domElement;
    const down = (e: PointerEvent) => { sx = e.clientX; sy = e.clientY; };
    const up = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 5) return; // 끌면 시점 돌리기, 누르면 자리 고르기
      const r = el.getBoundingClientRect(), ray = new Raycaster();
      ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), this.camera);
      const hit = ray.intersectObject(this.ground)[0];
      if (hit) this.onPick?.(hit.point.x, hit.point.z);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    this.stop = () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); };
    this.size = new ResizeObserver(() => {
      const w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      this.renderer.setSize(w, h);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    });
    this.size.observe(host);
  }

  async load(faces: Face[]) {
    for (const f of faces) {
      const img = await loadFace(f);
      const cv = document.createElement('canvas');
      cv.width = cv.height = 512;
      const g = cv.getContext('2d')!, w = (512 * img.width) / img.height;
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, (512 - w) / 2, 0, w, 512);
      const t = new CanvasTexture(cv);
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 4;
      if (this.dead) { t.dispose(); return; }
      this.skins.set(f, t);
    }
    const plane = new PlaneGeometry(TALL, TALL), paper = new MeshBasicMaterial({ map: this.skins.get(faces[0]), alphaTest: 0.4, color: '#ffffff', side: DoubleSide });
    // 그림의 모양만 쓰고 색은 종이색으로 칠한다
    paper.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n diffuseColor.rgb = vec3(.93, .88, .86);'); };
    for (let i = 0; i < 9; i++) { const m = new Mesh(plane, paper); m.position.z = -i * 0.012; this.card.add(m); }
    this.front.map = this.skins.get(faces[0])!;
    this.front.needsUpdate = true;
    const face = new Mesh(plane, this.front);
    face.position.z = 0.006;
    this.card.add(face);
  }

  setFace(f: Face) {
    const t = this.skins.get(f);
    if (t && this.front.map !== t) this.front.map = t;
  }
  /** lift: 땅에서 떠오른 높이, spin: 굴러간 각도 */
  place(x: number, z: number, lift: number, spin: number) {
    this.doll.position.set(x, height(Math.max(-EDGE, Math.min(EDGE, x)), Math.max(-EDGE, Math.min(EDGE, z))) + TALL * 0.47 + lift, z);
    this.card.rotation.z = spin;
  }
  setTrail(points: [number, number][]) {
    const at = points.map(([x, z]) => new Vector3(x, height(x, z) + 0.04, z));
    this.trail.geometry.dispose();
    this.trail.geometry = new BufferGeometry().setFromPoints(at);
    for (const d of this.dots.children.slice(at.length)) this.dots.remove(d);
    for (let i = this.dots.children.length; i < at.length; i++) this.dots.add(new Mesh(DOT, INK));
    at.forEach((p, i) => this.dots.children[i].position.copy(p));
  }
  /** 화면에서 오른쪽으로 갈 때 +1. 굴러가는 방향을 맞추는 데 쓴다. */
  side(dx: number, dz: number) {
    const right = new Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0);
    return dx * right.x + dz * right.z >= 0 ? 1 : -1;
  }
  render() {
    this.controls.update();
    // 인형은 늘 이쪽을 보고, 위에서 내려다보면 살짝 뒤로 기댄다
    const c = this.camera.position, d = this.doll.position, flat = Math.hypot(c.x - d.x, c.z - d.z);
    this.doll.rotation.y = Math.atan2(c.x - d.x, c.z - d.z);
    this.doll.rotation.x = -Math.atan2(c.y - d.y, flat) * 0.6;
    this.renderer.render(this.scene, this.camera);
  }
  destroy() {
    this.dead = true;
    this.stop?.();
    this.size.disconnect();
    this.controls.dispose();
    this.skins.forEach(t => t.dispose());
    this.ground.geometry.dispose();
    this.trail.geometry.dispose();
    this.renderer.dispose();
    this.host.replaceChildren();
  }
}
const DOT = new SphereGeometry(0.045, 10, 8), INK = new MeshBasicMaterial({ color: '#3b2a3c' });
