import api from "./api";

export interface ContentHistoryRecord {
  id: number;
  userId: number;
  type: string;
  input: {
    prompt?: string;
    model?: string;
    tone?: string;
    targetRole?: string;
    companyName?: string;
    length?: string;
  } | null;
  output: string | null;
  created_at: string;
}

export interface GenerateContentPayload {
  contentType: string;
  prompt: string;
  model?: string;
  tone?: string;
  targetRole?: string;
  companyName?: string;
  length?: string;
}

export const contentStudioService = {
  async generate(payload: GenerateContentPayload): Promise<ContentHistoryRecord> {
    const res = await api.post<ContentHistoryRecord>("/api/content-studio/generate", payload);
    return res.data?.data as ContentHistoryRecord;
  },

  async getHistory(): Promise<ContentHistoryRecord[]> {
    const res = await api.get<ContentHistoryRecord[]>("/api/content-studio/history");
    return (res.data?.data as ContentHistoryRecord[] | undefined) || [];
  },

  async deleteHistoryItem(id?: number): Promise<void> {
    const url = id ? `/api/content-studio/history?id=${id}` : "/api/content-studio/history";
    await api.delete(url);
  },
};

export default contentStudioService;
