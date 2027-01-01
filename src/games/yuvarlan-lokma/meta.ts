import type { GameMeta } from '../../kit'
import { P } from './palette'
import { laugh, lokmaPortrait } from './portrait'

const meta: GameMeta = {
  id: 'yuvarlan-lokma', title: 'Yuvarlan Lokma', say: 'Yuvarlan Lokma, yuvarlan! Şapka nerene yapışacak?', skill: 'Zihinde döndürme, tahmin', color: P.wall,
  icon: `<rect width="300" height="300" fill="#f9d3d8"/>${[20, 100, 180, 260].map(x => `<rect x="${x}" width="40" height="300" fill="#f6c6cd"/>`).join('')}
    <path d="M0 262Q150 248 300 262V300H0Z" fill="${P.marble}"/><ellipse cx="150" cy="276" rx="96" ry="9" fill="#2b2657" opacity=".13"/>
    <g transform="translate(156 178) rotate(-7) scale(.97)">${lokmaPortrait({ mood: 'joy', wears: { head: 'shoes' }, front: laugh }).replace('class="s1"', 'transform="translate(12 -14) rotate(-20)"')}</g>`,
  sticker: `<g transform="translate(106 122) scale(.6)">${lokmaPortrait({ mood: 'happy', turn: 46, wears: { popo: 'hat' } })}</g>`,
}
export default meta
