import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { useMotionSafe } from '../motion';

/**
 * Custom Procedural 3D Solar Wobbler (Monkey & Sunny Bear Editions)
 * Modeled directly from VYBE authentic product photos using raw Three.js
 * with live photovoltaic light-intensity response and 360° OrbitControls.
 */
export default function SolarWobbler3D({
  edition = 'monkey',
  lightIntensity = 75,
  fallbackImage,
  fallbackAlt = 'Solar Wobbler 3D preview',
}) {
  const mountRef = useRef(null);
  const stateRef = useRef({ lightIntensity, reduced: false });
  const [webglFailed, setWebglFailed] = useState(false);
  const { reduced } = useMotionSafe();

  stateRef.current = { lightIntensity, reduced };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || 380;
    const height = container.clientHeight || 440;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0.35, 1.45, 4.35);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 0.85, 0);
    controls.minPolarAngle = Math.PI * 0.28;
    controls.maxPolarAngle = Math.PI * 0.56;

    // Warm window sunlight rig
    const ambient = new THREE.AmbientLight(0xfff5e4, 0.9);
    scene.add(ambient);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    sunLight.position.set(2.5, 4.2, 3.2);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(512, 512);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xffdfb0, 1.1);
    rimLight.position.set(-2.5, 2.2, -2.5);
    scene.add(rimLight);

    // Subtle matte gallery plinth under wobbler
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.12, 0.08, 48),
      new THREE.MeshStandardMaterial({ color: 0xe6e4de, roughness: 0.75, metalness: 0.04 })
    );
    plinth.position.y = -0.04;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const root = new THREE.Group();
    scene.add(root);

    // Shared Solar Base builder
    const buildSolarBase = (baseColorHex, roughness = 0.25) => {
      const baseGroup = new THREE.Group();
      const baseMat = new THREE.MeshPhysicalMaterial({
        color: baseColorHex,
        roughness,
        metalness: 0.05,
        clearcoat: roughness < 0.4 ? 0.85 : 0.15,
        clearcoatRoughness: 0.18,
      });

      // Domed trapezoid profile via tapered cylinder + top cap
      const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 0.42, 48), baseMat);
      dome.position.y = 0.21;
      dome.castShadow = true;
      dome.receiveShadow = true;
      baseGroup.add(dome);

      const topBevel = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.35),
        baseMat
      );
      topBevel.scale.set(1, 0.32, 1);
      topBevel.position.y = 0.38;
      baseGroup.add(topBevel);

      // Recessed dark photovoltaic solar cell strip on front slope
      const bezel = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.22, 0.05),
        new THREE.MeshStandardMaterial({ color: 0x1e1e22, roughness: 0.4 })
      );
      bezel.position.set(0, 0.28, 0.57);
      bezel.rotation.x = -0.34;
      baseGroup.add(bezel);

      const cell = new THREE.Mesh(
        new THREE.BoxGeometry(0.50, 0.17, 0.02),
        new THREE.MeshPhysicalMaterial({
          color: 0x162230,
          roughness: 0.12,
          metalness: 0.6,
          clearcoat: 1,
        })
      );
      cell.position.set(0, 0.285, 0.59);
      cell.rotation.x = -0.34;
      baseGroup.add(cell);

      // Silver PV grid hairlines
      const lineMat = new THREE.MeshBasicMaterial({ color: 0x8ea4bc });
      for (let i = -2; i <= 2; i++) {
        const line = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.16, 0.024), lineMat);
        line.position.set(i * 0.095, 0.285, 0.592);
        line.rotation.x = -0.34;
        baseGroup.add(line);
      }

      return baseGroup;
    };

    const bodyPivot = new THREE.Group();
    bodyPivot.position.set(0, 0.5, 0);
    const headPivot = new THREE.Group();

    if (edition === 'monkey') {
      // ── MONKEY EDITION (Yellow solar base + glossy brown monkey holding tiny banana) ──
      root.add(buildSolarBase(0xf6b400, 0.2));

      const brownMat = new THREE.MeshPhysicalMaterial({
        color: 0x8a4726,
        roughness: 0.22,
        clearcoat: 0.9,
        clearcoatRoughness: 0.15,
      });
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xebd1b5, roughness: 0.35 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x151211, roughness: 0.15 });
      const bananaMat = new THREE.MeshStandardMaterial({ color: 0xfad02c, roughness: 0.3 });

      // Two flat brown feet resting on base
      [-0.17, 0.17].forEach((x) => {
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 16), brownMat);
        foot.scale.set(1.05, 0.42, 1.35);
        foot.position.set(x, 0.52, 0.08);
        foot.castShadow = true;
        root.add(foot);
      });

      // Pivot spring stem
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.16, 12),
        new THREE.MeshStandardMaterial({ color: 0x444448, metalness: 0.8, roughness: 0.3 })
      );
      stem.position.y = 0.52;
      root.add(stem);

      root.add(bodyPivot);

      // Torso
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 24), brownMat);
      torso.scale.set(0.92, 1.18, 0.86);
      torso.position.y = 0.34;
      torso.castShadow = true;
      bodyPivot.add(torso);

      // Cream oval belly
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 28, 20), creamMat);
      belly.scale.set(0.85, 1.1, 0.35);
      belly.position.set(0, 0.32, 0.21);
      bodyPivot.add(belly);

      // Left waving arm (peace/V gesture silhouette)
      const armL = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.24, 8, 14), brownMat);
      armL.position.set(-0.34, 0.44, 0.04);
      armL.rotation.z = 0.85;
      bodyPivot.add(armL);

      const handL = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 14), brownMat);
      handL.position.set(-0.47, 0.55, 0.08);
      bodyPivot.add(handL);

      // Right arm raised holding tiny yellow banana
      const armR = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.24, 8, 14), brownMat);
      armR.position.set(0.34, 0.44, 0.04);
      armR.rotation.z = -0.85;
      bodyPivot.add(armR);

      const handR = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 14), brownMat);
      handR.position.set(0.47, 0.55, 0.08);
      bodyPivot.add(handR);

      const banana = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 10, 18, Math.PI * 0.9), bananaMat);
      banana.position.set(0.49, 0.64, 0.1);
      banana.rotation.z = 2.4;
      bodyPivot.add(banana);

      // Articulated Head Pivot
      headPivot.position.set(0, 0.72, 0);
      bodyPivot.add(headPivot);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.35, 36, 28), brownMat);
      head.scale.set(1.06, 0.98, 0.95);
      head.position.y = 0.24;
      head.castShadow = true;
      headPivot.add(head);

      // Large Monkey Side Ears
      [-0.38, 0.38].forEach((x) => {
        const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.145, 22, 18), brownMat);
        earOuter.scale.set(0.95, 1.0, 0.45);
        earOuter.position.set(x, 0.25, -0.02);
        headPivot.add(earOuter);

        const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.095, 18, 14), creamMat);
        earInner.scale.set(0.95, 1.0, 0.35);
        earInner.position.set(x * 0.99, 0.25, 0.02);
        headPivot.add(earInner);
      });

      // Cream heart-shaped face mask (upper eye lobes + lower muzzle)
      [-0.105, 0.105].forEach((x) => {
        const browLobe = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 18), creamMat);
        browLobe.scale.set(0.95, 1.05, 0.4);
        browLobe.position.set(x, 0.29, 0.25);
        headPivot.add(browLobe);
      });

      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 18), creamMat);
      muzzle.scale.set(1.15, 0.78, 0.48);
      muzzle.position.set(0, 0.14, 0.27);
      headPivot.add(muzzle);

      // Eyes + Nose + Smile
      [-0.1, 0.1].forEach((x) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 16, 12), darkMat);
        eye.position.set(x, 0.28, 0.33);
        headPivot.add(eye);
      });

      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), darkMat);
      nose.scale.set(1.25, 0.75, 0.65);
      nose.position.set(0, 0.2, 0.36);
      headPivot.add(nose);

      const smile = new THREE.Mesh(
        new THREE.TorusGeometry(0.08, 0.012, 8, 20, Math.PI * 0.75),
        darkMat
      );
      smile.position.set(0, 0.15, 0.35);
      smile.rotation.z = Math.PI * 1.12;
      headPivot.add(smile);
    } else {
      // ── SUNNY BEAR EDITION (Cocoa base + honey amber bear + coral-red round glasses) ──
      root.add(buildSolarBase(0x7a594b, 0.55));

      const amberMat = new THREE.MeshPhysicalMaterial({
        color: 0xffa01a,
        roughness: 0.18,
        clearcoat: 0.85,
        clearcoatRoughness: 0.14,
      });
      const bellyMat = new THREE.MeshStandardMaterial({ color: 0xdf7b0c, roughness: 0.32 });
      const coralMat = new THREE.MeshStandardMaterial({ color: 0xe44f38, roughness: 0.28 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.2 });

      // Bear feet
      [-0.16, 0.16].forEach((x) => {
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.125, 20, 16), amberMat);
        foot.scale.set(1.05, 0.45, 1.3);
        foot.position.set(x, 0.52, 0.08);
        foot.castShadow = true;
        root.add(foot);
      });

      root.add(bodyPivot);

      // Bear Torso + golden oval belly patch
      const torso = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 24), amberMat);
      torso.scale.set(0.95, 1.12, 0.85);
      torso.position.y = 0.33;
      torso.castShadow = true;
      bodyPivot.add(torso);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.21, 28, 20), bellyMat);
      belly.scale.set(0.9, 1.05, 0.35);
      belly.position.set(0, 0.31, 0.21);
      bodyPivot.add(belly);

      // Outstretched stubby bear arms
      [-1, 1].forEach((dir) => {
        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.22, 10, 16), amberMat);
        arm.position.set(dir * 0.36, 0.42, 0.03);
        arm.rotation.z = dir * 1.1;
        arm.castShadow = true;
        bodyPivot.add(arm);
      });

      // Head Pivot
      headPivot.position.set(0, 0.71, 0);
      bodyPivot.add(headPivot);

      const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 36, 28), amberMat);
      head.scale.set(1.12, 0.94, 0.92);
      head.position.y = 0.24;
      head.castShadow = true;
      headPivot.add(head);

      // Top Bear Ears + Coral Inner Ears
      [-0.29, 0.29].forEach((x) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.135, 22, 18), amberMat);
        ear.scale.set(1.0, 0.95, 0.55);
        ear.position.set(x, 0.54, -0.02);
        headPivot.add(ear);

        const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 14), coralMat);
        earInner.scale.set(1.0, 0.95, 0.4);
        earInner.position.set(x, 0.54, 0.03);
        headPivot.add(earInner);
      });

      // Iconic oversized round coral-red eyeglasses
      [-0.165, 0.165].forEach((x) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.017, 14, 32), coralMat);
        rim.position.set(x, 0.24, 0.355);
        headPivot.add(rim);

        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 16, 12), darkMat);
        eye.position.set(x * 0.85, 0.25, 0.345);
        headPivot.add(eye);
      });

      // Eyeglass bridge
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.02, 0.02), coralMat);
      bridge.position.set(0, 0.26, 0.36);
      headPivot.add(bridge);

      // Bear nose + inverted-Y snout
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 16, 12), darkMat);
      nose.scale.set(1.15, 0.8, 0.7);
      nose.position.set(0, 0.17, 0.36);
      headPivot.add(nose);

      [-0.032, 0.032].forEach((x, idx) => {
        const curve = new THREE.Mesh(
          new THREE.TorusGeometry(0.035, 0.01, 8, 16, Math.PI * 0.85),
          darkMat
        );
        curve.position.set(x, 0.125, 0.355);
        curve.rotation.z = idx === 0 ? Math.PI * 1.15 : Math.PI * 1.0;
        headPivot.add(curve);
      });
    }

    let rafId = null;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const { lightIntensity: lux, reduced: isRed } = stateRef.current;

      // Modulate real 3D sunlight & ambient illumination
      const luxNorm = Math.max(0.2, Math.min(1, lux / 100));
      sunLight.intensity = 1.0 + luxNorm * 2.2;
      ambient.intensity = 0.55 + luxNorm * 0.55;

      if (!isRed) {
        const speed = 1.4 + luxNorm * 3.0;
        const amp = 0.05 + luxNorm * 0.07;
        bodyPivot.rotation.z = Math.sin(t * speed) * amp;
        headPivot.rotation.z = Math.sin(t * speed - 0.6) * (amp * 1.35);
        headPivot.rotation.x = Math.cos(t * speed * 0.5) * 0.03;
      } else {
        bodyPivot.rotation.z = 0;
        headPivot.rotation.z = 0;
        headPivot.rotation.x = 0;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 380;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      renderer.dispose();
    };
  }, [edition]);

  if (webglFailed && fallbackImage) {
    return (
      <img
        src={fallbackImage}
        alt={fallbackAlt}
        className="absolute inset-0 w-full h-full object-cover"
      />
    );
  }

  return (
    <div className="relative w-full h-full">
      <div
        ref={mountRef}
        aria-label={`Interactive 3D ${edition === 'monkey' ? 'Monkey' : 'Sunny Bear'} Solar Wobbler`}
        className="w-full h-full cursor-grab active:cursor-grabbing"
      />
      <span className="pointer-events-none absolute top-2.5 left-2.5 bg-canvas/90 border border-subtle px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-ink-muted">
        DRAG 360° · LIVE 3D
      </span>
    </div>
  );
}
