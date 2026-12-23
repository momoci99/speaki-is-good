// 픽셀 하나하나가 조각인 스피키를 GPU로 정상화한다.
//
// 값 v 는 "원래 v번째 자리"라는 뜻이고, 자리는 Z자 곡선(모턴 순서)으로 화면에 놓인다.
// 그래서 정렬된 묶음은 항상 네모난 구역이 되고, 그 안에 작은 스피키가 한 마리씩 나타난다.

const SORT = /* wgsl */ `
struct Pass { half: u32, flip: u32, pairs: u32, seed: u32 }
@group(0) @binding(0) var<storage, read_write> a: array<u32>;
@group(0) @binding(1) var<uniform> p: Pass;

// 바이토닉 정렬의 한 단계. 서로 겹치지 않는 짝들을 한꺼번에 비교하고 바꾼다.
@compute @workgroup_size(256)
fn step(@builtin(global_invocation_id) id: vec3u) {
  let t = id.x;
  if (t >= p.pairs) { return; }
  let low = t & (p.half - 1u);
  let i = ((t - low) << 1u) + low;
  let j = select(i + p.half, i ^ (2u * p.half - 1u), p.flip == 1u);
  let x = a[i];
  let y = a[j];
  if (x > y) { a[i] = y; a[j] = x; }
}

// 섞기. 모든 과정이 일대일 대응이라 번호가 겹치거나 빠지지 않는다.
@compute @workgroup_size(256)
fn shuffle(@builtin(global_invocation_id) id: vec3u) {
  let n = p.pairs * 2u;
  let at = id.x + id.y * 256u * 1024u;
  if (at >= n) { return; }
  let mask = n - 1u;
  let s = max(1u, firstTrailingBit(n) / 2u);
  var v = at;
  for (var r = 0u; r < 5u; r++) {
    v = (v * 0x9E3779B1u + p.seed * (2u * r + 1u)) & mask;
    v = v ^ (v >> s);
  }
  a[at] = v;
}
`;

const CHECK = /* wgsl */ `
@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<storage, read_write> wrong: atomic<u32>;
@compute @workgroup_size(256)
fn check(@builtin(global_invocation_id) id: vec3u) {
  let at = id.x + id.y * 256u * 1024u;
  if (at < arrayLength(&a) && a[at] != at) { atomicAdd(&wrong, 1u); }
}
`;

const DRAW = /* wgsl */ `
struct View { center: vec2f, span: f32, side: f32, px: f32, tile: f32, faces: f32, lines: f32 }
@group(0) @binding(0) var<storage, read> a: array<u32>;
@group(0) @binding(1) var<uniform> view: View;
@group(0) @binding(2) var big: texture_2d<f32>;
@group(0) @binding(3) var small: texture_2d<f32>;
@group(0) @binding(4) var smooth_: sampler;

@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  return vec4f(f32((i << 1u) & 2u) * 2. - 1., f32(i & 2u) * 2. - 1., 0., 1.);
}

fn spread(v: u32) -> u32 {
  var x = v & 0xffffu;
  x = (x | (x << 8u)) & 0x00ff00ffu;
  x = (x | (x << 4u)) & 0x0f0f0f0fu;
  x = (x | (x << 2u)) & 0x33333333u;
  return (x | (x << 1u)) & 0x55555555u;
}
fn squeeze(v: u32) -> u32 {
  var x = v & 0x55555555u;
  x = (x | (x >> 1u)) & 0x33333333u;
  x = (x | (x >> 2u)) & 0x0f0f0f0fu;
  x = (x | (x >> 4u)) & 0x00ff00ffu;
  return (x | (x >> 8u)) & 0x0000ffffu;
}

// 조각의 색: 큰 스피키의 색에, 그 자리에 깔린 작은 스피키의 무늬를 얹는다.
fn color(v: u32) -> vec3f {
  let home = vec2f(f32(squeeze(v)), f32(squeeze(v >> 1u)));
  let base = textureSampleLevel(big, smooth_, (home + .5) / view.side, 0.).rgb;
  let cell = floor(home / view.tile);
  let face = floor(fract(sin(dot(cell, vec2f(12.9898, 78.233))) * 43758.5453) * view.faces);
  let at = (home - cell * view.tile + .5) / view.tile;
  let size = vec2f(textureDimensions(small));
  let tiny = textureLoad(small, vec2u((vec2f(face, 0.) + at) * vec2f(size.x / view.faces, size.y)), 0).rgb;
  return base * (.62 + .5 * tiny);
}

@fragment fn fs(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let perPx = view.span * view.side / view.px;       // 화면 1픽셀에 들어가는 조각 수
  let ss = clamp(u32(ceil(perPx)), 1u, 4u);
  let origin = (view.center - view.span * .5) * view.side;
  var sum = vec3f(0.);
  for (var y = 0u; y < ss; y++) {
    for (var x = 0u; x < ss; x++) {
      let sub = (vec2f(f32(x), f32(y)) + .5) / f32(ss) - .5;
      let c = clamp(origin + (pos.xy + sub) * perPx, vec2f(0.), vec2f(view.side - 1.));
      sum += color(a[spread(u32(c.x)) | (spread(u32(c.y)) << 1u)]);
    }
  }
  var rgb = sum / f32(ss * ss);
  // 구분선은 조각이 충분히 커졌을 때만 아주 약하게
  let cellPx = 1. / perPx;
  let f = fract(origin + pos.xy * perPx) * cellPx;
  if (min(f.x, f.y) < 1.) { rgb = mix(rgb, vec3f(.23, .16, .24), .12 * view.lines * smoothstep(5., 14., cellPx)); }
  return vec4f(rgb, 1.);
}
`;

export interface View { x: number; y: number; span: number }

export interface Pictures { big: ImageBitmap; small: ImageBitmap; faces: number }

/** 한 변이 side(2의 거듭제곱)일 때 필요한 정렬 단계 목록 */
export function bitonicPasses(n: number) {
  const out: { half: number; flip: number }[] = [];
  for (let k = 1; k < n; k *= 2) {
    out.push({ half: k, flip: 1 });
    for (let h = k / 2; h >= 1; h /= 2) out.push({ half: h, flip: 0 });
  }
  return out;
}

const SLOT = 256; // 동적 오프셋의 기본 정렬 단위

export class GpuSand {
  readonly device: GPUDevice;
  readonly side: number;
  readonly n: number;
  readonly passes: { half: number; flip: number }[];
  done = 0;
  lost: Promise<GPUDeviceLostInfo>;
  private canvas: HTMLCanvasElement;
  private groups: number;
  private whole: [number, number]; // 모든 조각을 훑을 때의 묶음 수. 한 방향 한도(65535)를 넘지 않게 나눈다
  private view: GPUBuffer;
  private params: GPUBuffer;
  private data: GPUBuffer;
  private pipes: Record<'step' | 'shuffle' | 'check', GPUComputePipeline>;
  private draws: GPURenderPipeline;
  private sortBind: GPUBindGroup;
  private drawBind: GPUBindGroup;
  private ctx: GPUCanvasContext;
  private textures: GPUTexture[];

  private constructor(device: GPUDevice, canvas: HTMLCanvasElement, side: number, pics: Pictures) {
    this.device = device;
    this.canvas = canvas;
    this.side = side;
    const n = (this.n = side * side);
    this.groups = Math.ceil(n / 2 / 256);
    this.whole = [Math.min(1024, Math.ceil(n / 256)), Math.ceil(n / 256 / 1024)];
    this.passes = bitonicPasses(n);
    this.lost = device.lost;
    this.data = device.createBuffer({ size: n * 4, usage: GPUBufferUsage.STORAGE });
    this.view = device.createBuffer({ size: 32, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    this.params = device.createBuffer({ size: SLOT * (this.passes.length + 1), usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    const table = new Uint32Array((SLOT / 4) * (this.passes.length + 1));
    this.passes.forEach((p, i) => table.set([p.half, p.flip, n / 2, 0], (i * SLOT) / 4));
    device.queue.writeBuffer(this.params, 0, table);

    const sortLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform', hasDynamicOffset: true, minBindingSize: 16 } },
      ],
    });
    const layout = device.createPipelineLayout({ bindGroupLayouts: [sortLayout] });
    const sort = device.createShaderModule({ code: SORT });
    this.pipes = {
      step: device.createComputePipeline({ layout, compute: { module: sort, entryPoint: 'step' } }),
      shuffle: device.createComputePipeline({ layout, compute: { module: sort, entryPoint: 'shuffle' } }),
      check: device.createComputePipeline({ layout: 'auto', compute: { module: device.createShaderModule({ code: CHECK }) } }),
    };
    this.sortBind = device.createBindGroup({
      layout: sortLayout,
      entries: [{ binding: 0, resource: { buffer: this.data } }, { binding: 1, resource: { buffer: this.params, size: 16 } }],
    });

    const format = navigator.gpu.getPreferredCanvasFormat();
    this.ctx = canvas.getContext('webgpu')!;
    this.ctx.configure({ device, format, alphaMode: 'opaque' });
    const module = device.createShaderModule({ code: DRAW });
    this.draws = device.createRenderPipeline({ layout: 'auto', vertex: { module }, fragment: { module, targets: [{ format }] } });
    this.textures = [pics.big, pics.small].map(source => {
      const size = [source.width, source.height];
      const t = device.createTexture({ size, format: 'rgba8unorm', usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT });
      device.queue.copyExternalImageToTexture({ source }, { texture: t }, size);
      return t;
    });
    this.faces = pics.faces;
    this.drawBind = device.createBindGroup({
      layout: this.draws.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: this.data } },
        { binding: 1, resource: { buffer: this.view } },
        { binding: 2, resource: this.textures[0].createView() },
        { binding: 3, resource: this.textures[1].createView() },
        { binding: 4, resource: device.createSampler({ magFilter: 'linear', minFilter: 'linear' }) },
      ],
    });
  }
  private faces: number;

  /** 지원하지 않는 기기면 null */
  static async create(canvas: HTMLCanvasElement, side: number, pics: Pictures): Promise<GpuSand | null> {
    const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
    if (!adapter) return null;
    const bytes = side * side * 4;
    if (bytes > adapter.limits.maxStorageBufferBindingSize || bytes > adapter.limits.maxBufferSize) return null;
    const device = await adapter.requestDevice({
      requiredLimits: { maxStorageBufferBindingSize: Math.max(bytes, 134217728), maxBufferSize: Math.max(bytes, 268435456) },
    });
    device.pushErrorScope('out-of-memory');
    device.pushErrorScope('validation');
    const sand = new GpuSand(device, canvas, side, pics);
    const errors = [await device.popErrorScope(), await device.popErrorScope()];
    const bad = errors.find(e => e);
    if (bad) { device.destroy(); throw new Error(bad.message); }
    return sand;
  }

  private compute(encoder: GPUCommandEncoder, pipe: GPUComputePipeline, from: number, to: number, gx: number, gy = 1) {
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipe);
    for (let i = from; i < to; i++) {
      pass.setBindGroup(0, this.sortBind, [i * SLOT]);
      pass.dispatchWorkgroups(gx, gy);
    }
    pass.end();
  }

  shuffle(seed = (Math.random() * 2 ** 31) | 0) {
    const last = this.passes.length;
    this.device.queue.writeBuffer(this.params, last * SLOT, new Uint32Array([0, 0, this.n / 2, seed]));
    const e = this.device.createCommandEncoder();
    this.compute(e, this.pipes.shuffle, last, last + 1, ...this.whole);
    this.device.queue.submit([e.finish()]);
    this.done = 0;
  }

  /** 정렬을 count 단계 진행한다. 끝났으면 true */
  advance(count: number) {
    const to = Math.min(this.passes.length, this.done + count);
    if (to > this.done) {
      const e = this.device.createCommandEncoder();
      this.compute(e, this.pipes.step, this.done, to, this.groups);
      this.device.queue.submit([e.finish()]);
      this.done = to;
    }
    return this.done === this.passes.length;
  }

  draw(v: View, lines = true) {
    const tile = this.side >= 4096 ? 64 : 32;
    this.device.queue.writeBuffer(this.view, 0, new Float32Array([v.x, v.y, v.span, this.side, this.canvas.width, tile, this.faces, lines ? 1 : 0]));
    const e = this.device.createCommandEncoder();
    const pass = e.beginRenderPass({ colorAttachments: [{ view: this.ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store' }] });
    pass.setPipeline(this.draws);
    pass.setBindGroup(0, this.drawBind);
    pass.draw(3);
    pass.end();
    this.device.queue.submit([e.finish()]);
  }

  /** 제자리에 없는 조각의 수. 0이면 완전히 정렬된 것이다. */
  async misplaced() {
    const d = this.device;
    const out = d.createBuffer({ size: 4, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC });
    const read = d.createBuffer({ size: 4, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
    const e = d.createCommandEncoder();
    const pass = e.beginComputePass();
    pass.setPipeline(this.pipes.check);
    pass.setBindGroup(0, d.createBindGroup({
      layout: this.pipes.check.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: this.data } }, { binding: 1, resource: { buffer: out } }],
    }));
    pass.dispatchWorkgroups(...this.whole);
    pass.end();
    e.copyBufferToBuffer(out, 0, read, 0, 4);
    d.queue.submit([e.finish()]);
    await read.mapAsync(GPUMapMode.READ);
    const wrong = new Uint32Array(read.getMappedRange())[0];
    out.destroy();
    read.destroy();
    return wrong;
  }

  idle() { return this.device.queue.onSubmittedWorkDone(); }

  destroy() {
    this.data.destroy();
    this.textures.forEach(t => t.destroy());
    this.device.destroy();
  }
}
