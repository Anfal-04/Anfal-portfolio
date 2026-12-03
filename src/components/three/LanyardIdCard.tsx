"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface LanyardIdCardProps {
  fullName: string;
  headline: string;
  avatarUrl: string;
  email: string;
  location: string;
  githubLabel: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function createFrontTexture(
  fullName: string,
  avatarImg: HTMLImageElement | null
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1120;
  const ctx = canvas.getContext("2d")!;

  // Glossy dark slate card base
  const bg = ctx.createLinearGradient(0, 0, 768, 1120);
  bg.addColorStop(0, "#101624");
  bg.addColorStop(0.55, "#090d18");
  bg.addColorStop(1, "#0b1428");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 1120);

  // Subtle top silver editorial header band (matches reference video card aesthetic)
  ctx.fillStyle = "#e6ecf7";
  ctx.fillRect(0, 0, 768, 255);

  // Subtle diagonal halftone grid on top band
  ctx.strokeStyle = "rgba(15, 23, 42, 0.08)";
  ctx.lineWidth = 2;
  for (let i = -200; i < 900; i += 24) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 255, 255);
    ctx.stroke();
  }

  // Punch slot graphic at very top center
  drawRoundedRect(ctx, 304, 26, 160, 26, 13);
  ctx.fillStyle = "#060913";
  ctx.fill();

  // Top sub-tag
  ctx.fillStyle = "#2563eb";
  ctx.font = "700 26px system-ui, sans-serif";
  ctx.fillText("AI / ML", 48, 118);

  // Big bold masthead
  ctx.fillStyle = "#090e1c";
  ctx.font = "900 94px system-ui, sans-serif";
  ctx.fillText("DEVELOPER", 44, 212);

  // Accent blue hairline
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(0, 255, 768, 8);

  // Portrait frame (left-center)
  const imgX = 46;
  const imgY = 296;
  const imgW = 556;
  const imgH = 590;

  ctx.save();
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 24);
  ctx.clip();
  ctx.fillStyle = "#111827";
  ctx.fillRect(imgX, imgY, imgW, imgH);

  if (avatarImg && avatarImg.complete && avatarImg.naturalWidth > 0) {
    const imgRatio = avatarImg.naturalWidth / avatarImg.naturalHeight;
    const boxRatio = imgW / imgH;
    let drawW = imgW;
    let drawH = imgH;
    let offsetX = imgX;
    let offsetY = imgY;
    if (imgRatio > boxRatio) {
      drawW = imgH * imgRatio;
      offsetX = imgX - (drawW - imgW) / 2;
    } else {
      drawH = imgW / imgRatio;
      offsetY = imgY;
    }
    ctx.drawImage(avatarImg, offsetX, offsetY, drawW, drawH);
  }
  ctx.restore();

  // Subtle frame border
  drawRoundedRect(ctx, imgX, imgY, imgW, imgH, 24);
  ctx.strokeStyle = "rgba(96, 165, 250, 0.35)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Vertical right editorial strip (matching the reference card's rotated side typography)
  ctx.save();
  ctx.translate(682, 875);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "800 38px system-ui, sans-serif";
  ctx.fillText("BS ARTIFICIAL INTELLIGENCE", 0, 0);
  ctx.restore();

  // Name badge pill overlapping bottom of portrait
  drawRoundedRect(ctx, 74, 835, 500, 68, 12);
  ctx.fillStyle = "#090f1f";
  ctx.fill();
  ctx.strokeStyle = "#3b82f6";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 34px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(fullName.toUpperCase(), 324, 881);
  ctx.textAlign = "left";

  // Bottom dark footer strip
  ctx.fillStyle = "#94a3b8";
  ctx.font = "600 22px monospace";
  ctx.fillText("SS CASE IT · ISLAMABAD", 48, 962);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 44px system-ui, sans-serif";
  ctx.fillText("PORTFOLIO", 48, 1038);

  // Geometric tech barcode accent on bottom-right
  const barX = 480;
  const barY = 982;
  const bars = [4, 2, 6, 3, 2, 5, 2, 7, 3, 2, 4, 6, 2, 3, 5, 2, 4, 2, 6, 3];
  let cursor = barX;
  ctx.fillStyle = "rgba(226, 232, 240, 0.8)";
  for (const w of bars) {
    ctx.fillRect(cursor, barY, w * 2, 58);
    cursor += w * 2 + 5;
  }

  // Outer silver edge
  drawRoundedRect(ctx, 4, 4, 760, 1112, 34);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 6;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createBackTexture(
  fullName: string,
  email: string,
  githubLabel: string,
  location: string
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1120;
  const ctx = canvas.getContext("2d")!;

  const bg = ctx.createLinearGradient(0, 0, 768, 1120);
  bg.addColorStop(0, "#0b1122");
  bg.addColorStop(1, "#060913");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 1120);

  // Top light band
  ctx.fillStyle = "#e6ecf7";
  ctx.fillRect(0, 0, 768, 180);

  drawRoundedRect(ctx, 304, 26, 160, 26, 13);
  ctx.fillStyle = "#060913";
  ctx.fill();

  ctx.fillStyle = "#090e1c";
  ctx.font = "900 48px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SCAN & CONNECT", 384, 138);

  // Blue accent rule
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(0, 180, 768, 8);

  // Center glowing QR-style verification box
  drawRoundedRect(ctx, 184, 250, 400, 400, 28);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "#3b82f6";
  ctx.lineWidth = 8;
  ctx.stroke();

  // Deterministic clean QR pattern
  const grid = 15;
  const cell = 21;
  const startX = 184 + (400 - grid * cell) / 2;
  const startY = 250 + (400 - grid * cell) / 2;
  ctx.fillStyle = "#090e1c";
  let seed = 88421;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const inFinder =
        (r < 4 && c < 4) ||
        (r < 4 && c >= grid - 4) ||
        (r >= grid - 4 && c < 4);
      const inCenter = r >= 5 && r <= 9 && c >= 5 && c <= 9;
      if (inFinder) {
        const edge =
          r === 0 ||
          r === 3 ||
          c === 0 ||
          c === 3 ||
          r === grid - 1 ||
          r === grid - 4 ||
          c === grid - 1 ||
          c === grid - 4;
        if (edge) {
          ctx.fillRect(startX + c * cell, startY + r * cell, cell - 2, cell - 2);
        }
      } else if (!inCenter && rand() > 0.45) {
        ctx.fillRect(startX + c * cell, startY + r * cell, cell - 2, cell - 2);
      }
    }
  }

  // Center blue AI badge inside QR
  drawRoundedRect(ctx, 336, 402, 96, 96, 18);
  ctx.fillStyle = "#2563eb";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 38px system-ui, sans-serif";
  ctx.fillText("AI", 384, 464);

  // Contact details below QR
  ctx.fillStyle = "#38bdf8";
  ctx.font = "700 24px monospace";
  ctx.fillText("VERIFIED DIGITAL ID", 384, 725);

  ctx.fillStyle = "#ffffff";
  ctx.font = "800 42px system-ui, sans-serif";
  ctx.fillText(fullName.toUpperCase(), 384, 788);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "500 26px monospace";
  ctx.fillText(email, 384, 845);
  ctx.fillText(githubLabel, 384, 892);
  ctx.fillStyle = "#64748b";
  ctx.font = "600 22px system-ui, sans-serif";
  ctx.fillText(location.toUpperCase(), 384, 956);

  // Bottom bar
  drawRoundedRect(ctx, 114, 1005, 540, 56, 28);
  ctx.fillStyle = "rgba(37, 99, 235, 0.22)";
  ctx.fill();
  ctx.strokeStyle = "rgba(59, 130, 246, 0.5)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#93c5fd";
  ctx.font = "700 22px monospace";
  ctx.fillText("OPEN FOR AI / ML INTERNSHIPS", 384, 1041);

  drawRoundedRect(ctx, 4, 4, 760, 1112, 34);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 6;
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createStrapTexture(fullName: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#0b0f1c";
  ctx.fillRect(0, 0, 256, 1024);

  // Subtle side rails
  ctx.fillStyle = "#2563eb";
  ctx.fillRect(10, 0, 6, 1024);
  ctx.fillRect(240, 0, 6, 1024);

  ctx.save();
  ctx.translate(148, 980);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "800 40px system-ui, sans-serif";
  const label = `${fullName.toUpperCase()}  •  AI ENGINEER  •  `;
  ctx.fillText(label.repeat(2), 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface InteractiveBadgeSceneProps {
  fullName: string;
  avatarImg: HTMLImageElement | null;
  email: string;
  location: string;
  githubLabel: string;
  dragState: React.MutableRefObject<{
    dragging: boolean;
    targetX: number;
    targetY: number;
    spinTarget: number;
  }>;
}

function InteractiveBadgeScene({
  fullName,
  avatarImg,
  email,
  location,
  githubLabel,
  dragState,
}: InteractiveBadgeSceneProps) {
  const cardGroupRef = useRef<THREE.Group>(null);
  const strapRef = useRef<THREE.Mesh>(null);

  // Spring physics state
  const phys = useRef({
    x: 0.35,
    y: -0.35,
    vx: 0,
    vy: 0,
    rotY: -0.38,
    vRotY: 0.04,
  });

  const frontTex = useMemo(
    () => createFrontTexture(fullName, avatarImg),
    [fullName, avatarImg]
  );
  const backTex = useMemo(
    () => createBackTexture(fullName, email, githubLabel, location),
    [fullName, email, githubLabel, location]
  );
  const strapTex = useMemo(() => createStrapTexture(fullName), [fullName]);

  useEffect(() => {
    return () => {
      frontTex.dispose();
      backTex.dispose();
      strapTex.dispose();
    };
  }, [frontTex, backTex, strapTex]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.04);
    const t = state.clock.getElapsedTime();
    const p = phys.current;

    const restX = Math.sin(t * 0.9) * 0.12;
    const restY = -0.45 + Math.cos(t * 1.1) * 0.06;

    const targetX = dragState.current.dragging ? dragState.current.targetX : restX;
    const targetY = dragState.current.dragging ? dragState.current.targetY : restY;

    const stiffness = dragState.current.dragging ? 26 : 12;
    const damping = dragState.current.dragging ? 8 : 3.2;

    const ax = (targetX - p.x) * stiffness - p.vx * damping;
    const ay = (targetY - p.y) * stiffness - p.vy * damping;

    p.vx += ax * dt;
    p.vy += ay * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    const desiredRotY =
      dragState.current.spinTarget +
      Math.sin(t * 0.65) * 0.16 +
      state.pointer.x * 0.25;
    const aRotY = (desiredRotY - p.rotY) * 10 - p.vRotY * 3.8;
    p.vRotY += aRotY * dt;
    p.rotY += p.vRotY * dt;

    if (cardGroupRef.current) {
      cardGroupRef.current.position.set(p.x, p.y, 0);
      cardGroupRef.current.rotation.z = -p.x * 0.24 - p.vx * 0.06;
      cardGroupRef.current.rotation.x = p.vy * 0.06 + state.pointer.y * 0.1;
      cardGroupRef.current.rotation.y = p.rotY;
    }

    // Connect top anchor (0, 4.4, -0.05) smoothly down to card clip top
    if (strapRef.current) {
      const anchorX = 0.0;
      const anchorY = 4.3;
      const clipX = p.x - Math.sin(-p.x * 0.24) * 1.75;
      const clipY = p.y + 1.88;
      const midX = (anchorX + clipX) / 2;
      const midY = (anchorY + clipY) / 2;
      const dx = clipX - anchorX;
      const dy = clipY - anchorY;
      const len = Math.hypot(dx, dy);

      strapRef.current.position.set(midX, midY, -0.04);
      strapRef.current.scale.set(1, len / 3.0, 1);
      strapRef.current.rotation.z = Math.atan2(dy, dx) + Math.PI / 2;
    }
  });

  return (
    <>
      <ambientLight intensity={1.15} />
      <directionalLight position={[4, 6, 7]} intensity={1.9} color="#ffffff" />
      <pointLight position={[-4, 2, 4]} intensity={2.2} color="#3b82f6" />
      <pointLight position={[4, -3, 3]} intensity={1.4} color="#38bdf8" />

      {/* Hanging Lanyard Ribbon */}
      <mesh ref={strapRef} position={[0, 2.3, -0.04]}>
        <boxGeometry args={[0.36, 3.0, 0.025]} />
        <meshStandardMaterial
          map={strapTex}
          roughness={0.65}
          metalness={0.15}
        />
      </mesh>

      {/* Swinging 3D ID Card Assembly */}
      <group ref={cardGroupRef} position={[0, -0.45, 0]}>
        {/* Metallic Swivel Clasp & Ring */}
        <mesh position={[0, 1.9, 0]}>
          <cylinderGeometry args={[0.16, 0.19, 0.34, 20]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh position={[0, 1.66, 0]}>
          <boxGeometry args={[0.48, 0.22, 0.11]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.82} roughness={0.25} />
        </mesh>

        {/* Card Edge Body */}
        <mesh>
          <boxGeometry args={[2.32, 3.36, 0.07]} />
          <meshStandardMaterial
            color="#1e293b"
            metalness={0.55}
            roughness={0.28}
          />
        </mesh>

        {/* Front Face (Portrait & Developer Masthead) */}
        <mesh position={[0, 0, 0.037]}>
          <planeGeometry args={[2.3, 3.34]} />
          <meshStandardMaterial
            map={frontTex}
            roughness={0.22}
            metalness={0.12}
          />
        </mesh>

        {/* Back Face (QR Code & Contact Info) */}
        <mesh position={[0, 0, -0.037]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[2.3, 3.34]} />
          <meshStandardMaterial
            map={backTex}
            roughness={0.25}
            metalness={0.12}
          />
        </mesh>
      </group>
    </>
  );
}

export function LanyardIdCard(props: LanyardIdCardProps) {
  const [avatarImg, setAvatarImg] = useState<HTMLImageElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);
  const [flipped, setFlipped] = useState(false);

  const dragState = useRef({
    dragging: false,
    targetX: 0,
    targetY: -0.45,
    spinTarget: 0,
  });

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const gl =
        canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl");
      if (!gl) setWebglReady(false);
    } catch {
      setWebglReady(false);
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = props.avatarUrl || "/images/profile.jpg";
    img.onload = () => setAvatarImg(img);
  }, [props.avatarUrl]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragState.current.dragging = true;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.dragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    dragState.current.targetX = THREE.MathUtils.clamp(nx * 1.7, -1.6, 1.6);
    dragState.current.targetY = THREE.MathUtils.clamp(ny * 1.3 - 0.35, -1.5, 0.8);
    dragState.current.spinTarget += e.movementX * 0.015;
  };

  const handlePointerUp = () => {
    dragState.current.dragging = false;
  };

  const toggleFlip = () => {
    setFlipped((prev) => {
      const next = !prev;
      dragState.current.spinTarget = next ? Math.PI : 0;
      return next;
    });
  };

  if (!webglReady) {
    return (
      <div className="mx-auto w-72 rounded-3xl border border-white/15 bg-[#0a1022] p-4 shadow-2xl">
        <img
          src={props.avatarUrl || "/images/profile.jpg"}
          alt={props.fullName}
          className="h-80 w-full rounded-2xl object-cover object-top"
        />
        <p className="mt-3 text-center font-display text-lg font-bold text-white">
          {props.fullName}
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[490px] sm:h-[580px] w-full select-none">
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={toggleFlip}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      >
        <Canvas
          camera={{ position: [0, 0.25, 6.2], fov: 42 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
        >
          <InteractiveBadgeScene
            fullName={props.fullName}
            avatarImg={avatarImg}
            email={props.email}
            location={props.location}
            githubLabel={props.githubLabel}
            dragState={dragState}
          />
        </Canvas>
      </div>

      {/* Subtle interactive flip control */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-2">
        <button
          type="button"
          onClick={toggleFlip}
          className="rounded-full border border-white/15 bg-[#080f22]/85 px-3.5 py-1 font-mono text-[11px] text-slate-300 backdrop-blur-md transition hover:border-blue-500/60 hover:text-white"
        >
          {flipped ? "Show Front ID" : "Drag to swing · Flip ID ↻"}
        </button>
      </div>
    </div>
  );
}
