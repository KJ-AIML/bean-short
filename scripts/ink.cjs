'use strict';

// Small, shared drawing vocabulary for the cutout actors and tabletop illustrations.
const INK = '#292439';
const CREAM = '#fff0cd';
const WHITE = '#ffffff';
const TAU = Math.PI * 2;
const cache = new Map();

function geometry(data) {
  let path = cache.get(data);
  if (!path) {
    const { getCanvas } = require('./runtime.cjs');
    path = new (getCanvas().Path2D)(data);
    if (cache.size >= 1024) cache.delete(cache.keys().next().value);
    cache.set(data, path);
  }
  return path;
}

function path(ctx, data, fill, stroke = INK, width = 1.75) {
  const g = geometry(data);
  if (fill && fill !== 'none') { ctx.fillStyle = fill; ctx.fill(g); }
  if (stroke && stroke !== 'none' && width > 0) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(g);
  }
}

function ellipse(ctx, x, y, rx, ry, fill, stroke, width = 1.5, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), angle, 0, TAU);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke && width > 0) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
}

function pen(ctx, color, width, draw) {
  ctx.beginPath(); draw(ctx); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
}

function blend(first, second, fraction) {
  function rgb(hex) {
    let value = hex.replace('#','');
    if(value.length === 3) value = [...value].map(x=>x+x).join('');
    return parseInt(value,16);
  }
  const a = rgb(first), b = rgb(second);
  let result = '#';
  for (const shift of [16,8,0]) {
    const old = (a >> shift) & 255, next = (b >> shift) & 255;
    result += Math.round(old + (next-old)*fraction).toString(16).padStart(2,'0');
  }
  return result;
}

function palette(base) {
  return {
    base,
    ink: INK,
    deep: blend(base,INK,.57),
    shade: blend(base,INK,.30),
    light: blend(base,'#fff0c0',.40),
    pale: blend(base,'#ffffeb',.75)
  };
}

function custom(ctx, art, fallback) {
  for (const item of art.paths) {
    path(ctx, item.d, item.fill ?? fallback ?? INK, item.stroke ?? 'none', item.width ?? 1.5);
  }
}

module.exports = {INK, CREAM, WHITE, TAU, path, pen, ellipse, blend, palette, custom};
