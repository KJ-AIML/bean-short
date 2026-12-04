'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

let graphics;

function registerFonts(canvas) {
  const windows = path.join(process.env.WINDIR || 'C:/Windows', 'Fonts');
  const linux = '/usr/share/fonts/truetype/dejavu';
  const mac = '/System/Library/Fonts/Supplemental';
  const families = {
    BeanSerif: ['georgiab.ttf', 'DejaVuSerif-Bold.ttf', 'Georgia Bold.ttf'],
    BeanTitle: ['georgiaz.ttf', 'DejaVuSerif-BoldItalic.ttf', 'Georgia Bold Italic.ttf'],
    BeanCaption: ['seguibl.ttf', 'DejaVuSans-Bold.ttf', 'Arial Black.ttf'],
    BeanLabel: ['trebucbd.ttf', 'DejaVuSans-Bold.ttf', 'Trebuchet MS Bold.ttf'],
  };
  for (const [alias, files] of Object.entries(families)) {
    for (const [index, dir] of [windows, linux, mac].entries()) {
      const font = path.join(dir, files[index]);
      if (fs.existsSync(font) && canvas.GlobalFonts.registerFromPath(font, alias)) break;
    }
  }
}

function getCanvas() {
  if (graphics) return graphics;
  const roots = [
    process.env.BEAN_SHORT_NODE_MODULES,
    path.join(os.homedir(), '.cache', 'codex-runtimes', 'codex-primary-runtime', 'dependencies', 'node', 'node_modules'),
    path.resolve(path.dirname(process.execPath), '..', 'node_modules'),
  ].filter(Boolean);
  const candidates = ['@napi-rs/canvas', ...roots.map(root => path.join(root, '@napi-rs', 'canvas'))];
  for (const candidate of candidates) {
    try { graphics = require(candidate); } catch { continue; }
    if (graphics.createCanvas && graphics.Path2D) break;
    graphics = undefined;
  }
  if (!graphics) throw new Error('Canvas is missing. Install @napi-rs/canvas for Node, or set BEAN_SHORT_NODE_MODULES to a node_modules folder containing it.');
  registerFonts(graphics);
  return graphics;
}

function getMediaTools() {
  const result = {};
  for (const name of ['ffmpeg', 'ffprobe']) {
    const executable = process.env[`BEAN_SHORT_${name.toUpperCase()}`] || name;
    const probe = spawnSync(executable, ['-version'], { encoding: 'utf8', windowsHide: true });
    if (probe.status !== 0) throw new Error(`Cannot start ${name}. Install FFmpeg with ffprobe on PATH, or set BEAN_SHORT_${name.toUpperCase()} to its executable.`);
    result[name] = executable;
  }
  return result;
}

module.exports = { getCanvas, getMediaTools };
