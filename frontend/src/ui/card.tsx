import { cn } from "../lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-[#FCFCFC] rounded-lg border border-gray-200 px-5 py-6",
        className
      )}
      {...props}
    />
  );
}
