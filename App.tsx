import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { PrimaryTool, Brush, Layer, BlendMode, BrushProperties } from './types';
import LeftToolbar from './components/LeftToolbar';
import TopBar from './components/TopBar';
import RightPanel from './components/RightPanel';
import { generatedBrushLibrary, BrushCategory } from './brush-library';
import { textures, brushTips } from './assets/textures';
import ImportBrushModal from './components/ImportBrushModal';

const blendModeToCSS = (mode: BlendMode): string => {
    if (mode === 'source-over') return 'normal';
    if (mode === 'lighter') return 'lighten'; // CSS doesn't have a direct 'lighter' like canvas
    return mode;
}

const loadedAssets: { [key: string]: HTMLImageElement } = {};
const assetPromises: Promise<any>[] = [];

const loadAsset = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = reject;
    });
};

Object.keys(textures).forEach(key => {
    const promise = loadAsset(textures[key]).then(img => { loadedAssets[key] = img; });
    assetPromises.push(promise);
});
Object.keys(brushTips).forEach(key => {
    const promise = loadAsset(brushTips[key]).then(img => { loadedAssets[key] = img; });
    assetPromises.push(promise);
});

// Create screentone patterns
const screentonePatterns: { [key: string]: HTMLCanvasElement } = {};
const createScreentonePattern = (type: 'dots' | 'lines', density: number, color: string): HTMLCanvasElement => {
    const key = `${type}-${density}-${color}`;
    if (screentonePatterns[key]) return screentonePatterns[key];

    const patternCanvas = document.createElement('canvas');
    const patternCtx = patternCanvas.getContext('2d')!;
    const size = 30;
    patternCanvas.width = size;
    patternCanvas.height = size;
    patternCtx.fillStyle = color;

    if (type === 'dots') {
        const radius = (size / 3) * (density / 100);
        patternCtx.beginPath();
        patternCtx.arc(size / 2, size / 2, Math.max(0.5, radius), 0, 2 * Math.PI);
        patternCtx.fill();
    } else if (type === 'lines') {
        const lineWidth = (size / 2) * (density / 100);
        patternCtx.beginPath();
        patternCtx.fillRect(0, size/2 - lineWidth/2, size, Math.max(1, lineWidth));
    }
    screentonePatterns[key] = patternCanvas;
    return patternCanvas;
};

const findFirstBrush = (categories: BrushCategory[]): Brush => {
    for (const category of categories) {
        if (category.brushes && category.brushes.length > 0) {
            return category.brushes[0];
        }
        if (category.subCategories && category.subCategories.length > 0) {
            const brush = findFirstBrush(category.subCategories);
            if (brush) {
                return brush;
            }
        }
    }
    throw new Error("Could not find any brush in the library.");
};

const App: React.FC = () => {
    const [assetsLoaded, setAssetsLoaded] = useState(false);
    const [primaryTool, setPrimaryTool] = useState<PrimaryTool>('brush');
    const [brushLibrary, setBrushLibrary] = useState<BrushCategory[]>(generatedBrushLibrary);
    const [activeBrush, setActiveBrush] = useState<Brush>(() => findFirstBrush(brushLibrary));
    const [brushSettings, setBrushSettings] = useState<Partial<BrushProperties>>({});
    const [color, setColor] = useState<string>('#000000');
    const [brushSize, setBrushSize] = useState<number>(20);
    const [brushOpacity, setBrushOpacity] = useState<number>(1.0);
    const [layers, setLayers] = useState<Layer[]>([
        { id: Date.now(), name: 'Layer 1', isVisible: true, opacity: 1, blendMode: 'source-over', history: [], historyIndex: -1 },
    ]);
    const [activeLayerIndex, setActiveLayerIndex] = useState<number>(0);
    const [userLoadedTips, setUserLoadedTips] = useState<{ [key: string]: HTMLImageElement }>({});
    const [isImportModalOpen, setImportModalOpen] = useState(false);

    const canvasContainerRef = useRef<HTMLDivElement>(null);
    const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
    const isDrawing = useRef<boolean>(false);
    const lastPoint = useRef<{ x: number; y: number; time: number } | null>(null);
    const compositeCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const dabCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const maxVelocity = 10;
    const previousTool = useRef<PrimaryTool>('brush');

    // For palette knife state
    const carriedColor = useRef<[number, number, number, number]>([0,0,0,0]);

    const activeLayer = layers[activeLayerIndex];
    const currentBrushProps = { ...activeBrush.properties, ...brushSettings };
    
    useEffect(() => {
        Promise.all(assetPromises).then(() => {
            setAssetsLoaded(true);
        });
    }, []);

    // Effect to load user-uploaded brush tips
    useEffect(() => {
        const source = currentBrushProps.shapeSource;
        if (source && source.startsWith('data:image') && !userLoadedTips[source]) {
            const img = new Image();
            img.src = source;
            img.onload = () => {
                setUserLoadedTips(prev => ({ ...prev, [source]: img }));
            };
        }
    }, [currentBrushProps.shapeSource, userLoadedTips]);

    const getActiveCanvas = () => canvasRefs.current[activeLayerIndex];
    const getActiveContext = () => getActiveCanvas()?.getContext('2d');

    const saveHistory = useCallback(() => {
        if (!activeLayer) return;
        const canvas = getActiveCanvas();
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const newHistory = activeLayer.history.slice(0, activeLayer.historyIndex + 1);
        newHistory.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
        
        setLayers(prevLayers => prevLayers.map((layer, index) => 
            index === activeLayerIndex 
                ? { ...layer, history: newHistory, historyIndex: newHistory.length - 1 } 
                : layer
        ));
    }, [activeLayer, activeLayerIndex]);

    useEffect(() => {
        if (primaryTool !== 'eyedropper') {
            previousTool.current = primaryTool;
        }
    }, [primaryTool]);
    
    useEffect(() => {
        if (activeLayer && activeLayer.history.length === 0) {
            const canvas = getActiveCanvas();
            if (canvas) {
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    saveHistory();
                }
            }
        }
    }, [activeLayer, saveHistory]);

    const handleCreateBrush = (name: string, shape: string, grain?: string) => {
        const newBrush: Brush = {
            id: `imported-${Date.now()}`,
            name: name,
            isImported: true,
            properties: {
                shape: 'image',
                shapeSource: shape,
                texture: grain, // This will be a data URL, not a key
                hardness: 1.0,
                angle: 0,
                pressureSize: true,
                pressureOpacity: false,
                baseOpacity: 1.0,
                spacing: 0.25,
                scatter: 0,
                brushBlendMode: 'source-over',
            }
        };

        // We also need to load the assets
        if (shape && !userLoadedTips[shape]) {
            const img = new Image();
            img.src = shape;
            img.onload = () => setUserLoadedTips(prev => ({...prev, [shape]: img}));
        }
        if (grain && !loadedAssets[grain]) {
            const img = new Image();
            img.src = grain;
            img.onload = () => loadedAssets[grain] = img;
        }

        setBrushLibrary(prevLibrary => {
            const newLibrary = [...prevLibrary];
            let importedCategory = newLibrary.find(c => c.name === 'Imported Brushes');
            if (!importedCategory) {
                importedCategory = { name: 'Imported Brushes', brushes: [] };
                newLibrary.unshift(importedCategory);
            }
            if (!importedCategory.brushes) {
                importedCategory.brushes = [];
            }
            importedCategory.brushes.push(newBrush);
            return newLibrary;
        });
        setActiveBrush(newBrush);
        setImportModalOpen(false);
    };


    const draw = useCallback((e: PointerEvent) => {
        if (!isDrawing.current || !activeLayer?.isVisible || primaryTool === 'eyedropper' || !assetsLoaded) return;
        const canvas = getActiveCanvas();
        const ctx = getActiveContext();
        if (!ctx || !canvas) return;

        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const time = Date.now();
        
        let random = Math.random;
        if (currentBrushProps.proceduralSeed) {
            let seed = currentBrushProps.proceduralSeed;
            random = () => {
                let t = seed += 0x6D2B79F5;
                t = Math.imul(t ^ t >>> 15, t | 1);
                t ^= t + Math.imul(t ^ t >>> 7, t | 61);
                return ((t ^ t >>> 14) >>> 0) / 4294967296;
            }
        }

        let tiltFactor = 1.0;
        const tiltSensitivity = currentBrushProps.tiltSensitivity ?? 0;
        if (e.pointerType === 'pen' && e.pressure > 0 && tiltSensitivity > 0) {
            const tilt = Math.hypot(e.tiltX, e.tiltY);
            tiltFactor = 1 + (tilt / 90) * tiltSensitivity;
        }
        
        const startX = lastPoint.current?.x ?? x;
        const startY = lastPoint.current?.y ?? y;
        const startTime = lastPoint.current?.time ?? time - 16;
        
        let pressure = 0.5;
        if (e.pointerType === 'pen' && e.pressure > 0) {
            pressure = e.pressure;
        } else if (e.pointerType === 'touch' || (e.pointerType === 'pen' && e.pressure === 0)) {
            const dist = Math.hypot(x - startX, y - startY);
            const elapsedTime = time - startTime;
            const velocity = dist / (elapsedTime || 1);
            pressure = 1 - Math.min(1, velocity / maxVelocity);
        }
        pressure = Math.max(0.05, pressure);

        ctx.globalCompositeOperation = primaryTool === 'eraser' ? 'destination-out' : currentBrushProps.brushBlendMode;

        const dist = Math.hypot(x - startX, y - startY);
        const angle = Math.atan2(y - startY, x - startX);
        const step = Math.max(1, brushSize * currentBrushProps.spacing * 0.2);

        for (let i = 0; i < dist; i+= step) {
            const currentX = startX + Math.cos(angle) * i;
            const currentY = startY + Math.sin(angle) * i;

            const jitterX = (random() - 0.5) * currentBrushProps.scatter * brushSize;
            const jitterY = (random() - 0.5) * currentBrushProps.scatter * brushSize;

            const finalX = currentX + jitterX;
            const finalY = currentY + jitterY;
            
            const dynamicSize = (currentBrushProps.pressureSize ? brushSize * pressure : brushSize) * tiltFactor;
            const dynamicOpacity = currentBrushProps.pressureOpacity ? brushOpacity * pressure : brushOpacity;
            
            let dabColor = color;

            if (currentBrushProps.engine && compositeCanvasRef.current) {
                const compositeCtx = compositeCanvasRef.current.getContext('2d', { willReadFrequently: true });
                if (compositeCtx) {
                    const sampleX = Math.round(finalX);
                    const sampleY = Math.round(finalY);
                    const pixel = compositeCtx.getImageData(sampleX, sampleY, 1, 1).data;
                    const pixelColor = [pixel[0], pixel[1], pixel[2], pixel[3]];
                    
                    if (currentBrushProps.engine === 'smudge') {
                        dabColor = `rgba(${pixelColor.join(',')})`;
                    } else if (currentBrushProps.engine === 'wetMix') {
                        const wetness = currentBrushProps.wetness ?? 0.5;
                        const flow = currentBrushProps.flow ?? 1.0;
                        const [r,g,b] = color.match(/\w\w/g)!.map(h => parseInt(h, 16));
                        
                        if (pixelColor[3] > 0) {
                            const mixR = r * (1 - wetness) + pixelColor[0] * wetness;
                            const mixG = g * (1 - wetness) + pixelColor[1] * wetness;
                            const mixB = b * (1 - wetness) + pixelColor[2] * wetness;
                            dabColor = `rgba(${mixR}, ${mixG}, ${mixB}, ${flow})`;
                        } else {
                            dabColor = `rgba(${r}, ${g}, ${b}, ${flow})`;
                        }
                    } else if (currentBrushProps.engine === 'paletteKnife') {
                        const pull = currentBrushProps.pull ?? 0.5;
                        if (carriedColor.current[3] > 0) { // If knife has paint on it
                            const [cr, cg, cb, ca] = carriedColor.current;
                            const mixR = cr * (1 - pull) + pixelColor[0] * pull;
                            const mixG = cg * (1 - pull) + pixelColor[1] * pull;
                            const mixB = cb * (1 - pull) + pixelColor[2] * pull;
                            const mixA = ca * (1 - pull) + pixelColor[3] * pull;
                            dabColor = `rgba(${mixR}, ${mixG}, ${mixB}, ${mixA / 255})`;
                            carriedColor.current = [mixR, mixG, mixB, mixA];
                        } else { // Pick up color
                            carriedColor.current = [...pixelColor] as [number,number,number,number];
                            continue; // Don't draw on first dab
                        }
                    }
                }
            }

            if (!dabCanvasRef.current) dabCanvasRef.current = document.createElement('canvas');
            const dabCanvas = dabCanvasRef.current;
            const dabCtx = dabCanvas.getContext('2d')!;
            const dabSize = Math.ceil(dynamicSize * 1.5);
            
            if(dabCanvas.width !== dabSize) dabCanvas.width = dabCanvas.height = dabSize;
            else dabCtx.clearRect(0,0, dabSize, dabSize);
            
            const center = dabSize / 2;

            let dabR=0, dabG=0, dabB=0, dabA=1;
            if (dabColor.startsWith('rgba')) {
                [dabR, dabG, dabB, dabA] = dabColor.match(/[\d.]+/g)!.map(Number);
            } else if (dabColor.startsWith('#')) {
                dabR = parseInt(dabColor.slice(1, 3), 16);
                dabG = parseInt(dabColor.slice(3, 5), 16);
                dabB = parseInt(dabColor.slice(5, 7), 16);
            }

            if (currentBrushProps.isPattern && currentBrushProps.patternDetails) {
                 const patternCanvas = createScreentonePattern(currentBrushProps.patternDetails.type, currentBrushProps.patternDetails.density, `rgb(${dabR},${dabG},${dabB})`);
                 dabCtx.fillStyle = dabCtx.createPattern(patternCanvas, 'repeat')!;
            } else if (currentBrushProps.shape === 'round' && currentBrushProps.hardness < 1.0) {
                const grad = dabCtx.createRadialGradient(center, center, 0, center, center, dynamicSize / 2);
                grad.addColorStop(0, `rgba(${dabR},${dabG},${dabB},${dabA})`);
                grad.addColorStop(currentBrushProps.hardness, `rgba(${dabR},${dabG},${dabB},${dabA})`);
                grad.addColorStop(1, `rgba(${dabR},${dabG},${dabB},0)`);
                dabCtx.fillStyle = grad;
            } else {
                dabCtx.fillStyle = `rgba(${dabR},${dabG},${dabB},${dabA})`;
            }

            dabCtx.save();
            dabCtx.translate(center, center);
            if (currentBrushProps.shape === 'image' && currentBrushProps.shapeSource) {
                 const tip = loadedAssets[currentBrushProps.shapeSource] || userLoadedTips[currentBrushProps.shapeSource];
                 if (tip) {
                     const tempCanvas = document.createElement('canvas');
                     tempCanvas.width = tip.width; tempCanvas.height = tip.height;
                     const tempCtx = tempCanvas.getContext('2d')!;
                     tempCtx.drawImage(tip, 0, 0);
                     tempCtx.globalCompositeOperation = 'source-in';
                     tempCtx.fillStyle = `rgba(${dabR},${dabG},${dabB},${dabA})`;
                     tempCtx.fillRect(0,0, tip.width, tip.height);
                     dabCtx.drawImage(tempCanvas, -dynamicSize/2, -dynamicSize/2, dynamicSize, dynamicSize);
                 }
            } else if (currentBrushProps.shape === 'square') {
                 dabCtx.fillRect(-dynamicSize/2, -dynamicSize/2, dynamicSize, dynamicSize);
            } else {
                dabCtx.beginPath();
                dabCtx.arc(0, 0, Math.max(0.5, dynamicSize / 2), 0, Math.PI * 2);
                dabCtx.fill();
            }
            dabCtx.restore();
            
            const textureKey = currentBrushProps.texture;
            if (textureKey) {
                // For imported brushes, textureKey is a data URL. For built-ins, it's a key.
                const textureImg = textureKey.startsWith('data:image') ? userLoadedTips[textureKey] || loadedAssets[textureKey] : loadedAssets[textureKey];
                if (textureImg) {
                    dabCtx.globalCompositeOperation = 'destination-in';
                    const pattern = dabCtx.createPattern(textureImg, 'repeat')!;
                    dabCtx.fillStyle = pattern;
                    dabCtx.fillRect(0, 0, dabSize, dabSize);
                }
            }

            ctx.globalAlpha = dynamicOpacity * currentBrushProps.baseOpacity;
            ctx.save();
            ctx.translate(finalX, finalY);
            ctx.rotate(currentBrushProps.angle);
            ctx.drawImage(dabCanvas, -center, -center);
            ctx.restore();
        }
        
        lastPoint.current = { x, y, time };
    }, [activeLayer, primaryTool, currentBrushProps, color, brushSize, brushOpacity, assetsLoaded, userLoadedTips]);

    const pickColor = (x: number, y: number) => {
        const tempCanvas = document.createElement('canvas');
        const container = canvasContainerRef.current;
        if (!container) return;
        tempCanvas.width = container.offsetWidth;
        tempCanvas.height = container.offsetHeight;
        const tempCtx = tempCanvas.getContext('2d', { willReadFrequently: true });
        if (!tempCtx) return;
        
        layers.forEach((layer, index) => {
            if (layer.isVisible) {
                const canvas = canvasRefs.current[index];
                if (canvas) {
                    tempCtx.globalAlpha = layer.opacity;
                    tempCtx.globalCompositeOperation = blendModeToCSS(layer.blendMode) as GlobalCompositeOperation;
                    tempCtx.drawImage(canvas, 0, 0);
                }
            }
        });
        
        const pixel = tempCtx.getImageData(x, y, 1, 1).data;
        const hex = "#" + ("000000" + ((pixel[0] << 16) | (pixel[1] << 8) | pixel[2]).toString(16)).slice(-6);
        setColor(hex);
        setPrimaryTool(previousTool.current);
    };

    const handlePointerDown = useCallback((e: PointerEvent) => {
        if ((e.target as HTMLElement).closest('.controls')) return;
        e.preventDefault();
        const canvas = getActiveCanvas();
        if (!canvas) return;
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (primaryTool === 'eyedropper') {
            pickColor(x, y);
            return;
        }

        if (currentBrushProps.engine) {
            const container = canvasContainerRef.current;
            if (container) {
                const composite = document.createElement('canvas');
                composite.width = container.offsetWidth;
                composite.height = container.offsetHeight;
                const compositeCtx = composite.getContext('2d')!;
                layers.forEach((layer, index) => {
                    if (layer.isVisible) {
                        const canvas = canvasRefs.current[index];
                        if (canvas) {
                            compositeCtx.globalAlpha = layer.opacity;
                            compositeCtx.globalCompositeOperation = blendModeToCSS(layer.blendMode) as GlobalCompositeOperation;
                            compositeCtx.drawImage(canvas, 0, 0);
                        }
                    }
                });
                compositeCanvasRef.current = composite;
            }
        }
        
        carriedColor.current = [0,0,0,0]; // Reset palette knife
        isDrawing.current = true;
        lastPoint.current = { x, y, time: Date.now() };
        draw(e);
    }, [draw, primaryTool, pickColor, currentBrushProps, layers, activeLayer]);

    const handlePointerUp = useCallback(() => {
        if (!isDrawing.current) return;
        isDrawing.current = false;
        lastPoint.current = null;
        if (primaryTool !== 'eyedropper') {
            saveHistory();
        }
        compositeCanvasRef.current = null;
        carriedColor.current = [0,0,0,0];
    }, [saveHistory, primaryTool]);
    
    useEffect(() => {
        const container = canvasContainerRef.current;
        if (!container) return;
        container.addEventListener('pointerdown', handlePointerDown);
        container.addEventListener('pointermove', draw);
        container.addEventListener('pointerup', handlePointerUp);
        container.addEventListener('pointerleave', handlePointerUp);
        container.style.touchAction = 'none';
        return () => {
            container.removeEventListener('pointerdown', handlePointerDown);
            container.removeEventListener('pointermove', draw);
            container.removeEventListener('pointerup', handlePointerUp);
            container.removeEventListener('pointerleave', handlePointerUp);
        };
    }, [handlePointerDown, draw, handlePointerUp]);

    const redrawCanvas = useCallback((canvas: HTMLCanvasElement | null, imageData: ImageData) => {
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.putImageData(imageData, 0, 0);
            }
        }
    }, []);

    const handleUndo = () => {
        if (!activeLayer || activeLayer.historyIndex <= 0) return;
        const newHistoryIndex = activeLayer.historyIndex - 1;
        setLayers(prev => prev.map((l, i) => i === activeLayerIndex ? { ...l, historyIndex: newHistoryIndex } : l));
        redrawCanvas(getActiveCanvas(), activeLayer.history[newHistoryIndex]);
    };

    const handleRedo = () => {
        if (!activeLayer || activeLayer.historyIndex >= activeLayer.history.length - 1) return;
        const newHistoryIndex = activeLayer.historyIndex + 1;
        setLayers(prev => prev.map((l, i) => i === activeLayerIndex ? { ...l, historyIndex: newHistoryIndex } : l));
        redrawCanvas(getActiveCanvas(), activeLayer.history[newHistoryIndex]);
    };
    
    const handleClearCanvas = () => {
        const canvas = getActiveCanvas();
        if (canvas) {
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                saveHistory();
            }
        }
    };
    
    const handleSaveImage = () => {
        const tempCanvas = document.createElement('canvas');
        const container = canvasContainerRef.current;
        if (!container) return;
        tempCanvas.width = container.offsetWidth;
        tempCanvas.height = container.offsetHeight;
        const tempCtx = tempCanvas.getContext('2d');
        if (!tempCtx) return;
        
        tempCtx.fillStyle = 'white';
        tempCtx.fillRect(0,0, tempCanvas.width, tempCanvas.height);

        layers.forEach((layer, index) => {
            if (layer.isVisible) {
                const canvas = canvasRefs.current[index];
                if (canvas) {
                    tempCtx.globalAlpha = layer.opacity;
                    tempCtx.globalCompositeOperation = blendModeToCSS(layer.blendMode) as GlobalCompositeOperation;
                    tempCtx.drawImage(canvas, 0, 0);
                }
            }
        });

        const link = document.createElement('a');
        link.download = 'manga-studio-drawing.png';
        link.href = tempCanvas.toDataURL('image/png');
        link.click();
    };

    const addLayer = () => {
        const newLayer: Layer = { id: Date.now(), name: `Layer ${layers.length + 1}`, isVisible: true, opacity: 1, blendMode: 'source-over', history: [], historyIndex: -1, };
        setLayers(prev => [...prev, newLayer]);
        setActiveLayerIndex(layers.length);
    };

    const deleteLayer = (index: number) => {
        if (layers.length <= 1) return;
        setLayers(prev => prev.filter((_, i) => i !== index));
        if (activeLayerIndex >= index) {
            setActiveLayerIndex(Math.max(0, activeLayerIndex - 1));
        }
    };

    const selectLayer = (index: number) => setActiveLayerIndex(index);
    
    const updateLayerProperty = <K extends keyof Layer>(index: number, property: K, value: Layer[K]) => {
        setLayers(prev => prev.map((layer, i) => i === index ? { ...layer, [property]: value } : layer));
    };
    
    return (
        <div className="flex w-screen h-screen font-sans text-gray-800 controls">
            <LeftToolbar tool={primaryTool} setTool={setPrimaryTool} />
            <div className="flex-grow flex flex-col">
                <TopBar
                    brushSize={brushSize} setBrushSize={setBrushSize}
                    brushOpacity={brushOpacity} setBrushOpacity={setBrushOpacity}
                    handleUndo={handleUndo} handleRedo={handleRedo}
                    handleClearCanvas={handleClearCanvas} handleSaveImage={handleSaveImage}
                />
                <main className="flex-grow flex p-2 bg-[var(--bg-dark)]">
                    <div ref={canvasContainerRef} className="flex-grow relative checkerboard rounded-md shadow-inner overflow-hidden isolate">
                        {layers.map((layer, index) => (
                            <canvas
                                key={layer.id}
                                ref={el => { if(el) canvasRefs.current[index] = el; }}
                                width={canvasContainerRef.current?.offsetWidth || 1200}
                                height={canvasContainerRef.current?.offsetHeight || 800}
                                className="absolute top-0 left-0 pointer-events-none"
                                style={{ 
                                    opacity: layer.opacity, 
                                    visibility: layer.isVisible ? 'visible' : 'hidden',
                                    mixBlendMode: blendModeToCSS(layer.blendMode) as any,
                                    zIndex: index,
                                    cursor: primaryTool === 'eyedropper' ? 'crosshair' : 'none'
                                }}
                            />
                        ))}
                         {!assetsLoaded && (
                            <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-bold">
                                Loading Brushes...
                            </div>
                        )}
                    </div>
                </main>
            </div>
            <RightPanel
                color={color} setColor={setColor}
                activeBrush={activeBrush} 
                setActiveBrush={(brush) => {
                    setActiveBrush(brush);
                    setBrushSettings({}); // Reset overrides when changing brush
                }}
                brushSettings={brushSettings} setBrushSettings={setBrushSettings}
                brushLibrary={brushLibrary}
                onImportBrush={() => setImportModalOpen(true)}
                layers={layers} activeLayerIndex={activeLayerIndex} addLayer={addLayer} deleteLayer={deleteLayer}
                selectLayer={selectLayer} updateLayerProperty={updateLayerProperty}
            />
            <ImportBrushModal
                isOpen={isImportModalOpen}
                onClose={() => setImportModalOpen(false)}
                onCreateBrush={handleCreateBrush}
            />
        </div>
    );
};

export default App;