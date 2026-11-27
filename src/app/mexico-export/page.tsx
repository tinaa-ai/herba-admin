import type { Metadata } from "next";
import { ExportBoard } from "./ExportBoard";

export const metadata: Metadata = {
  title: "멕시코 수출",
};

export default function MexicoExportPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">멕시코 수출 준비</h1>
        <p className="mt-1 text-sm text-muted">
          시장조사 · 수입자·바이어 · 인증·규제 · 물류·가격 · 자료를 한곳에 모아요. 팀원과 공유되고, 항목을 누르면
          메모가 펼쳐져요.
        </p>
      </div>
      <ExportBoard />
    </div>
  );
}
