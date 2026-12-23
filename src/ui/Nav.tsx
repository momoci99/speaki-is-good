import type { ReactNode } from 'react';
export function Nav({ children }: { children?: ReactNode }) {
  return <nav className="top"><a href="#/">스피키 알고리즘 대백과</a>{children}</nav>;
}
