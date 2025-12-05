// A subset of valid GlobalCompositeOperation values for layer blending.
export type BlendMode = 
    | 'source-over' // Normal
    | 'multiply'
    | 'screen'
    | 'overlay'
    | 'darken'
    | 'lighten'
    | 'color-dodge'
    | 'color-burn'
    | 'hard-light'
    | 'soft-light'
    | 'difference'
    | 'exclusion'
    | 'hue'
    | 'saturation'
    | 'color'
    | 'luminosity'
    | 'lighter'; // for Oil Paint

// Represents the primary tool selected in the main toolbar
export type PrimaryTool = 'brush' | 'eraser' | 'eyedropper';

// Represents the unique identifier for a brush preset. Changed to string for scalability.
export type BrushPreset = string;

export interface BrushProperties {
    // The base shape of the brush tip
    shape: 'round' | 'square' | 'image';
    // The source for the image if shape is 'image'
    shapeSource?: string;
    // The hardness of the brush edge (0.0 to 1.0)
    hardness: number;
    // The angle of the brush tip in radians
    angle: number;
    // How much size varies with pressure.
    pressureSize: boolean;
     // How much opacity varies with pressure.
    pressureOpacity: boolean;
    // Base opacity multiplier
    baseOpacity: number;
    // The distance between brush dabs. 1 = continuous line.
    spacing: number;
    // Random offset for each dab.
    scatter: number;
    // The blend mode of the brush itself (e.g., markers multiplying)
    brushBlendMode: BlendMode;
    // Texture to apply to the stroke
    texture?: string; // key for texture assets
    // For pattern brushes like screentones
    isPattern?: boolean;
    patternDetails?: {
        type: 'dots' | 'lines';
        density: number;
    };
    // The rendering engine to use for special brushes
    engine?: 'smudge' | 'wetMix' | 'paletteKnife';
    // How much pen tilt affects the brush size
    tiltSensitivity?: number;
    // Seed for procedural generation (e.g. jitter) for deterministic strokes
    proceduralSeed?: number;
    // For wet mix engine: how much existing color is picked up
    wetness?: number;
    // For wet mix engine: how much new color is laid down
    flow?: number;
    // For palette knife engine: how much color is dragged
    pull?: number;
}

export interface Brush {
    id: BrushPreset;
    name: string;
    properties: BrushProperties;
    isImported?: boolean;
}

export interface Layer {
    id: number;
    name: string;
    isVisible: boolean;
    opacity: number;
    blendMode: BlendMode;
    history: ImageData[];
    historyIndex: number;
}