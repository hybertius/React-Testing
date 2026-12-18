import { vi } from "vitest";
import type { Thing } from "../types.ts";

function stubbedFetch(fetchMock: ReturnType<typeof vi.fn>) {
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

export function mockFetchOk(data: Thing[]) {
  return stubbedFetch(vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => data }));
}

export function mockFetchError(status = 500) {
  return stubbedFetch(vi.fn().mockResolvedValue({ ok: false, status, json: async () => ({}) }));
}

export function mockFetchHang() {
  return stubbedFetch(vi.fn().mockReturnValue(new Promise(() => {})));
}
