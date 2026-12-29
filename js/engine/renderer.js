window.PhysicsPlayground = window.PhysicsPlayground || {};

(function (ns) {
  /**
   * Renderer manages the HTML5 Canvas, responsive aspect-ratio sizing,
   * devicePixelRatio scaling for crisp visuals, and shared drawing helpers.
   */
  class Renderer {
    constructor(canvas, container, logicalWidth, logicalHeight) {
      this.canvas = canvas;
      this.container = container;
      this.ctx = canvas.getContext("2d");
      this.logicalWidth = logicalWidth;
      this.logicalHeight = logicalHeight;
      this.showGrid = true;

      this.resize();
    }

    resize() {
      const bounds = this.container.getBoundingClientRect();
      const availW = Math.max(200, bounds.width);
      const availH = Math.max(150, bounds.height);

      const targetAspect = this.logicalWidth / this.logicalHeight;
      const containerAspect = availW / availH;

      let cssW;
      let cssH;
      if (containerAspect > targetAspect) {
        cssH = availH;
        cssW = cssH * targetAspect;
      } else {
        cssW = availW;
        cssH = cssW / targetAspect;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.canvas.style.width = `${Math.floor(cssW)}px`;
      this.canvas.style.height = `${Math.floor(cssH)}px`;
      this.canvas.width = Math.round(this.logicalWidth * dpr);
      this.canvas.height = Math.round(this.logicalHeight * dpr);

      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    clear() {
      const ctx = this.ctx;
      ctx.fillStyle = "#0b1120";
      ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);
    }

    drawGrid(spacing = 40) {
      if (!this.showGrid) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
      ctx.lineWidth = 1;

      ctx.beginPath();
      for (let x = spacing; x < this.logicalWidth; x += spacing) {
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, this.logicalHeight);
      }
      for (let y = spacing; y < this.logicalHeight; y += spacing) {
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(this.logicalWidth, y + 0.5);
      }
      ctx.stroke();

      // Subtle axis labels along the bottom/left edges
      ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
      ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, monospace";
      for (let x = spacing * 2; x < this.logicalWidth; x += spacing * 2) {
        ctx.fillText(`${x}`, x + 3, this.logicalHeight - 6);
      }
      for (let y = spacing * 2; y < this.logicalHeight; y += spacing * 2) {
        ctx.fillText(`${this.logicalHeight - y}`, 6, y - 3);
      }
      ctx.restore();
    }

    drawLabel(text, x, y, color = "#cbd5e1", font = "14px system-ui, sans-serif", align = "left") {
      const ctx = this.ctx;
      ctx.save();
      ctx.fillStyle = color;
      ctx.font = font;
      ctx.textAlign = align;
      ctx.fillText(text, x, y);
      ctx.restore();
    }
  }

  ns.Renderer = Renderer;
})(window.PhysicsPlayground);
