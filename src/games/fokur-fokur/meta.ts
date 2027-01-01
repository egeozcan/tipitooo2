import { cut, lighten, type GameMeta } from '../../kit'
import { ingredientArt } from './ingredient-art'
import { P, SOUP } from './palette'
import { MOUTH, flameArt, lidArt, potBack, potFace, potFront, potRim, soupArt } from './pot-art'

const at = (x: number, y: number, scale: number, rot: number, art: string): string => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${scale})">${art}</g>`
const ring = (x: number, y: number, rx: number, rot: number): string => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${rx * 0.42}" fill="none" stroke="${P.steam}" stroke-width="${rx * 0.34}" transform="rotate(${rot} ${x} ${y})"/>`

// The huge cauldron in mid-toot; a trumpet and a tomato leap out of its red soup.
const icon = `<rect width="300" height="300" fill="${P.moss}"/><path d="M0 0H300V150C210 118 90 178 0 134Z" fill="${lighten(P.moss, 0.3)}"/><path d="M0 262C90 240 210 246 300 268V300H0Z" fill="${P.mossDark}"/>
  ${ring(150, 26, 34, -6)}${ring(148, 66, 23, 5)}
  ${at(150, 300, 0.56, 0, potBack() + soupArt(SOUP.tomato) + `<ellipse cx="-92" cy="${MOUTH.y + 14}" rx="62" ry="17" fill="none" stroke="#fff" stroke-width="8" opacity=".55"/><ellipse cx="96" cy="${MOUTH.y + 14}" rx="62" ry="17" fill="none" stroke="#fff" stroke-width="8" opacity=".55"/>` + potFront(2) + at(0, -122, 1, 0, potFace('toot', 2.8)) + potRim())}
  ${at(66, 82, 0.98, -16, ingredientArt('trumpet', 'joy'))}${at(238, 88, 1, 14, ingredientArt('tomato', 'joy'))}
  ${[[108, 132, 8], [196, 134, 9], [124, 112, 5], [182, 112, 6]].map(([x, y, r]) => cut.circle(x, y, r, SOUP.tomato, { sh: 2 })).join('')}
  ${at(92, 312, 0.5, 0, flameArt(76))}${at(150, 318, 0.5, 0, flameArt(72))}${at(208, 312, 0.5, 0, flameArt(70))}`

// The baby: laughing, with its lid askew.
const sticker = at(100, 184, 0.345, 0, potBack() + soupArt(SOUP.carrot) + potFront(1) + at(0, -106, 1, 0, potFace('joy', 3.3)) + potRim()) + at(121, 77, 0.318, 24, lidArt())

const meta: GameMeta = { id: 'fokur-fokur', title: 'Fokur Fokur', say: 'Fokur Fokur! Bu çorbada bir iş var!', skill: 'Sıralama ve tarif uydurma', color: '#6B8E4E', icon, sticker }
export default meta
