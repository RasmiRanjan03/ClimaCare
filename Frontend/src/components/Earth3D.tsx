import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function Earth3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let width = container.clientWidth || 300;
    let height = container.clientHeight || 300;

    // 1️⃣ Initialize Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.z = 4.5;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false, // Turn off antialiasing for maximum speed and lower GPU usage
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // 2️⃣ Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.2);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x22c55e, 2.5); // Primary emerald glow
    dirLight.position.set(5, 3, 5);
    scene.add(dirLight);

    const backLight = new THREE.DirectionalLight(0xa855f7, 1.5); // Secondary violet glow
    backLight.position.set(-5, -3, -5);
    scene.add(backLight);

    // 3️⃣ Core rotating wireframe sphere
    const sphereGeometry = new THREE.SphereGeometry(1.3, 24, 24);
    
    const outerMaterial = new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
      emissive: 0x22c55e,
      emissiveIntensity: 0.2
    });

    const innerSphere = new THREE.Mesh(sphereGeometry, outerMaterial);
    scene.add(innerSphere);

    // Add a slightly smaller grid sphere rotating opposite direction
    const innerGeometry = new THREE.SphereGeometry(1.28, 14, 14);
    const innerMaterial = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
      emissive: 0xa855f7,
      emissiveIntensity: 0.15
    });

    const secondSphere = new THREE.Mesh(innerGeometry, innerMaterial);
    scene.add(secondSphere);

    // 4️⃣ Animation Loop
    let animationId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      const elapsedTime = clock.getElapsedTime();

      innerSphere.rotation.y = elapsedTime * 0.15;
      innerSphere.rotation.x = elapsedTime * 0.05;

      secondSphere.rotation.y = -elapsedTime * 0.1;
      secondSphere.rotation.z = elapsedTime * 0.04;

      renderer.render(scene, camera);
      animationId = requestAnimationFrame(animate);
    };

    animate();

    // 5️⃣ Resize Handler
    const handleResize = () => {
      if (!containerRef.current) return;
      width = containerRef.current.clientWidth || 300;
      height = containerRef.current.clientHeight || 300;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);

    // 6️⃣ Dispose assets on unmount
    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();

      // Clean assets
      sphereGeometry.dispose();
      innerGeometry.dispose();
      outerMaterial.dispose();
      innerMaterial.dispose();
      renderer.dispose();
      
      scene.remove(innerSphere);
      scene.remove(secondSphere);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full flex items-center justify-center min-h-[350px] sm:min-h-[450px]"
    >
      {/* Outer Pulse Rings in CSS */}
      <div className="absolute w-[280px] h-[280px] sm:w-[380px] sm:h-[380px] rounded-full border border-primary/10 blur-sm animate-pulse" />
      <div className="absolute w-[320px] h-[320px] sm:w-[440px] sm:h-[440px] rounded-full border border-secondary/5 blur-md animate-pulse" style={{ animationDelay: "2s" }} />

      {/* Rotating Canvas Globe */}
      <canvas ref={canvasRef} className="w-full h-full relative z-10" />
    </div>
  );
}
