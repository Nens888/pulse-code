export const REPORT_REASONS = [
  {
    key: "spam",
    label: "Спам",
    hint: "Реклама, массовые рассылки или навязчивые ссылки",
  },
  {
    key: "scam",
    label: "Мошенничество",
    hint: "Обман, фишинг или попытка получить деньги",
  },
  {
    key: "abuse",
    label: "Оскорбления",
    hint: "Травля, угрозы или язык вражды",
  },
  {
    key: "nudity",
    label: "18+ контент",
    hint: "Обнажённость или откровенные материалы",
  },
  {
    key: "violence",
    label: "Насилие",
    hint: "Жестокость, шок-контент или призывы к насилию",
  },
  {
    key: "drugs",
    label: "Запрещённые вещества",
    hint: "Наркотики, их продажа или пропаганда",
  },
  {
    key: "other",
    label: "Другое",
    hint: "Причина не подходит ни под одну из предыдущих",
  },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["key"];

export function isReportReason(value: string): value is ReportReason {
  return REPORT_REASONS.some((reason) => reason.key === value);
}

export function reportReasonLabel(value: string): string {
  return (
    REPORT_REASONS.find((reason) => reason.key === value)?.label ?? "Другое"
  );
}
