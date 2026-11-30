import { AnalysisResult } from '../types';

const fileToBase64 = async (file: File): Promise<{ data: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      const base64Content = result.split(',')[1];
      if (!base64Content) {
        reject(new Error('Failed to encode image file.'));
        return;
      }
      resolve({
        data: base64Content,
        mimeType: file.type || 'image/png',
      });
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
};

export const analyzeImage = async (file: File): Promise<AnalysisResult> => {
  const { data: imageBase64, mimeType } = await fileToBase64(file);

  const response = await fetch('/api/gemini/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ imageBase64, mimeType }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Analysis request failed (${response.status}).`);
  }

  return payload as AnalysisResult;
};

export const generateImagePreview = async (prompt: string, aspectRatio: string = '1:1'): Promise<string> => {
  const response = await fetch('/api/gemini/generate-preview', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, aspectRatio }),
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `Preview generation failed (${response.status}).`);
  }

  if (!payload.imageUrl || typeof payload.imageUrl !== 'string') {
    throw new Error('No image generated.');
  }

  return payload.imageUrl;
};