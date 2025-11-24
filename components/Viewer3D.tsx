import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter';
import { AppParams, GalleryItem } from '../types';

interface Viewer3DProps {
  params: AppParams;
  activeImage: GalleryItem | null;
}

interface ThreeShader {
  uniforms: { [uniform: string]: { value: any } };
  vertexShader: string;
  fragmentShader: string;
}

const MATERIAL_PRESETS = {
  standard: { roughness: 0.5, metalness: 0.1, emissive: 0x000000, intensity: 0 },
  metallic: { roughness: 0.2, metalness: 1.0, emissive: 0x000000, intensity: 0 },
  matte: { roughness: 1.0, metalness: 0.0, emissive: 0x000000, intensity: 0 },
  glossy: { roughness: 0.1, metalness: 0.0, emissive: 0x000000, intensity: 0 },
  emissive: { roughness: 0.5, metalness: 0.1, emissive: 0xffffff, intensity: 1.0 },
};

const Viewer3D: React.FC<Viewer3DProps> = ({ params, activeImage }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const reqIdRef = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const shaderRef = useRef<ThreeShader | null>(null);

  // Initialize Scene
  useEffect(() => {
    if (!mountRef.current) return;

    const width = mountRef.current.clientWidth;
    const height = mountRef.current.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.FogExp2(0x0f172a, 0.015);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(0, 0, 18);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ 
      antialias: true, 
      alpha: true, 
      preserveDrawingBuffer: true 
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    mountRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxDistance = 60;
    controlsRef.current = controls;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
    ambientLight.name = 'ambient';
    scene.add(ambientLight);

    const mainLight = new THREE.DirectionalLight(0xffffff, 1.0);
    mainLight.position.set(5, 5, 10);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.width = 2048;
    mainLight.shadow.mapSize.height = 2048;
    mainLight.shadow.bias = -0.001;
    mainLight.name = 'main';
    scene.add(mainLight);

    const backLight = new THREE.DirectionalLight(0x4f46e5, 0.5);
    backLight.position.set(-5, 0, -10);
    scene.add(backLight);

    // Group for imported 3D models
    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    // Initial Mesh for Displacement
    const geometry = new THREE.SphereGeometry(6, 128, 128, 0, Math.PI, 0, Math.PI);
    const material = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      side: THREE.DoubleSide,
      roughness: 0.4,
      metalness: 0.1,
      wireframe: false,
    });

    material.onBeforeCompile = (shader) => {
        shader.uniforms.uBrightness = { value: 0 };
        shader.uniforms.uContrast = { value: 1 };
        shader.uniforms.uSaturation = { value: 1 };

        shader.fragmentShader = `
            uniform float uBrightness;
            uniform float uContrast;
            uniform float uSaturation;
        ` + shader.fragmentShader;

        const colorFragment = '#include <color_fragment>';
        shader.fragmentShader = shader.fragmentShader.replace(
            colorFragment,
            `
            ${colorFragment}
            diffuseColor.rgb += uBrightness;
            diffuseColor.rgb = (diffuseColor.rgb - 0.5) * uContrast + 0.5;
            vec3 gray = vec3(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)));
            diffuseColor.rgb = mix(gray, diffuseColor.rgb, uSaturation);
            `
        );
        
        shaderRef.current = shader as unknown as ThreeShader;
        shader.uniforms.uBrightness.value = 0;
        shader.uniforms.uContrast.value = 1;
        shader.uniforms.uSaturation.value = 1;
    };

    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.rotation.y = -Math.PI / 2;
    meshRef.current = mesh;
    materialRef.current = material;
    scene.add(mesh);

    const grid = new THREE.GridHelper(60, 60, 0x1e293b, 0x0f172a);
    grid.position.y = -8;
    scene.add(grid);

    // Event Handlers
    const handleSnapshot = () => {
        if (!rendererRef.current) return;
        const link = document.createElement('a');
        link.download = `sci-3d-model-${Date.now()}.png`;
        link.href = rendererRef.current.domElement.toDataURL('image/png');
        link.click();
    };

    const handleExportSTL = () => {
        if (!meshRef.current || !sceneRef.current) return;
        
        const exporter = new STLExporter();
        let exportMesh = meshRef.current;

        if (!modelGroupRef.current?.visible && activeImage?.type !== 'model' && materialRef.current?.map) {
             const geometry = meshRef.current.geometry.clone();
             const material = meshRef.current.material;
             
             if (material instanceof THREE.MeshStandardMaterial && material.displacementMap && material.map && material.map.image) {
                const img = material.map.image as HTMLImageElement | HTMLVideoElement;
                const width = img instanceof HTMLVideoElement ? img.videoWidth : img.width;
                const height = img instanceof HTMLVideoElement ? img.videoHeight : img.height;

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0, width, height);
                    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                    const data = imgData.data;
                    
                    const posAttribute = geometry.attributes.position;
                    const uvAttribute = geometry.attributes.uv;
                    const normalAttribute = geometry.attributes.normal;
                    const displacementScale = material.displacementScale;
                    const displacementBias = material.displacementBias;
                    
                    const v3 = new THREE.Vector3();
                    const normal = new THREE.Vector3();

                    for (let i = 0; i < posAttribute.count; i++) {
                        const u = uvAttribute.getX(i);
                        const v = uvAttribute.getY(i);
                        
                        const tx = Math.floor(u * (width - 1));
                        const ty = Math.floor(v * (height - 1));
                        const ty_flip = (height - 1) - ty;

                        const index = (ty_flip * width + tx) * 4;
                        const r = data[index];
                        const g = data[index + 1];
                        const b = data[index + 2];
                        const gray = (r * 0.299 + g * 0.587 + b * 0.114) / 255;

                        const displacement = gray * displacementScale + displacementBias;
                        
                        v3.fromBufferAttribute(posAttribute, i);
                        normal.fromBufferAttribute(normalAttribute, i);
                        
                        v3.add(normal.multiplyScalar(displacement));
                        posAttribute.setXYZ(i, v3.x, v3.y, v3.z);
                    }
                    geometry.computeVertexNormals();
                }
             }
             exportMesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
        } else if (modelGroupRef.current && modelGroupRef.current.visible && modelGroupRef.current.children.length > 0) {
             const result = exporter.parse(modelGroupRef.current);
             downloadBlob(result, 'sci-3d-model.stl');
             return;
        }

        const result = exporter.parse(exportMesh);
        downloadBlob(result, 'sci-3d-model.stl');
    };

    const downloadBlob = (data: any, filename: string) => {
        const blob = new Blob([data], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    };

    const handleShare = async () => {
        if (!rendererRef.current) return;
        rendererRef.current.render(sceneRef.current!, cameraRef.current!);
        rendererRef.current.domElement.toBlob(async (blob) => {
            if (!blob) return;
            const file = new File([blob], 'sci-3d-view.png', { type: 'image/png' });
            if (navigator.share && navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({
                        title: 'Sci-3D Model',
                        text: 'Check out this 3D model created with Sci-3D Pro!',
                        files: [file]
                    });
                } catch (err) {
                    console.log('Share failed', err);
                }
            } else {
                alert("Sharing not supported on this device/browser.");
            }
        });
    };

    document.addEventListener('takeSnapshot', handleSnapshot);
    document.addEventListener('exportSTL', handleExportSTL);
    document.addEventListener('shareApp', handleShare);

    const animate = () => {
      reqIdRef.current = requestAnimationFrame(animate);
      if (controlsRef.current) controlsRef.current.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
        if (!mountRef.current || !cameraRef.current || !rendererRef.current) return;
        const w = mountRef.current.clientWidth;
        const h = mountRef.current.clientHeight;
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
      document.removeEventListener('takeSnapshot', handleSnapshot);
      document.removeEventListener('exportSTL', handleExportSTL);
      document.removeEventListener('shareApp', handleShare);
      window.removeEventListener('resize', handleResize);
      if (mountRef.current && renderer.domElement) {
        mountRef.current.removeChild(renderer.domElement);
      }
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.src = "";
        videoRef.current = null;
      }
    };
  }, []);

  // Handle 3D Models vs Displacement Geometry
  useEffect(() => {
    if (!meshRef.current || !materialRef.current || !modelGroupRef.current) return;

    const isModel = activeImage?.type === 'model';

    if (isModel && activeImage) {
        meshRef.current.visible = false;
        modelGroupRef.current.visible = true;
        
        while(modelGroupRef.current.children.length > 0){ 
            modelGroupRef.current.remove(modelGroupRef.current.children[0]); 
        }

        const ext = activeImage.name.split('.').pop()?.toLowerCase();
        const url = activeImage.data;

        if (ext === 'stl') {
            const loader = new STLLoader();
            loader.load(url, (geometry) => {
                const mat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.5, roughness: 0.5 });
                const mesh = new THREE.Mesh(geometry, mat);
                geometry.computeBoundingBox();
                geometry.center();
                const maxDim = Math.max(
                    geometry.boundingBox!.max.x - geometry.boundingBox!.min.x,
                    geometry.boundingBox!.max.y - geometry.boundingBox!.min.y,
                    geometry.boundingBox!.max.z - geometry.boundingBox!.min.z
                );
                const scale = 10 / maxDim;
                mesh.scale.set(scale, scale, scale);
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                modelGroupRef.current?.add(mesh);
            });
        } else if (ext === 'obj') {
            const loader = new OBJLoader();
            loader.load(url, (obj) => {
                const box = new THREE.Box3().setFromObject(obj);
                const size = new THREE.Vector3();
                box.getSize(size);
                const maxDim = Math.max(size.x, size.y, size.z);
                const scale = 10 / maxDim;
                obj.scale.set(scale, scale, scale);
                obj.position.y = -size.y * scale * 0.5;

                // Enable shadows
                obj.traverse((child) => {
                    if (child instanceof THREE.Mesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                    }
                });

                modelGroupRef.current?.add(obj);
            });
        } else if (ext === 'glb' || ext === 'gltf') {
            const loader = new GLTFLoader();
            loader.load(url, (gltf) => {
                const obj = gltf.scene;
                const box = new THREE.Box3().setFromObject(obj);
                const size = new THREE.Vector3();
                box.getSize(size);
                const maxDim = Math.max(size.x, size.y, size.z);
                const scale = 10 / maxDim;
                obj.scale.set(scale, scale, scale);
                obj.position.y = -5;

                // Enable shadows
                obj.traverse((child) => {
                    if (child instanceof THREE.Mesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                    }
                });

                modelGroupRef.current?.add(obj);
            });
        }

    } else {
        meshRef.current.visible = true;
        if (modelGroupRef.current) modelGroupRef.current.visible = false;

        meshRef.current.geometry.dispose();
        const segs = params.detailLevel;
        let newGeo: THREE.BufferGeometry;

        if (params.geometryType === 'plane') {
            let w = 12, h = 12;
            if (materialRef.current.map && materialRef.current.map.image) {
                const img = materialRef.current.map.image as HTMLImageElement | HTMLVideoElement;
                const width = (img instanceof HTMLVideoElement) ? img.videoWidth : img.width;
                const height = (img instanceof HTMLVideoElement) ? img.videoHeight : img.height;
                if (width && height) {
                    const aspect = width / height;
                    w = 12 * aspect;
                }
            }
            newGeo = new THREE.PlaneGeometry(w, h, segs, segs);
            meshRef.current.rotation.set(0, 0, 0);
        } else if (params.geometryType === 'sphere') {
            newGeo = new THREE.SphereGeometry(6, segs, segs, 0, Math.PI, 0, Math.PI);
            meshRef.current.rotation.set(0, -Math.PI / 2, 0);
        } else if (params.geometryType === 'cylinder') {
            newGeo = new THREE.CylinderGeometry(5, 5, 14, segs, segs, true, 0, Math.PI);
            meshRef.current.rotation.set(0, -Math.PI / 2, 0);
        } else if (params.geometryType === 'figure') {
            let w = 8, h = 10;
            if (materialRef.current.map && materialRef.current.map.image) {
                 const img = materialRef.current.map.image as HTMLImageElement | HTMLVideoElement;
                 const width = (img instanceof HTMLVideoElement) ? img.videoWidth : img.width;
                 const height = (img instanceof HTMLVideoElement) ? img.videoHeight : img.height;
                 if (width && height) {
                    const aspect = width / height;
                    w = 10 * aspect;
                 }
            }
            const cardGeo = new THREE.PlaneGeometry(w, h, segs, segs);
            cardGeo.translate(0, h/2 - 1, 0);
            newGeo = cardGeo;
            meshRef.current.rotation.set(0, 0, 0);
        } else {
             newGeo = new THREE.SphereGeometry(6, segs, segs);
        }

        meshRef.current.geometry = newGeo;
    }
  }, [params.geometryType, params.detailLevel, activeImage]);

  // Update Material Uniforms & Lighting
  useEffect(() => {
    if (!materialRef.current || !sceneRef.current || !controlsRef.current) return;

    materialRef.current.wireframe = params.wireframe;
    materialRef.current.displacementScale = params.invertDepth ? -params.displacementScale : params.displacementScale;
    materialRef.current.displacementBias = params.invertDepth ? -params.displacementBias : params.displacementBias;
    
    const preset = MATERIAL_PRESETS[params.materialType];
    materialRef.current.roughness = preset.roughness;
    materialRef.current.metalness = preset.metalness;
    materialRef.current.emissive.setHex(preset.emissive);
    materialRef.current.emissiveIntensity = preset.intensity;

    if (params.materialType === 'emissive' && materialRef.current.map) {
      materialRef.current.emissiveMap = materialRef.current.map;
    } else {
      materialRef.current.emissiveMap = null;
    }

    materialRef.current.needsUpdate = true;

    if (shaderRef.current) {
        shaderRef.current.uniforms.uBrightness.value = params.brightness;
        shaderRef.current.uniforms.uContrast.value = params.contrast;
        shaderRef.current.uniforms.uSaturation.value = params.saturation;
    }

    controlsRef.current.autoRotate = params.autoRotate;

    const ambient = sceneRef.current.getObjectByName('ambient') as THREE.AmbientLight;
    if (ambient) ambient.intensity = params.ambientLight;

    const main = sceneRef.current.getObjectByName('main') as THREE.DirectionalLight;
    if (main) main.intensity = params.directionalLight;

    if (activeImage && activeImage.type !== 'model') {
        if (params.colorMapEnabled) {
            materialRef.current.map = materialRef.current.userData.originalMap || null;
            materialRef.current.color.setHex(0xffffff);
             if (params.materialType === 'emissive' && materialRef.current.map) {
                materialRef.current.emissiveMap = materialRef.current.map;
            }
        } else {
            materialRef.current.map = null;
            materialRef.current.color.setHex(0x94a3b8);
            materialRef.current.emissiveMap = null; 
        }
    }

  }, [params, activeImage]);

  // Load Texture
  useEffect(() => {
    if (!activeImage || activeImage.type === 'model' || !materialRef.current) return;

    if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.src = "";
        videoRef.current = null;
    }

    const isVideo = activeImage.type === 'video';

    if (isVideo) {
        const video = document.createElement('video');
        video.src = activeImage.data;
        video.loop = true;
        video.muted = true;
        video.crossOrigin = "anonymous";
        video.play();
        videoRef.current = video;

        const texture = new THREE.VideoTexture(video);
        texture.colorSpace = THREE.SRGBColorSpace;
        applyTexture(texture, video.videoWidth / video.videoHeight || 1);
    } else {
        const loader = new THREE.TextureLoader();
        loader.load(activeImage.data, (texture) => {
            texture.colorSpace = THREE.SRGBColorSpace;
            applyTexture(texture, texture.image.width / texture.image.height);
        });
    }

    function applyTexture(texture: THREE.Texture, aspect: number) {
        if (!materialRef.current) return;

        materialRef.current.userData.originalMap = texture;
        
        if (params.colorMapEnabled) {
            materialRef.current.map = texture;
        }
        materialRef.current.displacementMap = texture;
        
        if (params.materialType === 'emissive' && params.colorMapEnabled) {
             materialRef.current.emissiveMap = texture;
        }

        materialRef.current.needsUpdate = true;

        if ((params.geometryType === 'plane' || params.geometryType === 'figure') && meshRef.current) {
            const segs = params.detailLevel;
            let w = 12 * aspect;
            let h = 12;
            
            if (params.geometryType === 'figure') {
                 w = 10 * aspect;
                 h = 10;
            }

            meshRef.current.geometry.dispose();
            const geo = new THREE.PlaneGeometry(w, h, segs, segs);
            
            if (params.geometryType === 'figure') {
                 geo.translate(0, h/2 - 1, 0);
            }
            
            meshRef.current.geometry = geo;
        }
    }

  }, [activeImage, params.colorMapEnabled, params.geometryType, params.detailLevel, params.materialType]);

  return <div ref={mountRef} className="absolute inset-0 z-0" />;
};

export default Viewer3D;