interface StatCardProps {
  value: number | string;
  label: string;
  icon?: React.ReactNode;
}

export function StatCard({ value, label, icon }: StatCardProps) {
  return (
    <div className="flex flex-col gap-1">
      {icon && <div className="text-fg-3 [&_svg]:size-4">{icon}</div>}
      <div className="heading-display text-[28px] tabular-nums text-fg">{value}</div>
      <div className="text-sm text-fg-2">{label}</div>
    </div>
  );
}
