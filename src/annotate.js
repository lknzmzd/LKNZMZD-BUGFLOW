export class CanvasEditor {
  constructor(canvas, onchange, textPrompt) {
    this.canvas = canvas;
    this.onchange = onchange;
    this.textPrompt = textPrompt;
    this.tool = "arrow";
    this.color = "#ff4138";
    this.actions = [];
    this.redo = [];
    canvas.onpointerdown = (e) => this.start(e);
    canvas.onpointermove = (e) => this.move(e);
    canvas.onpointerup = (e) => this.finish(e);
    canvas.onpointercancel = canvas.onlostpointercapture = () => {
      if (this.current) {
        this.current = null;
        this.draw();
      }
    };
  }
  async load(data, actions = []) {
    let image = null;
    if (data) {
      image = new Image();
      image.src = data;
      await image.decode();
      const scale = Math.min(1, 4096 / Math.max(image.width, image.height));
      this.canvas.width = Math.max(1, Math.round(image.width * scale));
      this.canvas.height = Math.max(1, Math.round(image.height * scale));
    }
    this.image = image;
    this.actions = actions;
    this.redo = [];
    this.current = null;
    this.draw();
  }
  point(e) {
    const r = this.canvas.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    ];
  }
  start(e) {
    if (!this.image || e.button !== 0 || this.current || !e.isPrimary) return;
    const p = this.point(e);
    const a = { tool: this.tool, color: this.color, p, q: p, points: [p] };
    if (this.tool === "text")
      return this.textPrompt((text) => {
        if (text) this.push({ ...a, text });
      });
    if (this.tool === "pin")
      return this.push({
        ...a,
        text: 1 + this.actions.filter((x) => x.tool === "pin").length,
      });
    this.canvas.setPointerCapture(e.pointerId);
    this.current = a;
    this.draw();
  }
  move(e) {
    if (!this.current || !e.isPrimary) return;
    this.current.q = this.point(e);
    if (this.current.tool === "pen") this.current.points.push(this.current.q);
    this.draw();
  }
  finish(e) {
    if (!this.current || !e.isPrimary) return;
    this.move(e);
    const a = this.current;
    this.current = null;
    if (
      a.tool === "pen" ||
      Math.hypot(a.q[0] - a.p[0], a.q[1] - a.p[1]) > 0.005
    )
      this.push(a);
    else this.draw();
  }
  push(a) {
    this.actions.push(a);
    this.redo = [];
    this.draw();
    this.onchange();
  }
  history(forward = false) {
    const [from, to] = forward
      ? [this.redo, this.actions]
      : [this.actions, this.redo];
    if (!from.length) return;
    to.push(from.pop());
    this.draw();
    this.onchange();
  }
  draw() {
    if (!this.image) return;
    const c = this.canvas.getContext("2d"),
      { width: w, height: h } = this.canvas;
    c.clearRect(0, 0, w, h);
    c.drawImage(this.image, 0, 0, w, h);
    const unit = Math.max(w, h) / 800;
    c.save();
    c.scale(unit, unit);
    const W = w / unit,
      H = h / unit;
    const layers = this.current
      ? [...this.actions, this.current]
      : this.actions;
    for (const a of layers) {
      const { tool, p, q, color } = a;
      const x = p[0] * W,
        y = p[1] * H,
        u = q[0] * W,
        v = q[1] * H;
      c.strokeStyle = c.fillStyle = color;
      c.lineWidth = 3.6;
      c.lineCap = c.lineJoin = "round";
      c.beginPath();
      if (tool === "arrow") {
        const angle = Math.atan2(v - y, u - x);
        const length = Math.min(18, Math.hypot(v - y, u - x) * 0.4);
        c.moveTo(x, y);
        c.lineTo(u, v);
        for (const dir of [-1, 1]) {
          c.moveTo(u, v);
          c.lineTo(
            u - length * Math.cos(angle + dir * 0.52),
            v - length * Math.sin(angle + dir * 0.52),
          );
        }
        c.stroke();
      }
      if (tool === "rect") {
        c.roundRect(
          Math.min(x, u),
          Math.min(y, v),
          Math.abs(u - x),
          Math.abs(v - y),
          5,
        );
        c.stroke();
      }
      if (tool === "mask") {
        c.fillStyle = "#151b20";
        c.fillRect(
          Math.min(x, u) - 1,
          Math.min(y, v) - 1,
          Math.abs(u - x) + 2,
          Math.abs(v - y) + 2,
        );
      }
      if (tool === "pen") {
        c.moveTo(x, y);
        for (const pt of a.points) c.lineTo(pt[0] * W, pt[1] * H);
        c.stroke();
      }
      if (tool === "text" || tool === "pin") {
        c.save();
        c.font = "bold 17px sans-serif";
        c.textBaseline = "middle";
        if (tool === "pin") {
          c.arc(x, y, 15, 0, Math.PI * 2);
          c.fill();
          c.fillStyle = "white";
          c.textAlign = "center";
          c.fillText(a.text, x, y + 1);
        } else {
          c.strokeStyle = "#fff";
          c.lineWidth = 4;
          c.strokeText(a.text, x, y);
          c.fillText(a.text, x, y);
        }
        c.restore();
      }
    }
    c.restore();
  }
  png() {
    return this.image ? this.canvas.toDataURL("image/png") : "";
  }
}
