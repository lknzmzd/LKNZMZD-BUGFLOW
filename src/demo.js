import photo from "./ridgeline.jpg";
export async function example() {
  const tent = new Image();
  tent.src = photo;
  await Promise.all([
    tent.decode(),
    ...[400, 500, 600, 700, 800].map((w) =>
      document.fonts.load(w + " 16px Inter"),
    ),
  ]);
  const screen = document.createElement("canvas");
  screen.width = 1440;
  screen.height = 864;
  const c = screen.getContext("2d");
  c.scale(2, 2);
  const pine = "#143f34",
    ink = "#192725",
    muted = "#5e6867";
  function label(t, x, y, size, weight = 500, fill = ink) {
    c.font = weight + " " + size + "px Inter, sans-serif";
    c.fillStyle = fill;
    c.fillText(t, x, y);
  }
  function box(x, y, w, h, r, color, outline = false) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (outline) {
      c.strokeStyle = color;
      c.lineWidth = 1;
      c.stroke();
    } else {
      c.fillStyle = color;
      c.fill();
    }
  }
  function line(d, color = ink, width = 1.5) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.stroke(new Path2D(d));
  }
  function dot(x, y, r, fill, border = false) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
    if (border) {
      c.strokeStyle = ink;
      c.lineWidth = 1.2;
      c.stroke();
    }
  }
  box(0, 0, 720, 432, 0, "#fff");
  line("M28 34 L38 16 43 25 48 19 57 34 H28 M38 34 L43 25 48 34", pine, 2.4);
  label("RIDGELINE", 65, 31, 15, 820, pine);
  label("Shop", 278, 30, 11, 600);
  line("M310 25l3 3 3-3", ink, 1.3);
  label("Collections", 337, 30, 11, 550);
  label("Our story", 422, 30, 11, 550);
  dot(616, 25, 6, "#fff", true);
  line("M621 30l4 4 M674 22h15l1 13h-17z M678 24v-4a3.5 3.5 0 0 1 7 0v4");
  dot(649, 22, 3.8, "#fff", true);
  line("M642 34q1-6 7-6t7 6");
  line("M0 52H720", "#e6e9e7", 1);
  c.save();
  box(28, 76, 340, 330, 7, "white");
  c.clip();
  c.drawImage(tent, 28, 69, 340, 340);
  c.restore();
  box(42, 90, 81, 22, 4, "#fffffff2");
  label("BEST SELLER", 50, 104, 9, 740, pine);
  dot(345, 383, 12, "#ffffffed");
  line("M339 382v-5h5 M346 389h5v-5 M340 378l4 4 M350 388l-4-4", ink, 1.2);
  label("Tents    /    Backpacking", 397, 87, 10, 520, muted);
  label("Summit 2P Tent", 396, 125, 28, 700);
  for (let i = 0; i < 5; i++) {
    c.save();
    c.translate(397 + 15 * i, 135);
    c.fillStyle = "#ed9b19";
    c.fill(
      new Path2D(
        "M6.5 0 L8.6 4.5 13 5 9.6 8.5 10.5 13 6.5 10.6 2 13 3.2 8.5 0 5 4.3 4.5Z",
      ),
    );
    c.restore();
  }
  label("4.8", 480, 146, 11, 650);
  label("(128 reviews)", 501, 146, 11, 450, muted);
  label("$349.00", 397, 180, 21, 650);
  label(
    "A lightweight, two-person tent built for alpine",
    397,
    206,
    12,
    450,
    muted,
  );
  label("adventures and weekend escapes.", 397, 223, 12, 450, muted);
  line("M397 242H690", "#e2e6e4", 1);
  label("Color", 397, 266, 12, 650);
  label("Sunset Orange", 439, 266, 12, 450, muted);
  dot(412, 293, 14.4, "#fff", true);
  dot(412, 293, 11.3, "#ea6a1e");
  dot(448, 293, 11.3, "#526759");
  dot(484, 293, 11.3, "#d7cdb5");
  box(397, 334, 82, 43, 6, "#dadfdd", true);
  label("−", 409, 361, 16);
  label("1", 435, 360, 13);
  label("+", 458, 361, 15);
  box(493, 334, 198, 43, 6, pine);
  c.beginPath();
  c.arc(557, 355, 7, 0.2, Math.PI * 1.67);
  c.strokeStyle = "white";
  c.lineWidth = 1.8;
  c.stroke();
  label("Adding…", 574, 360, 14, 630, "#fff");
  line("M403 397h-5v-8h11v8h-2 M409 391h4l3 3v3h-2 M409 397h2", muted, 1.2);
  dot(404, 398, 1.8, "#fff", true);
  dot(413, 398, 1.8, "#fff", true);
  label("Free shipping on orders over $100", 423, 400, 10.5, 500, muted);
  return {
    image: screen.toDataURL(),
    site: "https://ridgeline.example",
    info: {
      browser: "Chrome 141",
      os: "Windows",
      width: 1440,
      height: 864,
      dpr: 1,
      resources: 42,
      slow: 3,
      errors: 1,
      load: 1270,
    },
    title: "Add to cart gets stuck on “Adding…”",
    severity: "High",
    frequency: "Always",
    steps: [
      "Open the Summit 2P Tent product page.",
      "Select Sunset Orange and set quantity to 1.",
      "Click “Add to cart”.",
    ],
    expected: "The tent is added and the cart count updates.",
    actual: "The button stays on “Adding…” and the cart remains empty.",
    repo: "ridgeline/storefront",
    actions: [
      {
        tool: "rect",
        color: "#ff4138",
        p: [486 / 720, 327 / 432],
        q: [698 / 720, 384 / 432],
      },
      {
        tool: "arrow",
        color: "#ff4138",
        p: [676 / 720, 250 / 432],
        q: [614 / 720, 320 / 432],
      },
    ],
  };
}
