import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Activity, BarChart3, Calendar, FileSpreadsheet, Home, LayoutDashboard, Menu, Plus, Printer, Settings, X, Box, Flame, PauseCircle, Building2 } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";
import { NotificacoesBadge } from "./Notificacoes";
interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
    <div className="h-screen bg-background flex flex-col md:flex-row font-sans print:bg-white print:text-black print:block print:overflow-visible print:h-auto">
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 border-b border-slate-800 bg-card/50 backdrop-blur-md z-20 print:hidden">
        <div className="flex items-center">
          <img src="/logo-syncrowork.png" alt="Syncrowork" className="h-12 object-contain mix-blend-screen" />
        </div>
        <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)} className="text-slate-300 hover:text-white">
          {sidebarOpen ? <X /> : <Menu />}
        </Button>
      </header>

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-10 w-72 bg-slate-950/90 backdrop-blur-xl border-r border-slate-800/60 transform transition-transform duration-300 ease-in-out md:relative md:translate-x-0 flex flex-col print:hidden",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="p-6 border-b border-slate-800/60 hidden md:flex flex-col items-center justify-center bg-transparent h-[140px]">
          <img src="/logo-syncrowork.png" alt="Syncrowork" className="h-32 object-contain drop-shadow-md mix-blend-screen" />
        </div>

        <ScrollArea className="flex-1 py-6">
          <nav className="px-4 space-y-1.5">
            {navItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href}>
                  <div
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 font-sans text-[14px] font-medium transition-all duration-200 cursor-pointer rounded-xl outline-none",
                      isActive
                        ? "bg-indigo-500/15 text-indigo-400 border border-indigo-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent",
                      (item as any).highlight && !isActive && "text-amber-400/90 hover:text-amber-300 hover:bg-amber-500/10"
                    )}
                  >
                    <item.icon className={cn("w-5 h-5 transition-colors duration-200", isActive ? "text-indigo-400" : "text-slate-500 group-hover:text-slate-300", (item as any).highlight && !isActive && "text-amber-500/80")} />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        <div className="p-5 border-t border-slate-800/60 bg-slate-900/40">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-slate-700 border border-slate-600/50 flex items-center justify-center text-white shadow-sm">
              <span className="font-sans font-bold text-sm tracking-wide">AD</span>
            </div>
            <div className="overflow-hidden">
              <p className="font-sans font-semibold text-[14px] text-slate-200 truncate">Administrador</p>
              <p className="text-[12px] text-slate-500 truncate">admin@textil.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden bg-[#0A0A0B] print:bg-white print:text-black relative print:overflow-visible flex flex-col">
        {/* Modern Executive Background Gradient & Pattern */}
        <div className="absolute inset-x-0 top-0 h-96 bg-gradient-to-b from-slate-900/30 to-transparent pointer-events-none print:hidden -z-10" />
        <div className="absolute inset-0 pointer-events-none opacity-[0.015] print:hidden -z-10"
          style={{
            backgroundImage: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'1\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")'
          }}
        />

        <div className="absolute top-4 right-4 md:top-8 md:right-8 z-50 print:hidden">
          <NotificacoesBadge />
        </div>

        <div className="relative z-0 p-4 md:p-8 pt-16 md:pt-20 max-w-7xl mx-auto w-full print:p-0 print:m-0 print:max-w-none">
          {children}
        </div>
      </main>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-5 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
