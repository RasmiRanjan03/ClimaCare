import { useEffect, useRef } from "react";
import * as THREE from "three";

export default function FloatingCrystals() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;

    // 1️⃣ Setup Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 100);
    camera.position.z = 6;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: "high-performance"
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // 2️⃣ Lights
    const ambientLight = new THREE.AmbientLight(0x404040, 1.5);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0x22c55e, 2); // Emerald light
    dirLight1.position.set(5, 5, 5);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0xa855f7, 1.5); // Violet light
    dirLight2.position.set(-5, -3, 3);
    scene.add(dirLight2);

    // 3️⃣ Geometries & Materials for Crystals
    const crystalGeom = new THREE.OctahedronGeometry(0.35, 0);
    
    const greenMat = new THREE.MeshStandardMaterial({
      color: 0x16a34a,
      emissive: 0x22c55e,
      emissiveIntensity: 0.3,
      roughness: 0.2,
      metalness: 0.8,
      flatShading: true
    });

    const violetMat = new THREE.MeshStandardMaterial({
      color: 0x7c3aed,
      emissive: 0xa855f7,
      emissiveIntensity: 0.3,
      roughness: 0.2,
      metalness: 0.8,
      flatShading: true
    });

    // Create 3 meshes
    const meshes: { mesh: THREE.Mesh; startY: number; floatSpeed: number; rotSpeed: number }[] = [];

    const positions: [number, number, number][] = [
      [-2, 1, 0],
      [2, -1, -0.5],
      [1.5, 1.5, 0.2]
    ];

    const mats = [greenMat, greenMat, violetMat];

    positions.forEach((pos, idx) => {
      const mesh = new THREE.Mesh(crystalGeom, mats[idx]);
      mesh.position.set(...pos);
      scene.add(mesh);
      meshes.push({
        mesh,
        startY: pos[1],
        floatSpeed: 0.8 + idx * 0.2,
        rotSpeed: 0.4 + idx * 0.1
      });
    });

    // 4️⃣ Animation Loop
    let animationId: number;
    const clock = new THREE.Clock();

    const animate = () => {
      const elapsedTime = clock.getElapsedTime();

      meshes.forEach(({ mesh, startY, floatSpeed, rotSpeed }) => {
        // Soft float
        mesh.position.y = startY + Math.sin(elapsedTime * floatSpeed) * 0.25;
        // Rotation
        mesh.rotation.y = elapsedTime * 0.5 * rotSpeed;
        mesh.rotation.x = elapsedTime * 0.2 * rotSpeed;
      });

      renderer.render(scene, camera);
      animationId = requestAnimationFrame(animate);
    };

    animate();

    // 5️⃣ Resize Handler
    const handleResize = () => {
      if (!containerRef.current) return;
      width = containerRef.current.clientWidth || window.innerWidth;
      height = containerRef.current.clientHeight || window.innerHeight;

      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);

    // 6️⃣ Dispose on unmount
    return () => {
      cancelAnimationFrame(animationId);
      resizeObserver.disconnect();

      // Dispose assets
      crystalGeom.dispose();
      greenMat.dispose();
      violetMat.dispose();
      renderer.dispose();

      meshes.forEach(({ mesh }) => {
        scene.remove(mesh);
      });
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 pointer-events-none w-full h-full z-[5]"
      aria-hidden
    >
      <canvas ref={canvasRef} className="w-full h-full" />
    </div>
  );
}
