import { Component, type ReactNode } from 'react';
import { faceUrl } from '../lib/assets.ts';

/** 페이지를 불러오거나 그리다 실패하면 백지 대신 안내를 보여준다. 다른 페이지로 옮기면 key가 바뀌어 다시 시도한다. */
export class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(e: unknown) { console.error(e); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <div className="wrap wait" role="alert">
      <img src={faceUrl('sob')} alt="" width={118} height={125} />
      <p>흐엥, 페이지를 못 가져왔어요. 다시 한번만 눌러주세요!</p>
      <p><button className="btn main" onClick={() => location.reload()}>새로고침</button> <a className="btn" href="#/">처음으로</a></p>
    </div>;
  }
}
