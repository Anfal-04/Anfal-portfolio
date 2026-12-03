"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface EdgeDef {
  from: THREE.Vector3;
  to: THREE.Vector3;
  speed: number;
  phase: number;
  color: string;
}

function NeuralGraphScene() {
  const groupRef = useRef<THREE.Group>(null);
  const pulseMeshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const { nodes, edges, lineGeometry } = useMemo(() => {
    // Deterministic seeded PRNG for reproducible neural architecture topology
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const layerSizes = [5, 8, 10, 8, 5];
    const layerX = [-4.2, -2.1, 0, 2.1, 4.2];
    const layerNodes: THREE.Vector3[][] = [];
    const allNodes: { pos: THREE.Vector3; layer: number; scale: number }[] = [];

    layerSizes.forEach((count, lIdx) => {
      const col: THREE.Vector3[] = [];
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + lIdx * 0.45;
        const radius = lIdx === 2 ? 2.35 : lIdx === 1 || lIdx === 3 ? 1.95 : 1.35;
        const y = Math.cos(angle) * radius + (rand() - 0.5) * 0.45;
        const z = Math.sin(angle) * radius * 0.85 + (rand() - 0.5) * 0.5;
        const x = layerX[lIdx] + (rand() - 0.5) * 0.35;
        const vec = new THREE.Vector3(x, y, z);
        col.push(vec);
        allNodes.push({
          pos: vec,
          layer: lIdx,
          scale: lIdx === 2 ? 0.115 : 0.088,
        });
      }
      layerNodes.push(col);
    });

    const edgeList: EdgeDef[] = [];
    const positions: number[] = [];
    const palette = ["#8b5cf6", "#3b82f6", "#06b6d4"];

    for (let l = 0; l < layerNodes.length - 1; l++) {
      for (const a of layerNodes[l]) {
        for (const b of layerNodes[l + 1]) {
          if (rand() < 0.36) {
            positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
            edgeList.push({
              from: a,
              to: b,
              speed: 0.28 + rand() * 0.45,
              phase: rand(),
              color: palette[(l + Math.floor(rand() * palette.length)) % palette.length],
            });
          }
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

    return { nodes: allNodes, edges: edgeList, lineGeometry: geo };
  }, []);

  const starPositions = useMemo(() => {
    let seed = 9182;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const count = 240;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (rand() - 0.5) * 18;
      arr[i * 3 + 1] = (rand() - 0.5) * 11;
      arr[i * 3 + 2] = (rand() - 0.5) * 10 - 2;
    }
    return arr;
  }, []);

  const starGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
    return geo;
  }, [starPositions]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y =
        Math.sin(t * 0.18) * 0.25 + state.pointer.x * 0.28;
      groupRef.current.rotation.x =
        Math.cos(t * 0.14) * 0.1 + state.pointer.y * 0.16;
    }

    if (pulseMeshRef.current) {
      const pulseCount = Math.min(edges.length, 64);
      for (let i = 0; i < pulseCount; i++) {
        const edge = edges[i];
        const progress = (t * edge.speed + edge.phase) % 1;
        dummy.position.lerpVectors(edge.from, edge.to, progress);
        const s = 0.045 + Math.sin(progress * Math.PI) * 0.045;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        pulseMeshRef.current.setMatrixAt(i, dummy.matrix);
      }
      pulseMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const pulseCount = Math.min(edges.length, 64);

  return (
    <>
      <ambientLight intensity={0.6} />
      <pointLight position={[5, 4, 6]} intensity={2.2} color="#8b5cf6" />
      <pointLight position={[-6, -3, 5]} intensity={1.8} color="#06b6d4" />

      <points geometry={starGeometry}>
        <pointsMaterial
          size={0.04}
          color="#6366f1"
          transparent
          opacity={0.45}
          sizeAttenuation
        />
      </points>

      <group ref={groupRef}>
        {/* Synaptic connections */}
        <lineSegments geometry={lineGeometry}>
          <lineBasicMaterial color="#6366f1" transparent opacity={0.22} />
        </lineSegments>

        {/* Neural Layer Nodes */}
        {nodes.map((node, idx) => {
          const color =
            node.layer === 0 || node.layer === 4
              ? "#06b6d4"
              : node.layer === 2
              ? "#a855f7"
              : "#3b82f6";
          return (
            <mesh key={idx} position={node.pos}>
              <sphereGeometry args={[node.scale, 16, 16]} />
              <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={1.35}
                roughness={0.2}
                metalness={0.5}
              />
            </mesh>
          );
        })}

        {/* Animated Signal Impulses */}
        <instancedMesh ref={pulseMeshRef} args={[undefined, undefined, pulseCount]}>
          <sphereGeometry args={[1, 10, 10]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.9} />
        </instancedMesh>
      </group>
    </>
  );
}

export function NeuralNetworkCanvas() {
  const [webglReady, setWebglReady] = useState(true);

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
  }, []);

  if (!webglReady) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.22),transparent_65%)]"
      />
    );
  }

  return (
    <div aria-hidden="true" className="absolute inset-0">
      <Canvas
        camera={{ position: [0, 0, 7.6], fov: 46 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0);
        }}
      >
        <NeuralGraphScene />
      </Canvas>
    </div>
  );
}
