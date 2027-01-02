import { C } from '../../kit'

/** Two big eyeballs. They slide while the rest stays stone; `cross` lets them meet at the nose. `rim` separates them from pale marble. */
export function eyeballs(look: [number, number], white: string, rim: string, cross = false): string {
  const eye = (side: number) => {
    const x = side * 19, dx = cross ? -side * 7 : look[0] * 7, dy = cross ? 4 : look[1] * 6
    return `<ellipse cx="${x}" cy="-8" rx="15.5" ry="17" fill="${rim}"/><ellipse cx="${x}" cy="-8" rx="13.5" ry="15" fill="${white}"/><circle cx="${x + dx}" cy="${-8 + dy}" r="7" fill="${C.ink}"/><circle cx="${x + dx + 2}" cy="${-10.5 + dy}" r="2.2" fill="#fff"/>`
  }
  return `<g class="eyes blink">${eye(-1)}${eye(1)}</g>`
}
