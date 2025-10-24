

import React, { useState, useCallback, useEffect } from 'react';
import { GoogleGenAI, Modality } from "@google/genai";
import { ToolFunction, ClothingItem } from './types';
import Panel from './components/Panel';
import Button from './components/Button';
import ImageUpload from './components/ImageUpload';
import PaintCanvas from './components/PaintCanvas';
import SunIcon from './components/icons/SunIcon';
import MoonIcon from './components/icons/MoonIcon';

const functionTools: { id: ToolFunction; label: string }[] = [
    { id: 'OUTFIT_TRANSFER', label: 'تغيير الملابس' },
    { id: 'MULTI_ANGLE', label: 'توليد زوايا متعددة' },
    { id: 'FACE_ENHANCE', label: 'تحسين الوجه' },
    { id: 'SKETCH_TO_REAL', label: 'تحويل رسمة إلى صورة حقيقية' },
    { id: 'PAINT_EDIT', label: 'بينت (Paint Edit Mode)' },
];

const aspectRatios: { id: string; label: string }[] = [
    { id: 'ORIGINAL', label: 'نسبة الصورة الأصلية' },
    { id: 'SQUARE', label: 'مربع (1:1)' },
    { id: 'LANDSCAPE', label: 'أفقي (16:9)' },
    { id: 'PORTRAIT', label: 'عمودي (9:16)' },
    { id: 'WIDE', label: 'عريض (4:3)' },
    { id: 'TALL', label: 'طويل (3:4)' },
];

const aspectRatioMap: { [key: string]: string } = {
    SQUARE: '1:1',
    LANDSCAPE: '16:9',
    PORTRAIT: '9:16',
    WIDE: '4:3',
    TALL: '3:4',
};

// Helper function to find the greatest common divisor
const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

const App: React.FC = () => {
    const [theme, setTheme] = useState<'light' | 'dark'>('dark');
    const [activeFunction, setActiveFunction] = useState<ToolFunction>('OUTFIT_TRANSFER');
    const [originalImage, setOriginalImage] = useState<string | null>(null);
    const [clothingItems, setClothingItems] = useState<ClothingItem[]>([]);
    const [sketchImage, setSketchImage] = useState<string | null>(null);
    const [styleImages, setStyleImages] = useState<string[]>([]);
    const [textInput, setTextInput] = useState('');
    const [aspectRatio, setAspectRatio] = useState<string>('SQUARE');
    const [originalImageAspectRatio, setOriginalImageAspectRatio] = useState<string | null>(null);
    const [resultImage, setResultImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [draggedItemId, setDraggedItemId] = useState<number | null>(null);
    const [dragOverItemId, setDragOverItemId] = useState<number | null>(null);
    
    useEffect(() => {
        if (theme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    }, [theme]);

    const toggleTheme = () => {
        setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
    };

    const fileToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = error => reject(error);
        });
    };
    
    const handleImageUpload = async (file: File, setImage: React.Dispatch<React.SetStateAction<string | null>>, isOriginal = false) => {
        const base64 = await fileToBase64(file);
        setImage(base64);

        if (isOriginal) {
            const img = new Image();
            img.onload = () => {
                const w = img.naturalWidth;
                const h = img.naturalHeight;
                if (w > 0 && h > 0) {
                    const divisor = gcd(w, h);
                    setOriginalImageAspectRatio(`${w / divisor}:${h / divisor}`);
                    setAspectRatio('ORIGINAL');
                } else {
                    setOriginalImageAspectRatio(null);
                }
            };
            img.onerror = () => {
                setOriginalImageAspectRatio(null);
            };
            img.src = base64;
        }
    };

    const handleMultipleClothingImageUpload = async (files: File[]) => {
        const newItems = await Promise.all(
            files.map(async file => ({
                id: Date.now() + Math.random(),
                image: await fileToBase64(file),
                description: '',
            }))
        );
        setClothingItems(prev => [...prev, ...newItems]);
    };
    
    const handleClothingDescriptionChange = (description: string, id: number) => {
        setClothingItems(items => items.map(item => item.id === id ? { ...item, description } : item));
    };

    const removeClothingItem = (id: number) => {
        setClothingItems(items => items.filter(item => item.id !== id));
    };

    const handleStyleImageUpload = async (files: File[]) => {
        const newImages = await Promise.all(
            files.map(file => fileToBase64(file))
        );
        setStyleImages(prev => [...prev, ...newImages]);
    };

    const removeStyleImage = (indexToRemove: number) => {
        setStyleImages(prev => prev.filter((_, index) => index !== indexToRemove));
    };

    // FIX: Extracted inline function to a dedicated handler for better type safety.
    const handleSketchImageUpload = (files: File[]) => {
        if (files[0]) {
            handleImageUpload(files[0], setSketchImage);
        }
    };
    
    const handleDragStart = (id: number) => {
        setDraggedItemId(id);
    };

    const handleDragOver = (e: React.DragEvent, id: number) => {
        e.preventDefault();
        if (id !== dragOverItemId) {
            setDragOverItemId(id);
        }
    };

    const handleDrop = (id: number) => {
        if (draggedItemId === null || draggedItemId === id) {
            setDraggedItemId(null);
            setDragOverItemId(null);
            return;
        }
        
        const itemsCopy = [...clothingItems];
        const draggedItemIndex = itemsCopy.findIndex(item => item.id === draggedItemId);
        const targetItemIndex = itemsCopy.findIndex(item => item.id === id);

        if (draggedItemIndex !== -1 && targetItemIndex !== -1) {
            const [draggedItem] = itemsCopy.splice(draggedItemIndex, 1);
            itemsCopy.splice(targetItemIndex, 0, draggedItem);
            setClothingItems(itemsCopy);
        }

        setDraggedItemId(null);
        setDragOverItemId(null);
    };

    const handleDragLeave = () => {
        setDragOverItemId(null);
    };

    const handleDragEnd = () => {
        setDraggedItemId(null);
        setDragOverItemId(null);
    };


    const executeGeneration = useCallback(async () => {
        if (!process.env.API_KEY) {
            setError("API key not configured.");
            return;
        }
        if (aspectRatio === 'ORIGINAL' && !originalImage) {
            setError('الرجاء رفع الصورة الأصلية لاستخدام نسبة أبعادها.');
            return;
        }
        if (!originalImage && activeFunction !== 'SKETCH_TO_REAL') {
            setError('الرجاء رفع الصورة الأصلية أولاً.');
            return;
        }
        
        setIsLoading(true);
        setError(null);
        setResultImage(null);

        try {
            const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
            const parts: any[] = [];
            let promptText = ``;

            // Common prompt rules
            let selectedAspectRatio = aspectRatioMap[aspectRatio];
            if (aspectRatio === 'ORIGINAL') {
                selectedAspectRatio = originalImageAspectRatio || '1:1';
            }
            const baseRules = `The highest priority is to preserve the person from the original image. You MUST use the exact face and body shape from the original image without any modifications. Do not alter their identity in any way. All generated content must seamlessly integrate with the original person. Maintain consistent lighting and skin tone from the original image. The output image MUST have an aspect ratio of ${selectedAspectRatio}. Do not crop the main subject (the person) unnaturally to fit the new aspect ratio; intelligently extend or adjust the background to compose the scene beautifully. Ensure realism, perspective, and natural physics.`;

            switch (activeFunction) {
                case 'OUTFIT_TRANSFER':
                    if (clothingItems.length === 0) {
                        throw new Error('الرجاء رفع صورة ملابس واحدة على الأقل.');
                    }
                    promptText = `Your primary task is a complete outfit replacement. The first image is the person. You must completely and entirely remove all original clothing from the person and replace it with the new clothing items provided in the subsequent images and descriptions. The new outfit must be seamlessly and realistically adapted to the person's pose and body shape, including all necessary folds, shadows, and lighting to create a photorealistic result. Do not leave any part of the original outfit visible. ${baseRules}\nUser instructions for overall style: ${textInput}`;
                    parts.push({ inlineData: { mimeType: 'image/jpeg', data: originalImage!.split(',')[1] } });
                    clothingItems.forEach(item => {
                        if (item.image) {
                           parts.push({ inlineData: { mimeType: 'image/jpeg', data: item.image.split(',')[1] } });
                           if (item.description) {
                               parts.push({ text: `Clothing description: ${item.description}` });
                           }
                        }
                    });
                    break;

                case 'MULTI_ANGLE':
                    promptText = `Generate a new image of the person from a different angle or pose as described: "${textInput}". Preserve their identity, clothing, and body shape exactly. ${baseRules}`;
                    parts.push({ inlineData: { mimeType: 'image/jpeg', data: originalImage!.split(',')[1] } });
                    break;
                
                case 'FACE_ENHANCE':
                    promptText = `Automatically detect the face in the image and generate a high-resolution, hyper-realistic close-up portrait (face and neck). Enhance details like skin pores, hair strands, and eye reflections. ${baseRules}`;
                    parts.push({ inlineData: { mimeType: 'image/jpeg', data: originalImage!.split(',')[1] } });
                    break;
                
                case 'SKETCH_TO_REAL':
                    if (!sketchImage && styleImages.length === 0) {
                        throw new Error('الرجاء رفع صورة الرسمة أو صور مرجعية للستايل.');
                    }
                    promptText = `Generate a photorealistic image.`;
                    if (sketchImage) {
                         promptText += ` Use the provided line-art/sketch image as the primary guide for pose and composition.`;
                    }
                    if (styleImages.length > 0) {
                        promptText += ` Use the subsequent images as style references for textures, colors, and overall aesthetic.`;
                    }
                    promptText += ` Use the following text to describe the desired final image, including style, environment, lighting, and mood: "${textInput}". ${baseRules}`;
                    
                    if (sketchImage) {
                        parts.push({ inlineData: { mimeType: 'image/jpeg', data: sketchImage.split(',')[1] } });
                    }
                    styleImages.forEach(img => {
                        parts.push({ inlineData: { mimeType: 'image/jpeg', data: img.split(',')[1] } });
                    });
                    break;
                
                case 'PAINT_EDIT':
                    // This is a placeholder for Paint Edit logic. A mask image would be needed.
                    promptText = `Modify only the painted/masked area of the image according to the description: "${textInput}". Keep the rest of the image completely untouched. ${baseRules}`;
                    parts.push({ inlineData: { mimeType: 'image/jpeg', data: originalImage!.split(',')[1] } });
                    // In a real implementation, a second part with the mask would be added.
                    // parts.push({ inlineData: { mimeType: 'image/png', data: maskImageBase64 } });
                    break;
            }
            
            parts.push({ text: promptText });

            const response = await ai.models.generateContent({
              model: 'gemini-2.5-flash-image',
              contents: { parts: parts },
              config: { responseModalities: [Modality.IMAGE] },
            });
            
            let finalImage: string | null = null;
            for (const part of response.candidates?.[0]?.content.parts ?? []) {
                if (part.inlineData) {
                    finalImage = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
                    break;
                }
            }

            if (finalImage) {
                setResultImage(finalImage);
            } else {
                throw new Error("لم يتم العثور على صورة في استجابة النموذج.");
            }

        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع.');
        } finally {
            setIsLoading(false);
        }
    }, [activeFunction, originalImage, clothingItems, sketchImage, styleImages, textInput, aspectRatio, originalImageAspectRatio]);
    
    const renderFunctionInputs = () => {
        switch (activeFunction) {
            case 'OUTFIT_TRANSFER':
                return (
                    <div className="space-y-4 mt-4">
                        <h3 className="text-[#a8c7d8] dark:text-[#f2d58c] text-lg">صور الملابس</h3>
                        <ImageUpload
                            id="clothing-upload"
                            onImageUpload={handleMultipleClothingImageUpload}
                            label="رفع صور الملابس (يمكن اختيار أكثر من صورة)"
                            multiple
                        />
                         {clothingItems.length > 0 && (
                             <div className="space-y-3 pt-2 max-h-60 overflow-y-auto pr-2">
                                {clothingItems.map((item) => (
                                    <div 
                                        key={item.id} 
                                        draggable
                                        onDragStart={() => handleDragStart(item.id)}
                                        onDragOver={(e) => handleDragOver(e, item.id)}
                                        onDrop={() => handleDrop(item.id)}
                                        onDragEnd={handleDragEnd}
                                        onDragLeave={handleDragLeave}
                                        className={`p-2 border rounded-xl flex items-center gap-2 transition-all group ${
                                            draggedItemId === item.id ? 'opacity-50 scale-95 shadow-lg' : 'opacity-100'
                                        } ${
                                            dragOverItemId === item.id && draggedItemId !== item.id ? 'border-d6b773 ring-2 ring-[#f2d58c]' : 'border-d6b773/30'
                                        }`}
                                    >
                                        <div className="flex-shrink-0 cursor-grab text-gray-400 dark:text-gray-500 group-hover:text-gray-600 dark:group-hover:text-gray-300">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h.01M12 12h.01M19 12h.01M5 6h.01M12 6h.01M19 6h.01M5 18h.01M12 18h.01M19 18h.01" />
                                            </svg>
                                        </div>
                                        <img src={item.image!} alt={`Clothing item`} className="w-16 h-16 object-contain rounded-md bg-white/10 dark:bg-black/10 flex-shrink-0" />
                                        <input
                                            type="text"
                                            value={item.description}
                                            onChange={(e) => handleClothingDescriptionChange(e.target.value, item.id)}
                                            placeholder={`وصف القطعة (اختياري)`}
                                            className="flex-grow bg-white/30 dark:bg-black/30 p-2 rounded-md border border-d6b773/50 focus:ring-[#f2d58c] focus:border-[#f2d58c] text-gray-800 dark:text-gray-200"
                                        />
                                        <button onClick={() => removeClothingItem(item.id)} className="p-2 rounded-full text-gray-500 hover:bg-red-500/20 hover:text-red-400 transition-colors flex-shrink-0" aria-label={`Remove clothing item`}>
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                ))}
                             </div>
                        )}
                    </div>
                );
            case 'SKETCH_TO_REAL':
                return (
                    <div className="space-y-4 mt-4">
                         <ImageUpload id="sketch-upload" onImageUpload={handleSketchImageUpload} label="الرسمة (Line-art)" />
                         <ImageUpload id="style-upload" onImageUpload={handleStyleImageUpload} label="صور مرجع الستايل (اختياري)" multiple />
                         {styleImages.length > 0 && (
                            <div className="grid grid-cols-3 gap-2 pt-2">
                                {styleImages.map((img, index) => (
                                    <div key={index} className="relative group">
                                        <img src={img} alt={`Style reference ${index + 1}`} className="w-full h-auto object-cover rounded-md" />
                                        <button 
                                            onClick={() => removeStyleImage(index)}
                                            className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                            aria-label={`Remove style image ${index + 1}`}
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                ))}
                            </div>
                         )}
                    </div>
                );
            case 'PAINT_EDIT':
                return (
                    <div className="mt-4">
                        {originalImage ? (
                           <PaintCanvas imageSrc={originalImage} />
                        ) : (
                           <p className="text-center text-gray-500 dark:text-gray-400">ارفع الصورة الأصلية لتفعيل وضع التعديل</p>
                        )}
                    </div>
                );
            default:
                return null;
        }
    };
    
    const base64ToBlob = (base64: string, mimeType: string): Blob => {
        const byteCharacters = atob(base64.split(',')[1]);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
            byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        return new Blob([byteArray], { type: mimeType });
    };

    const downloadImage = () => {
        if (!resultImage) return;
        const mimeType = resultImage.split(';')[0].split(':')[1];
        const blob = base64ToBlob(resultImage, mimeType);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `ai_image_lab_result_${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const viewFullSize = () => {
        if (!resultImage) return;
        const mimeType = resultImage.split(';')[0].split(':')[1];
        const blob = base64ToBlob(resultImage, mimeType);
        const url = URL.createObjectURL(blob);
        window.open(url, '_blank');
    };


    return (
        <div className="min-h-screen w-full text-white transition-colors duration-300">
            {/* Background */}
            <div className="fixed inset-0 -z-10 bg-gradient-to-br from-[#f5f8fa] via-[#a8c7d8] to-[#1f4b5a] dark:from-[#10252e] dark:via-[#1f4b5a] dark:to-[#000]"></div>

            <header className="p-4 flex justify-between items-center backdrop-blur-sm bg-white/10 dark:bg-black/10">
                <h1 className="text-2xl font-bold text-[#d6b773] text-shadow-gold">AI Image Lab</h1>
                <button onClick={toggleTheme} className="p-2 rounded-full bg-white/20 dark:bg-black/20 hover:bg-white/30 dark:hover:bg-black/30 transition">
                    {theme === 'light' ? <MoonIcon /> : <SunIcon />}
                </button>
            </header>

            <main className="p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Panel */}
                <Panel className="lg:col-span-4">
                    <h2 className="text-xl font-semibold text-[#d6b773] text-shadow-gold mb-4">الصورة الأصلية</h2>
                    {/* FIX: Explicitly type the `files` parameter in the inline function to ensure type safety. */}
                    <ImageUpload id="original-image-upload" onImageUpload={(files: File[]) => files[0] && handleImageUpload(files[0], setOriginalImage, true)} label="رفع الصورة الأساسية" />
                    
                    <h2 className="text-xl font-semibold text-[#d6b773] text-shadow-gold mt-6 mb-4">الوظائف</h2>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 gap-2">
                        {functionTools.map(tool => (
                             <button
                                key={tool.id}
                                onClick={() => setActiveFunction(tool.id)}
                                className={`p-3 text-sm rounded-2xl transition-all duration-300 ease-in-out border border-transparent ${activeFunction === tool.id 
                                    ? 'bg-gradient-to-br from-[#1f4b5a] via-[#2b6272] to-[#d6b773] text-white shadow-[0_0_15px_rgba(214,183,115,0.4)] scale-105' 
                                    : 'bg-white/20 dark:bg-black/20 text-[#1f4b5a] dark:text-[#a8c7d8] hover:border-d6b773/50'}`}
                            >
                                {tool.label}
                            </button>
                        ))}
                    </div>
                    {renderFunctionInputs()}
                </Panel>
                
                {/* Center Controls */}
                <div className="lg:col-span-3 flex flex-col gap-4 sticky top-4">
                   <Panel>
                        <h2 className="text-xl font-semibold text-[#d6b773] text-shadow-gold mb-4">الوصف والتعديلات</h2>
                        <textarea
                            value={textInput}
                            onChange={(e) => setTextInput(e.target.value)}
                            placeholder="اكتب تعليماتك هنا..."
                            rows={8}
                            className="w-full bg-white/30 dark:bg-black/30 p-3 rounded-xl border border-d6b773/50 focus:ring-[#f2d58c] focus:border-[#f2d58c] text-gray-800 dark:text-gray-200"
                        />
                   </Panel>
                    <Panel className="flex flex-col gap-4">
                        <div>
                             <label htmlFor="aspect-ratio" className="block mb-2 text-lg text-[#a8c7d8] dark:text-[#f2d58c]">نسبة الأبعاد</label>
                             <select
                                id="aspect-ratio"
                                value={aspectRatio}
                                onChange={(e) => setAspectRatio(e.target.value)}
                                className="w-full bg-white/30 dark:bg-black/30 p-3 rounded-xl border border-d6b773/50 focus:ring-[#f2d58c] focus:border-[#f2d58c] text-gray-800 dark:text-gray-200"
                             >
                                {aspectRatios.map(ratio => (
                                    <option 
                                        key={ratio.id} 
                                        value={ratio.id}
                                        disabled={ratio.id === 'ORIGINAL' && !originalImage}
                                    >
                                        {ratio.id === 'ORIGINAL' && originalImageAspectRatio 
                                            ? `${ratio.label} (${originalImageAspectRatio})`
                                            : ratio.label}
                                    </option>
                                ))}
                             </select>
                        </div>
                        <Button onClick={executeGeneration} disabled={isLoading}>
                            {isLoading ? 'جاري التنفيذ...' : 'ابدأ التنفيذ'}
                        </Button>
                   </Panel>
                </div>
                
                {/* Right Panel */}
                <Panel className="lg:col-span-5">
                    <h2 className="text-xl font-semibold text-[#d6b773] text-shadow-gold mb-4">نتائج التعديل</h2>
                    <div className="aspect-square bg-white/10 dark:bg-black/20 rounded-2xl flex items-center justify-center border-2 border-dashed border-d6b773/30">
                        {isLoading && <div className="text-[#f2d58c]">جاري التحميل...</div>}
                        {error && <div className="text-red-400 p-4 text-center">{error}</div>}
                        {resultImage && !isLoading && (
                            <div className="relative w-full h-full p-2">
                                <img src={resultImage} alt="Generated result" className="w-full h-full object-contain rounded-xl" />
                                <div className="absolute inset-0 flex items-center justify-center text-white/20 text-4xl font-bold select-none pointer-events-none -rotate-12">
                                    AI Image Lab
                                </div>
                            </div>
                        )}
                         {!isLoading && !resultImage && !error && <div className="text-center text-gray-600 dark:text-gray-400">ستظهر النتيجة هنا</div>}
                    </div>
                     {resultImage && (
                        <div className="mt-4 flex gap-4">
                            <Button onClick={downloadImage} className="flex-1">تحميل الصورة</Button>
                            <Button onClick={viewFullSize} className="flex-1">عرض بالحجم الكامل</Button>
                        </div>
                    )}
                </Panel>
            </main>
        </div>
    );
};

export default App;