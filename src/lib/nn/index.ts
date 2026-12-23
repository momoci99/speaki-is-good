// 신경망 엔진의 입구. 화면에서는 이 파일만 가져다 쓰면 된다.
import { createGpuTrainer } from './gpu.ts';
import { createCpuTrainer } from './mlp.ts';
import type { NetworkConfig, TargetImage, Trainer } from './network.ts';

export { createGpuTrainer } from './gpu.ts';
export { createCpuTrainer, Mlp } from './mlp.ts';
export { CPU_CONFIG, DEFAULT_CONFIG, type LayerShape, type NetworkConfig, type TargetImage, type Trainer } from './network.ts';

export interface TrainerOptions {
  /** 기본은 'auto': GPU를 먼저 시도하고 안 되면 CPU로 만든다. */
  backend?: 'auto' | 'gpu' | 'cpu';
  /** CPU로 바뀔 때 덮어쓸 설정. CPU는 훨씬 느리므로 작은 신경망(CPU_CONFIG)을 권한다. */
  cpuConfig?: Partial<NetworkConfig>;
}

export async function createTrainer(
  config: Partial<NetworkConfig>, image: TargetImage, { backend = 'auto', cpuConfig = {} }: TrainerOptions = {},
): Promise<Trainer> {
  if (backend !== 'cpu') {
    try {
      return await createGpuTrainer(config, image);
    } catch (error) {
      if (backend === 'gpu' || error instanceof RangeError) throw error; // 잘못된 설정은 CPU에서도 잘못이다.
      console.info('WebGPU 대신 CPU로 학습합니다.', error);
    }
  }
  return createCpuTrainer({ ...config, ...cpuConfig }, image);
}
