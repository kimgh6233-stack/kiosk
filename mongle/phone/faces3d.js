// v246: 유결 그림 8방향·표정 16장을 최신 정본(b64)으로 다시 만든 파일로 쓴다(그림 주소 ?v=246).
// v237: 아이폰 동치미 대파 AI를 유결(유결 등급 토끼, 작은 금왕관·별빛 망토)로 교체.
// 그림은 8방향(front·front_left·left·back_left·back·back_right·right·front_right)과
// 표정(idle·listen·think·happy·sad·surprised + sleepy·yawn) 16장을 384x480 webp 파일로 따로 둔다.
// v232처럼 base64 690KB를 한 스크립트에 넣지 않고, 서비스 워커가 받아 둔 파일을
// 필요한 그림만 그때그때 풀어 쓴다(파싱·디코딩 부담↓).
// 무파·은결(000002) 그림은 갤럭시 동치미·통제실 쪽에 그대로 남아 있고, 아이폰만 유결이다.
const V = '248';
export const FACE_3D = {
  idle: `yugyeol/idle.webp?v=${V}`,
  listen: `yugyeol/listen.webp?v=${V}`,
  think: `yugyeol/think.webp?v=${V}`,
  happy: `yugyeol/happy.webp?v=${V}`,
  sad: `yugyeol/sad.webp?v=${V}`,
  surprised: `yugyeol/surprised.webp?v=${V}`,
  front: `yugyeol/front.webp?v=${V}`,
  front_left_45: `yugyeol/front_left.webp?v=${V}`,
  sideLeft: `yugyeol/left.webp?v=${V}`,
  back_left_45: `yugyeol/back_left.webp?v=${V}`,
  back: `yugyeol/back.webp?v=${V}`,
  back_right_45: `yugyeol/back_right.webp?v=${V}`,
  sideRight: `yugyeol/right.webp?v=${V}`,
  front_right_45: `yugyeol/front_right.webp?v=${V}`,
};
