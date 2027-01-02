import type { Game } from '../../kit'

/** One voice at a time: characters come first, the next task is named after them, or not at all if the child has already found out. */
export class Talk {
  private turn = 0
  private current = ''
  constructor(private readonly g: Game) {}

  /** A character or Tipi says something about what has just happened. */
  line(text: string): void { this.turn++; void this.g.say(text) }
  /** Name a task as soon as nobody talks. Tipi repeats it when tapped, even if it was never said. */
  async task(text: string, stillUseful: () => boolean = () => true): Promise<void> {
    const mine = ++this.turn
    this.current = text
    void this.g.instruct(text, { silent: true })
    while (this.g.isTalking) await this.g.wait(0.1)
    if (mine === this.turn && stillUseful()) void this.g.say(text)
  }
  /** Say it when the others have finished, unless something newer is said first. */
  async after(text: string): Promise<void> {
    const mine = ++this.turn
    while (this.g.isTalking) await this.g.wait(0.1)
    if (mine === this.turn) void this.g.say(text)
  }
  /** Say the task once more, together with the ghost hand. */
  again(): void { if (this.current && !this.g.isTalking) void this.g.say(this.current) }
}
