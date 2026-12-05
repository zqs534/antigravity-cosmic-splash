import * as crypto from 'crypto';

export interface SplashRenderOptions {
  durationMs: number;
  particleCount: number;
  titleText: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Builds the self-contained HTML5 Canvas splash page with strict CSP and zero external assets.
 */
export function buildSplashHtml(options: SplashRenderOptions): string {
  const nonce = crypto.randomBytes(16).toString('base64');
  const trimmedTitle = options.titleText.trim();
  const hasTitle = trimmedTitle.length > 0;
  const escapedTitle = escapeHtml(trimmedTitle);
  const safeConfigJson = JSON.stringify({
    durationMs: options.durationMs,
    particleCount: options.particleCount,
    hasTitle,
  }).replace(/</g, '\\u003c');

  const titleMarkup = hasTitle
    ? `<div class="title-wrap" id="titleWrap" aria-hidden="true">
        <div class="title-glow">${escapedTitle}</div>
        <div class="title-text" id="titleText" data-text="${escapedTitle}">${escapedTitle}</div>
        <div class="title-sheen" id="titleSheen" aria-hidden="true">${escapedTitle}</div>
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${nonce}';" />
  <title>${hasTitle ? escapedTitle : 'Cosmic Splash'}</title>
  <style>
    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #02040a;
      user-select: none;
      -webkit-user-select: none;
      cursor: default;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Inter", "Helvetica Neue", Arial, sans-serif;
    }

    .stage {
      position: fixed;
      inset: 0;
      width: 100vw;
      height: 100vh;
      overflow: hidden;
      background: radial-gradient(circle at 50% 48%, #090e1f 0%, #040712 52%, #02040a 100%);
      opacity: 1;
      will-change: opacity;
    }

    canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }

    .title-wrap {
      position: absolute;
      left: 50%;
      top: 50%;
      transform: translate3d(-50%, -50%, 0);
      pointer-events: none;
      opacity: 0;
      will-change: opacity, transform;
      display: grid;
      place-items: center;
      padding: 0 24px;
      max-width: 90vw;
      text-align: center;
    }

    .title-text,
    .title-glow,
    .title-sheen {
      grid-area: 1 / 1;
      font-weight: 200;
      font-size: clamp(18px, 3.2vw, 42px);
      line-height: 1.2;
      letter-spacing: 0.56em;
      padding-left: 0.56em;
      white-space: nowrap;
      text-transform: uppercase;
      will-change: letter-spacing, opacity;
    }

    .title-text {
      color: rgba(241, 246, 255, 0.94);
      text-shadow:
        0 0 18px rgba(147, 197, 253, 0.35),
        0 0 42px rgba(139, 92, 246, 0.22);
    }

    .title-glow {
      color: rgba(165, 216, 255, 0.32);
      filter: blur(8px);
    }

    .title-sheen {
      color: transparent;
      background-image: linear-gradient(
        108deg,
        rgba(255, 255, 255, 0) 0%,
        rgba(255, 255, 255, 0) 38%,
        rgba(224, 242, 254, 0.95) 50%,
        rgba(255, 255, 255, 0) 62%,
        rgba(255, 255, 255, 0) 100%
      );
      background-size: 240% 100%;
      background-position: 140% 0;
      -webkit-background-clip: text;
      background-clip: text;
      opacity: 0;
      filter: drop-shadow(0 0 10px rgba(186, 230, 253, 0.75));
    }

    .skip-hint {
      position: absolute;
      left: 50%;
      bottom: 28px;
      transform: translateX(-50%);
      font-size: 11px;
      font-weight: 400;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: rgba(196, 210, 235, 0.36);
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.35s ease;
      white-space: nowrap;
    }
  </style>
</head>
<body>
  <div class="stage" id="stage">
    <canvas id="cosmos"></canvas>
    ${titleMarkup}
    <div class="skip-hint" id="skipHint">Click or press Esc / Space to skip</div>
  </div>
  <script nonce="${nonce}">
    (function () {
      'use strict';

      var CONFIG = ${safeConfigJson};
      var vscode = typeof acquireVsCodeApi === 'function' ? acquireVsCodeApi() : null;

      var stageEl = document.getElementById('stage');
      var canvas = document.getElementById('cosmos');
      var ctx = canvas.getContext('2d', { alpha: false });
      var titleWrap = document.getElementById('titleWrap');
      var titleTextEl = document.getElementById('titleText');
      var titleGlowEl = titleWrap ? titleWrap.querySelector('.title-glow') : null;
      var titleSheenEl = document.getElementById('titleSheen');
      var skipHintEl = document.getElementById('skipHint');

      if (!ctx) {
        if (vscode) {
          vscode.postMessage({ type: 'finished' });
        }
        return;
      }

      var TAU = Math.PI * 2;
      var dpr = 1;
      var width = 1;
      var height = 1;
      var minDim = 1;

      // Color temperatures: starlight silver-white, glacier blue, pale nebula violet, warm stardust gold
      var PALETTE = [
        { core: 'rgba(255, 255, 255, 1)', mid: 'rgba(226, 238, 255, 0.72)', outer: 'rgba(191, 219, 254, 0)' },
        { core: 'rgba(240, 250, 255, 1)', mid: 'rgba(125, 211, 252, 0.72)', outer: 'rgba(56, 189, 248, 0)' },
        { core: 'rgba(245, 240, 255, 1)', mid: 'rgba(196, 181, 253, 0.70)', outer: 'rgba(139, 92, 246, 0)' },
        { core: 'rgba(255, 251, 235, 1)', mid: 'rgba(253, 230, 138, 0.70)', outer: 'rgba(245, 158, 11, 0)' }
      ];

      var SPRITE_SIZE = 48;
      var SPRITE_HALF = SPRITE_SIZE / 2;
      var sprites = PALETTE.map(function (c) {
        var off = document.createElement('canvas');
        off.width = SPRITE_SIZE;
        off.height = SPRITE_SIZE;
        var octx = off.getContext('2d');
        var g = octx.createRadialGradient(SPRITE_HALF, SPRITE_HALF, 0, SPRITE_HALF, SPRITE_HALF, SPRITE_HALF);
        g.addColorStop(0, c.core);
        g.addColorStop(0.18, c.mid);
        g.addColorStop(0.55, c.outer);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        octx.fillStyle = g;
        octx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
        return off;
      });

      function createNebulaSprite(innerColor, midColor) {
        var size = 256;
        var off = document.createElement('canvas');
        off.width = size;
        off.height = size;
        var octx = off.getContext('2d');
        var half = size / 2;
        var g = octx.createRadialGradient(half, half, 0, half, half, half);
        g.addColorStop(0, innerColor);
        g.addColorStop(0.45, midColor);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        octx.fillStyle = g;
        octx.fillRect(0, 0, size, size);
        return off;
      }

      var nebulaIndigo = createNebulaSprite('rgba(28, 44, 98, 0.24)', 'rgba(17, 26, 62, 0.09)');
      var nebulaViolet = createNebulaSprite('rgba(62, 32, 108, 0.20)', 'rgba(34, 18, 68, 0.07)');

      function clamp01(v) {
        return v < 0 ? 0 : v > 1 ? 1 : v;
      }

      function easeOutCubic(t) {
        var u = 1 - clamp01(t);
        return 1 - u * u * u;
      }

      function easeInOutCubic(t) {
        t = clamp01(t);
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      }

      function easeOutQuart(t) {
        var u = 1 - clamp01(t);
        return 1 - u * u * u * u;
      }

      function pickColorIndex(r) {
        if (r < 0.45) { return 0; }
        if (r < 0.75) { return 1; }
        if (r < 0.93) { return 2; }
        return 3;
      }

      // Deterministic-feeling fast PRNG
      var seed = 0x9e3779b9;
      function rand() {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        return ((seed >>> 0) % 1000000) / 1000000;
      }

      // Build particle field in normalized coordinates around center (scaled by minDim)
      var count = CONFIG.particleCount;
      var particles = new Array(count);

      for (var i = 0; i < count; i++) {
        var layerRoll = rand();
        var layer = layerRoll < 0.45 ? 0 : layerRoll < 0.85 ? 1 : 2;
        var colorIdx = pickColorIndex(rand());

        // ~62% of mid & bright particles participate in the central star ring
        var isRing = (layer === 1 && rand() < 0.72) || (layer === 2 && rand() < 0.55);

        var startAngle = rand() * TAU;
        var startRadius = 0.22 + Math.pow(rand(), 0.72) * 0.82;
        var startZ = (rand() - 0.5) * 0.45;

        var ringAngle = startAngle + (rand() - 0.5) * 0.45;
        var ringRadius = 0.265 + (rand() - 0.5) * (layer === 2 ? 0.022 : 0.048);

        var sizeBase = layer === 0 ? 1.5 + rand() * 2.0 : layer === 1 ? 2.6 + rand() * 3.2 : 4.2 + rand() * 5.2;
        if (isRing && layer === 1) {
          sizeBase *= 1.12;
        }

        particles[i] = {
          layer: layer,
          colorIdx: colorIdx,
          isRing: isRing,
          startAngle: startAngle,
          startRadius: startRadius,
          startZ: startZ,
          ringAngle: ringAngle,
          ringRadius: ringRadius,
          ringSpeed: (0.28 + rand() * 0.26) * (layer === 2 ? 1.15 : 1),
          spiralTurns: (1.1 + rand() * 1.15) * (layer === 2 ? 1.05 : 1),
          driftAmp: 0.008 + rand() * 0.018,
          driftFreq: 1.2 + rand() * 1.8,
          twinklePhase: rand() * TAU,
          twinkleSpeed: 2.2 + rand() * 3.6,
          size: sizeBase,
          alpha: layer === 0 ? 0.28 + rand() * 0.38 : layer === 1 ? 0.55 + rand() * 0.35 : 0.72 + rand() * 0.28,
          glint: layer === 2 && rand() < 0.32,
          outDirAngle: ringAngle + (rand() - 0.5) * 0.65,
          outBoost: 0.45 + rand() * 0.95,
          prevX: 0,
          prevY: 0,
          hasPrev: false
        };
      }

      var targetMouseX = 0;
      var targetMouseY = 0;
      var mouseX = 0;
      var mouseY = 0;

      function updatePointer(clientX, clientY) {
        if (width <= 0 || height <= 0) {
          return;
        }
        targetMouseX = (clientX / width - 0.5) * 2;
        targetMouseY = (clientY / height - 0.5) * 2;
      }

      window.addEventListener('pointermove', function (e) {
        updatePointer(e.clientX, e.clientY);
      }, { passive: true });

      window.addEventListener('mousemove', function (e) {
        updatePointer(e.clientX, e.clientY);
      }, { passive: true });

      function resize() {
        var rect = stageEl.getBoundingClientRect();
        width = Math.max(1, rect.width || window.innerWidth || 1);
        height = Math.max(1, rect.height || window.innerHeight || 1);
        minDim = Math.min(width, height);
        dpr = Math.min(window.devicePixelRatio || 1, 3);

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        for (var i = 0; i < count; i++) {
          particles[i].hasPrev = false;
        }
      }

      window.addEventListener('resize', resize, { passive: true });
      if (typeof ResizeObserver === 'function') {
        var ro = new ResizeObserver(resize);
        ro.observe(stageEl);
      }
      resize();

      var done = false;
      var skipping = false;
      var skipStartPerf = 0;
      var skipDuration = 220;
      var startPerf = performance.now();
      var rafId = 0;

      function complete(reason) {
        if (done) {
          return;
        }
        done = true;
        if (rafId) {
          cancelAnimationFrame(rafId);
        }
        if (vscode) {
          vscode.postMessage({ type: reason });
        }
      }

      function triggerSkip() {
        if (done || skipping) {
          return;
        }
        skipping = true;
        skipStartPerf = performance.now();
      }

      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' || e.key === ' ' || e.code === 'Space') {
          e.preventDefault();
          triggerSkip();
        }
      });

      window.addEventListener('pointerdown', function () {
        triggerSkip();
      });

      // 3D tilt helper for ring projection (tilted around X & Z)
      var TILT_X = 0.64; // ~36.6 deg foreshortening
      var TILT_Z = -0.24; // ~-13.7 deg roll
      var COS_Z = Math.cos(TILT_Z);
      var SIN_Z = Math.sin(TILT_Z);
      var COS_X = Math.cos(TILT_X);
      var SIN_X = Math.sin(TILT_X);

      function projectRing(angle, radius, mouseTiltX, mouseTiltY) {
        var lx = Math.cos(angle) * radius;
        var ly = Math.sin(angle) * radius;

        // Tilt around X axis with subtle mouse influence
        var mx = COS_X + mouseTiltY * 0.08;
        var my = SIN_X;
        var y1 = ly * mx;
        var z1 = ly * my;

        // Roll around Z axis
        var rx = lx * COS_Z - y1 * SIN_Z + mouseTiltX * 0.015;
        var ry = lx * SIN_Z + y1 * COS_Z;

        var perspective = 1 / (1 - z1 * 0.35);
        return {
          x: rx * perspective,
          y: ry * perspective,
          z: z1,
          scale: perspective
        };
      }

      function drawBackdrop(elapsedSec, globalAlpha) {
        // Deep cosmic radial gradient
        var cx = width * 0.5;
        var cy = height * 0.48;
        var outerR = Math.hypot(width, height) * 0.62;
        var bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, outerR);
        bg.addColorStop(0, '#090e1f');
        bg.addColorStop(0.55, '#040712');
        bg.addColorStop(1, '#02040a');

        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        if (globalAlpha <= 0.002) {
          return;
        }

        // Slow drifting indigo and violet nebula glow
        ctx.globalCompositeOperation = 'lighter';
        var nebSize1 = minDim * 1.15;
        var nebX1 = cx + Math.cos(elapsedSec * 0.25) * minDim * 0.08 - mouseX * 14;
        var nebY1 = cy + Math.sin(elapsedSec * 0.22) * minDim * 0.06 - mouseY * 10;
        ctx.globalAlpha = 0.52 * globalAlpha;
        ctx.drawImage(nebulaIndigo, nebX1 - nebSize1 * 0.5, nebY1 - nebSize1 * 0.5, nebSize1, nebSize1);

        var nebSize2 = minDim * 0.92;
        var nebX2 = cx + Math.sin(elapsedSec * 0.19 + 1.4) * minDim * 0.11 - mouseX * 18;
        var nebY2 = cy + Math.cos(elapsedSec * 0.24 + 0.8) * minDim * 0.07 - mouseY * 12;
        ctx.globalAlpha = 0.44 * globalAlpha;
        ctx.drawImage(nebulaViolet, nebX2 - nebSize2 * 0.5, nebY2 - nebSize2 * 0.5, nebSize2, nebSize2);
      }

      function drawStarRingHalo(cx, cy, ringVisibility, globalAlpha, elapsedSec) {
        if (ringVisibility <= 0.01) {
          return;
        }
        ctx.save();
        ctx.translate(cx + mouseX * 12, cy + mouseY * 9);
        ctx.rotate(TILT_Z);
        ctx.scale(1, COS_X + mouseY * 0.08);

        var r = minDim * 0.265;
        ctx.globalCompositeOperation = 'lighter';

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, TAU);
        ctx.strokeStyle = 'rgba(125, 211, 252, ' + (0.14 * ringVisibility * globalAlpha).toFixed(4) + ')';
        ctx.lineWidth = Math.max(1.2, minDim * 0.003);
        ctx.stroke();

        // Sweeping arc highlight around the ring
        var arcStart = elapsedSec * 1.35;
        ctx.beginPath();
        ctx.arc(0, 0, r, arcStart, arcStart + 1.45);
        ctx.strokeStyle = 'rgba(224, 242, 254, ' + (0.28 * ringVisibility * globalAlpha).toFixed(4) + ')';
        ctx.lineWidth = Math.max(1.6, minDim * 0.0045);
        ctx.stroke();

        ctx.restore();
      }

      function updateWordmark(p, globalAlpha, skipFactor) {
        if (!titleWrap || !titleTextEl || !titleSheenEl) {
          return;
        }
        // Reveal during Phase 2 (0.321 -> 0.714), fade out in Phase 3 (0.714 -> 0.94)
        var fadeIn = easeOutCubic((p - 0.33) / 0.14);
        var fadeOut = p > 0.72 ? 1 - easeInOutCubic((p - 0.72) / 0.22) : 1;
        var titleAlpha = clamp01(fadeIn * fadeOut) * globalAlpha * skipFactor;

        var trackingT = easeOutCubic((p - 0.33) / 0.34);
        var spacing = (0.58 - 0.16 * trackingT).toFixed(3) + 'em';
        var scale = 0.96 + 0.04 * trackingT;

        titleWrap.style.opacity = titleAlpha.toFixed(4);
        titleWrap.style.transform = 'translate3d(calc(-50% + ' + (mouseX * 6).toFixed(2) + 'px), calc(-50% + ' + (mouseY * 4).toFixed(2) + 'px), 0) scale(' + scale.toFixed(4) + ')';

        titleTextEl.style.letterSpacing = spacing;
        titleTextEl.style.paddingLeft = spacing;
        if (titleGlowEl) {
          titleGlowEl.style.letterSpacing = spacing;
          titleGlowEl.style.paddingLeft = spacing;
        }
        titleSheenEl.style.letterSpacing = spacing;
        titleSheenEl.style.paddingLeft = spacing;

        // Starlight sheen sweep across wordmark between p = 0.44 and p = 0.68
        if (p >= 0.43 && p <= 0.70 && titleAlpha > 0.02) {
          var sheenT = clamp01((p - 0.44) / 0.24);
          var pos = 140 - sheenT * 240;
          var sheenEnv = Math.sin(sheenT * Math.PI);
          titleSheenEl.style.backgroundPosition = pos.toFixed(1) + '% 0';
          titleSheenEl.style.opacity = (sheenEnv * 0.95).toFixed(3);
        } else {
          titleSheenEl.style.opacity = '0';
        }
      }

      function frame(now) {
        if (done) {
          return;
        }

        var elapsedMs = now - startPerf;
        var elapsedSec = elapsedMs / 1000;
        var p = clamp01(elapsedMs / CONFIG.durationMs);

        var skipFactor = 1;
        var skipBurst = 0;
        if (skipping) {
          var skipT = clamp01((now - skipStartPerf) / skipDuration);
          skipFactor = 1 - easeOutCubic(skipT);
          skipBurst = easeOutCubic(skipT);
          if (skipT >= 1) {
            stageEl.style.opacity = '0';
            complete('skipped');
            return;
          }
        }

        // Smooth pointer parallax
        mouseX += (targetMouseX - mouseX) * 0.08;
        mouseY += (targetMouseY - mouseY) * 0.08;

        // Global envelope: quick fade in (0 -> 0.07), ease-out fade out (0.76 -> 1.0)
        var envIn = easeOutCubic(p / 0.075);
        var envOut = p > 0.76 ? 1 - easeOutCubic((p - 0.76) / 0.24) : 1;
        var globalAlpha = clamp01(envIn * envOut) * skipFactor;

        if (skipHintEl) {
          var hintAlpha = (p > 0.08 && p < 0.80 && !skipping) ? 0.65 : 0;
          skipHintEl.style.opacity = hintAlpha.toFixed(3);
        }

        drawBackdrop(elapsedSec, globalAlpha);

        var cx = width * 0.5;
        var cy = height * 0.5;

        // Phase timelines (normalized to 2.8s reference: 0.9/2.8=0.321, 2.0/2.8=0.714)
        var convergeRaw = clamp01((p - 0.04) / 0.281); // ~0.11s -> 0.90s
        var convergeT = easeInOutCubic(convergeRaw);
        var ringHoldStrength = clamp01((p - 0.24) / 0.12) * (p > 0.714 ? 1 - clamp01((p - 0.714) / 0.14) : 1);
        var dissipateRaw = p > 0.714 ? clamp01((p - 0.714) / 0.286) : 0;
        var dissipateT = easeOutQuart(dissipateRaw);

        drawStarRingHalo(cx, cy, ringHoldStrength, globalAlpha, elapsedSec);

        // Velocity trail strength peaks during convergence acceleration
        var trailStrength = Math.sin(clamp01(convergeRaw) * Math.PI) * 0.75 + dissipateT * 0.25;

        ctx.globalCompositeOperation = 'lighter';

        for (var i = 0; i < count; i++) {
          var pt = particles[i];
          var parallaxDepth = pt.layer === 0 ? 7 : pt.layer === 1 ? 18 : 34;
          var pxOffset = mouseX * parallaxDepth;
          var pyOffset = mouseY * parallaxDepth * 0.75;

          var twinkle = 0.72 + 0.28 * Math.sin(elapsedSec * pt.twinkleSpeed + pt.twinklePhase);
          var x = 0;
          var y = 0;
          var depthScale = 1;
          var depthAlpha = 1;

          if (pt.isRing) {
            // Antigravity initial float + spiral convergence -> tilted 3D ring -> outward expansion
            var floatAngle = pt.startAngle + elapsedSec * 0.22;
            var floatR = pt.startRadius + Math.sin(elapsedSec * pt.driftFreq + pt.twinklePhase) * pt.driftAmp;

            var targetAngle = pt.ringAngle + elapsedSec * pt.ringSpeed;
            var spiralAngle = floatAngle + (targetAngle - floatAngle + pt.spiralTurns * TAU) * convergeT;
            var currentRadius = floatR + (pt.ringRadius - floatR) * convergeT;

            if (dissipateT > 0 || skipBurst > 0) {
              var expand = dissipateT * (0.48 + pt.outBoost * 0.42) + skipBurst * 0.35;
              currentRadius += expand;
              spiralAngle += (pt.outDirAngle - pt.ringAngle) * dissipateT * 0.35;
            }

            var proj = projectRing(spiralAngle, currentRadius, mouseX, mouseY);
            // Blend from flat antigravity field into tilted 3D ring plane
            var flatX = Math.cos(spiralAngle) * currentRadius;
            var flatY = Math.sin(spiralAngle) * currentRadius;
            var planeBlend = convergeT * (1 - dissipateT * 0.35);

            var nx = flatX + (proj.x - flatX) * planeBlend;
            var ny = flatY + (proj.y - flatY) * planeBlend;

            x = cx + nx * minDim + pxOffset;
            y = cy + ny * minDim + pyOffset;
            depthScale = 1 + (proj.scale - 1) * planeBlend;
            depthAlpha = 1 + proj.z * 0.28 * planeBlend;
          } else {
            // Ambient outer starfield: gentle zero-gravity drift + slight vortex pull + expansion
            var ambAngle = pt.startAngle + elapsedSec * (0.045 + pt.layer * 0.025) + convergeT * 0.24;
            var ambRadius = pt.startRadius * (1 - Math.sin(convergeT * Math.PI) * 0.07)
              + Math.sin(elapsedSec * pt.driftFreq + pt.twinklePhase) * pt.driftAmp
              + dissipateT * (0.22 * pt.outBoost)
              + skipBurst * 0.25;

            var aspect = width / Math.max(1, height);
            var rx = Math.cos(ambAngle) * ambRadius * Math.max(1, aspect * 0.82);
            var ry = Math.sin(ambAngle) * ambRadius * Math.max(1, (1 / Math.max(0.5, aspect)) * 0.85);

            x = cx + rx * minDim + pxOffset;
            y = cy + ry * minDim + pyOffset;
          }

          var finalAlpha = clamp01(pt.alpha * twinkle * depthAlpha * globalAlpha);
          if (finalAlpha > 0.008) {
            var drawSize = pt.size * depthScale * (1 - dissipateT * 0.2);

            // Soft velocity trail during convergence / burst
            if (pt.hasPrev && trailStrength > 0.06 && (pt.isRing || pt.layer === 2)) {
              var dx = x - pt.prevX;
              var dy = y - pt.prevY;
              var distSq = dx * dx + dy * dy;
              if (distSq > 2.5 && distSq < 6400) {
                var tailX = x - dx * (1.8 + trailStrength * 2.2);
                var tailY = y - dy * (1.8 + trailStrength * 2.2);
                ctx.beginPath();
                ctx.moveTo(tailX, tailY);
                ctx.lineTo(x, y);
                ctx.strokeStyle = pt.colorIdx === 2
                  ? 'rgba(196, 181, 253, ' + (finalAlpha * 0.34 * trailStrength).toFixed(4) + ')'
                  : pt.colorIdx === 3
                    ? 'rgba(253, 230, 138, ' + (finalAlpha * 0.32 * trailStrength).toFixed(4) + ')'
                    : 'rgba(165, 224, 255, ' + (finalAlpha * 0.38 * trailStrength).toFixed(4) + ')';
                ctx.lineWidth = Math.max(0.75, drawSize * 0.22);
                ctx.stroke();
              }
            }

            // Glow sprite stamp
            var spriteDiameter = drawSize * 3.1;
            ctx.globalAlpha = finalAlpha;
            ctx.drawImage(
              sprites[pt.colorIdx],
              x - spriteDiameter * 0.5,
              y - spriteDiameter * 0.5,
              spriteDiameter,
              spriteDiameter
            );

            // Sharp 4-point starlight cross glint on prominent near stars
            if (pt.glint && finalAlpha > 0.35) {
              var arm = drawSize * 2.1 * twinkle;
              ctx.globalAlpha = finalAlpha * 0.65;
              ctx.strokeStyle = 'rgba(240, 248, 255, 0.9)';
              ctx.lineWidth = 0.8;
              ctx.beginPath();
              ctx.moveTo(x - arm, y);
              ctx.lineTo(x + arm, y);
              ctx.moveTo(x, y - arm);
              ctx.lineTo(x, y + arm);
              ctx.stroke();
            }
          }

          pt.prevX = x;
          pt.prevY = y;
          pt.hasPrev = true;
        }

        // Subtle horizontal starlight flash synchronized with wordmark sheen
        if (CONFIG.hasTitle && p >= 0.44 && p <= 0.68 && globalAlpha > 0.05) {
          var flashT = clamp01((p - 0.44) / 0.24);
          var flashEnv = Math.sin(flashT * Math.PI);
          var flashX = cx + (flashT - 0.5) * Math.min(width * 0.42, 360);
          var flashW = minDim * 0.18;
          ctx.globalAlpha = flashEnv * 0.28 * globalAlpha;
          ctx.drawImage(sprites[1], flashX - flashW * 0.5, cy - 10, flashW, 20);
        }

        ctx.globalAlpha = 1;
        updateWordmark(p, globalAlpha, skipFactor);

        if (p >= 1) {
          stageEl.style.opacity = '0';
          complete('finished');
          return;
        }

        rafId = requestAnimationFrame(frame);
      }

      rafId = requestAnimationFrame(frame);
    })();
  </script>
</body>
</html>`;
}
