// 멕시코 수출 준비 자료 (Supabase `landing-page` 프로젝트의 herba_export_items 테이블)
// 포스트잇 메모와 같은 방식이에요: 테이블은 RLS로 막혀 있고, NOTES_TOKEN을 아는 서버만 herba_export_* 함수로 읽고 써요.

export type CategoryId = "market" | "importer" | "regulation" | "logistics" | "docs";

export type ExportItem = {
  id: string;
  category: CategoryId;
  title: string;
  org: string;
  status: string;
  url: string;
  contact: string;
  memo: string;
  sort: number;
  updated_at?: string;
};

export type Category = {
  id: CategoryId;
  label: string;
  hint: string;
  titleLabel: string;
  orgLabel: string;
  /** 담당자·연락처 칸은 수입자에만 보여요 */
  contactLabel?: string;
  statuses: string[];
};

export const CATEGORIES: Category[] = [
  {
    id: "importer",
    label: "수입자·바이어",
    hint: "수입총판·약국 유통사·리테일 바이어 후보와 연락 진행 상황",
    titleLabel: "회사명",
    orgLabel: "도시 · 채널",
    contactLabel: "담당자 · 연락처",
    statuses: ["후보", "연락함", "회신 옴", "미팅", "샘플 발송", "협상 중", "계약", "보류", "제외"],
  },
  {
    id: "market",
    label: "시장조사",
    hint: "시장 규모·트렌드·경쟁 제품·소비자 조사",
    titleLabel: "제목",
    orgLabel: "출처",
    statuses: ["메모", "정리 중", "정리 완료"],
  },
  {
    id: "regulation",
    label: "인증·규제",
    hint: "COFEPRIS 위생 등록, 스페인어 라벨(NOM-141), 수입자 등록 등",
    titleLabel: "항목",
    orgLabel: "담당 기관 · 업체",
    statuses: ["할 일", "확인 중", "진행 중", "완료"],
  },
  {
    id: "logistics",
    label: "물류·가격",
    hint: "운송·통관·관세, 현지 가격 구조",
    titleLabel: "항목",
    orgLabel: "업체 · 출처",
    statuses: ["할 일", "확인 중", "진행 중", "완료"],
  },
  {
    id: "docs",
    label: "자료·교육",
    hint: "강의 자료, 보고서, 지원사업, 참고 링크",
    titleLabel: "자료명",
    orgLabel: "출처 · 기관",
    statuses: ["참고", "검토 필요", "검토 완료"],
  },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);
export const categoryOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];

const LIMITS = { title: 300, org: 300, status: 32, url: 2000, contact: 1000, memo: 20000 } as const;

export function isExportItem(v: unknown): v is ExportItem {
  if (!v || typeof v !== "object") return false;
  const n = v as Record<string, unknown>;
  return (
    typeof n.id === "string" &&
    n.id.length > 0 &&
    n.id.length <= 64 &&
    CATEGORY_IDS.includes(n.category as CategoryId) &&
    (Object.keys(LIMITS) as (keyof typeof LIMITS)[]).every(
      (k) => typeof n[k] === "string" && (n[k] as string).length <= LIMITS[k],
    ) &&
    Number.isFinite(Number(n.sort))
  );
}
