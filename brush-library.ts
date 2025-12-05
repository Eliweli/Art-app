import type { Brush, BrushProperties } from './types';

export interface BrushCategory {
    name: string;
    brushes?: Brush[];
    subCategories?: BrushCategory[];
}

const createBrush = (id: string, name: string, properties: Partial<BrushProperties>): Brush => {
    const defaultProps: BrushProperties = {
        shape: 'round',
        hardness: 1.0,
        angle: 0,
        pressureSize: true,
        pressureOpacity: false,
        baseOpacity: 1.0,
        spacing: 0.1,
        scatter: 0,
        brushBlendMode: 'source-over',
    };
    return { id, name, properties: { ...defaultProps, ...properties } };
};

const generateVariations = (baseId: string, baseName: string, baseProps: Partial<BrushProperties>, variations: { suffix: string, name: string, props: Partial<BrushProperties> }[]): Brush[] => {
    return variations.map(v => createBrush(`${baseId}-${v.suffix}`, `${baseName} ${v.name}`, { ...baseProps, ...v.props }));
}

// --- Inking Brushes ---
const inkingBrushes: BrushCategory = {
    name: 'Inking',
    subCategories: [
        {
            name: 'G-Pen',
            brushes: generateVariations('g-pen', 'G-Pen', 
                { pressureSize: true, spacing: 0.08 },
                [
                    { suffix: 'standard', name: '', props: {} },
                    { suffix: 'stable', name: 'Stable', props: { spacing: 0.05 } },
                    { suffix: 'textured', name: 'Textured', props: { texture: 'paper', scatter: 0.1 } },
                    { suffix: 'inky', name: 'Inky', props: { baseOpacity: 0.8, pressureOpacity: true } },
                ]
            )
        },
        {
            name: 'Mapping Pen',
            brushes: generateVariations('mapping-pen', 'Mapping Pen',
                { pressureSize: true, spacing: 0.06 },
                [
                    { suffix: 'fine', name: 'Fine', props: {} },
                    { suffix: 'sharp', name: 'Sharp', props: { spacing: 0.04 } },
                ]
            )
        },
        {
            name: 'Calligraphy',
            brushes: [
                createBrush('calligraphy-blade', 'Blade', { shape: 'image', shapeSource: 'blade', angle: Math.PI / 4, pressureSize: true, spacing: 0.08 }),
            ]
        }
    ]
};

// --- Screentone Brushes ---
const screentoneBrushes: BrushCategory = {
    name: 'Screen Tones',
    subCategories: [
        {
            name: 'Dots',
            brushes: [10, 20, 30, 40, 50, 60, 70, 80].map(d => 
                createBrush(`screentone-dots-${d}`, `Dots ${d}%`, { isPattern: true, patternDetails: { type: 'dots', density: d }, pressureSize: false })
            )
        },
        {
            name: 'Lines',
            brushes: [10, 20, 30, 40, 50, 60].map(d => 
                createBrush(`screentone-lines-${d}`, `Lines ${d}%`, { isPattern: true, patternDetails: { type: 'lines', density: d }, pressureSize: false })
            )
        }
    ]
}

// --- Marker Brushes ---
const markerBrushes: BrushCategory = {
    name: 'Markers',
    brushes: generateVariations('marker', 'Marker',
        { brushBlendMode: 'multiply', pressureOpacity: true, baseOpacity: 0.7, pressureSize: false, hardness: 1.0 },
        [
            { suffix: 'round', name: 'Round', props: { shape: 'round' } },
            { suffix: 'chisel', name: 'Chisel', props: { shape: 'square' } },
            { suffix: 'textured', name: 'Textured', props: { texture: 'canvas', shape: 'square' } },
        ]
    )
};

// --- Effect Brushes ---
const effectBrushes: BrushCategory = {
    name: 'Effects',
    subCategories: [
        {
            name: 'Stamps',
            brushes: [
                createBrush('effect-sparkle', 'Sparkle', { shape: 'image', shapeSource: 'star', spacing: 2, scatter: 2, angle: 0.5, pressureSize: true }),
                createBrush('effect-chain', 'Chain', { spacing: 0.8, pressureSize: false, angle: 0 }),
            ]
        },
        {
            name: 'Textures',
            brushes: [
                createBrush('texture-sand', 'Sand', { spacing: 0.2, scatter: 2.5, texture: 'noise' }),
                createBrush('texture-fabric', 'Fabric', { spacing: 0.1, scatter: 0.5, texture: 'canvas' }),
            ]
        }
    ]
};

// --- MegaPaint Engine Brushes (from Swift) ---
const megaPaintBrushes: BrushCategory = {
    name: 'MegaPaint Engine',
    subCategories: [
        {
            name: 'Painting',
            brushes: [
                createBrush('megapaint-watercolor', 'Watercolor', { shape: 'image', shapeSource: 'watercolorTip', brushBlendMode: 'multiply', pressureOpacity: true, baseOpacity: 0.4, spacing: 0.1 }),
                createBrush('megapaint-oil', 'Oil Paint', { shape: 'image', shapeSource: 'oilDab', brushBlendMode: 'lighter', pressureSize: true, baseOpacity: 1.0, spacing: 0.2, texture: 'canvas' }),
                createBrush('megapaint-airbrush', 'Airbrush', { shape: 'image', shapeSource: 'softCircle', pressureOpacity: true, baseOpacity: 0.25, spacing: 0.05, hardness: 0.1 }),
            ]
        },
        {
            name: 'Special',
            brushes: [
                createBrush('megapaint-smudge', 'Smudge Tool', { engine: 'smudge', shape: 'image', shapeSource: 'smudgeTip', spacing: 0.15, pressureSize: true, baseOpacity: 0.5 }),
                createBrush('megapaint-wetmix', 'Wet Mixer', { engine: 'wetMix', shape: 'image', shapeSource: 'softCircle', spacing: 0.08, pressureSize: true, baseOpacity: 1.0, hardness: 0.5, wetness: 0.7, flow: 0.5 }),
            ]
        }
    ]
};

const realisticPaintingBrushes: BrushCategory = {
    name: 'Realistic Painting',
    subCategories: [
        {
            name: 'Wet Blending',
            brushes: [
                createBrush('realistic-wet-soft', 'Wet Blender Soft', { engine: 'wetMix', wetness: 0.8, flow: 0.2, hardness: 0.2, spacing: 0.05 }),
                createBrush('realistic-wet-oily', 'Wet Oily', { engine: 'wetMix', wetness: 0.5, flow: 0.8, texture: 'canvas', shape: 'square' }),
                createBrush('realistic-wet-watery', 'Watery Wash', { engine: 'wetMix', wetness: 0.9, flow: 0.1, shape: 'image', shapeSource: 'watercolorTip', brushBlendMode: 'multiply' }),
            ]
        },
        {
            name: 'Palette Knives',
            brushes: [
                createBrush('realistic-knife-smear', 'Smear Knife', { engine: 'paletteKnife', pull: 0.8, shape: 'image', shapeSource: 'blade', pressureSize: true, spacing: 0.05 }),
                createBrush('realistic-knife-scrape', 'Scrape Knife', { engine: 'paletteKnife', pull: 0.4, shape: 'square', texture: 'canvas', pressureSize: false, spacing: 0.1 }),
            ]
        }
    ]
};


// --- Procedural Generation for massive library ---
// This is a simplified generator. A real one would be more complex.
const proceduralCategory = (name: string, count: number, baseProps: Partial<BrushProperties>): BrushCategory => {
    const brushes: Brush[] = [];
    for (let i = 1; i <= count; i++) {
        const id = `${name.toLowerCase().replace(' ', '-')}-${i}`;
        const newProps = {
            ...baseProps,
            spacing: (baseProps.spacing || 0.1) * (1 + (Math.random() - 0.5) * 0.2),
            scatter: (baseProps.scatter || 0) + Math.random() * (i / count),
            pressureSize: Math.random() > 0.3,
            hardness: Math.random(),
            angle: Math.random() * Math.PI * 2,
        };
        brushes.push(createBrush(id, `${name} ${i}`, newProps));
    }
    return { name, brushes };
};

// Assemble the final library
export const generatedBrushLibrary: BrushCategory[] = [
    inkingBrushes,
    realisticPaintingBrushes,
    markerBrushes,
    megaPaintBrushes,
    screentoneBrushes,
    effectBrushes,
    // Add thousands more brushes procedurally
    {
        name: 'Generated Library',
        subCategories: [
            proceduralCategory('Manga Pen Set', 100, { pressureSize: true, spacing: 0.08 }),
            proceduralCategory('Detail Brushes', 100, { pressureSize: true, spacing: 0.05 }),
            proceduralCategory('Texture Painter', 500, { spacing: 0.3, scatter: 1.5, texture: 'paper', pressureOpacity: true, baseOpacity: 0.5 }),
            proceduralCategory('Organic Stamps', 1000, { shape:'image', shapeSource: 'star', spacing: 1.5, scatter: 2, pressureSize: true }),
            proceduralCategory('Pattern Fills', 1300, { spacing: 0.5, scatter: 0.2, pressureSize: false, texture: 'canvas' })
        ]
    }
];