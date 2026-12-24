import type { Face } from '../assets.ts';
export interface Game { id: string; name: string; face: Face; tagline: string; learn: [string, string][] }
export const GAMES: Game[] = [
  { id: 'fix', name: '손으로 정상화', face: 'teary', tagline: '알고리즘보다 적게 바꿔서 고쳐주세요', learn: [['sort/selection', '선택 정렬'], ['sort/quick', '퀵 정렬']] },
  { id: 'race', name: '정렬 경주', face: 'shout', tagline: '누가 제일 먼저 끝낼까요? 간식 걸고 맞히기', learn: [['sort/insertion', '삽입 정렬'], ['sort/tim', '팀 정렬']] },
  { id: 'maze', name: '미로 탈출', face: 'evil', tagline: '벽을 쌓아 A*를 헤매게 만들어요', learn: [['graph/astar', 'A* 탐색'], ['graph/bfs', '너비 우선 탐색']] },
  { id: 'gomoku', name: '스피키 오목', face: 'proud', tagline: '스피키의 머릿속을 보면서 두는 오목', learn: [['ai/alphabeta', '알파베타 가지치기'], ['ai/minimax', '미니맥스']] },
  { id: 'pack', name: '간식 배낭', face: 'plead', tagline: '시간 안에 가장 알차게 싸주세요', learn: [['optimize/knapsack', '배낭 문제']] },
  { id: 'hanoi', name: '하노이 타임어택', face: 'dread', tagline: '방석을 하나씩, 빨리빨리', learn: [['recursion/hanoi', '하노이의 탑']] },
  { id: 'jelly', name: '볼따구 물리 놀이터', face: 'squeeze', tagline: '던지고, 쌓고, 말랑말랑', learn: [['geometry/closest', '가장 가까운 두 점'], ['data/hashmap', '해시맵']] },
  { id: 'home', name: '스피키 키우기', face: 'happy', tagline: '모은 간식으로 표정을 가르쳐요', learn: [] },
];
/** 표정 도감. 배우는 순서대로 */
export const DEX: [Face, string, string][] = [
  ['calm', '멍', '아무 생각 없어요.'], ['laugh', '헤헤', '기분 최고예요!'], ['dumb', '갸웃', '그게 무슨 말이에요?'], ['happy', '방긋', '간식 주는 사람 좋아요.'],
  ['plead', '초롱초롱', '하나만 더 주시면 안 돼요?'], ['teary', '글썽', '누가 스피키 썰었어요...'], ['content', '뿌듯', '배부르고 따뜻해요.'], ['worry', '걱정', '이거 틀린 거 아니죠?'],
  ['ouch', '아야', '머리 잡아당기지 마세요!'], ['proud', '으쓱', '스피키가 해냈어요!'], ['sigh', '휴우', '조금만 쉬었다 할게요.'], ['stunned', '깜짝', '어? 어어?'],
  ['shout', '버럭', '스피키 누르지 마세요!'], ['drool', '츄릅', '호박죽 냄새가 나요.'], ['annoyed', '삐짐', '흥, 말 안 할 거예요.'], ['delight', '신남', '맞혔다! 맞혔어요!'],
  ['sob', '흐엥', '열심히 했는데...'], ['cold', '덜덜', '이불 가져가지 마세요!'], ['moved', '감동', '이거 진짜 스피키 거예요?'], ['shake', '부들부들', '안 무서워요. 진짜예요.'],
  ['evil', '음흉', '간식은 스피키가 숨겼어요.'], ['shock', '충격', '간식이 하나도 없어요!'], ['dread', '공포', '재귀가 안 끝나요!'], ['blank', '하얘짐', '머릿속이 텅 비었어요.'],
  ['squeeze', '꾸욱', '볼 그만 눌러주세요!'], ['sobjoy', '기쁨의 눈물', '여기까지 와줘서 고마워요. 흐엥!'],
];
