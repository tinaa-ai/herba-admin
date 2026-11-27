"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CATEGORIES, categoryOf, type CategoryId, type ExportItem } from "@/lib/export-items";
import { deleteExportItem, listExportItems, saveExportItem } from "./actions";

const POLL_MS = 15000;
type Filter = CategoryId | "all";

/** 진행이 끝났거나 멈춘 상태는 회색, 나머지는 파란색으로 보여요 */
const DONE = new Set(["완료", "정리 완료", "검토 완료", "계약"]);
const STOPPED = new Set(["보류", "제외"]);
function statusClass(s: string) {
  if (DONE.has(s)) return "bg-accent-soft text-accent";
  if (STOPPED.has(s)) return "bg-subtle text-muted";
  return "bg-export-soft text-export";
}

const fmtDate = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("ko-KR", { year: "2-digit", month: "numeric", day: "numeric" }) : "";

/** 메모 속 http 주소는 눌러서 열 수 있게 해요 */
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)]+)/g);
  return (
    <>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noreferrer" className="break-all text-export underline underline-offset-2">
            {p}
          </a>
        ) : (
          p
        ),
      )}
    </>
  );
}

const inputClass =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-foreground";

function ItemForm({
  initial,
  onSave,
  onCancel,
  onDelete,
}: {
  initial: ExportItem;
  onSave: (it: ExportItem) => Promise<void>;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const cat = categoryOf(draft.category);
  const set = <K extends keyof ExportItem>(k: K, v: ExportItem[K]) => setDraft((d) => ({ ...d, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) return;
    setSaving(true);
    try {
      await onSave({ ...draft, title: draft.title.trim(), url: draft.url.trim() });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-export-line bg-export-soft/50 p-4">
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
        <label className="block">
          <span className="mb-1 block text-xs text-muted">분류</span>
          <select
            value={draft.category}
            onChange={(e) => {
              const next = categoryOf(e.target.value as CategoryId);
              setDraft((d) => ({
                ...d,
                category: next.id,
                status: next.statuses.includes(d.status) ? d.status : next.statuses[0],
              }));
            }}
            className={inputClass}
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-muted">{cat.titleLabel} *</span>
          <input
            autoFocus
            required
            maxLength={300}
            value={draft.title}
            onChange={(e) => set("title", e.target.value)}
            className={inputClass}
          />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-[10rem_1fr_1fr]">
        <label className="block">
          <span className="mb-1 block text-xs text-muted">상태</span>
          <select value={draft.status} onChange={(e) => set("status", e.target.value)} className={inputClass}>
            {cat.statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-muted">{cat.orgLabel}</span>
          <input maxLength={300} value={draft.org} onChange={(e) => set("org", e.target.value)} className={inputClass} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-muted">링크</span>
          <input
            type="url"
            maxLength={2000}
            placeholder="https://"
            value={draft.url}
            onChange={(e) => set("url", e.target.value)}
            className={inputClass}
          />
        </label>
      </div>
      {cat.contactLabel && (
        <label className="block">
          <span className="mb-1 block text-xs text-muted">{cat.contactLabel}</span>
          <input
            maxLength={1000}
            placeholder="이름 · 직함 · 이메일 · WhatsApp"
            value={draft.contact}
            onChange={(e) => set("contact", e.target.value)}
            className={inputClass}
          />
        </label>
      )}
      <label className="block">
        <span className="mb-1 block text-xs text-muted">메모</span>
        <textarea
          rows={6}
          maxLength={20000}
          value={draft.memo}
          onChange={(e) => set("memo", e.target.value)}
          className={`${inputClass} resize-y leading-relaxed`}
        />
      </label>
      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={saving || !draft.title.trim()}
          className="rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-40"
        >
          {saving ? "저장 중…" : "저장"}
        </button>
        <button type="button" onClick={onCancel} className="rounded-lg px-3 py-2 text-sm text-muted hover:text-foreground">
          취소
        </button>
        {onDelete && (
          <button type="button" onClick={onDelete} className="ml-auto rounded-lg px-3 py-2 text-sm text-sale hover:underline">
            삭제
          </button>
        )}
      </div>
    </form>
  );
}

function ItemCard({ item, onEdit }: { item: ExportItem; onEdit: () => void }) {
  const [open, setOpen] = useState(false);
  const cat = categoryOf(item.category);
  const hasMore = !!(item.memo || item.contact);
  return (
    <li className="rounded-xl border border-line bg-surface">
      <div className="flex items-start gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => hasMore && setOpen((o) => !o)}
          className={`min-w-0 flex-1 text-left ${hasMore ? "cursor-pointer" : "cursor-default"}`}
          aria-expanded={hasMore ? open : undefined}
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {item.status && (
              <span className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${statusClass(item.status)}`}>
                {item.status}
              </span>
            )}
            <span className="font-medium">{item.title}</span>
            {item.org && <span className="text-sm text-muted">· {item.org}</span>}
          </div>
          {!open && item.memo && <p className="mt-1 line-clamp-1 text-sm text-muted">{item.memo}</p>}
        </button>
        <div className="flex shrink-0 items-center gap-2 text-xs text-muted">
          <span className="hidden rounded bg-subtle px-1.5 py-0.5 sm:inline">{cat.label}</span>
          {item.url && (
            <a href={item.url} target="_blank" rel="noreferrer" className="text-export hover:underline">
              링크 ↗
            </a>
          )}
          <button type="button" onClick={onEdit} className="hover:text-foreground">
            수정
          </button>
        </div>
      </div>
      {open && (
        <div className="space-y-2 border-t border-line px-4 py-3 text-sm leading-relaxed">
          {item.contact && (
            <p>
              <span className="mr-2 text-xs text-muted">{cat.contactLabel ?? "연락처"}</span>
              <Linkified text={item.contact} />
            </p>
          )}
          {item.memo && (
            <p className="whitespace-pre-wrap">
              <Linkified text={item.memo} />
            </p>
          )}
          {item.updated_at && <p className="text-xs text-muted">마지막 수정 {fmtDate(item.updated_at)}</p>}
        </div>
      )}
    </li>
  );
}

/**
 * 멕시코 수출 준비 자료판. 서버(Supabase)에 저장돼서 팀원과 공유되고, 몇 초마다 다른 사람이 고친 내용을 가져와요.
 * 같은 항목을 동시에 고치면 나중에 저장한 쪽이 남아요.
 */
export function ExportBoard() {
  const [items, setItems] = useState<ExportItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [statusFilter, setStatusFilter] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<ExportItem | null>(null);
  const [isNew, setIsNew] = useState(false);

  const fail = (e: unknown) => setError(e instanceof Error ? e.message : "저장하지 못했어요");

  const pull = useCallback(async () => {
    try {
      setItems(await listExportItems());
      setError(null);
    } catch (e) {
      fail(e);
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(() => void pull(), 0);
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void pull();
    }, POLL_MS);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [pull]);

  const startNew = () => {
    const cat = categoryOf(filter === "all" ? "importer" : filter);
    setIsNew(true);
    setEditing({
      id: crypto.randomUUID(),
      category: cat.id,
      title: "",
      org: "",
      status: cat.statuses[0],
      url: "",
      contact: "",
      memo: "",
      sort: Date.now(),
    });
  };

  const save = async (it: ExportItem) => {
    try {
      await saveExportItem(it);
      setItems((list) => [
        ...(list ?? []).filter((x) => x.id !== it.id),
        { ...it, updated_at: new Date().toISOString() },
      ]);
      setEditing(null);
      setError(null);
    } catch (e) {
      fail(e);
    }
  };

  const remove = async (it: ExportItem) => {
    if (!confirm(`'${it.title}' 항목을 삭제할까요? 되돌릴 수 없어요.`)) return;
    try {
      await deleteExportItem(it.id);
      setItems((list) => (list ?? []).filter((x) => x.id !== it.id));
      setEditing(null);
    } catch (e) {
      fail(e);
    }
  };

  const all = useMemo(() => [...(items ?? [])].sort((a, b) => b.sort - a.sort), [items]);
  const counts = useMemo(() => {
    const m = new Map<Filter, number>([["all", all.length]]);
    for (const it of all) m.set(it.category, (m.get(it.category) ?? 0) + 1);
    return m;
  }, [all]);

  const inCategory = filter === "all" ? all : all.filter((it) => it.category === filter);
  const statusCounts = useMemo(() => {
    if (filter === "all") return [];
    return categoryOf(filter)
      .statuses.map((s) => [s, inCategory.filter((it) => it.status === s).length] as const)
      .filter(([, n]) => n > 0);
  }, [filter, inCategory]);

  const q = query.trim().toLowerCase();
  const shown = inCategory.filter(
    (it) =>
      (!statusFilter || it.status === statusFilter) &&
      (!q || [it.title, it.org, it.contact, it.memo].some((f) => f.toLowerCase().includes(q))),
  );

  const pickFilter = (f: Filter) => {
    setFilter(f);
    setStatusFilter(null);
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {([{ id: "all", label: "전체" }, ...CATEGORIES] as { id: Filter; label: string }[]).map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => pickFilter(c.id)}
            className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
              filter === c.id
                ? "border-foreground bg-foreground text-background"
                : "border-line bg-surface text-muted hover:text-foreground"
            }`}
          >
            {c.label}
            <span className="ml-1 tabular-nums opacity-70">{counts.get(c.id) ?? 0}</span>
          </button>
        ))}
      </div>

      {filter !== "all" && <p className="mb-3 text-sm text-muted">{categoryOf(filter).hint}</p>}

      {statusCounts.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {statusCounts.map(([s, n]) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter((cur) => (cur === s ? null : s))}
              className={`rounded px-2 py-1 text-xs font-medium ${statusClass(s)} ${
                statusFilter === s ? "ring-2 ring-foreground/40" : statusFilter ? "opacity-50" : ""
              }`}
            >
              {s} <span className="tabular-nums">{n}</span>
            </button>
          ))}
        </div>
      )}

      <div className="mb-4 flex gap-2">
        <input
          type="search"
          placeholder="회사명·메모·연락처 검색"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={`${inputClass} max-w-sm`}
        />
        <button
          type="button"
          onClick={startNew}
          disabled={!!editing}
          className="ml-auto whitespace-nowrap rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-40"
        >
          + 추가
        </button>
      </div>

      {error && <p className="mb-3 rounded-lg bg-warn-soft px-3 py-2 text-sm text-warn">{error}</p>}

      {editing && isNew && (
        <div className="mb-4">
          <ItemForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />
        </div>
      )}

      {items === null ? (
        <p className="py-10 text-center text-sm text-muted">불러오는 중…</p>
      ) : shown.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line py-10 text-center text-sm text-muted">
          {inCategory.length === 0
            ? "아직 정리한 자료가 없어요. + 추가로 첫 항목을 넣어 보세요."
            : "조건에 맞는 항목이 없어요."}
        </p>
      ) : (
        <ul className="space-y-2">
          {shown.map((it) =>
            editing && !isNew && editing.id === it.id ? (
              <li key={it.id}>
                <ItemForm
                  initial={editing}
                  onSave={save}
                  onCancel={() => setEditing(null)}
                  onDelete={() => void remove(it)}
                />
              </li>
            ) : (
              <ItemCard
                key={it.id}
                item={it}
                onEdit={() => {
                  setIsNew(false);
                  setEditing(it);
                }}
              />
            ),
          )}
        </ul>
      )}
    </div>
  );
}
