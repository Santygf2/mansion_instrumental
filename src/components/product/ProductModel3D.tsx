"use client";

// Visor 3D aislado: carga el GLB con Three.js, ilumina en estudio y permite
// pintar solo las mallas del cuerpo con el color exacto de la variante.
import { ContactShadows, Environment, Lightformer, OrbitControls, useGLTF, useProgress } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { Model3dConfig } from "@/types";

const FIT_SIZE = 2.5;
const CAMERA_FOV = 35;

interface PaintedMaterial {
  material: THREE.MeshStandardMaterial;
  originalMap: THREE.Texture | null;
  preserveTexture: boolean;
  roughness?: number;
  metalness?: number;
}

function matchesAncestor(object: THREE.Object3D, names: Set<string>): boolean {
  let current: THREE.Object3D | null = object;
  while (current) {
    if (names.has(current.name)) return true;
    current = current.parent;
  }
  return false;
}

interface PreparedScene {
  scene: THREE.Group;
  painted: PaintedMaterial[];
  halfHeight: number;
}

/** Clona el modelo, oculta la peana, lo endereza, lo centra y prepara el pintado. */
function usePreparedScene(source: THREE.Group, config: Model3dConfig): PreparedScene {
  return useMemo(() => {
    const scene = source.clone(true);
    const hideNames = new Set(config.hideNodes ?? []);
    const paintNames = new Set(config.paintNodes ?? []);
    const painted: PaintedMaterial[] = [];

    for (const rotation of config.rotation ?? []) {
      scene.quaternion.premultiply(
        new THREE.Quaternion().setFromEuler(
          new THREE.Euler(rotation[0], rotation[1], rotation[2], "XYZ"),
        ),
      );
    }
    scene.updateMatrixWorld(true);

    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      if (hideNames.size > 0 && matchesAncestor(object, hideNames)) {
        object.visible = false;
        return;
      }
      if (paintNames.size > 0 && matchesAncestor(object, paintNames)) {
        const original = Array.isArray(object.material) ? object.material : [object.material];
        const cloned = original.map((material) => {
          const copy = material.clone();
          if (copy instanceof THREE.MeshStandardMaterial) {
            painted.push({
              material: copy,
              originalMap: copy.map,
              preserveTexture: Boolean(config.preserveTexture),
              roughness: config.roughness,
              metalness: config.metalness,
            });
          }
          return copy;
        });
        object.material = Array.isArray(object.material) ? cloned : cloned[0] ?? object.material;
        return;
      }

      // Los acabados se aplican sobre clones: nunca contaminar la caché de useGLTF.
      if (config.roughness !== undefined || config.metalness !== undefined) {
        const original = Array.isArray(object.material) ? object.material : [object.material];
        const cloned = original.map((material) => {
          const copy = material.clone();
          if (copy instanceof THREE.MeshStandardMaterial) {
            if (config.roughness !== undefined) copy.roughness = config.roughness;
            if (config.metalness !== undefined) copy.metalness = config.metalness;
          }
          return copy;
        });
        object.material = Array.isArray(object.material) ? cloned : cloned[0] ?? object.material;
      }
    });

    scene.updateMatrixWorld(true);
    const box = new THREE.Box3();
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || !object.visible) return;
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
      const bounds = object.geometry.boundingBox;
      if (!bounds) return;
      box.union(bounds.clone().applyMatrix4(object.matrixWorld));
    });

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    if (box.isEmpty()) {
      size.setScalar(1);
      center.setScalar(0);
    } else {
      box.getSize(size);
      box.getCenter(center);
    }
    const maxDimension = Math.max(size.x, size.y, size.z) || 1;
    const scale = (FIT_SIZE / maxDimension) * (config.scale ?? 1);

    scene.scale.setScalar(scale);
    scene.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

    return { scene, painted, halfHeight: (size.y * scale) / 2 };
  }, [source, config]);
}

function applyPaintedColor(painted: PaintedMaterial[], colorHex: string | undefined) {
  for (const item of painted) {
    if (colorHex) {
      item.material.color.set(colorHex);
      item.material.map = item.preserveTexture ? item.originalMap : null;
    } else {
      item.material.color.set("#ffffff");
      item.material.map = item.originalMap;
    }
    if (item.roughness !== undefined) item.material.roughness = item.roughness;
    if (item.metalness !== undefined) item.material.metalness = item.metalness;
    // Cambiar el mapa base exige recompilar el shader.
    item.material.needsUpdate = true;
  }
}

function CameraRig({
  distance,
  elevationDeg,
  azimuthDeg,
  resetKey,
  controls,
}: {
  distance: number;
  elevationDeg: number;
  azimuthDeg: number;
  resetKey: number;
  controls: RefObject<OrbitControlsImpl | null>;
}) {
  const camera = useThree((state) => state.camera);

  useEffect(() => {
    const elevation = THREE.MathUtils.degToRad(elevationDeg);
    const azimuth = THREE.MathUtils.degToRad(azimuthDeg);
    camera.position.set(
      Math.sin(azimuth) * Math.cos(elevation) * distance,
      Math.sin(elevation) * distance,
      Math.cos(azimuth) * Math.cos(elevation) * distance,
    );
    const orbit = controls.current;
    if (orbit) {
      orbit.target.set(0, 0, 0);
      orbit.update();
    }
  }, [camera, distance, elevationDeg, azimuthDeg, resetKey, controls]);

  return null;
}

function ModelScene({
  modelUrl,
  colorHex,
  config,
  resetKey,
}: {
  modelUrl: string;
  colorHex?: string;
  config: Model3dConfig;
  resetKey: number;
}) {
  const { scene: source } = useGLTF(modelUrl);
  const prepared = usePreparedScene(source, config);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const size = useThree((state) => state.size);

  useEffect(() => {
    applyPaintedColor(prepared.painted, colorHex);
  }, [prepared.painted, colorHex]);

  const aspect = size.height > 0 ? size.width / size.height : 1;
  const distance =
    (FIT_SIZE / 2 / (Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV) / 2) * Math.min(1, aspect))) *
    1.3 *
    (config.cameraDistanceFactor ?? 1);

  return (
    <>
      <primitive object={prepared.scene} />
      <ContactShadows
        position={[0, -prepared.halfHeight + 0.005, 0]}
        opacity={0.42}
        scale={5.5}
        blur={2.6}
        far={3}
        color="#000000"
      />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.72}
        zoomSpeed={0.8}
        minDistance={distance * 0.55}
        maxDistance={distance * 1.7}
        minPolarAngle={0.12}
        maxPolarAngle={Math.PI / 2}
      />
      <CameraRig
        distance={distance}
        elevationDeg={config.cameraElevationDeg ?? 6}
        azimuthDeg={config.cameraAzimuthDeg ?? 0}
        resetKey={resetKey}
        controls={controlsRef}
      />
    </>
  );
}

function StudioEnvironment() {
  return (
    <>
      <ambientLight intensity={0.32} color="#fff9f0" />
      <hemisphereLight args={["#fff6e8", "#161a22", 0.55]} />
      <directionalLight position={[4, 6, 5]} intensity={2.3} color="#fff8ee" />
      <directionalLight position={[-5, 2, 3]} intensity={0.85} color="#bcd0ff" />
      <directionalLight position={[0, 4, -6]} intensity={1.5} color="#ffd7a1" />
      <Environment resolution={256} frames={1}>
        <group rotation={[0, Math.PI / 3, 0]}>
          <Lightformer
            form="rect"
            intensity={2.6}
            position={[0, 4, 3]}
            rotation={[-Math.PI / 3, 0, 0]}
            scale={[8, 4, 1]}
            color="#fff7e8"
          />
          <Lightformer
            form="rect"
            intensity={1.35}
            position={[-5, 1.5, 1]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[5, 3, 1]}
            color="#9db7ff"
          />
          <Lightformer
            form="rect"
            intensity={2.1}
            position={[4, 1, -3]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[4, 2.5, 1]}
            color="#ffd9a0"
          />
          <Lightformer
            form="circle"
            intensity={1.1}
            position={[0, -3.5, 0]}
            scale={5}
            color="#202634"
          />
        </group>
      </Environment>
    </>
  );
}

interface ModelErrorBoundaryProps {
  children: ReactNode;
  onBackToPhotos?: () => void;
}

class ModelErrorBoundary extends Component<
  ModelErrorBoundaryProps,
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
          <p className="text-sm font-medium text-text">No pudimos cargar la vista 3D</p>
          <p className="max-w-xs text-xs text-text-muted">
            Revisa tu conexión o vuelve a las fotos HD del instrumento.
          </p>
          <button
            type="button"
            onClick={this.props.onBackToPhotos}
            className="min-h-10 cursor-pointer rounded-lg border border-border bg-surface-2 px-4 text-sm font-medium text-text transition-colors duration-fast hover:border-accent/60 hover:text-accent"
          >
            Volver a fotos HD
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export interface ProductModel3DProps {
  modelUrl: string;
  productName: string;
  colorHex?: string;
  config: Model3dConfig;
  resetKey: number;
  onBackToPhotos?: () => void;
  className?: string;
}

export function ProductModel3D({
  modelUrl,
  productName,
  colorHex,
  config,
  resetKey,
  onBackToPhotos,
  className,
}: ProductModel3DProps) {
  const { active, progress } = useProgress();
  const loading = active || progress < 100;

  return (
    <div
      className={[
        "relative h-full w-full overflow-hidden",
        className ??
          "rounded-xl border border-border bg-[radial-gradient(circle_at_50%_38%,#2a3038_0%,#181b20_48%,#0f1115_100%)]",
      ].join(" ")}
      role="img"
      aria-label={`Vista 3D interactiva de ${productName}. Arrastra para girar 360 grados.`}
    >
      <ModelErrorBoundary onBackToPhotos={onBackToPhotos}>
        <Canvas
          dpr={[1, 1.75]}
          camera={{ fov: CAMERA_FOV, position: [0, 0, 5], near: 0.05, far: 100 }}
          gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
          style={{ touchAction: "none" }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.12;
            gl.outputColorSpace = THREE.SRGBColorSpace;
          }}
        >
          <Suspense fallback={null}>
            <StudioEnvironment />
            <ModelScene
              modelUrl={modelUrl}
              colorHex={colorHex}
              config={config}
              resetKey={resetKey}
            />
          </Suspense>
        </Canvas>
      </ModelErrorBoundary>

      {loading ? (
        <div
          className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-bg/55 backdrop-blur-[2px]"
          aria-live="polite"
        >
          <span
            aria-hidden="true"
            className="size-10 animate-spin rounded-full border-2 border-border-strong border-t-accent motion-reduce:animate-none"
          />
          <p className="font-spec text-xs text-text-muted">
            Cargando modelo 3D… {Math.round(progress)}%
          </p>
        </div>
      ) : null}
    </div>
  );
}
