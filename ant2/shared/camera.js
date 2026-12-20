// 카메라 좌표 변환 (순수). 마스터 18절 계약.
export const ZOOM_MIN = 0.75, ZOOM_MAX = 2.3;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// 화면 CSS 좌표 → 월드
export function toWorld(cam, fit, center, p) {
  const s = fit * cam.z;
  return { x: cam.x + (p.x - center.x) / s, y: cam.y + (p.y - center.y) / s };
}
// 월드 → 화면 CSS 좌표
export function toScreen(cam, fit, center, w) {
  const s = fit * cam.z;
  return { x: center.x + (w.x - cam.x) * s, y: center.y + (w.y - cam.y) * s };
}
/**
 * 핀치/드래그: 시작 중심(mid0)의 월드 점을 새 중심(mid1)에 고정
 * dist0/dist1 이 0이면 배율 고정(한 손 드래그)
 */
export function gesture(cam0, fit, center, mid0, mid1, dist0, dist1) {
  const anchor = toWorld(cam0, fit, center, mid0);
  const z = dist0 > 0 && dist1 > 0 ? clamp(cam0.z * Math.max(1, dist1) / Math.max(1, dist0), ZOOM_MIN, ZOOM_MAX) : cam0.z;
  const s = fit * z;
  return { x: anchor.x - (mid1.x - center.x) / s, y: anchor.y - (mid1.y - center.y) / s, z };
}
