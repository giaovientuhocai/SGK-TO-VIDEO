import React, { useState, useCallback, useRef, useEffect } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { CharacterInput } from './components/CharacterInput';
import { translateText, describeImageForVideoPrompt, extractDialogueFromImage } from './services/geminiService';
import { Character, ExtractedDialogue } from './types';
import { PlusIcon, SparklesIcon, TrashIcon, StopIcon, ArrowPathIcon, ClipboardIcon, CheckIcon, ChatBubbleBottomCenterTextIcon, KeyIcon } from './components/icons';

const App: React.FC = () => {
    // API Key State
    const [apiKey, setApiKey] = useState('');
    const [apiKeyHistory, setApiKeyHistory] = useState<string[]>([]);
    const [isKeySaved, setIsKeySaved] = useState(false);
    const [showKeySavedMessage, setShowKeySavedMessage] = useState(false);

    // App State
    const [uploadedImage, setUploadedImage] = useState<string | null>(null);
    const [characters, setCharacters] = useState<Character[]>([]);
    const [vietnamesePrompt, setVietnamesePrompt] = useState<string>('');
    const [englishPrompt, setEnglishPrompt] = useState<string>('');
    const [isTranslating, setIsTranslating] = useState<boolean>(false);
    const [isGeneratingPrompt, setIsGeneratingPrompt] = useState<boolean>(false);
    const [copiedPrompt, setCopiedPrompt] = useState<'vietnamese' | 'english' | null>(null);
    const [extractedDialogues, setExtractedDialogues] = useState<ExtractedDialogue[]>([]);
    const [isAnalyzingDialogue, setIsAnalyzingDialogue] = useState<boolean>(false);
    const [videoStyle, setVideoStyle] = useState<'textbook_illustration' | '3d_animation' | 'realistic'>('textbook_illustration');
    const [staticCamera, setStaticCamera] = useState<boolean>(true);
    const [additionalPrompt, setAdditionalPrompt] = useState<string>('');

    const translationTimeoutRef = useRef<number | null>(null);

    useEffect(() => {
        // Load history
        const savedHistory = localStorage.getItem('gemini_api_keys');
        if (savedHistory) {
            try {
                const parsedHistory = JSON.parse(savedHistory);
                if (Array.isArray(parsedHistory)) {
                    setApiKeyHistory(parsedHistory);
                }
            } catch (e) {
                console.error("Failed to parse API key history:", e);
                setApiKeyHistory([]);
            }
        }

        // Load last used key
        const lastUsedKey = localStorage.getItem('gemini_api_key_last_used');
        if (lastUsedKey) {
            setApiKey(lastUsedKey);
            setIsKeySaved(true);
        }
    }, []);

    const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setApiKey(e.target.value);
        setIsKeySaved(apiKeyHistory.includes(e.target.value.trim()));
        setShowKeySavedMessage(false);
    };

    const handleSaveApiKey = () => {
        const keyToSave = apiKey.trim();
        if (keyToSave) {
            // Save as last used
            localStorage.setItem('gemini_api_key_last_used', keyToSave);

            // Update history, ensuring no duplicates and adding the new one to the front
            const newHistory = [...new Set([keyToSave, ...apiKeyHistory])];
            setApiKeyHistory(newHistory);
            localStorage.setItem('gemini_api_keys', JSON.stringify(newHistory));
            
            setIsKeySaved(true);
            setShowKeySavedMessage(true);
            setTimeout(() => setShowKeySavedMessage(false), 2000);
        }
    };
    
    const analyzeImageForDialogue = async (imageDataUrl: string) => {
        if (!isKeySaved) return;
        setIsAnalyzingDialogue(true);
        setExtractedDialogues([]);
        try {
            const parts = imageDataUrl.split(',');
            const mimeTypeMatch = parts[0].match(/:(.*?);/);
            if (!mimeTypeMatch || !mimeTypeMatch[1]) throw new Error("Could not determine MIME type.");
            const mimeType = mimeTypeMatch[1];
            const base64Data = parts[1];
            
            const dialogues = await extractDialogueFromImage(apiKey, base64Data, mimeType);
            setExtractedDialogues(dialogues);
        } catch (error) {
            console.error("Failed to analyze image for dialogue:", error);
            setExtractedDialogues([]);
        } finally {
            setIsAnalyzingDialogue(false);
        }
    };

    const handleImageUpload = (file: File) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            setUploadedImage(result);
            analyzeImageForDialogue(result); // Automatically analyze for dialogue
        };
        reader.readAsDataURL(file);
    };

    const clearImage = () => {
        setUploadedImage(null);
        setExtractedDialogues([]);
    };

    const addCharacter = () => {
        setCharacters(prev => [...prev, { id: Date.now(), name: `Nhân vật ${prev.length + 1}`, dialogue: '' }]);
    };
    
    const handleImportDialogue = () => {
        if (extractedDialogues.length > 0) {
            const newCharacters: Character[] = extractedDialogues.map((dialogue, index) => ({
                id: Date.now() + index,
                name: dialogue.characterName,
                dialogue: dialogue.dialogue,
            }));
            setCharacters(prev => [...prev, ...newCharacters]);
            setExtractedDialogues([]); // Clear after importing
        }
    };

    const updateCharacter = (id: number, field: 'name' | 'dialogue', value: string) => {
        setCharacters(prev => prev.map(char => char.id === id ? { ...char, [field]: value } : char));
    };

    const removeCharacter = (id: number) => {
        setCharacters(prev => prev.filter(char => char.id !== id));
    };
    
    const handleGenerateVideoPrompt = async () => {
        const imageToUse = uploadedImage;

        if (!imageToUse || !isKeySaved) return;

        setIsGeneratingPrompt(true);
        setVietnamesePrompt(''); // Clear previous prompt
        try {
            const parts = imageToUse.split(',');
            const mimeTypeMatch = parts[0].match(/:(.*?);/);
            if (!mimeTypeMatch || !mimeTypeMatch[1]) throw new Error("Could not determine MIME type.");
            const mimeType = mimeTypeMatch[1];
            const base64Data = parts[1];
            
            const characterNames = characters.map(char => char.name).filter(name => name.trim() !== '');
            const imageDescription = await describeImageForVideoPrompt(apiKey, base64Data, mimeType, characterNames, additionalPrompt);
            
            let requirements = [];
            
            // Add video style requirement
            switch (videoStyle) {
                case 'textbook_illustration':
                    requirements.push("phong cách tranh vẽ sách giáo khoa, màu sắc tươi sáng");
                    break;
                case '3d_animation':
                    requirements.push("phong cách hoạt hình 3D");
                    break;
                case 'realistic':
                    requirements.push("phong cách tả thực (realistic), chất lượng điện ảnh");
                    break;
            }

            // Add camera requirement
            if (staticCamera) {
                requirements.push("camera đứng yên, không di chuyển");
            }

            requirements.push("tỉ lệ khung hình 16:9");

            let prompt = imageDescription;
            prompt += "\n\n### KỊCH BẢN VIDEO\n";
            prompt += `**Yêu cầu chung:** ${requirements.join(', ')}.\n\n`;

            // Use manually added characters for dialogue
            if (characters.length > 0 && characters.some(c => c.dialogue.trim() !== '')) {
                prompt += "**Lời thoại:**\n";
                characters.forEach(char => {
                    if(char.dialogue.trim() !== '') {
                       prompt += `- ${char.name}: "${char.dialogue}"\n`;
                    }
                });
            } else {
                prompt += "**Lời thoại:** Không có lời thoại.\n";
            }

            setVietnamesePrompt(prompt.trim());

        } catch (error) {
            console.error("Failed to generate video prompt:", error);
            setVietnamesePrompt("Đã xảy ra lỗi khi phân tích hình ảnh. Vui lòng thử lại.");
        } finally {
            setIsGeneratingPrompt(false);
        }
    };

    const handleClearAll = () => {
        setUploadedImage(null);
        setCharacters([]);
        setVietnamesePrompt('');
        setEnglishPrompt('');
        setIsTranslating(false);
        setIsGeneratingPrompt(false);
        setExtractedDialogues([]);
        setIsAnalyzingDialogue(false);
        setAdditionalPrompt('');
    };
    
    const handleStop = () => {
      setIsTranslating(false);
      setIsGeneratingPrompt(false);
      setIsAnalyzingDialogue(false); // Also stop dialogue analysis
    }
    
    const handleCopy = (text: string, type: 'vietnamese' | 'english') => {
        if (navigator.clipboard && text) {
            // Replace all whitespace sequences (including newlines) with a single space.
            const singleLineText = text.replace(/\s+/g, ' ').trim();
            navigator.clipboard.writeText(singleLineText);
            setCopiedPrompt(type);
            setTimeout(() => setCopiedPrompt(null), 2000);
        }
    };

    useEffect(() => {
        if (vietnamesePrompt.trim() === '' || !isKeySaved) {
            setEnglishPrompt('');
            return;
        }

        if (translationTimeoutRef.current) {
            clearTimeout(translationTimeoutRef.current);
        }

        setIsTranslating(true);
        translationTimeoutRef.current = window.setTimeout(async () => {
            try {
                const translation = await translateText(apiKey, vietnamesePrompt);
                setEnglishPrompt(translation);
            } catch (error) {
                console.error("Translation failed:", error);
                setEnglishPrompt("Error: Could not translate prompt.");
            } finally {
                setIsTranslating(false);
            }
        }, 500);

        return () => {
            if (translationTimeoutRef.current) {
                clearTimeout(translationTimeoutRef.current);
            }
        };
    }, [vietnamesePrompt, apiKey, isKeySaved]);

    return (
        <div className="min-h-screen bg-slate-900 text-slate-200 p-4 sm:p-6 lg:p-8">
            <div className="max-w-7xl mx-auto">
                <header className="text-center mb-8">
                    <h1 className="font-bold">
                        <span className="block text-3xl sm:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-indigo-500">PHẦN MỀM VIẾT PROMPT VEO3/SORA2 TỰ ĐỘNG</span>
                        <span className="block text-2xl sm:text-3xl mt-2 text-yellow-400">CHUYỂN ẢNH SÁCH GIÁO KHOA THÀNH VIDEO BÀI HỌC</span>
                    </h1>
                    <p className="text-slate-400 mt-2 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm sm:text-base">
                        <span>Tiktok:giaovientuhocai.1984</span>
                        <span>Youtube:@giaovientuhocai</span>
                        <span>Facebook:giáo viên tự học ai</span>
                        <span>Website:giaovientuhocai.edu.vn</span>
                    </p>
                </header>
                
                <div className="bg-slate-800/50 p-4 rounded-lg shadow-lg mb-8">
                    <h3 className="flex items-center gap-2 text-lg font-semibold text-sky-400 mb-2">
                        <KeyIcon />
                        Cài đặt API Key
                    </h3>
                    <div className="flex flex-col sm:flex-row items-center gap-4">
                        <div className="relative flex-grow w-full">
                            <input
                                list="api-key-history"
                                type="password"
                                value={apiKey}
                                onChange={handleApiKeyChange}
                                placeholder="Nhập Google AI Studio API Key của bạn..."
                                className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                                aria-label="Google AI Studio API Key"
                            />
                            <datalist id="api-key-history">
                                {apiKeyHistory.map((key, index) => (
                                    <option key={index} value={key} />
                                ))}
                            </datalist>
                        </div>
                        <button
                            onClick={handleSaveApiKey}
                            disabled={!apiKey.trim()}
                            className="w-full sm:w-auto flex-shrink-0 flex items-center justify-center gap-2 px-6 py-2 font-semibold text-white bg-green-600 rounded-md shadow-md hover:bg-green-700 disabled:bg-slate-600 disabled:cursor-not-allowed transition-colors duration-300"
                        >
                            {isKeySaved && !showKeySavedMessage ? <CheckIcon /> : <KeyIcon />}
                            {showKeySavedMessage ? 'Đã lưu!' : (isKeySaved ? 'Đã lưu' : 'Lưu API Key')}
                        </button>
                    </div>
                    {!isKeySaved && (
                         <p className="text-xs text-yellow-400 mt-2">Vui lòng nhập và lưu API Key để sử dụng các tính năng của ứng dụng.</p>
                    )}
                </div>

                <main className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left Column */}
                    <div className="space-y-8">
                        <div className="w-full">
                            <ImageUploader onImageUpload={handleImageUpload} onClearImage={clearImage} uploadedImage={uploadedImage} />
                        </div>

                        <div className="bg-slate-800/50 p-6 rounded-lg shadow-lg">
                            <div className="flex items-center justify-between mb-4 gap-4 flex-wrap">
                                <h3 className="text-lg font-semibold text-sky-400">Quản lý nhân vật & Lời thoại</h3>
                                <div className="flex items-center gap-2 flex-wrap">
                                    {isAnalyzingDialogue && (
                                        <div className="flex items-center gap-2 text-sm text-slate-400">
                                            <ArrowPathIcon className="animate-spin h-4 w-4" />
                                            <span>Đang quét lời thoại...</span>
                                        </div>
                                    )}
                                    {!isAnalyzingDialogue && extractedDialogues.length > 0 && (
                                        <button onClick={handleImportDialogue} className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-sky-600 rounded-md hover:bg-sky-700 transition-colors">
                                            <ChatBubbleBottomCenterTextIcon />
                                            Nhập lời thoại ({extractedDialogues.length})
                                        </button>
                                    )}
                                    <button onClick={addCharacter} className="flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-green-600 rounded-md hover:bg-green-700 transition-colors">
                                        <PlusIcon />
                                        Thêm nhân vật
                                    </button>
                                </div>
                            </div>
                            <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
                                {characters.map(char => (
                                    <CharacterInput key={char.id} character={char} onUpdate={updateCharacter} onRemove={removeCharacter} />
                                ))}
                            </div>
                            <div className="mt-4">
                                <label htmlFor="additional-prompt" className="block text-sm font-medium text-slate-400 mb-1">
                                    Prompt bổ sung (Tùy chọn)
                                </label>
                                <textarea
                                    id="additional-prompt"
                                    value={additionalPrompt}
                                    onChange={(e) => setAdditionalPrompt(e.target.value)}
                                    rows={3}
                                    className="w-full p-2 bg-slate-700 border border-slate-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                                    placeholder="Thêm các yêu cầu chi tiết khác tại đây, ví dụ: 'Thêm một con mèo đang chơi đùa trong nền', 'Tông màu chủ đạo là màu xanh pastel'..."
                                />
                            </div>
                        </div>
                    </div>

                    {/* Right Column */}
                    <div className="space-y-8">
                        <div className="bg-slate-800/50 p-6 rounded-lg shadow-lg">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                                <div>
                                    <h3 className="text-lg font-semibold text-sky-400 mb-2">Prompt Video</h3>
                                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                                        <div className="flex items-center gap-x-4">
                                            <span className="text-sm font-medium text-slate-400">Phong cách:</span>
                                            <div className="flex items-center gap-x-4">
                                                <label className="flex items-center space-x-1.5 cursor-pointer text-sm">
                                                    <input type="radio" name="videoStyle" value="textbook_illustration" checked={videoStyle === 'textbook_illustration'} onChange={e => setVideoStyle(e.target.value as any)} className="form-radio bg-slate-700 border-slate-600 text-indigo-500 focus:ring-indigo-500" />
                                                    <span>Tranh vẽ</span>
                                                </label>
                                                <label className="flex items-center space-x-1.5 cursor-pointer text-sm">
                                                    <input type="radio" name="videoStyle" value="3d_animation" checked={videoStyle === '3d_animation'} onChange={e => setVideoStyle(e.target.value as any)} className="form-radio bg-slate-700 border-slate-600 text-indigo-500 focus:ring-indigo-500" />
                                                    <span>Hoạt hình 3D</span>
                                                </label>
                                                <label className="flex items-center space-x-1.5 cursor-pointer text-sm">
                                                    <input type="radio" name="videoStyle" value="realistic" checked={videoStyle === 'realistic'} onChange={e => setVideoStyle(e.target.value as any)} className="form-radio bg-slate-700 border-slate-600 text-indigo-500 focus:ring-indigo-500" />
                                                    <span>Tả thực</span>
                                                </label>
                                            </div>
                                        </div>
                                        <label className="flex items-center space-x-2 cursor-pointer text-sm">
                                            <input type="checkbox" name="staticCamera" checked={staticCamera} onChange={e => setStaticCamera(e.target.checked)} className="form-checkbox bg-slate-700 border-slate-600 text-indigo-500 focus:ring-indigo-500" />
                                            <span>Camera đứng yên</span>
                                        </label>
                                    </div>
                                </div>
                                <button
                                    onClick={handleGenerateVideoPrompt}
                                    disabled={!uploadedImage || isGeneratingPrompt || !isKeySaved}
                                    className="flex-shrink-0 flex items-center gap-2 px-4 py-2 font-semibold text-white bg-sky-600 rounded-md hover:bg-sky-700 transition-colors disabled:bg-slate-600 disabled:cursor-not-allowed"
                                >
                                    {isGeneratingPrompt ? <ArrowPathIcon className="animate-spin h-5 w-5" /> : <SparklesIcon />}
                                    {isGeneratingPrompt ? 'Đang phân tích...' : 'Phân tích & Tạo Prompt'}
                                </button>
                            </div>
                            <div className="space-y-6">
                                <div>
                                    <div className="flex justify-between items-center mb-1">
                                        <label htmlFor="vietnamese-prompt" className="block text-sm font-medium text-slate-400">Prompt tiếng Việt</label>
                                        <button
                                            onClick={() => handleCopy(vietnamesePrompt, 'vietnamese')}
                                            disabled={!vietnamesePrompt}
                                            className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-md transition ${copiedPrompt === 'vietnamese' ? 'bg-green-600 text-white' : 'bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500'}`}
                                        >
                                            {copiedPrompt === 'vietnamese' ? <CheckIcon className="h-4 w-4" /> : <ClipboardIcon className="h-4 w-4" />}
                                            {copiedPrompt === 'vietnamese' ? 'Đã sao chép' : 'Sao chép'}
                                        </button>
                                    </div>
                                    <textarea
                                        id="vietnamese-prompt"
                                        value={vietnamesePrompt}
                                        onChange={(e) => setVietnamesePrompt(e.target.value)}
                                        rows={8}
                                        className="w-full p-3 bg-slate-700 border border-slate-600 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
                                        placeholder="Nhấn 'Phân tích & Tạo Prompt' để AI tự động tạo nội dung..."
                                    />
                                </div>
                                <div className="relative">
                                    <div className="flex justify-between items-center mb-1">
                                        <label htmlFor="english-prompt" className="block text-sm font-medium text-slate-400">Prompt tiếng Anh (Tự động dịch)</label>
                                        <button
                                            onClick={() => handleCopy(englishPrompt, 'english')}
                                            disabled={!englishPrompt}
                                            className={`flex items-center gap-1.5 text-xs px-2 py-1 rounded-md transition ${copiedPrompt === 'english' ? 'bg-green-600 text-white' : 'bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-500'}`}
                                        >
                                            {copiedPrompt === 'english' ? <CheckIcon className="h-4 w-4" /> : <ClipboardIcon className="h-4 w-4" />}
                                            {copiedPrompt === 'english' ? 'Đã sao chép' : 'Sao chép'}
                                        </button>
                                    </div>
                                    <textarea
                                        id="english-prompt"
                                        value={englishPrompt}
                                        readOnly
                                        rows={8}
                                        className="w-full p-3 bg-slate-900 border border-slate-700 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition cursor-default"
                                        placeholder="English prompt will appear here..."
                                    />
                                    {(isTranslating) && (
                                        <div className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center">
                                            <ArrowPathIcon className="animate-spin h-8 w-8 text-sky-400" />
                                            <span className="sr-only">Đang dịch...</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                        <div className="flex flex-col sm:flex-row items-center justify-start gap-4 pt-4">
                            <button onClick={handleClearAll} className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-red-600 rounded-md shadow-md hover:bg-red-700 transition-colors duration-300">
                               <TrashIcon />
                               Xóa tất cả
                            </button>
                             {(isTranslating || isGeneratingPrompt || isAnalyzingDialogue) && (
                               <button onClick={handleStop} className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 font-semibold text-white bg-yellow-600 rounded-md shadow-md hover:bg-yellow-700 transition-colors duration-300">
                                   <StopIcon />
                                   Dừng
                               </button>
                             )}
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
};

export default App;