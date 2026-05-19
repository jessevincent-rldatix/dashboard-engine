import { Menu } from "lucide-react";

interface HeaderProps {
  onToggleSidebar: () => void;
}

export function Header({ onToggleSidebar }: HeaderProps) {
  return (
    <header className="h-[60px] bg-[#0E4044] flex items-center px-4 gap-3 shrink-0">
      <button
        onClick={onToggleSidebar}
        className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white cursor-pointer xl:hidden"
      >
        <Menu size={20} />
      </button>
      <div className="flex items-center gap-2">
        <span className="text-white font-semibold text-base">
          Dashboard Engine
        </span>
      </div>
    </header>
  );
}
