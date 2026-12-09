export const LOGICAL_WIDTH = 540;
export const LOGICAL_HEIGHT = 960;

export class InputManager {
  public pointerX: number | null = null;
  public pointerActive = false;
  public left = false;
  public right = false;
  public actionPressed = false;
  public pausePressed = false;
  public debugPressed = false;

  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.bind();
  }

  private toLogicalX(clientX: number): number {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0) return LOGICAL_WIDTH / 2;
    const norm = (clientX - rect.left) / rect.width;
    return Math.max(0, Math.min(LOGICAL_WIDTH, norm * LOGICAL_WIDTH));
  }

  private bind(): void {
    this.canvas.addEventListener('pointermove', (e) => {
      this.pointerX = this.toLogicalX(e.clientX);
      this.pointerActive = true;
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      this.pointerX = this.toLogicalX(e.clientX);
      this.pointerActive = true;
      this.actionPressed = true;
    });

    window.addEventListener('keydown', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.left = true;
        this.pointerActive = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.right = true;
        this.pointerActive = false;
      } else if (e.code === 'Space' || e.code === 'ArrowDown' || e.code === 'KeyS') {
        if (!e.repeat) {
          this.actionPressed = true;
        }
        if (e.code === 'Space' || e.code === 'ArrowDown') {
          e.preventDefault();
        }
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!e.repeat) {
          this.pausePressed = true;
        }
      } else if (e.code === 'F9') {
        if (!e.repeat) {
          this.debugPressed = true;
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        this.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        this.right = false;
      }
    });
  }

  public consumeAction(): boolean {
    if (this.actionPressed) {
      this.actionPressed = false;
      return true;
    }
    return false;
  }

  public consumePause(): boolean {
    if (this.pausePressed) {
      this.pausePressed = false;
      return true;
    }
    return false;
  }

  public consumeDebug(): boolean {
    if (this.debugPressed) {
      this.debugPressed = false;
      return true;
    }
    return false;
  }

  public clearTransient(): void {
    this.actionPressed = false;
    this.pausePressed = false;
  }
}
