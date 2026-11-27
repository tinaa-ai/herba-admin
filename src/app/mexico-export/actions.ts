"use server";

import { cookies } from "next/headers";
import { isValidSession, SESSION_COOKIE } from "@/lib/auth";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "@/lib/sticky-notes";
import { isExportItem, type ExportItem } from "@/lib/export-items";

// 서버 액션은 proxy에서도 로그인을 확인하지만, 여기서 한 번 더 확인해요
async function rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  if (!(await isValidSession((await cookies()).get(SESSION_COOKIE)?.value))) throw new Error("로그인이 필요해요");
  const token = process.env.NOTES_TOKEN;
  if (!token) throw new Error("서버에 NOTES_TOKEN이 설정되지 않았어요");
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ p_token: token, ...args }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`수출 자료 저장소 오류 (${res.status})`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export async function listExportItems(): Promise<ExportItem[]> {
  const rows = await rpc<unknown[]>("herba_export_list", {});
  return (rows ?? []).filter(isExportItem).map((r) => ({ ...r, sort: Number(r.sort) }));
}

export async function saveExportItem(item: ExportItem): Promise<void> {
  if (!isExportItem(item)) throw new Error("자료 형식이 맞지 않아요");
  await rpc("herba_export_upsert", {
    p_id: item.id,
    p_category: item.category,
    p_title: item.title,
    p_org: item.org,
    p_status: item.status,
    p_url: item.url,
    p_contact: item.contact,
    p_memo: item.memo,
    p_sort: Math.round(item.sort),
  });
}

export async function deleteExportItem(id: string): Promise<void> {
  if (typeof id !== "string" || !id) return;
  await rpc("herba_export_delete", { p_id: id });
}
