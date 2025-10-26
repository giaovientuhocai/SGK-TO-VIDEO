import { GoogleGenAI, Type } from "@google/genai";
import { ExtractedDialogue } from "../types";

export const translateText = async (apiKey: string, text: string): Promise<string> => {
    if (!apiKey) throw new Error("API Key is required.");
    if (!text) return "";

    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-2.5-flash';
  
    const prompt = `
    Translate the following Vietnamese video prompt into English.
    - Translate all descriptive text and Markdown section titles (e.g., "### NHÂN VẬT" becomes "### CHARACTERS", "**Yêu cầu chung:**" becomes "**General Requirements:**").
    - **IMPORTANT:** In the dialogue section, translate the character's name (the text before the colon ':') but keep the dialogue itself (the text inside the quotation marks) in the original Vietnamese. For example, ' - Cô giáo: "Chào các em!" ' should become ' - Teacher: "Chào các em!" '.
    - Maintain the exact structure, formatting, and Markdown syntax (like ###, **, and -).

    --- VIETNAMESE PROMPT ---
    ${text}
    --- END VIETNAMESE PROMPT ---

    --- ENGLISH TRANSLATION ---
  `;

  try {
    const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
    });
    return response.text.trim();
  } catch (error) {
    console.error("Error translating text with Gemini API:", error);
    throw new Error("Failed to translate text.");
  }
};

export const describeImageForVideoPrompt = async (apiKey: string, base64ImageData: string, mimeType: string, characterNames: string[] = [], additionalPrompt: string = ''): Promise<string> => {
    if (!apiKey) throw new Error("API Key is required.");
    if (!base64ImageData || !mimeType) {
        throw new Error("Missing required parameters for image description.");
    }
    
    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-2.5-flash';
    
    let characterInstruction: string;
    if (characterNames.length > 0) {
        characterInstruction = `
### NHÂN VẬT
Trong ảnh có các nhân vật sau: ${characterNames.join(', ')}.
Hãy sử dụng chính xác các tên này để mô tả từng nhân vật tương ứng có trong ảnh. Bắt đầu bằng cách nêu tổng số nhân vật. Ước tính quốc tịch của họ (ví dụ: "học sinh Việt Nam"). Sau đó, mô tả từng nhân vật, nêu chi tiết về ngoại hình, quần áo, độ tuổi ước tính và biểu cảm. Đảm bảo tên trong phần mô tả này khớp với tên được cung cấp.`;
    } else {
        characterInstruction = `
### NHÂN VẬT
Bắt đầu bằng cách nêu tổng số nhân vật. Ước tính quốc tịch của họ (ví dụ: "học sinh Việt Nam"). Sau đó, mô tả từng nhân vật có mặt. Nêu chi tiết về ngoại hình, quần áo, độ tuổi ước tính và biểu cảm.`;
    }

    let additionalInstruction = '';
    if (additionalPrompt.trim() !== '') {
        additionalInstruction = `
### YÊU CẦU BỔ SUNG
Ngoài các phân tích trên, hãy đảm bảo mô tả cuối cùng tuân thủ nghiêm ngặt các yêu cầu sau: ${additionalPrompt.trim()}`;
    }

    const prompt = `
      Phân tích hình ảnh được cung cấp và tạo mô tả chi tiết bằng TIẾNG VIỆT để tạo video.
      **Yêu cầu nghiêm ngặt:**
      1. Bắt đầu câu trả lời trực tiếp với phần mô tả, không có bất kỳ câu giới thiệu, tiêu đề, hay lời nói đầu nào.
      2. **Tuyệt đối không mô tả bất kỳ bong bóng thoại, hộp thoại, văn bản chú thích hoặc watermark nào có trong ảnh.** Tập trung hoàn toàn vào các yếu tố hình ảnh như nhân vật, bối cảnh và hành động.
      
      Cấu trúc câu trả lời của bạn một cách rõ ràng thành các phần, sử dụng các tiêu đề Markdown sau:
      
      ${characterInstruction}
      
      ### BỐI CẢNH
      Mô tả chi tiết bối cảnh/nền.
      - **Nếu nền là màu trắng trơn hoặc không có chi tiết:** Hãy sáng tạo một bối cảnh phù hợp với các nhân vật và hành động (ví dụ: một lớp học sáng sủa, một sân chơi đầy nắng, một công viên xanh mát, một nhà bếp ấm cúng).
      - **Nếu có bối cảnh:** Hãy mô tả chi tiết những gì có thể nhìn thấy, bao gồm địa điểm, đồ vật, và không khí chung.
      
      ### HÀNH ĐỘNG
      Mô tả hành động chính đang diễn ra. Các nhân vật đang làm gì? Họ tương tác với nhau như thế nào? Đề xuất một chuỗi hành động hợp lý, liền mạch cho một đoạn video ngắn.
      
      ${additionalInstruction}

      Mô tả phải trực quan và phong phú, phù hợp cho một AI tạo video như Veo hoặc Sora.
    `;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: {
                parts: [
                    {
                        text: prompt,
                    },
                    {
                        inlineData: {
                            data: base64ImageData,
                            mimeType: mimeType,
                        },
                    },
                ],
            },
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error describing image with Gemini API:", error);
        throw new Error("Failed to describe image.");
    }
};

export const extractDialogueFromImage = async (apiKey: string, base64ImageData: string, mimeType: string): Promise<ExtractedDialogue[]> => {
    if (!apiKey) throw new Error("API Key is required.");
    if (!base64ImageData || !mimeType) {
        return [];
    }

    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-2.5-flash';
    const prompt = `
      Analyze the provided image. Identify all speech bubbles or dialogue boxes.
      Extract the text from each bubble.
      If possible, identify which character is speaking. If a character's name is not visible, use a placeholder like "Nhân vật 1", "Nhân vật 2", etc., based on their position (e.g., left to right, top to bottom).
      Return the result as a JSON array. Each object in the array should contain 'characterName' and 'dialogue'.
      If there is no dialogue in the image, return an empty array.
    `;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: {
                parts: [
                    { text: prompt },
                    { inlineData: { data: base64ImageData, mimeType: mimeType } },
                ],
            },
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            characterName: {
                                type: Type.STRING,
                                description: 'Tên nhân vật hoặc tên tạm (VD: "Nhân vật 1")',
                            },
                            dialogue: {
                                type: Type.STRING,
                                description: 'Nội dung lời thoại được trích xuất.',
                            },
                        },
                        required: ["characterName", "dialogue"],
                    },
                },
            },
        });
        
        const jsonString = response.text.trim();
        if (!jsonString) {
            return [];
        }
        
        // Sometimes the model might return a string within a code block (```json ... ```)
        const cleanedJsonString = jsonString.replace(/^```json\s*|```\s*$/g, '');
        return JSON.parse(cleanedJsonString);

    } catch (error) {
        console.error("Error extracting dialogue from image:", error);
        return []; // Return empty array on error to avoid crashing the app
    }
};