import { HALLS } from '../lib/halls.ts';
const ITEMS = HALLS.find(h => h.id === 'nn')!.items;
export const NnNav = ({ id }: { id: string }) => (
  <select aria-label="신경망 학습 고르기" value={id} onChange={e => { location.hash = `#/nn/${e.target.value}`; }}>
    {ITEMS.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}
  </select>
);
