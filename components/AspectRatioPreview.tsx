import React from 'react';

interface AspectRatioPreviewProps {
    imageSrc: string;
    aspectRatio: string; // e.g., "16:9", "1:1"
}

const AspectRatioPreview: React.FC<AspectRatioPreviewProps> = ({ imageSrc, aspectRatio }) => {
    const [width, height] = aspectRatio.split(':').map(Number);
    const style = {
        aspectRatio: `${width} / ${height}`
    };

    return (
        <div className="w-full h-full p-2 flex items-center justify-center">
            <div style={style} className="w-full h-full max-w-full max-h-full bg-black/30 border-2 border-dashed border-[#f2d58c] rounded-xl overflow-hidden relative transition-all duration-300">
                <img src={imageSrc} alt="Preview" className="w-full h-full object-contain" />
                <div className="absolute inset-0 ring-4 ring-inset ring-[#f2d58c]/50 pointer-events-none"></div>
                <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                    معاينة نسبة الأبعاد: {aspectRatio}
                </div>
            </div>
        </div>
    );
};

export default AspectRatioPreview;
