"use client";

import { useEffect, useRef, useState } from "react";

/** Holographic platform topology with animated globe */
export default function HomePlatformOrb() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMounted, setIsMounted] = useState(false);
  const animationFrameRef = useRef<number>();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const nodes = [
    { label: "Agents", angle: 0, color: "#60a5fa" },
    { label: "Knowledge", angle: 51, color: "#818cf8" },
    { label: "CRM", angle: 103, color: "#a78bfa" },
    { label: "Support", angle: 154, color: "#22d3ee" },
    { label: "HR", angle: 206, color: "#c084fc" },
    { label: "Voice", angle: 257, color: "#38bdf8" },
    { label: "Analytics", angle: 309, color: "#34d399" },
  ];

  // Draw continents (simplified for performance)
  const continents = [
    // North America
    { lat: 40, lon: -100, size: 0.15 },
    { lat: 50, lon: -80, size: 0.1 },
    // South America
    { lat: -20, lon: -50, size: 0.12 },
    // Europe
    { lat: 50, lon: 10, size: 0.1 },
    // Africa
    { lat: 0, lon: 20, size: 0.15 },
    // Asia
    { lat: 30, lon: 80, size: 0.18 },
    { lat: 20, lon: 120, size: 0.12 },
    // Australia
    { lat: -25, lon: 135, size: 0.1 },
  ];

  // Initialize the globe
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size
    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    let rotation = { x: 0.2, y: 0 };

    // Draw globe function
    const drawGlobe = () => {
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const radius = Math.min(canvas.width, canvas.height) * 0.2;

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw globe sphere (transparent)
      const sphereGradient = ctx.createRadialGradient(
        centerX - radius * 0.3,
        centerY - radius * 0.3,
        0,
        centerX,
        centerY,
        radius
      );
      sphereGradient.addColorStop(0, "rgba(255, 255, 255, 0.15)");
      sphereGradient.addColorStop(0.4, "rgba(96, 165, 250, 0.1)");
      sphereGradient.addColorStop(0.8, "rgba(30, 58, 138, 0.2)");
      sphereGradient.addColorStop(1, "rgba(0, 0, 0, 0.3)");
      ctx.fillStyle = sphereGradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();

      // Draw globe border
      ctx.strokeStyle = "rgba(148, 163, 184, 0.3)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Draw latitudes
      for (let i = -80; i <= 80; i += 20) {
        drawLatitude(ctx, centerX, centerY, radius, i, rotation.x, rotation.y);
      }

      // Draw longitudes
      for (let i = 0; i < 360; i += 30) {
        drawLongitude(ctx, centerX, centerY, radius, i, rotation.x, rotation.y);
      }

      // Draw continents
      continents.forEach((cont) => {
        drawContinent(
          ctx,
          centerX,
          centerY,
          radius,
          cont.lat,
          cont.lon,
          cont.size,
          rotation.x,
          rotation.y
        );
      });

      // Update rotation
      rotation.y += 0.005;

      animationFrameRef.current = requestAnimationFrame(drawGlobe);
    };

    // Draw latitude lines
    const drawLatitude = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number,
      lat: number,
      rotX: number,
      rotY: number
    ) => {
      const points: { x: number; y: number; visible: boolean }[] = [];
      for (let lon = -180; lon <= 180; lon += 5) {
        const { x, y, z } = projectPoint(lat, lon, r, rotX, rotY);
        const visible = z > 0;
        points.push({ x: cx + x, y: cy - y, visible });
      }

      ctx.strokeStyle = "rgba(96, 165, 250, 0.2)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      let first = true;
      for (let i = 0; i < points.length; i++) {
        if (points[i].visible) {
          if (first) {
            ctx.moveTo(points[i].x, points[i].y);
            first = false;
          } else {
            ctx.lineTo(points[i].x, points[i].y);
          }
        } else {
          first = true;
        }
      }
      ctx.stroke();
    };

    // Draw longitude lines
    const drawLongitude = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number,
      lon: number,
      rotX: number,
      rotY: number
    ) => {
      const points: { x: number; y: number; visible: boolean }[] = [];
      for (let lat = -90; lat <= 90; lat += 5) {
        const { x, y, z } = projectPoint(lat, lon, r, rotX, rotY);
        const visible = z > 0;
        points.push({ x: cx + x, y: cy - y, visible });
      }

      ctx.strokeStyle = "rgba(167, 139, 250, 0.2)";
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      let first = true;
      for (let i = 0; i < points.length; i++) {
        if (points[i].visible) {
          if (first) {
            ctx.moveTo(points[i].x, points[i].y);
            first = false;
          } else {
            ctx.lineTo(points[i].x, points[i].y);
          }
        } else {
          first = true;
        }
      }
      ctx.stroke();
    };

    // Draw continents
    const drawContinent = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number,
      lat: number,
      lon: number,
      size: number,
      rotX: number,
      rotY: number
    ) => {
      const { x, y, z } = projectPoint(lat, lon, r, rotX, rotY);
      if (z < 0) return;

      const scale = (z + r) / (2 * r);
      const radius = r * size * scale;

      const gradient = ctx.createRadialGradient(
        cx + x,
        cy - y,
        0,
        cx + x,
        cy - y,
        radius
      );
      gradient.addColorStop(0, "rgba(34, 197, 94, 0.3)");
      gradient.addColorStop(0.5, "rgba(34, 197, 94, 0.15)");
      gradient.addColorStop(1, "transparent");

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx + x, cy - y, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    // Project 3D point to 2D canvas
    const projectPoint = (
      lat: number,
      lon: number,
      radius: number,
      rotX: number,
      rotY: number
    ) => {
      // Convert to radians
      const latRad = (lat * Math.PI) / 180;
      const lonRad = (lon * Math.PI) / 180;

      // Spherical to cartesian
      let x = radius * Math.cos(latRad) * Math.sin(lonRad);
      let y = radius * Math.sin(latRad);
      let z = radius * Math.cos(latRad) * Math.cos(lonRad);

      // Rotate around Y-axis
      let tempX = x * Math.cos(rotY) - z * Math.sin(rotY);
      let tempZ = x * Math.sin(rotY) + z * Math.cos(rotY);
      x = tempX;
      z = tempZ;

      // Rotate around X-axis
      let tempY = y * Math.cos(rotX) - z * Math.sin(rotX);
      tempZ = y * Math.sin(rotX) + z * Math.cos(rotX);
      y = tempY;
      z = tempZ;

      return { x, y, z };
    };

    // Start animation
    drawGlobe();

    // Cleanup
    return () => {
      window.removeEventListener("resize", resizeCanvas);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="home-platform-orb relative w-full max-w-[420px] mx-auto aspect-square"
    >
      <div className="absolute inset-[5%] rounded-full border border-white/[0.06] home-orb-spin-slow" />
      <div className="absolute inset-[12%] rounded-full border border-dashed border-white/[0.05] home-orb-spin-reverse" />
      <div className="absolute inset-[20%] rounded-full home-orb-ring-glow" />

      <svg className="absolute inset-[8%] w-[84%] h-[84%] home-orb-spin-slow opacity-20" viewBox="0 0 100 100">
        {nodes.map((node, i) => {
          const next = nodes[(i + 1) % nodes.length];
          const rad1 = ((node.angle - 90) * Math.PI) / 180;
          const rad2 = ((next.angle - 90) * Math.PI) / 180;
          const r = 42;
          const x1 = 50 + r * Math.cos(rad1);
          const y1 = 50 + r * Math.sin(rad1);
          const x2 = 50 + r * Math.cos(rad2);
          const y2 = 50 + r * Math.sin(rad2);
          return (
            <line
              key={`line-${node.label}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="url(#orbLineGrad)"
              strokeWidth="0.3"
            />
          );
        })}
        <defs>
          <linearGradient id="orbLineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.2" />
          </linearGradient>
        </defs>
      </svg>

      {/* Animated Globe */}
      <div className="absolute inset-[32%] flex items-center justify-center">
        <canvas ref={canvasRef} className="w-full h-full" />
      </div>

      <div className="absolute inset-[32%] rounded-full home-orb-core home-orb-pulse flex items-center justify-center pointer-events-none">
        <div className="text-center">
          <span className="block text-[9px] uppercase tracking-[0.35em] text-white/40 font-mono">Core</span>
          <span className="block text-xl font-bold text-white mt-1 tracking-tight">HUEMN</span>
        </div>
      </div>

      {isMounted && nodes.map((node) => {
        const rad = (node.angle * Math.PI) / 180;
        const radius = 42;
        const x = 50 + radius * Math.cos(rad - Math.PI / 2);
        const y = 50 + radius * Math.sin(rad - Math.PI / 2);
        return (
          <div
            key={node.label}
            className="absolute home-orb-node pointer-events-none"
            style={{ left: `${x}%`, top: `${y}%`, transform: "translate(-50%, -50%)" }}
          >
            <div
              className="w-2.5 h-2.5 rounded-full mx-auto mb-1.5"
              style={{
                backgroundColor: node.color,
                boxShadow: `0 0 14px ${node.color}, 0 0 28px ${node.color}40`,
              }}
            />
            <span className="text-[8px] uppercase tracking-[0.15em] text-white/45 whitespace-nowrap block text-center font-mono">
              {node.label}
            </span>
          </div>
        );
      })}

      <div className="absolute inset-[5%] rounded-full overflow-hidden pointer-events-none opacity-40">
        <div className="home-orb-scan absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-cyan-400/80 to-transparent" />
      </div>
    </div>
  );
}
