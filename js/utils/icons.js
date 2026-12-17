const ICON_SHAPES = {
  info: [
    ["circle", { cx: 12, cy: 12, r: 10 }],
    ["line", { x1: 12, y1: 16, x2: 12, y2: 12 }],
    ["line", { x1: 12, y1: 8, x2: 12.01, y2: 8 }],
  ],
  copy: [
    ["rect", { x: 9, y: 9, width: 13, height: 13, rx: 2 }],
    ["path", { d: "M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" }],
  ],
  back: [
    ["path", { d: "M9 14 4 9l5-5" }],
    ["path", { d: "M4 9h10.5a5.5 5.5 0 0 1 0 11H11" }],
  ],
  arrowLeft: [
    ["line", { x1: 19, y1: 12, x2: 5, y2: 12 }],
    ["polyline", { points: "12 19 5 12 12 5" }],
  ],
  arrowRight: [
    ["line", { x1: 5, y1: 12, x2: 19, y2: 12 }],
    ["polyline", { points: "12 5 19 12 12 19" }],
  ],
  close: [
    ["line", { x1: 18, y1: 6, x2: 6, y2: 18 }],
    ["line", { x1: 6, y1: 6, x2: 18, y2: 18 }],
  ],
  quit: [
    [
      "path",
      {
        d: "M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2",
      },
    ],
    ["path", { d: "M9 12h12l-3-3" }],
    ["path", { d: "M18 15l3-3" }],
  ],
  restart: [
    ["path", { d: "M20 11A8.1 8.1 0 0 0 4.5 9M4 5v4h4" }],
    ["path", { d: "M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4" }],
  ],
  lock: [
    ["rect", { x: 5, y: 11, width: 14, height: 10, rx: 2 }],
    ["path", { d: "M8 11V7a4 4 0 0 1 8 0v4" }],
  ],
  check: [["polyline", { points: "20 6 9 17 4 12" }]],
  eye: [
    ["path", { d: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" }],
    ["circle", { cx: 12, cy: 12, r: 3 }],
  ],
    history: [
    ["path", { d: "M3 12a9 9 0 1 0 3-6.7L3 8" }],
    ["path", { d: "M3 3v5h5" }],
    ["path", { d: "M12 7v5l3 2" }],
  ],
  play: [["polygon", { points: "6 4 20 12 6 20 6 4" }]],
  chevronRight: [["polyline", { points: "9 18 15 12 9 6" }]],
};

export function icon(name) {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(SVG_NS, "svg");
  const settings = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": 2,
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  };
  for (const key in settings) svg.setAttribute(key, settings[key]);
  svg.classList.add("icon");

  for (const [tag, attributes] of ICON_SHAPES[name]) {
    const shape = document.createElementNS(SVG_NS, tag);
    for (const key in attributes) shape.setAttribute(key, attributes[key]);
    svg.append(shape);
  }
  return svg;
}
