import { C } from './kit/color'

const svg = (body: string, cls = '') => `<svg viewBox="0 0 100 100" class="${cls}" aria-hidden="true">${body}</svg>`
const line = (d: string, w = 9, c: string = C.ink) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`

export const icons = {
  home: svg(`<path d="M12 52L50 18L88 52" fill="none" stroke="${C.tomato}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M24 50V82Q24 86 28 86H72Q76 86 76 82V50L50 28Z" fill="${C.marigold}"/><path d="M42 86V66Q42 58 50 58Q58 58 58 66V86Z" fill="${C.ink}"/>`),
  again: svg(line('M76 34A34 34 0 1 0 84 56', 12, C.snow) + `<path d="M84 12L82 44L54 32Z" fill="${C.snow}" stroke="${C.snow}" stroke-width="6" stroke-linejoin="round"/>`),
  homeBig: svg(`<path d="M12 52L50 18L88 52" fill="none" stroke="${C.snow}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 52V84H42V64H58V84H74V52L50 31Z" fill="${C.snow}" stroke="${C.snow}" stroke-width="5" stroke-linejoin="round"/>`),
  sound: svg(`<path d="M16 38H32L54 20V80L32 62H16Z" fill="${C.ink}" stroke="${C.ink}" stroke-width="6" stroke-linejoin="round"/>` + `<g class="on">${line('M66 38Q74 50 66 62M78 28Q92 50 78 72', 8)}</g><g class="off">${line('M68 40L88 60M88 40L68 60', 8, C.tomato)}</g>`),
  gear: svg(`<g fill="${C.ink}">${[0, 45, 90, 135].map(a => `<rect x="42" y="10" width="16" height="80" rx="6" transform="rotate(${a} 50 50)"/>`).join('')}<circle cx="50" cy="50" r="29"/></g><circle cx="50" cy="50" r="12" fill="${C.snow}"/>`),
  book: svg(`<rect x="16" y="14" width="68" height="74" rx="8" fill="${C.grape}"/><rect x="16" y="14" width="14" height="74" rx="6" fill="#5b3798"/><path d="M57 32l6 13 14 2-10 10 2 14-12-7-13 7 3-14-10-10 14-2z" fill="${C.lemon}"/>`),
  dice: svg(`<rect x="14" y="14" width="72" height="72" rx="16" fill="${C.tomato}" transform="rotate(-8 50 50)"/><g fill="${C.snow}"><circle cx="32" cy="36" r="7"/><circle cx="50" cy="50" r="7"/><circle cx="68" cy="64" r="7"/><circle cx="65" cy="31" r="7"/><circle cx="35" cy="69" r="7"/></g>`),
  close: svg(line('M26 26L74 74M74 26L26 74', 13)),
}
