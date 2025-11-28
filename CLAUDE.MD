# Image Sculpt - AI Assistant Guide

## Project Overview

**Image Sculpt** is a professional volumetric 3D modeler that transforms 2D images into interactive 3D models using displacement mapping. The application features Gemini-powered AI capabilities for image analysis, generation, and material synthesis.

**Key Capabilities:**
- Convert images/videos into 3D volumetric models with real-time rendering
- AI-powered image generation and analysis via Google Gemini
- Export to STL format for 3D printing
- Generate G-Code for CNC machining
- Cloud storage integration for assets
- Multiple artistic themes and visual styles
- Support for image, video, and 3D model formats

## Tech Stack

- **Frontend Framework:** React 19.2.0 with TypeScript
- **3D Rendering:** Three.js (0.181.2)
- **AI Integration:** Google Gemini AI (@google/genai 1.30.0)
- **Build Tool:** Vite 6.2.0
- **Icons:** Lucide React (0.554.0)
- **Styling:** CSS Variables + Tailwind-style utilities

## Project Structure

```
/
├── App.tsx                 # Main application component & state management
├── index.tsx              # Application entry point
├── index.html             # HTML template
├── types.ts               # TypeScript type definitions
├── components/
│   ├── Viewer3D.tsx       # Three.js 3D viewport & rendering
│   ├── Sidebar.tsx        # Main control panel with parameters
│   ├── BottomBar.tsx      # Gallery/file management
│   ├── AIPanel.tsx        # Gemini AI integration panel
│   ├── GCodePanel.tsx     # CNC G-Code generation
│   ├── CloudPanel.tsx     # Cloud storage interface
│   └── DropZone.tsx       # Drag-and-drop overlay
├── metadata.json          # App metadata
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## Architecture

### State Management (App.tsx)
The application uses React hooks for state management with the following key state:

- `params: AppParams` - 3D rendering parameters (displacement, lighting, materials, etc.)
- `gallery: GalleryItem[]` - Collection of loaded images/videos/models
- `activeImageId: string | null` - Currently displayed item
- `theme: Theme` - Active UI theme
- Panel visibility flags (`showAI`, `showGCode`, `showCloud`)

### Data Flow
1. **File Input** → `handleFiles()` → Gallery
2. **Gallery Selection** → `activeImage` → Viewer3D
3. **Parameter Changes** → `setParams()` → Viewer3D re-render
4. **AI Generation** → `handleImageGenerated()` → Gallery + Viewer3D
5. **Cloud Import** → `handleCloudImport()` → Gallery

## Key Components

### Viewer3D.tsx
- Three.js scene setup with WebGL rendering
- Displacement mapping from image data
- Dynamic geometry generation (sphere, plane, cube, torus)
- Material systems (metallic, glass, plastic, holographic, etc.)
- Real-time parameter updates
- Camera controls and auto-rotation
- STL export functionality
- Screenshot capture

**Key Props:**
- `params: AppParams` - All 3D rendering parameters
- `activeImage: GalleryItem | null` - Current image to render

### Sidebar.tsx
- Parameter controls for 3D rendering
- Displacement scale, bias, detail level
- Lighting controls (ambient, directional)
- Material type selection
- Geometry type selection
- Color/depth adjustments (contrast, brightness, saturation)
- Export/share functionality
- Theme switcher
- Panel toggles (AI, G-Code, Cloud)

### AIPanel.tsx
- Google Gemini AI integration
- Image generation from text prompts
- Image analysis and description
- Material/texture suggestions
- Style transfer capabilities
- Prompt templates
- Generation history

**Environment Variable Required:** `GEMINI_API_KEY`

### GCodePanel.tsx
- Generates CNC G-Code from heightmap data
- Configurable machine settings (dimensions, speeds, depth)
- Grid-based sampling of 3D geometry
- Real-time preview of toolpath
- Copy/download G-Code output

### CloudPanel.tsx
- Integration with cloud storage services
- Browse and import assets
- Support for images, videos, and 3D models
- Batch import functionality

### BottomBar.tsx
- Horizontal gallery of loaded items
- File upload button
- Item selection
- Thumbnail preview with type indicators

## Theming System

Image Sculpt supports 7 visual themes via CSS variables:

1. **default** - Modern dark blue (professional)
2. **gothic** - Dark red/black (dramatic)
3. **futuristic** - Cyan/black (sci-fi)
4. **steampunk** - Bronze/gold (Victorian)
5. **retro** - Purple/fuchsia (80s/90s)
6. **cartoon** - Light blue/white (playful)
7. **anime** - White/indigo (clean, bright)

**CSS Variables:**
- `--bg-app-from` / `--bg-app-to` - Background gradients
- `--bg-panel` - Panel backgrounds
- `--border-panel` - Panel borders
- `--text-primary` / `--text-secondary` - Text colors
- `--accent` / `--accent-hover` - Interactive element colors
- `--panel-radius` - Border radius
- `--font-main` - Typography
- `--shadow-color` - Shadow effects

Themes are applied dynamically via `useEffect` in App.tsx.

## Type Definitions (types.ts)

### AppParams
Core rendering parameters:
- Displacement: `displacementScale`, `displacementBias`, `invertDepth`
- Geometry: `geometryType`, `detailLevel`, `wireframe`
- Lighting: `ambientLight`, `directionalLight`
- Material: `materialType`, `colorMapEnabled`
- Adjustments: `contrast`, `brightness`, `saturation`
- Animation: `autoRotate`

### GalleryItem
```typescript
{
  id: string
  name: string
  data: string  // Data URL
  type: 'image' | 'video' | 'model'
}
```

### Theme
```typescript
'default' | 'gothic' | 'futuristic' | 'steampunk' | 'retro' | 'cartoon' | 'anime'
```

## Development Workflow

### Running Locally
```bash
npm install
# Set GEMINI_API_KEY in .env.local
npm run dev
```

### Building
```bash
npm run build
```

### Key Commands
- `npm run dev` - Start development server
- `npm run build` - Production build
- `npm run preview` - Preview production build

## Important Implementation Details

### File Handling
- Drag-and-drop supported via onDrag* handlers in App.tsx
- FileReader API converts files to data URLs
- Automatic type detection (image/video/model) based on file extension
- Supports: Images (jpg, png, etc.), Videos (mp4, webm, etc.), 3D Models (stl, obj, glb, gltf)

### 3D Rendering Pipeline
1. Image loaded as texture
2. Geometry created based on `geometryType` and `detailLevel`
3. Displacement map applied using image luminance
4. Material applied with color/normal/displacement maps
5. Scene rendered with lighting and camera controls

### AI Integration
- Uses Google Gemini Pro Vision for image analysis
- Multimodal support (text + image prompts)
- Streaming responses for real-time feedback
- Error handling for API failures
- Requires valid `GEMINI_API_KEY`

### Export Capabilities
- **STL Export:** Triangulated mesh geometry for 3D printing
- **G-Code Export:** CNC toolpath generation from heightmap
- **Screenshot:** Captures current 3D view as PNG
- **Share:** App sharing functionality

## Best Practices for Development

1. **Always read files before editing** - Use Read tool to understand current implementation
2. **Maintain type safety** - Respect TypeScript types defined in types.ts
3. **Preserve theming** - Use CSS variables, don't hardcode colors
4. **Test with multiple file types** - Images, videos, and 3D models
5. **Consider performance** - Three.js rendering can be intensive with high detail levels
6. **Handle errors gracefully** - API calls, file loading, 3D operations can fail
7. **Respect the modular structure** - Keep components focused and reusable

## Common Tasks

### Adding New Material Type
1. Update `MaterialType` in types.ts
2. Add material creation logic in Viewer3D.tsx
3. Update material selector in Sidebar.tsx

### Adding New Geometry Type
1. Update `GeometryType` in types.ts
2. Add geometry creation in Viewer3D.tsx
3. Update geometry selector in Sidebar.tsx

### Adding New Theme
1. Add theme config to THEMES in App.tsx
2. Update `Theme` type in types.ts
3. Add theme option in Sidebar.tsx

### Modifying AI Capabilities
1. Edit prompt templates in AIPanel.tsx
2. Adjust Gemini API parameters (temperature, maxTokens)
3. Update response parsing logic

## Debugging Tips

- **Black screen in 3D view:** Check browser console for WebGL errors
- **AI not working:** Verify GEMINI_API_KEY is set correctly
- **Files not loading:** Check FileReader compatibility and CORS issues
- **Performance issues:** Reduce `detailLevel` parameter
- **Export failures:** Verify geometry is valid (no NaN positions)

## External Resources

- **AI Studio App:** https://ai.studio/apps/drive/1trUzbjlt45DlzcqmJIg5-S5ggusXY-eI
- **Three.js Docs:** https://threejs.org/docs/
- **Gemini AI Docs:** https://ai.google.dev/docs
- **React 19 Docs:** https://react.dev/

---

**Last Updated:** 2025-11-28
**Version:** 1.0.0
