"use client";

import { useEffect, useRef, useState } from "react";

/** Enhanced interactive transparent Earth globe */
export default function HomePlatformOrb() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const rotationRef = useRef({ x: 0.2, y: 0 });
  const dragStartRef = useRef({ x: 0, y: 0 });
  const autoRotateRef = useRef(true);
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

    // Draw globe function
    const drawGlobe = () => {
      const centerX = canvas.width / 2;
      const centerY = canvas.height / 2;
      const radius = Math.min(canvas.width, canvas.height) * 0.4;

      // Clear canvas
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw outer glow
      const glowGradient = ctx.createRadialGradient(
        centerX,
        centerY,
        radius * 0.7,
        centerX,
        centerY,
        radius * 1.3
      );
      glowGradient.addColorStop(0, "rgba(96, 165, 250, 0.1)");
      glowGradient.addColorStop(0.5, "rgba(167, 139, 250, 0.05)");
      glowGradient.addColorStop(1, "transparent");
      ctx.fillStyle = glowGradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 1.3, 0, Math.PI * 2);
      ctx.fill();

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
        drawLatitude(ctx, centerX, centerY, radius, i, rotationRef.current.x, rotationRef.current.y);
      }

      // Draw longitudes
      for (let i = 0; i < 360; i += 30) {
        drawLongitude(ctx, centerX, centerY, radius, i, rotationRef.current.x, rotationRef.current.y);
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
          rotationRef.current.x,
          rotationRef.current.y
        );
      });

      // Draw nodes (platform modules)
      nodes.forEach((node) => {
        const nodeLon = node.angle - 180;
        drawNode(
          ctx,
          centerX,
          centerY,
          radius,
          0,
          nodeLon,
          node.color,
          rotationRef.current.x,
          rotationRef.current.y
        );
      });

      // Draw center core
      drawCore(ctx, centerX, centerY, radius * 0.35);

      // Update rotation
      if (autoRotateRef.current && !isDragging) {
        rotationRef.current.y += 0.005;
      }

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

    // Draw platform nodes
    const drawNode = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number,
      lat: number,
      lon: number,
      color: string,
      rotX: number,
      rotY: number
    ) => {
      const { x, y, z } = projectPoint(lat, lon, r * 1.05, rotX, rotY);
      if (z < 0) return;

      const scale = (z + r) / (2 * r);
      const nodeRadius = 4 * scale;

      // Node glow
      const glowGradient = ctx.createRadialGradient(
        cx + x,
        cy - y,
        0,
        cx + x,
        cy - y,
        nodeRadius * 4
      );
      glowGradient.addColorStop(0, color);
      glowGradient.addColorStop(0.3, color + "80");
      glowGradient.addColorStop(1, "transparent");
      
      ctx.fillStyle = glowGradient;
      ctx.beginPath();
      ctx.arc(cx + x, cy - y, nodeRadius * 4, 0, Math.PI * 2);
      ctx.fill();

      // Node
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx + x, cy - y, nodeRadius, 0, Math.PI * 2);
      ctx.fill();
    };

    // Draw core
    const drawCore = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number
    ) => {
      const coreGradient = ctx.createRadialGradient(
        cx - r * 0.2,
        cy - r * 0.2,
        0,
        cx,
        cy,
        r
      );
      coreGradient.addColorStop(0, "rgba(255, 255, 255, 0.3)");
      coreGradient.addColorStop(0.3, "rgba(96, 165, 250, 0.2)");
      coreGradient.addColorStop(0.7, "rgba(59, 130, 246, 0.15)");
      coreGradient.addColorStop(1, "rgba(30, 64, 175, 0.1)");

      ctx.fillStyle = coreGradient;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Core border
      ctx.strokeStyle = "rgba(96, 165, 250, 0.4)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      // Core text
      ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
      ctx.font = "bold 24px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("HUEMN", cx, cy);
      
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      ctx.font = "10px system-ui, sans-serif";
      ctx.fillText("CORE", cx, cy - 30);

      // Pulsing dots
      const time = Date.now() / 1000;
      for (let i = 0; i < 3; i++) {
        const pulse = Math.sin(time * 2 + i * 0.5) * 0.5 + 0.5;
        ctx.fillStyle = `rgba(${i === 0 ? 96 : i === 1 ? 129 : 167}, ${i === 0 ? 165 : i === 1 ? 140 : 139}, ${i === 0 ? 250 : 248}, ${0.5 + pulse * 0.5})`;
        ctx.beginPath();
        ctx.arc(cx - 8 + i * 8, cy + 20, 2, 0, Math.PI * 2);
        ctx.fill();
      }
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

    // Mouse handlers
    const handleMouseDown = (e: MouseEvent) => {
      setIsDragging(true);
      autoRotateRef.current = false;
      dragStartRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;

      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;

      rotationRef.current.y += dx * 0.005;
      rotationRef.current.x += dy * 0.005;
      rotationRef.current.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, rotationRef.current.x));

      dragStartRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      // Resume auto-rotation after a delay
      setTimeout(() => {
        autoRotateRef.current = true;
      }, 2000);
    };

    const handleMouseLeave = () => {
      setIsDragging(false);
      setTimeout(() => {
        autoRotateRef.current = true;
      }, 2000);
    };

    // Add event listeners
    container.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    container.addEventListener("mouseleave", handleMouseLeave);

    // Start animation
    drawGlobe();

    // Cleanup
    return () => {
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [nodes]);

  return (
    <div
      ref={containerRef}
      className="home-platform-orb relative w-full max-w-[420px] mx-auto aspect-square cursor-grab active:cursor-grabbing"
    >
      <canvas ref={canvasRef} className="w-full h-full" />
      
      {/* Labels (nodes) */}
      {isMounted && nodes.map((node, index) => {
        const angle = (node.angle * Math.PI) / 180;
        const radius = 48;
        const x = 50 + radius * Math.cos(angle - Math.PI / 2);
        const y = 50 + radius * Math.sin(angle - Math.PI / 2);
        
        return (
          <div
            key={node.label}
            className="absolute pointer-events-none"
            style={{
              left: `${x}%`,
              top: `${y}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <span className="text-[8px] uppercase tracking-[0.15em] text-white/45 whitespace-nowrap block text-center font-mono">
              {node.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
