import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Activity, BarChart3, Calendar, FileSpreadsheet, Home, LayoutDashboard, Menu, Plus, Printer, Settings, X, Box, Flame, PauseCircle, Building2 } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { NotificacoesBadge } from "./Notificacoes";
import { useTheme } from "@/contexts/ThemeContext";
import { Sun, Moon } from "lucide-react";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { icon: Home, label: "Início", href: "/app" },
    { icon: Plus, label: "Nova Ordem", href: "/nova-ordem", highlight: true },
    { icon: LayoutDashboard, label: "Dashboard PCP", href: "/dashboard" },
    { icon: Calendar, label: "Programação Diária", href: "/programacao-diaria" },
    { icon: Box, label: "Planilha de Montagens", href: "/montagens" },
    { icon: Flame, label: "Prioridades", href: "/prioridades" },
    { icon: FileSpreadsheet, label: "Tutorial", href: "/analise" },
    { icon: PauseCircle, label: "Controle de Paradas", href: "/paradas" },
    { icon: Settings, label: "Configurações", href: "/config" },
  ];

  return (
    <div className="h-screen bg-[#0a0a0b] flex flex-col md:flex-row font-sans print:bg-white print:text-black print:block print:overflow-visible print:h-auto selection:bg-zinc-800">
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-zinc-900 bg-[#0a0a0b] z-20 print:hidden">
        <div className="flex items-center gap-3">
          <Link href="/app" onClick={() => setSidebarOpen(false)} aria-label="Ir para o Início" title="Ir para o Início" className="cursor-pointer"><img src="/logo-syncrowork.png" alt="Sincrowork" className="h-10 object-contain mix-blend-screen" /></Link>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)} className="text-zinc-400 hover:text-white">
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </Button>
      </header>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-10 w-72 bg-[#0a0a0b] border-r border-zinc-900 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 flex flex-col print:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="p-6 border-b border-zinc-900 hidden md:flex flex-col items-center justify-center h-[120px] relative">
          <Link href="/app" aria-label="Ir para o Início" title="Ir para o Início" className="cursor-pointer transition-opacity hover:opacity-80"><img src="/logo-syncrowork.png" alt="Sincrowork" className="h-24 object-contain opacity-90 drop-shadow-md mix-blend-screen" /></Link>
        </div>

        <ScrollArea className="flex-1 py-6">
          <nav className="px-4 space-y-1">
            {navItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 font-sans text-sm font-medium tracking-tight transition-all duration-200 cursor-pointer rounded-sm outline-none border",
                      isActive
                        ? "bg-zinc-100 text-[#0a0a0b] border-zinc-100 font-semibold"
                        : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900 border-transparent",
                      (item as any).highlight && !isActive && "text-zinc-400 hover:text-zinc-200 border-zinc-800/50 hover:bg-zinc-900"
                    )}
                  >
                    <item.icon className={cn("w-4 h-4", isActive ? "text-[#0a0a0b]" : "text-zinc-500")} />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        <div className="p-5 border-t border-zinc-900 bg-[#0a0a0b] space-y-4">
          {toggleTheme && (
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Mudar para o tema claro" : "Mudar para o tema escuro"}
              className="flex w-full items-center justify-between gap-3 rounded-sm border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs font-medium text-zinc-400 transition-colors hover:border-zinc-700 hover:text-zinc-200"
            >
              <span className="flex items-center gap-2">
                {theme === "dark" ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                Tema {theme === "dark" ? "escuro" : "claro"}
              </span>
              <span className="text-zinc-500">Mudar para {theme === "dark" ? "claro" : "escuro"}</span>
            </button>
          )}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-sm bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300">
              <span className="font-sans font-bold text-sm tracking-tight">AD</span>
            </div>
            <div className="overflow-hidden">
              <p className="font-sans font-semibold text-sm text-zinc-300 truncate">Administrador</p>
              <p className="text-xs font-sans text-zinc-500 truncate mt-0.5">admin@textil.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-[#0A0A0B] print:bg-white print:text-black relative print:overflow-visible flex flex-col">
        {/* Subtle grid pattern for executive feel (optional, kept very minimal) */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.02] print:hidden -z-10"
          style={{
            backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'40\' height=\'40\' viewBox=\'0 0 40 40\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cpath d=\'M0 0h40v40H0z\' fill=\'none\'/%3E%3Cpath d=\'M0 39.5h40m-39.5-40v40\' stroke=\'%23ffffff\' stroke-width=\'1\'/%3E%3C/svg%3E")'
          }}
        />

        <div className="absolute top-4 right-4 md:top-8 md:right-8 z-50 print:hidden flex items-center gap-2">
          <NotificacoesBadge />
        </div>

        <div className="relative z-0 p-4 md:p-8 pt-16 md:pt-20 lg:p-10 w-full print:p-0 print:m-0 print:max-w-none">
          {children}
        </div>
      </main>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/80 z-5 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
