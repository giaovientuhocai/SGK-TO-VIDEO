import React from 'react';
import { DownloadIcon, EyeIcon, PhotoIcon } from './icons';

type ActiveTab = 'textbook' | 'animation';

interface ImagePreviewProps {
    generatedImages: { textbook: string | null; animation: string | null };
    activeTab: ActiveTab;
    setActiveTab: (tab: ActiveTab) => void;
    isLoading: boolean;
    onPreview: () => void;
}

export const ImagePreview: React.FC<ImagePreviewProps> = ({ generatedImages, activeTab, setActiveTab, isLoading, onPreview }) => {
    
    const activeImageBase64 = generatedImages[activeTab];
    const hasGeneratedImages = generatedImages.textbook || generatedImages.animation;

    const handleDownload = () => {
        if (!activeImageBase64) return;
        const link = document.createElement('a');
        link.href = `data:image/png;base64,${activeImageBase64}`;
        link.download = `processed-image-${activeTab}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const TabButton: React.FC<{tab: ActiveTab, label: string}> = ({tab, label}) => (
        <button
            onClick={() => setActiveTab(tab)}
            className={`w-1/2 py-2 text-sm font-semibold rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-sky-500 ${
                activeTab === tab ? 'bg-sky-600 text-white' : 'bg-transparent text-slate-400 hover:bg-slate-700'
            }`}
        >
            {label}
        </button>
    );

    return (
        <div className="w-full bg-slate-800/50 p-4 rounded-lg shadow-lg flex flex-col justify-between aspect-[16/9] relative overflow-hidden">
             <div className="flex-grow flex items-center justify-center relative min-h-0">
                {isLoading && (
                    <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm flex flex-col items-center justify-center z-20">
                        <svg className="animate-spin h-10 w-10 text-sky-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <p className="mt-4 text-slate-300">Đang tạo 2 phiên bản ảnh...</p>
                    </div>
                )}
                {activeImageBase64 ? (
                    <>
                        <img src={`data:image/png;base64,${activeImageBase64}`} alt={`Processed output - ${activeTab}`} className="max-h-full max-w-full object-contain rounded-md" />
                        <div className="absolute top-0 right-0 m-2 flex items-center gap-2 z-10">
                            <button onClick={onPreview} className="p-2 bg-slate-700/80 text-white rounded-full hover:bg-slate-600 transition-colors" aria-label="Xem ảnh">
                                <EyeIcon />
                            </button>
                            <button onClick={handleDownload} className="p-2 bg-slate-700/80 text-white rounded-full hover:bg-slate-600 transition-colors" aria-label="Tải ảnh về">
                                <DownloadIcon />
                            </button>
                        </div>
                    </>
                ) : !isLoading && (
                    <div className="text-center text-slate-500">
                        <PhotoIcon />
                        <p className="mt-2">Ảnh sau khi xử lý sẽ hiện ở đây</p>
                        <p className="text-sm">(Tỉ lệ khung hình 16:9)</p>
                    </div>
                )}
            </div>

            {hasGeneratedImages && !isLoading && (
                 <div className="flex-shrink-0 pt-3">
                    <div className="flex w-full max-w-sm mx-auto justify-center bg-slate-900/50 p-1 rounded-lg">
                        <TabButton tab="textbook" label="Sách giáo khoa" />
                        <TabButton tab="animation" label="Hoạt hình 3D" />
                    </div>
                </div>
            )}
        </div>
    );
};