import React, { useRef, useEffect } from 'react';
import { Character } from '../types';
import { TrashIcon } from './icons';

interface CharacterInputProps {
    character: Character;
    onUpdate: (id: number, field: 'name' | 'dialogue', value: string) => void;
    onRemove: (id: number) => void;
}

export const CharacterInput: React.FC<CharacterInputProps> = ({ character, onUpdate, onRemove }) => {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto'; // Reset height to recalculate based on content
            textarea.style.height = `${textarea.scrollHeight}px`; // Set height to scroll height
        }
    }, [character.dialogue]); // Dependency array ensures this runs when dialogue changes

    return (
        <div className="bg-slate-700/50 p-4 rounded-lg flex flex-col sm:flex-row items-start sm:items-center gap-4 animate-fade-in">
            <input
                type="text"
                value={character.name}
                onChange={(e) => onUpdate(character.id, 'name', e.target.value)}
                placeholder="Tên nhân vật"
                className="w-full sm:w-1/3 p-2 bg-slate-600 border border-slate-500 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
            <textarea
                ref={textareaRef}
                value={character.dialogue}
                onChange={(e) => onUpdate(character.id, 'dialogue', e.target.value)}
                placeholder="Lời thoại tiếng Việt"
                className="flex-grow w-full p-2 bg-slate-600 border border-slate-500 rounded-md focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none overflow-hidden"
                rows={1}
            />
            <button
                onClick={() => onRemove(character.id)}
                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-900/50 rounded-full transition-colors self-end sm:self-center"
                aria-label={`Xóa nhân vật ${character.name}`}
            >
                <TrashIcon />
            </button>
        </div>
    );
};