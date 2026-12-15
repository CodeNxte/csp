"use client";

import { useCallback, useEffect, useState } from "react";
import api, { type CompatError } from "@/services/api";
import type { ContentItem, ContentQueryParams } from "@/types";

/** Extract the server message from a rejected request, with a caller-supplied fallback. */
function messageOf(err: unknown, fallback: string): string {
  const e = err as CompatError | undefined;
  const msg = e?.response?.data?.message;
  return typeof msg === "string" && msg ? msg : fallback;
}

/** `res.data?.data || res.data || []` preserved from the original implementation. */
function unwrapItems<T>(res: { data: { success: boolean; data: T } }): T {
  return (res?.data?.data ?? (res as unknown) ?? []) as T;
}

/**
 * Database-driven content hook.
 * All CRUD operations go through the backend API.
 * The backend persists to the database via the admin content Route Handlers.
 *
 * `T` narrows the collection's row shape. It defaults to `ContentItem` (the
 * generic `{ id, [key: string]: unknown }` row) so callers that do not need a
 * precise shape keep working; panels that know their collection declare it, e.g.
 * `useContent<VocabularyRecord>('vocabulary')`.
 */
export function useContent<T extends ContentItem = ContentItem>(
  contentType: string,
  options: ContentQueryParams = {},
) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Stabilize options to prevent duplicate fetches when caller passes object literal
  const optionsKey = JSON.stringify(options);

  const API_BASE = "/api/admin/content";

  const fetchData = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      const params = JSON.parse(optionsKey) as ContentQueryParams;
      const res = await api.get<T[]>(`${API_BASE}/${contentType}`, { params });
      const result = unwrapItems<T[]>(res);
      setData(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error(`Failed to load ${contentType}:`, err);
      setError(messageOf(err, "Failed to load content"));
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [contentType, optionsKey]);

  useEffect(() => {
    const loadData = async () => {
      await fetchData();
    };
    void loadData();
  }, [fetchData]);

  const addItem = useCallback(
    async (item: Record<string, unknown>): Promise<T> => {
      try {
        const res = await api.post<T>(`${API_BASE}/${contentType}`, item);
        const newItem = unwrapItems<T>(res);
        setData((prev) => [...prev, newItem]);
        return newItem;
      } catch (err) {
        const msg = messageOf(err, "Failed to create item");
        setError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [contentType],
  );

  const updateItem = useCallback(
    async (id: number, updates: Record<string, unknown>): Promise<T> => {
      try {
        const res = await api.patch<T>(`${API_BASE}/${contentType}/${id}`, updates);
        const updated = unwrapItems<T>(res);
        setData((prev) => prev.map((item) => (item.id === id ? updated : item)));
        return updated;
      } catch (err) {
        const msg = messageOf(err, "Failed to update item");
        setError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [contentType],
  );

  const deleteItem = useCallback(
    async (id: number): Promise<void> => {
      try {
        await api.delete<null>(`${API_BASE}/${contentType}/${id}`);
        setData((prev) => prev.filter((item) => item.id !== id));
      } catch (err) {
        const msg = messageOf(err, "Failed to delete item");
        setError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [contentType],
  );

  const importData = useCallback(
    async (items: unknown[], replace = false): Promise<unknown> => {
      try {
        const res = await api.post<unknown>(`${API_BASE}/${contentType}/import`, {
          data: items,
          replace,
        });
        await fetchData(); // Refresh from DB
        return res.data;
      } catch (err) {
        const msg = messageOf(err, "Failed to import data");
        setError(msg);
        throw new Error(msg, { cause: err });
      }
    },
    [contentType, fetchData],
  );

  const exportData = useCallback(async (): Promise<T[]> => {
    try {
      const res = await api.get<T[]>(`${API_BASE}/${contentType}/export`);
      return unwrapItems<T[]>(res) ?? [];
    } catch (err) {
      const msg = messageOf(err, "Failed to export data");
      setError(msg);
      throw new Error(msg, { cause: err });
    }
  }, [contentType]);

  return {
    data,
    loading,
    error,
    addItem,
    updateItem,
    deleteItem,
    importData,
    exportData,
    refresh: fetchData,
  };
}

export default useContent;
