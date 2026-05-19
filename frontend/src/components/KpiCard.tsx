import { Card } from "../ui/card";
import type { CardResult } from "../types/dashboard";

interface KpiCardProps {
  card: CardResult;
}

export function KpiCard({ card }: KpiCardProps) {
  const formattedValue =
    card.format === "percentage"
      ? `${card.value}%`
      : Number(card.value).toLocaleString();

  return (
    <Card className="relative border border-gray-200 h-32 flex flex-col items-center justify-center gap-1">
      <p className="text-base font-medium text-gray-600">{card.title}</p>
      <p className="text-3xl font-semibold text-gray-900">{formattedValue}</p>
    </Card>
  );
}
