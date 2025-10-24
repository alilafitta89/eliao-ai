
import React, { useRef, useEffect, useState } from 'react';

interface PaintCanvasProps {
    imageSrc: string;
}

const PaintCanvas: React.FC<PaintCanvasProps> = ({ imageSrc }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (canvas) {
            const context = canvas.getContext('2d');
            if (context) {
                // Clear canvas for new image
                context.clearRect(0, 0, canvas.width, canvas.height);
            }
        }
    }, [imageSrc]);

    const startDrawing = (event: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext('2d');
        if (!context) return;

        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        context.beginPath();
        context.moveTo(x, y);
        setIsDrawing(true);
    };

    const draw = (event: React.MouseEvent<HTMLCanvasElement>) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext('2d');
        if (!context) return;
        
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        context.lineTo(x, y);
        context.strokeStyle = 'rgba(255, 0, 0, 0.7)';
        context.lineWidth = 15;
        context.lineCap = 'round';
        context.lineJoin = 'round';
        context.stroke();
    };

    const stopDrawing = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const context = canvas.getContext('2d');
        if (!context) return;

        context.closePath();
        setIsDrawing(false);
    };

    return (
        <div className="relative w-full aspect-square border border-d6b773/50 rounded-2xl overflow-hidden">
            <img src={imageSrc} alt="Base for painting" className="absolute inset-0 w-full h-full object-contain" />
            <canvas
                ref={canvasRef}
                width={512}
                height={512}
                className="absolute inset-0 w-full h-full cursor-crosshair"
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
            />
             <div className="absolute bottom-2 left-2 right-2 text-center text-xs bg-black/50 text-white p-1 rounded">
                ارسم على المنطقة التي تريد تعديلها. لم يتم توصيل هذه الميزة بالكامل بعد.
            </div>
        </div>
    );
};

export default PaintCanvas;
