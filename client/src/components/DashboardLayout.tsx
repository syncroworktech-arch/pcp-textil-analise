import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Activity, BarChart3, Calendar, FileSpreadsheet, Home, LayoutDashboard, Menu, Plus, Printer, Settings, X, Box } from "lucide-react";
import { useState } from "react";
import { Link, useLocation } from "wouter";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [location] = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    { icon: Home, label: "Início", href: "/" },
    { icon: Plus, label: "Nova Ordem", href: "/nova-ordem", highlight: true },
    { icon: LayoutDashboard, label: "Dashboard PCP", href: "/dashboard" },
    { icon: Calendar, label: "Programação Diária", href: "/programacao-diaria" },
    { icon: Box, label: "Montagens", href: "/montagens" },
    { icon: FileSpreadsheet, label: "Análise Planilha", href: "/analise" },
    { icon: Activity, label: "Performance", href: "/performance" },
    { icon: Printer, label: "Relatório Diário", href: "/relatorio" },
    { icon: BarChart3, label: "Melhores Práticas", href: "/praticas" },
    { icon: Settings, label: "Configurações", href: "/config" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row overflow-hidden font-sans">
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 border-b-2 border-border bg-card z-20">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-mono font-bold">PCP</span>
          </div>
          <span className="font-mono font-bold text-lg">TEXTIL.OS</span>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(!sidebarOpen)}>
          {sidebarOpen ? <X /> : <Menu />}
        </Button>
      </header>

      {/* Sidebar */}
      <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-10 w-64 bg-sidebar border-r-2 border-border transform transition-transform duration-200 ease-in-out md:relative md:translate-x-0 flex flex-col",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="p-6 border-b-2 border-border hidden md:flex items-center gap-3">
          <div className="w-10 h-10 bg-primary flex items-center justify-center shadow-[2px_2px_0px_0px_var(--color-border)]">
            <span className="text-primary-foreground font-mono font-bold text-xl">T</span>
          </div>
          <div>
            <h1 className="font-mono font-bold text-xl leading-none">TEXTIL.OS</h1>
            <p className="text-xs text-muted-foreground font-mono mt-1">PCP SYSTEM V1.0</p>
          </div>
        </div>

        <ScrollArea className="flex-1 py-6">
          <nav className="px-4 space-y-2">
            {navItems.map((item) => {
              const isActive = location === item.href;
              return (
                <Link key={item.href} href={item.href}>
                  <div 
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 font-mono text-sm font-medium transition-all cursor-pointer border-2 border-transparent hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                      isActive 
                        ? "bg-sidebar-primary text-sidebar-primary-foreground border-border shadow-[2px_2px_0px_0px_var(--color-border)]" 
                        : "text-sidebar-foreground",
                      (item as any).highlight && !isActive && "bg-yellow-400/20 border-yellow-500 text-yellow-700 dark:text-yellow-300"
                    )}
                  >
                    <item.icon className="w-5 h-5" />
                    {item.label}
                  </div>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        <div className="p-4 border-t-2 border-border bg-sidebar-accent/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-none bg-muted border-2 border-border flex items-center justify-center">
              <span className="font-mono font-bold">US</span>
            </div>
            <div className="overflow-hidden">
              <p className="font-mono font-bold text-sm truncate">Usuário PCP</p>
              <p className="text-xs text-muted-foreground truncate">admin@textil.com</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-background relative">
        {/* Grid Background Pattern */}
        <div className="absolute inset-0 pointer-events-none opacity-[0.03]" 
             style={{ 
               backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)', 
               backgroundSize: '40px 40px' 
             }} 
        />
        
        <div className="relative z-0 p-4 md:p-8 max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>

      {/* Overlay for mobile sidebar */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-0 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}
