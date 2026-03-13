import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { trpc } from "@/lib/trpc";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const loginSchema = z.object({
  email: z.string().email("E-mail inválido"),
  password: z.string().min(6, "A senha deve ter pelo menos 6 caracteres"),
});

export default function Login() {
  const { isAuthenticated, loading } = useAuth();
  const [, setLocation] = useLocation();

  // Removed auto-redirect so you can always see the login page even if authenticated
  // useEffect(() => {
  //   if (isAuthenticated && !loading) {
  //     setLocation("/app");
  //   }
  // }, [isAuthenticated, loading, setLocation]);

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: () => {
      toast.success("Login realizado com sucesso");
      window.location.href = "/app";
    },
    onError: (err) => {
      toast.error(err.message || "Credenciais inválidas");
    }
  });

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: ""
    }
  });

  const onSubmit = (data: z.infer<typeof loginSchema>) => loginMutation.mutate(data);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A0A0B] relative overflow-hidden">
      {/* Sleek background decoration */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-[400px] bg-sky-500/10 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[300px] bg-indigo-500/10 blur-[100px] rounded-full pointer-events-none" />

      <div className="w-full max-w-md px-6 relative z-10">
        <div className="text-center mb-10">
          <img src="/logo-syncrowork.png" alt="Logo" className="h-20 mx-auto mb-6 object-contain" />
          <h1 className="text-3xl font-sans font-bold tracking-tight mb-2 text-white">
            PCP CO-PILOTO
          </h1>
          <p className="text-[15px] font-medium text-slate-400">
            Sistema Mestre de Produção
          </p>
        </div>

        <div className="bg-slate-950/80 backdrop-blur-xl border border-slate-800/60 rounded-2xl p-8 shadow-2xl">
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-sans font-bold mb-1.5 text-slate-100 mt-2">Acesse sua conta</h2>
              <p className="text-[14px] text-slate-400">
                Entre com seu e-mail e senha
              </p>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-300">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="seu@email.com"
                  className="bg-slate-900/50 border-slate-700 text-slate-200 placeholder:text-slate-500 rounded-xl"
                  {...form.register("email")}
                />
                {form.formState.errors.email && (
                  <p className="text-rose-400 text-xs mt-1">{form.formState.errors.email.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-300">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  className="bg-slate-900/50 border-slate-700 text-slate-200 placeholder:text-slate-500 rounded-xl"
                  {...form.register("password")}
                />
                {form.formState.errors.password && (
                  <p className="text-rose-400 text-xs mt-1">{form.formState.errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loginMutation.isPending}
                className="w-full h-12 mt-2 bg-sky-600 hover:bg-sky-500 text-white rounded-xl shadow-lg shadow-sky-900/50 font-semibold"
              >
                {loginMutation.isPending ? "Autenticando..." : "Entrar Seguro"}
              </Button>
            </form>

            <div className="text-center mt-4">
              <span className="text-sm text-slate-400">
                Não tem uma conta?{" "}
                <a href="/register" className="text-sky-400 hover:text-sky-300 font-medium cursor-pointer transition-colors">
                  Criar Conta
                </a>
              </span>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
