import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildPapercraftLumbungDiorama } from './lumbungPapercraftBuilder';

const DEFAULT_YAW = (34 * Math.PI) / 180;
const DEFAULT_PITCH = (16 * Math.PI) / 180;
const CAM_DIST = 6.05;
const CAM_TARGET = new THREE.Vector3(0, 0.03, 0);

const COLOR_LIME = new THREE.Color('#D6EF35');
const COLOR_WARN = new THREE.Color('#D8B66B');
const COLOR_DANGER = new THREE.Color('#C95D4B');
const COLOR_IDLE = new THREE.Color('#929F91');

export default function Lumbung3DModel({
  temp = 27.5,
  humidity = 65.0,
  gas = 180,
  fanOn = false,
  onToggleFan,
  onOpenSensor
}) {
  const containerRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [hoverTarget, setHoverTarget] = useState(null);
  const [webglError, setWebglError] = useState(false);

  // Live reactive props bridge into animation loop (prevents rebuilding WebGL scene on telemetry updates)
  const liveRef = useRef({ temp, humidity, gas, fanOn, onToggleFan, onOpenSensor });
  liveRef.current = { temp, humidity, gas, fanOn, onToggleFan, onOpenSensor };

  const interactRef = useRef({
    targetYaw: DEFAULT_YAW,
    targetPitch: DEFAULT_PITCH,
    currentYaw: DEFAULT_YAW,
    currentPitch: DEFAULT_PITCH,
    hoverYaw: 0,
    hoverPitch: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    downX: 0,
    downY: 0,
    pointerNDC: new THREE.Vector2(99, 99),
    pointerInside: false,
    fanSpeed: 0,
    idleTime: 0
  });

  useEffect(() => {
    const container = containerRef.current;
    const interact = interactRef.current;
    if (!container) return undefined;

    let renderer = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance'
      });
    } catch {
      setWebglError(true);
      return undefined;
    }

    const width = Math.max(220, container.clientWidth || 320);
    const height = Math.max(240, container.clientHeight || 330);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, width / height, 0.5, 25);

    // Soft architectural diorama lighting (large studio fill, no harsh contrast)
    const ambientLight = new THREE.AmbientLight(0xf6f5f1, 0.44);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xfcf9f1, 0xd8d3c5, 1.38);
    scene.add(hemiLight);

    // Soft upper-left-front studio key light casting gentle inter-layer paper shadows
    const keyLight = new THREE.DirectionalLight(0xfff9ef, 1.62);
    keyLight.position.set(-3.1, 4.6, 3.3);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 1.0;
    keyLight.shadow.camera.far = 12.0;
    keyLight.shadow.camera.left = -1.75;
    keyLight.shadow.camera.right = 1.75;
    keyLight.shadow.camera.top = 1.75;
    keyLight.shadow.camera.bottom = -1.75;
    keyLight.shadow.bias = -0.00035;
    keyLight.shadow.normalBias = 0.015;
    keyLight.shadow.radius = 3.2;
    scene.add(keyLight);

    // Soft side fill card bounce (keeps shaded cardstock creamy-sage & breathable)
    const fillLight = new THREE.DirectionalLight(0xeef4ed, 0.62);
    fillLight.position.set(3.5, 1.8, 2.2);
    scene.add(fillLight);

    // Delicate back rim light grazing upper beveled paper contours
    const rimLight = new THREE.DirectionalLight(0xffffff, 0.46);
    rimLight.position.set(0.8, 3.1, -3.7);
    scene.add(rimLight);

    // Build Papercraft 3D Lumbung Diorama
    const diorama = buildPapercraftLumbungDiorama();
    scene.add(diorama.root);
    scene.add(diorama.groundGroup);

    const raycaster = new THREE.Raycaster();
    interactRef.current.raycaster = raycaster;
    interactRef.current.camera = camera;
    interactRef.current.sceneRoot = diorama.root;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(200, Math.floor(entry.contentRect.width));
        const h = Math.max(220, Math.floor(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let rafId = null;
    let lastTs = performance.now();

    const animate = (now) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const st = interactRef.current;
      const live = liveRef.current;

      if (!st.dragging && !prefersReduced) {
        st.idleTime += dt;
      }

      // Gentle editorial diorama motion (subtle orbital sway & slight levitation)
      const idleSway = prefersReduced ? 0 : Math.sin(st.idleTime * 0.48) * 0.048;
      const desiredYaw = st.targetYaw + st.hoverYaw + idleSway;
      const desiredPitch = st.targetPitch + st.hoverPitch;

      const lerpFactor = st.dragging ? 0.38 : 0.11;
      st.currentYaw += (desiredYaw - st.currentYaw) * lerpFactor;
      st.currentPitch += (desiredPitch - st.currentPitch) * lerpFactor;

      const cosP = Math.cos(st.currentPitch);
      camera.position.set(
        CAM_DIST * Math.sin(st.currentYaw) * cosP,
        CAM_TARGET.y + CAM_DIST * Math.sin(st.currentPitch),
        CAM_DIST * Math.cos(st.currentYaw) * cosP
      );
      camera.lookAt(CAM_TARGET);

      if (!prefersReduced) {
        diorama.root.position.y = Math.sin(st.idleTime * 1.15) * 0.016;
      }

      // Live Telemetry Indicator State (matches dashboard evaluation thresholds)
      const isDanger =
        (live.humidity >= 75 && live.temp >= 32) ||
        live.humidity >= 80 ||
        live.temp >= 34 ||
        live.gas >= 700;
      const isWarning =
        !isDanger && (live.humidity >= 70 || live.gas >= 400 || live.temp >= 30.5);

      const targetColor = isDanger ? COLOR_DANGER : isWarning ? COLOR_WARN : COLOR_LIME;
      diorama.sensorLedMat.color.lerp(targetColor, 0.18);
      diorama.sensorLedMat.emissive.lerp(targetColor, 0.18);

      const pulseFreq = isDanger ? 4.4 : isWarning ? 2.8 : 1.7;
      const pulseAmp = isDanger ? 0.42 : isWarning ? 0.30 : 0.18;
      diorama.sensorLedMat.emissiveIntensity =
        0.72 + Math.sin(st.idleTime * pulseFreq) * pulseAmp;

      // Under-deck Ventilation Fan Blade Motion & Status Ring Glow
      const targetFanSpeed = live.fanOn ? 6.5 : 0.0;
      st.fanSpeed += (targetFanSpeed - st.fanSpeed) * 0.09;
      diorama.fanRotor.rotation.y += st.fanSpeed * dt;

      const targetFanColor = live.fanOn ? COLOR_LIME : COLOR_IDLE;
      diorama.fanLedMat.color.lerp(targetFanColor, 0.14);
      diorama.fanLedMat.emissiveIntensity +=
        ((live.fanOn ? 0.82 + Math.sin(st.idleTime * 2.2) * 0.15 : 0.0) -
          diorama.fanLedMat.emissiveIntensity) *
        0.12;

      // Ground airflow ring pulse under ventilated stilts
      if (live.fanOn && !prefersReduced) {
        const wave = (st.idleTime * 0.65) % 1;
        const ringScale = 0.85 + wave * 0.48;
        diorama.airflowMesh.scale.set(ringScale, ringScale, 1);
        diorama.airflowRingMat.opacity = (1 - wave) * 0.35;
      } else {
        diorama.airflowRingMat.opacity += (0 - diorama.airflowRingMat.opacity) * 0.12;
      }

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      diorama.disposeAll();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      interact.raycaster = null;
      interact.camera = null;
      interact.sceneRoot = null;
    };
  }, []);

  const pickInteractiveTarget = (clientX, clientY) => {
    const container = containerRef.current;
    const st = interactRef.current;
    if (!container || !st.raycaster || !st.camera || !st.sceneRoot) return null;

    const rect = container.getBoundingClientRect();
    st.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    st.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    st.raycaster.setFromCamera(st.pointerNDC, st.camera);
    const hits = st.raycaster.intersectObjects(st.sceneRoot.children, true);
    for (const hit of hits) {
      if (hit.object?.userData?.interactiveAction) {
        return hit.object.userData.interactiveAction;
      }
      // Stop on opaque housing in front if first solid isn't interactive
      break;
    }
    return null;
  };

  const handlePointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const st = interactRef.current;
    st.dragging = true;
    st.lastX = e.clientX;
    st.lastY = e.clientY;
    st.downX = e.clientX;
    st.downY = e.clientY;
    setIsDragging(true);
  };

  const handlePointerMove = (e) => {
    const st = interactRef.current;
    st.pointerInside = true;

    if (st.dragging) {
      const dx = e.clientX - st.lastX;
      const dy = e.clientY - st.lastY;
      st.lastX = e.clientX;
      st.lastY = e.clientY;
      // Rotate diorama smoothly horizontally and gently vertically
      st.targetYaw -= dx * 0.011;
      st.targetPitch = Math.max(-0.08, Math.min(0.56, st.targetPitch + dy * 0.008));
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    st.hoverYaw = -nx * 0.16;
    st.hoverPitch = ny * 0.09;

    const action = pickInteractiveTarget(e.clientX, e.clientY);
    if (action !== hoverTarget) setHoverTarget(action);
  };

  const handlePointerUp = (e) => {
    e.currentTarget.releasePointerCapture?.(e.pointerId);
    const st = interactRef.current;
    const movedDist = Math.hypot(e.clientX - st.downX, e.clientY - st.downY);
    st.dragging = false;
    setIsDragging(false);

    // Click triggers sensor/fan interactive component if pointer didn't drag
    if (movedDist < 5) {
      const action = pickInteractiveTarget(e.clientX, e.clientY);
      if (action === 'fan') {
        liveRef.current.onToggleFan?.();
      } else if (action === 'sensor') {
        liveRef.current.onOpenSensor?.();
      }
    }
  };

  const handlePointerLeave = () => {
    const st = interactRef.current;
    st.dragging = false;
    st.pointerInside = false;
    st.hoverYaw = 0;
    st.hoverPitch = 0;
    setIsDragging(false);
    setHoverTarget(null);
  };

  const handleDoubleClick = () => {
    interactRef.current.targetYaw = DEFAULT_YAW;
    interactRef.current.targetPitch = DEFAULT_PITCH;
  };

  const cursorClass = isDragging
    ? 'cursor-grabbing'
    : hoverTarget
    ? 'cursor-pointer'
    : 'cursor-grab';

  const hintText =
    hoverTarget === 'fan'
      ? 'Klik untuk kontrol Kipas Ventilasi'
      : hoverTarget === 'sensor'
      ? 'Klik untuk pengaturan Sensor IoT'
      : '3D Paper Diorama • Geser untuk putar';

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      onDoubleClick={handleDoubleClick}
      role="img"
      aria-label="Model 3D papercraft lumbung padi leuit Nusantara dengan sensor IoT terintegrasi — geser untuk memutar, klik ganda untuk reset"
      title={hintText}
      className={`group relative w-64 h-72 sm:w-80 sm:h-[330px] flex items-center justify-center touch-none select-none ${cursorClass}`}
    >
      {/* Subtle warm editorial backdrop aura behind diorama */}
      <div
        className="pointer-events-none absolute inset-4 rounded-full opacity-55"
        style={{
          background:
            'radial-gradient(circle at 48% 44%, rgba(169, 185, 161, 0.28) 0%, rgba(233, 229, 217, 0.16) 52%, rgba(246, 245, 241, 0) 76%)'
        }}
      />

      {webglError ? (
        <div className="text-xs text-[#7B847E] text-center px-4">
          Renderer 3D membutuhkan dukungan WebGL browser.
        </div>
      ) : (
        <div ref={containerRef} className="relative z-10 w-full h-full" />
      )}

      {/* Subtle hover micro-hint matching clean minimalist composition */}
      <span className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 z-20 text-[9px] font-medium tracking-wide text-[#7B847E]/85 opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
        {hintText}
      </span>
    </div>
  );
}
