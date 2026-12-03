"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useReducedMotion } from "motion/react";
import { Calendar, ChevronLeft, ChevronRight, Hand } from "lucide-react";

export interface GalleryEventItem {
  _id: string;
  title: string;
  description?: string;
  eventDate: string;
  venue?: string;
  mode?: string;
  status?: string;
  coverImage?: string;
  registrationLink?: string;
}

interface DisintegratingEventsGalleryProps {
  events: GalleryEventItem[];
  onSelectEvent: (event: GalleryEventItem) => void;
  speed?: number;
  cellSize?: number;
  scatter?: number;
  edge?: number;
  cardWidth?: number;
  cardHeight?: number;
  gap?: number;
}

const VERTEX_SHADER = `
  attribute vec2 aCellPos;
  attribute vec4 aCellUV;
  attribute vec4 aRand;

  uniform float uCardX;
  uniform float uHalfW;
  uniform float uEdgeStart;
  uniform float uEdgeWidth;
  uniform float uScatter;
  uniform vec2 uCellSize;
  uniform float uReduceMotion;

  varying vec2 vUv;
  varying float vAlpha;

  void main() {
    float worldX = uCardX + aCellPos.x;
    float side = worldX < 0.0 ? -1.0 : 1.0;
    float absX = abs(worldX);

    float edgeProgress = clamp((absX - uEdgeStart) / max(uEdgeWidth, 1.0), 0.0, 1.4);
    float threshold = mix(0.05, 0.72, aRand.x);
    float burst = clamp((edgeProgress - threshold * 0.55) / 0.55, 0.0, 1.0);
    float easedBurst = burst * burst * (3.0 - 2.0 * burst);

    float scatterAmt = uReduceMotion > 0.5 ? 0.0 : easedBurst;
    float pushX = side * uScatter * (0.35 + aRand.z * 0.95) * scatterAmt;
    float pushY = (aRand.y * 2.0 - 1.0) * uScatter * 0.42 * scatterAmt;
    float tileScale = mix(1.0, aRand.w * 0.85, scatterAmt * 0.65);

    // Slight overlap when assembled prevents subpixel seams on scaled displays
    vec2 overlap = mix(vec2(0.28), vec2(0.0), scatterAmt);
    vec2 size = uCellSize * tileScale + overlap;
    vec2 displaced = vec2(worldX + pushX, aCellPos.y + pushY) + position.xy * size;

    vUv = aCellUV.xy + uv * aCellUV.zw;
    float fadeMask = 1.0 - smoothstep(0.65, 1.18, edgeProgress + (uReduceMotion > 0.5 ? 0.0 : aRand.x * 0.25));
    vAlpha = clamp(fadeMask, 0.0, 1.0);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  varying vec2 vUv;
  varying float vAlpha;

  void main() {
    if (vAlpha <= 0.01) discard;
    vec4 tex = texture2D(uMap, vUv);
    gl_FragColor = vec4(tex.rgb, tex.a * vAlpha);
  }
`;

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines && words.join(" ").length > lines.join(" ").length) {
    lines[maxLines - 1] = `${lines[maxLines - 1].replace(/\.*$/, "")}...`;
  }
  return lines;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function paintCardCanvas(
  canvas: HTMLCanvasElement,
  evt: GalleryEventItem,
  img?: HTMLImageElement | null,
) {
  const w = 700;
  const h = 900;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  // Light neumorphic outer card shape (#e8edf5 / #edf1f7) with crisp top-left highlight & bottom-right bevel
  ctx.save();
  drawRoundedRectPath(ctx, 2, 2, w - 4, h - 4, 44);
  ctx.fillStyle = "#edf1f7";
  ctx.fill();
  ctx.clip();

  // Subtle top-left white neumorphic rim glow & bottom-right slate bevel
  ctx.strokeStyle = "rgba(255, 255, 255, 0.96)";
  ctx.lineWidth = 6;
  drawRoundedRectPath(ctx, 3, 3, w - 6, h - 6, 43);
  ctx.stroke();

  ctx.strokeStyle = "rgba(197, 208, 224, 0.95)";
  ctx.lineWidth = 3.5;
  drawRoundedRectPath(ctx, 1.5, 1.5, w - 3, h - 3, 44);
  ctx.stroke();

  // Top photo frame (bright, taller, completely unobscured)
  const pad = 28;
  const photoW = w - pad * 2;
  const photoH = 490;
  ctx.save();
  drawRoundedRectPath(ctx, pad, pad, photoW, photoH, 30);
  ctx.clip();

  const photoBg = ctx.createLinearGradient(pad, pad, pad + photoW, pad + photoH);
  photoBg.addColorStop(0, "#dbe5f2");
  photoBg.addColorStop(1, "#cbd8ea");
  ctx.fillStyle = photoBg;
  ctx.fillRect(pad, pad, photoW, photoH);

  if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const targetRatio = photoW / photoH;
    let drawW = photoW;
    let drawH = photoH;
    let offsetX = pad;
    let offsetY = pad;

    if (imgRatio > targetRatio) {
      drawW = photoH * imgRatio;
      offsetX = pad + (photoW - drawW) * 0.5;
    } else {
      drawH = photoW / imgRatio;
      offsetY = pad + (photoH - drawH) * 0.16;
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  } else {
    ctx.fillStyle = "#00629b";
    ctx.font = "800 36px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("IEEE EVENT", w / 2, pad + photoH / 2 + 12);
    ctx.textAlign = "left";
  }

  // Soft inset photo border highlight
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = 3.5;
  drawRoundedRectPath(ctx, pad + 1.5, pad + 1.5, photoW - 3, photoH - 3, 28);
  ctx.stroke();
  ctx.restore();

  // Date pill (neumorphic inset tag)
  const formattedDate = evt.eventDate
    ? new Date(evt.eventDate).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "IEEE EVENT";

  const pillX = pad + 2;
  const pillY = pad + photoH + 26;
  ctx.font = "700 21px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  const dateText = formattedDate.toUpperCase();
  const dateWidth = ctx.measureText(dateText).width;
  const pillW = Math.min(photoW, dateWidth + 40);
  const pillH = 44;

  ctx.fillStyle = "#e1e8f3";
  drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 14);
  ctx.fill();
  ctx.strokeStyle = "rgba(197, 208, 224, 0.85)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#00629b";
  ctx.fillText(dateText, pillX + 20, pillY + 29);

  // Crisp dark slate Event Title on light #edf1f7 card body
  ctx.font = "800 33px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillStyle = "#0f172a";
  const titleLines = wrapTextLines(ctx, evt.title || "IEEE Event", photoW - 4, 2);
  const titleStartY = pillY + pillH + 46;
  titleLines.forEach((line, i) => {
    ctx.fillText(line, pad + 2, titleStartY + i * 42);
  });

  // Subtle venue line anchored cleanly below title
  if (evt.venue) {
    ctx.font = "500 22px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
    ctx.fillStyle = "#475569";
    const venueLines = wrapTextLines(ctx, evt.venue, photoW - 4, 1);
    const venueY = titleStartY + (titleLines.length - 1) * 42 + 42;
    if (venueLines[0]) {
      ctx.fillText(venueLines[0], pad + 2, venueY);
    }
  }

  // Bottom neumorphic action button
  const btnX = pad;
  const btnY = h - pad - 76;
  const btnW = photoW;
  const btnH = 76;
  const isRegister = Boolean(evt.registrationLink && evt.status !== "past");

  drawRoundedRectPath(ctx, btnX, btnY, btnW, btnH, 22);
  if (isRegister) {
    const btnGrad = ctx.createLinearGradient(btnX, btnY, btnX + btnW, btnY + btnH);
    btnGrad.addColorStop(0, "#00629b");
    btnGrad.addColorStop(1, "#0072ce");
    ctx.fillStyle = btnGrad;
    ctx.fill();
  } else {
    ctx.fillStyle = "#e8edf5";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = "rgba(197, 208, 224, 0.95)";
    ctx.lineWidth = 1.5;
    drawRoundedRectPath(ctx, btnX + 1, btnY + 1, btnW - 2, btnH - 2, 21);
    ctx.stroke();
  }

  ctx.font = "700 24px system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
  ctx.fillStyle = isRegister ? "#ffffff" : "#00629b";
  ctx.textAlign = "center";
  ctx.fillText(
    isRegister ? "Register Now ↗" : "View Event Summary",
    w / 2,
    btnY + 47,
  );
  ctx.textAlign = "left";

  ctx.restore();
}

function createCardGeometry(
  cardW: number,
  cardH: number,
  cellSize: number,
  seedOffset: number,
) {
  const cols = Math.max(1, Math.round(cardW / cellSize));
  const rows = Math.max(1, Math.round(cardH / cellSize));
  const cellW = cardW / cols;
  const cellH = cardH / rows;
  const count = cols * rows;

  const base = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute("position", base.getAttribute("position"));
  geo.setAttribute("uv", base.getAttribute("uv"));

  const cellPos = new Float32Array(count * 2);
  const cellUV = new Float32Array(count * 4);
  const rand = new Float32Array(count * 4);

  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = -cardW / 2 + (c + 0.5) * cellW;
      const cy = -cardH / 2 + (r + 0.5) * cellH;
      cellPos[idx * 2] = cx;
      cellPos[idx * 2 + 1] = cy;

      cellUV[idx * 4] = c / cols;
      cellUV[idx * 4 + 1] = r / rows;
      cellUV[idx * 4 + 2] = 1 / cols;
      cellUV[idx * 4 + 3] = 1 / rows;

      rand[idx * 4] = hash2d(c, r, seedOffset + 1);
      rand[idx * 4 + 1] = hash2d(c, r, seedOffset + 2);
      rand[idx * 4 + 2] = hash2d(c, r, seedOffset + 3);
      rand[idx * 4 + 3] = 0.35 + hash2d(c, r, seedOffset + 4) * 0.65;
      idx++;
    }
  }

  geo.setAttribute("aCellPos", new THREE.InstancedBufferAttribute(cellPos, 2));
  geo.setAttribute("aCellUV", new THREE.InstancedBufferAttribute(cellUV, 4));
  geo.setAttribute("aRand", new THREE.InstancedBufferAttribute(rand, 4));
  geo.instanceCount = count;

  return { geo, cellW, cellH };
}

function getEdgeMetrics(
  halfW: number,
  cardW: number,
  gapPx: number,
  edgeRatio: number,
) {
  const centerPairHalfSpan = cardW + gapPx * 0.75;
  const edgeStart = Math.max(
    halfW * 0.42,
    Math.min(halfW * Math.max(0.05, 1 - edgeRatio), centerPairHalfSpan),
  );
  const edgeWidth = Math.max(cardW * 0.65, halfW - edgeStart);
  return { edgeStart, edgeWidth };
}

export const DisintegratingEventsGallery: React.FC<DisintegratingEventsGalleryProps> = ({
  events,
  onSelectEvent,
  speed = 40,
  cellSize = 12,
  scatter = 140,
  edge = 0.45,
  cardWidth = 350,
  cardHeight = 450,
  gap = 36,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const prefersReducedMotion = useReducedMotion();
  const [webglFailed, setWebglFailed] = useState(false);

  const nudgeRef = useRef<(deltaPx: number) => void>(() => {});
  const onSelectRef = useRef(onSelectEvent);
  onSelectRef.current = onSelectEvent;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas || events.length === 0) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      if (!renderer.getContext()) {
        renderer.dispose();
        setWebglFailed(true);
        return;
      }
    } catch {
      setWebglFailed(true);
      return;
    }

    let disposed = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      disposed = true;
      setWebglFailed(true);
    };
    canvas.addEventListener("webglcontextlost", onContextLost);

    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
    camera.position.z = 10;

    // One CanvasTexture per event; cards re-render automatically when their image loads
    const textures: { texture: THREE.CanvasTexture; offscreen: HTMLCanvasElement }[] = [];
    const loadedImages: HTMLImageElement[] = [];

    for (const evt of events) {
      const offscreen = document.createElement("canvas");
      paintCardCanvas(offscreen, evt, null);
      const texture = new THREE.CanvasTexture(offscreen);
      texture.minFilter = THREE.LinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = false;
      texture.needsUpdate = true;
      textures.push({ texture, offscreen });

      if (evt.coverImage) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          if (disposed) return;
          paintCardCanvas(offscreen, evt, img);
          texture.needsUpdate = true;
        };
        img.src = evt.coverImage;
        loadedImages.push(img);
      }
    }

    type Slot = {
      mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
      eventIndex: number;
      currentX: number;
    };

    let slots: Slot[] = [];
    let viewW = container.clientWidth || 1200;
    let activeCardW = cardWidth;
    let activeCardH = cardHeight;
    let step = activeCardW + gap;
    let trackW = step * events.length;
    let scrollOffset = 0;

    const rebuildSlots = (width: number, height: number) => {
      for (const s of slots) {
        scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mesh.material.dispose();
      }
      slots = [];

      if (width < 640) {
        activeCardW = Math.max(230, Math.min(310, Math.floor(width * 0.72)));
      } else if (width < 1024) {
        activeCardW = Math.min(320, Math.floor(width * 0.36));
      } else {
        activeCardW = Math.min(385, Math.max(330, Math.floor(width * 0.245)));
      }
      activeCardH = Math.round(activeCardW * (cardHeight / cardWidth));
      step = activeCardW + gap;

      const neededVisible = Math.ceil((width + step * 2) / step) + 2;
      const repeats = Math.max(1, Math.ceil(neededVisible / events.length));
      const totalSlots = repeats * events.length;
      trackW = totalSlots * step;

      const halfW = width / 2;
      const { edgeStart, edgeWidth } = getEdgeMetrics(halfW, activeCardW, gap, edge);

      for (let i = 0; i < totalSlots; i++) {
        const eventIndex = i % events.length;
        const { geo, cellW, cellH } = createCardGeometry(
          activeCardW,
          activeCardH,
          cellSize,
          i * 19,
        );
        const mat = new THREE.ShaderMaterial({
          vertexShader: VERTEX_SHADER,
          fragmentShader: FRAGMENT_SHADER,
          transparent: true,
          depthTest: false,
          depthWrite: false,
          uniforms: {
            uMap: { value: textures[eventIndex].texture },
            uCardX: { value: 0 },
            uHalfW: { value: halfW },
            uEdgeStart: { value: edgeStart },
            uEdgeWidth: { value: edgeWidth },
            uScatter: { value: scatter },
            uCellSize: { value: new THREE.Vector2(cellW, cellH) },
            uReduceMotion: { value: prefersReducedMotion ? 1 : 0 },
          },
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        scene.add(mesh);
        slots.push({ mesh, eventIndex, currentX: 0 });
      }
      viewW = width;
      void height;
    };

    const handleResize = () => {
      const width = container.clientWidth;
      const height = container.clientHeight;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(width, height, false);

      camera.left = -width / 2;
      camera.right = width / 2;
      camera.top = height / 2;
      camera.bottom = -height / 2;
      camera.updateProjectionMatrix();

      rebuildSlots(width, height);
    };

    handleResize();
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Drag-to-scroll with inertia and clean click detection to open EventModal
    let isDragging = false;
    let pointerId: number | null = null;
    let dragStartX = 0;
    let lastPointerX = 0;
    let lastMoveTime = 0;
    let totalDragDistance = 0;
    let inertiaVelocity = 0;
    let targetNudge = 0;

    nudgeRef.current = (deltaPx: number) => {
      targetNudge += deltaPx;
    };

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      pointerId = e.pointerId;
      dragStartX = e.clientX;
      lastPointerX = e.clientX;
      lastMoveTime = performance.now();
      totalDragDistance = 0;
      inertiaVelocity = 0;
      targetNudge = 0;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging || e.pointerId !== pointerId) return;
      const now = performance.now();
      const dx = e.clientX - lastPointerX;
      const dt = Math.max((now - lastMoveTime) / 1000, 0.004);
      scrollOffset -= dx;
      totalDragDistance += Math.abs(dx);
      inertiaVelocity = (-dx / dt) * 0.85;
      lastPointerX = e.clientX;
      lastMoveTime = now;
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (!isDragging || e.pointerId !== pointerId) return;
      isDragging = false;
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      pointerId = null;

      // Tap / Click hit test when the user didn't drag
      if (totalDragDistance < 8 && Math.abs(e.clientX - dragStartX) < 8) {
        const rect = canvas.getBoundingClientRect();
        const clickWorldX = e.clientX - rect.left - rect.width / 2;
        const clickWorldY = -(e.clientY - rect.top - rect.height / 2);

        if (Math.abs(clickWorldY) <= activeCardH / 2 + 8) {
          let bestSlot: Slot | null = null;
          let bestDist = Infinity;
          for (const slot of slots) {
            if (!slot.mesh.visible) continue;
            const d = Math.abs(clickWorldX - slot.currentX);
            if (d <= activeCardW / 2 && d < bestDist) {
              bestDist = d;
              bestSlot = slot;
            }
          }
          if (bestSlot) {
            onSelectRef.current(events[bestSlot.eventIndex]);
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 2) {
        e.preventDefault();
        scrollOffset += e.deltaX;
      }
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerEnd);
    canvas.addEventListener("pointercancel", onPointerEnd);
    canvas.addEventListener("wheel", onWheel, { passive: false });

    let rafId = 0;
    let prevTime = performance.now();
    let inViewport = true;

    const updateSlotUniforms = () => {
      const halfW = viewW / 2;
      const cullLimit = halfW + activeCardW + scatter + 60;
      const { edgeStart, edgeWidth } = getEdgeMetrics(halfW, activeCardW, gap, edge);

      for (let i = 0; i < slots.length; i++) {
        const slot = slots[i];
        const rawX = i * step - scrollOffset;
        const wrappedX =
          ((((rawX + trackW / 2) % trackW) + trackW) % trackW) - trackW / 2;

        slot.currentX = wrappedX;
        const visible = Math.abs(wrappedX) <= cullLimit;
        slot.mesh.visible = visible;
        if (!visible) continue;

        const u = slot.mesh.material.uniforms;
        u.uCardX.value = wrappedX;
        u.uHalfW.value = halfW;
        u.uEdgeStart.value = edgeStart;
        u.uEdgeWidth.value = edgeWidth;
        u.uReduceMotion.value = prefersReducedMotion ? 1 : 0;
      }
    };

    const animate = (now: number) => {
      if (disposed || !inViewport || document.hidden) {
        rafId = 0;
        return;
      }

      const dt = Math.min((now - prevTime) / 1000, 0.05);
      prevTime = now;

      if (!isDragging) {
        const autoSpeed = prefersReducedMotion ? 0 : speed;
        scrollOffset += autoSpeed * dt + inertiaVelocity * dt;
        inertiaVelocity *= Math.exp(-4.5 * dt);
        if (Math.abs(inertiaVelocity) < 0.5) inertiaVelocity = 0;

        if (Math.abs(targetNudge) > 0.25) {
          const stepNudge = targetNudge * (1 - Math.exp(-10 * dt));
          scrollOffset += stepNudge;
          targetNudge -= stepNudge;
        }
      }

      try {
        updateSlotUniforms();
        renderer.render(scene, camera);
      } catch {
        disposed = true;
        rafId = 0;
        setWebglFailed(true);
        return;
      }
      rafId = requestAnimationFrame(animate);
    };

    const syncAnimationLoop = () => {
      const shouldRun = !disposed && inViewport && !document.hidden;
      if (shouldRun && !rafId) {
        prevTime = performance.now();
        try {
          updateSlotUniforms();
          renderer.render(scene, camera);
        } catch {
          disposed = true;
          setWebglFailed(true);
          return;
        }
        rafId = requestAnimationFrame(animate);
      } else if (!shouldRun && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const viewportObserver =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                inViewport = entry.isIntersecting;
              }
              syncAnimationLoop();
            },
            { rootMargin: "240px 0px" },
          )
        : null;
    viewportObserver?.observe(container);

    const onVisibilityChange = () => syncAnimationLoop();
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Render initial frame cleanly even before first tick
    try {
      updateSlotUniforms();
      renderer.render(scene, camera);
    } catch {
      disposed = true;
      setWebglFailed(true);
    }
    if (!disposed) {
      syncAnimationLoop();
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      viewportObserver?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resizeObserver.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerEnd);
      canvas.removeEventListener("pointercancel", onPointerEnd);
      canvas.removeEventListener("wheel", onWheel);
      for (const s of slots) {
        scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mesh.material.dispose();
      }
      for (const t of textures) {
        t.texture.dispose();
      }
      loadedImages.length = 0;
      renderer.dispose();
    };
  }, [events, speed, cellSize, scatter, edge, cardWidth, cardHeight, gap, prefersReducedMotion]);

  if (webglFailed) {
    return (
      <div className="flex gap-6 overflow-x-auto px-4 sm:px-8 pb-4">
        {events.map((evt) => (
          <button
            key={evt._id}
            type="button"
            onClick={() => onSelectEvent(evt)}
            className="shrink-0 w-80 h-[440px] rounded-3xl p-4 bg-[#edf1f7] shadow-[8px_8px_18px_#c5d0e0,-8px_-8px_18px_#ffffff] border border-white/80 flex flex-col justify-between text-left"
          >
            <div>
              {evt.coverImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={evt.coverImage} alt={evt.title} className="w-full h-60 rounded-2xl object-cover object-top" />
              )}
              <span className="inline-block mt-3 text-[11px] font-bold text-ieee-blue uppercase">
                {new Date(evt.eventDate).toLocaleDateString()}
              </span>
              <h3 className="text-base font-extrabold text-slate-900 line-clamp-2 mt-1">{evt.title}</h3>
            </div>
            <span className="text-xs font-bold text-ieee-blue">View Event Summary →</span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full select-none">
      <div
        ref={containerRef}
        className="relative w-full h-[410px] sm:h-[470px] lg:h-[530px] overflow-hidden"
      >
        <canvas
          ref={canvasRef}
          aria-label="Interactive IEEE Events Gallery. Drag horizontally to scroll or click an event card to inspect details."
          className="block w-full h-full cursor-grab active:cursor-grabbing touch-pan-y"
        />
      </div>

      {/* Controls & Interaction Hint */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Hand className="w-3.5 h-3.5 text-ieee-blue shrink-0" />
          <span>Drag gallery to scroll · Click any card for details</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Scroll previous events"
            onClick={() => nudgeRef.current(-(cardWidth + gap))}
            className="neu-btn p-2.5 rounded-xl text-slate-700 hover:text-ieee-blue transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Scroll next events"
            onClick={() => nudgeRef.current(cardWidth + gap)}
            className="neu-btn p-2.5 rounded-xl text-slate-700 hover:text-ieee-blue transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Accessible semantic fallback list for screen readers */}
      <ul className="sr-only">
        {events.map((evt) => (
          <li key={evt._id}>
            <button type="button" onClick={() => onSelectEvent(evt)}>
              <Calendar className="inline w-3 h-3" /> {evt.title} —{" "}
              {new Date(evt.eventDate).toLocaleDateString()}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};
