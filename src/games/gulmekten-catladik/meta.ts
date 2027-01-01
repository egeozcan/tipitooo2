import { darken, lighten, type GameMeta } from '../../kit'
import { nutMarkup } from './nut-art'
import { P } from './palette'

const moon = (x: number, y: number, r: number, k: number) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M-20 -7Q0 3 20 -7Q19 17 0 17Q-19 17 -20 -7Z" fill="${P.moon}"/><path d="M-13 3Q-8 11 0 12" fill="none" stroke="#fff3c4" stroke-width="3.500" stroke-linecap="round"/></g>`
const meta: GameMeta = {
  id: 'gulmekten-catladik', title: 'Gülmekten Çatladık', say: 'Gülmekten Çatladık! Bakalım ilk kim gülecek?', skill: 'Duygular ve neden-sonuç', color: '#8fbf4d',
  icon: `<rect width="300" height="300" fill="#8fbf4d"/><circle cx="150" cy="166" r="148" fill="${lighten('#8fbf4d', 0.16)}"/><path d="M0 262Q150 232 300 262V300H0Z" fill="${darken('#8fbf4d', 0.14)}"/>
    ${moon(36, 62, -24, 1.3)}${moon(268, 42, 20, 1.1)}${moon(276, 222, -14, 1.2)}
    <ellipse cx="146" cy="276" rx="118" ry="15" fill="#2b2657" opacity=".16"/><g transform="translate(136 176) scale(1.62)">${nutMarkup('fistik', { open: 1.1, eyes: 'joy', browL: 0 }, 0)}</g>`,
  sticker: `<g transform="translate(100 106) scale(1.06)">${nutMarkup('ceviz', { open: 1, eyes: 'joy', browL: 1, browR: -0.2 })}</g>`,
}
export default meta
