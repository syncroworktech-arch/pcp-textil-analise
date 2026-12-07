import { Button } from "@/components/ui/button";
import { useAuth } from "@/_core/hooks/useAuth";
import { useState } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { trpc } from "@/lib/trpc";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { AlertCircle, ArrowLeft, Check, Eye, EyeOff, Loader2 } from "lucide-react";

const loginSchema = z.object({
  email: z.string().min(1, "Informe o seu e-mail").email("E-mail inválido"),
  password: z.string().min(6, "A senha tem pelo menos 6 caracteres"),
});

const DESTAQUES = [
  "Ordem de produção lida por foto ou PDF",
  "Sugestão de tear e bocas, com o motivo",
  "Fila de cada tear e paradas em tempo real",
];

export default function Login() {
  const { loading } = useAuth();
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erroDeAcesso, setErroDeAcesso] = useState<string | null>(null);

  const loginMutation = trpc.auth.login.useMutation({
    onSuccess: () => {
      toast.success("Login realizado com sucesso");
      window.location.href = "/app";
    },
    onError: (err) => {
      // O erro fica na tela, junto do formulário, e não só em um aviso que some
      setErroDeAcesso(err.message || "E-mail ou senha incorretos.");
    },
  });

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = (data: z.infer<typeof loginSchema>) => {
    setErroDeAcesso(null);
    loginMutation.mutate(data);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050505]">
        <div className="flex items-center gap-3 text-zinc-400" role="status">
          <Loader2 className="h-5 w-5 animate-spin" />
          <span className="text-sm">Carregando...</span>
        </div>
      </div>
    );
  }

  const erros = form.formState.errors;

  return (
    <div className="min-h-screen bg-[#050505] text-zinc-200 font-sans selection:bg-sky-500/30 lg:grid lg:grid-cols-2">
      {/* Lado da marca (só em telas grandes) */}
      <aside className="relative hidden lg:flex flex-col justify-between overflow-hidden border-r border-zinc-900 p-12 xl:p-16">
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          <video autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-cover opacity-50 motion-reduce:hidden">
            <source src="/hero-bg.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/70 to-[#050505]/40" />
        </div>

        <Link href="/" className="relative flex items-center gap-3 self-start" aria-label="PCP OS, da Sincrowork: voltar ao site">
          <img src="/logo-syncrowork.png" alt="Sincrowork" className="h-11 w-auto object-contain" />
          <span className="h-6 w-px bg-zinc-600" />
          <span className="text-xl font-black tracking-tight text-white">PCP OS</span>
        </Link>

        <div className="relative max-w-md">
          <p className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-zinc-300">
            <span className="h-px w-8 bg-zinc-500" />
            Planejamento e controle da produção
          </p>
          <h2 className="mt-5 text-[40px] leading-[1.08] font-semibold tracking-[-0.02em] text-white">
            A programação dos seus teares, <span className="text-zinc-400">em um lugar só.</span>
          </h2>
          <ul className="mt-8 space-y-3.5">
            {DESTAQUES.map(item => (
              <li key={item} className="flex items-start gap-3 text-[15px] text-zinc-200">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/5">
                  <Check className="h-3 w-3 text-white" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-zinc-500">&copy; {new Date().getFullYear()} Sincrowork. Todos os direitos reservados.</p>
      </aside>

      {/* Formulário */}
      <main className="flex min-h-screen flex-col px-5 py-6 sm:px-10 lg:min-h-0">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 lg:hidden" aria-label="PCP OS: voltar ao site">
            <img src="/logo-syncrowork.png" alt="Sincrowork" className="h-9 w-auto object-contain" />
            <span className="text-lg font-black tracking-tight text-white">PCP OS</span>
          </Link>
          <Link href="/" className="ml-auto flex items-center gap-2 rounded-md px-2 py-2 text-[13px] font-medium text-zinc-400 transition-colors hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Voltar ao site
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[400px]">
            <h1 className="text-[30px] font-semibold tracking-[-0.01em] text-white">Entrar no PCP OS</h1>
            <p className="mt-2 text-[15px] text-zinc-400">Use o e-mail e a senha da sua conta.</p>

            {erroDeAcesso && (
              <div role="alert" className="mt-6 flex gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <p className="text-sm text-rose-100">{erroDeAcesso}</p>
              </div>
            )}

            <form onSubmit={form.handleSubmit(onSubmit)} className="mt-7 space-y-5" noValidate>
              <div>
                <Label htmlFor="email" className="text-[13px] font-medium text-zinc-300">E-mail</Label>
                <Input
                  id="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoFocus
                  placeholder="voce@empresa.com.br"
                  aria-invalid={!!erros.email}
                  aria-describedby={erros.email ? "erro-email" : undefined}
                  className={`mt-2 h-12 rounded-lg bg-[#0b0c0f] px-3.5 text-[15px] text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-1 focus-visible:ring-sky-500/70 ${erros.email ? "border-rose-500/60" : "border-zinc-800"}`}
                  {...form.register("email")}
                />
                {erros.email && <p id="erro-email" className="mt-1.5 text-[13px] text-rose-400">{erros.email.message}</p>}
              </div>

              <div>
                <Label htmlFor="password" className="text-[13px] font-medium text-zinc-300">Senha</Label>
                <div className="relative mt-2">
                  <Input
                    id="password"
                    type={mostrarSenha ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Sua senha"
                    aria-invalid={!!erros.password}
                    aria-describedby={erros.password ? "erro-senha" : undefined}
                    className={`h-12 rounded-lg bg-[#0b0c0f] pl-3.5 pr-12 text-[15px] text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-1 focus-visible:ring-sky-500/70 ${erros.password ? "border-rose-500/60" : "border-zinc-800"}`}
                    {...form.register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarSenha(v => !v)}
                    aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
                    aria-pressed={mostrarSenha}
                    className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
                  >
                    {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {erros.password && <p id="erro-senha" className="mt-1.5 text-[13px] text-rose-400">{erros.password.message}</p>}
              </div>

              <Button
                type="submit"
                disabled={loginMutation.isPending}
                className="h-12 w-full rounded-lg bg-white text-[15px] font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-70"
              >
                {loginMutation.isPending ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Entrando...</>) : "Entrar"}
              </Button>
            </form>

            <p className="mt-6 text-[14px] text-zinc-400">
              Esqueceu a senha? Fale com o responsável pelo sistema na sua empresa ou com a{" "}
              <a href="https://wa.me/5554994811771" target="_blank" rel="noopener noreferrer" className="font-medium text-zinc-200 underline decoration-zinc-600 underline-offset-4 hover:text-white">Sincrowork</a>.
            </p>

            <div className="mt-8 border-t border-zinc-900 pt-6 text-[14px] text-zinc-400">
              Ainda não tem conta?{" "}
              <Link href="/register" className="font-medium text-zinc-100 underline decoration-zinc-600 underline-offset-4 hover:text-white">Criar conta</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
