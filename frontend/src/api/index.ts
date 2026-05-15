const API_URL = import.meta.env.PROD ? '/api' : 'http://127.0.0.1:8000/api';

export interface SearchResultItem {
  id: string;
  url: string;
  title: string;
  channel: string;
  duration?: number;
  view_count?: number;
  thumbnail_url?: string;
}

export interface FormatItem {
  format_id: string;
  ext: string;
  resolution?: string;
  filesize?: number;
  filesize_str?: string;
  type?: string;
  fps?: number;
  note?: string;
}

export interface IdentifyResponse {
  title: string;
  artist: string;
  year?: string;
  confidence?: number;
  thumbnail_url?: string;
  youtube_url?: string;
}

export const api = {
  identify: async (file: File): Promise<IdentifyResponse> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_URL}/identify`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) throw new Error('Failed to identify audio');
    return response.json();
  },

  search: async (query: string): Promise<{ results: SearchResultItem[] }> => {
    const response = await fetch(`${API_URL}/search?q=${encodeURIComponent(query)}`);
    if (!response.ok) throw new Error('Failed to search');
    return response.json();
  },

  getFormats: async (url: string): Promise<{ title: string; formats: FormatItem[] }> => {
    const response = await fetch(`${API_URL}/formats?url=${encodeURIComponent(url)}`);
    if (!response.ok) throw new Error('Failed to get formats');
    return response.json();
  },
  
  downloadFile: async (url: string, formatId: string) => {
    const downloadUrl = `${API_URL}/download?url=${encodeURIComponent(url)}&format_id=${encodeURIComponent(formatId)}`;
    
    // Create an invisible anchor to trigger the native browser download
    const a = document.createElement('a');
    a.href = downloadUrl;
    // target="_blank" ensures it doesn't navigate away if it's not strictly an attachment
    a.target = '_blank';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
};
