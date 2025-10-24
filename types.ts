
export type ToolFunction = 'OUTFIT_TRANSFER' | 'MULTI_ANGLE' | 'FACE_ENHANCE' | 'SKETCH_TO_REAL' | 'PAINT_EDIT' | 'IMAGE_GENERATION' | 'CLOTHING_MASK';

export interface ClothingItem {
    id: number;
    image: string | null;
    description: string;
}
