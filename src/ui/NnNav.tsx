import { NN_TABS } from '../lib/lessons-nn.ts';
export const NnNav = ({ id }: { id: string }) => (
  <select aria-label="신경망 학습 고르기" value={id} onChange={e => { location.hash = `#/nn/${e.target.value}`; }}>
    {NN_TABS.map(([k, name]) => <option key={k} value={k}>{name}</option>)}
  </select>
);
