
import React, { useState, useCallback } from 'react';
import { UploadIcon, TrashIcon } from './icons';

interface ImageUploaderProps {
    onImageUpload: (file: File) => void;
    onClearImage: () => void;
    uploadedImage: string | null;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ onImageUpload, onClearImage, uploadedImage }) => {
    const [isDragging, setIsDragging] = useState(false);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            onImageUpload(e.target.files[0]);
        }
    };

    const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
    }, []);

    const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            onImageUpload(e.dataTransfer.files[0]);
        }
    }, [onImageUpload]);

    return (
        <div className="w-full bg-slate-800/50 p-4 rounded-lg shadow-lg flex flex-col items-center justify-center aspect-video relative">
            {uploadedImage ? (
                <>
                    <img src={uploadedImage} alt="Uploaded textbook page" className="max-h-full max-w-full object-contain rounded-md" />
                    <button
                        onClick={onClearImage}
                        className="absolute top-3 right-3 p-2 bg-red-600/80 text-white rounded-full hover:bg-red-700 transition-colors"
                        aria-label="Xóa ảnh"
                    >
                        <TrashIcon />
                    </button>
                </>
            ) : (
                <div
                    onDragEnter={handleDragEnter}
                    onDragLeave={handleDragLeave}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    className={`w-full h-full border-2 border-dashed rounded-lg flex flex-col items-center justify-center text-center p-4 transition-colors ${
                        isDragging ? 'border-sky-500 bg-sky-900/20' : 'border-slate-600 hover:border-slate-500'
                    }`}
                >
                    <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                        <UploadIcon />
                        <p className="mt-2 text-slate-300">
                            <span className="font-semibold text-sky-400">Kéo thả ảnh</span> hoặc nhấn để tải lên
                        </p>
                        <p className="text-xs text-slate-500">PNG, JPG, WEBP</p>
                    </label>
                    <input id="file-upload" name="file-upload" type="file" className="sr-only" onChange={handleFileChange} accept="image/png, image/jpeg, image/webp" />
                </div>
            )}
        </div>
    );
};
