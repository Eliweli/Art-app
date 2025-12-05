import React from 'react';
import type { PrimaryTool } from '../types';
import { BrushIcon, EraserIcon, EyedropperIcon } from './icons';

interface LeftToolbarProps {
    tool: PrimaryTool;
    setTool: (tool: PrimaryTool) => void;
}

const tools: { id: PrimaryTool; name: string; icon: React.FC<{className?: string}> }[] = [
    { id: 'brush', name: 'Brush', icon: BrushIcon },
    { id: 'eraser', name: 'Eraser', icon: EraserIcon },
    { id: 'eyedropper', name: 'Eyedropper', icon: EyedropperIcon },
];

const LeftToolbar: React.FC<LeftToolbarProps> = ({ tool, setTool }) => {
    return (
        <aside className="w-14 h-full bg-[var(--panel-bg)] p-1 flex flex-col items-center gap-1 border-r border-[var(--border-color)]">
            {tools.map(t => (
                <button
                    key={t.id}
                    title={t.name}
                    onClick={() => setTool(t.id)}
                    className={`w-11 h-11 flex items-center justify-center rounded-md transition-colors ${
                        tool === t.id
                            ? 'bg-[var(--accent-blue)] text-white'
                            : 'text-[var(--text-dark)] hover:bg-[#555] hover:text-white'
                    }`}
                >
                    <t.icon className="w-6 h-6" />
                </button>
            ))}
        </aside>
    );
};

export default LeftToolbar;
