export type GeometryType = 'plane' | 'sphere' | 'cylinder' | 'figure';
export type MaterialType = 'standard' | 'metallic' | 'matte' | 'glossy' | 'emissive';
export type MediaType = 'image' | 'video' | 'model';
export type Theme = 'default' | 'gothic' | 'futuristic' | 'steampunk' | 'retro' | 'cartoon' | 'anime';

export interface AppParams {
  displacementScale: number;
  displacementBias: number;
  wireframe: boolean;
  detailLevel: number;
  ambientLight: number;
  directionalLight: number;
  autoRotate: boolean;
  colorMapEnabled: boolean;
  geometryType: GeometryType;
  invertDepth: boolean;
  contrast: number;
  brightness: number;
  saturation: number;
  materialType: MaterialType;
}

export interface GCodeParams {
  bedTemp: number;
  nozzleTemp: number;
  travelSpeed: number;
  printSpeed: number;
  layerHeight: number;
  nozzleDiameter: number;
  filamentDiameter: number;
  printWidth: number;
  printDepth: number;
  zOffset: number;
  extrusionMultiplier: number;
}

export interface GalleryItem {
  id: string;
  name: string;
  data: string; // Base64 data URL
  type: MediaType;
}