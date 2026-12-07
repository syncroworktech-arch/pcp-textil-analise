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

const registerSchema = z.object({
    name: z.string().min(2, "O nome deve ter pelo menos 2 caracteres"),
    email: z.string().min(1, "Informe o seu e-mail").email("E-mail inválido"),
    password: z.string().min(8, "A senha deve ter pelo menos 8 caracteres"),
    confirmPassword: z.string().min(1, "Repita a senha"),
}).refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
});

const DESTAQUES = [
    "Ordem de produção lida por foto ou PDF",
    "Sugestão de tear e bocas, com o motivo",
    "Fila de cada tear e paradas em tempo real",
];

export default function Register() {
    const { loading } = useAuth();
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [erroDeCadastro, setErroDeCadastro] = useState<string | null>(null);

    const registerMutation = trpc.auth.register.useMutation({
        onSuccess: () => {
            toast.success("Conta criada com sucesso");
            window.location.href = "/app";
        },
        onError: (err) => {
            // O erro fica na tela, junto do formulário, e não só em um aviso que some
            setErroDeCadastro(err.message || "Não foi possível criar a conta.");
        }
    });

    const form = useForm<z.infer<typeof registerSchema>>({
        resolver: zodResolver(registerSchema),
        defaultValues: { name: "", email: "", password: "", confirmPassword: "" }
    });

    const onSubmit = (data: z.infer<typeof registerSchema>) => {
        setErroDeCadastro(null);
        registerMutation.mutate({ name: data.name, email: data.email, password: data.password });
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
    const classeDoCampo = (comErro: boolean) =>
        `h-12 rounded-lg bg-[#0b0c0f] px-3.5 text-[15px] text-zinc-100 placeholder:text-zinc-600 focus-visible:ring-1 focus-visible:ring-sky-500/70 ${comErro ? "border-rose-500/60" : "border-zinc-800"}`;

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
                        <h1 className="text-[30px] font-semibold tracking-[-0.01em] text-white">Criar conta</h1>
                        <p className="mt-2 text-[15px] text-zinc-400">Preencha os dados para acessar o PCP OS.</p>

                        {erroDeCadastro && (
                            <div role="alert" className="mt-6 flex gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3.5">
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                                <p className="text-sm text-rose-100">{erroDeCadastro}</p>
                            </div>
                        )}

                        <form onSubmit={form.handleSubmit(onSubmit)} className="mt-7 space-y-5" noValidate>
                            <div>
                                <Label htmlFor="name" className="text-[13px] font-medium text-zinc-300">Nome</Label>
                                <Input
                                    id="name"
                                    type="text"
                                    autoComplete="name"
                                    autoFocus
                                    placeholder="Seu nome"
                                    aria-invalid={!!erros.name}
                                    aria-describedby={erros.name ? "erro-nome" : undefined}
                                    className={`mt-2 ${classeDoCampo(!!erros.name)}`}
                                    {...form.register("name")}
                                />
                                {erros.name && <p id="erro-nome" className="mt-1.5 text-[13px] text-rose-400">{erros.name.message}</p>}
                            </div>

                            <div>
                                <Label htmlFor="email" className="text-[13px] font-medium text-zinc-300">E-mail</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    inputMode="email"
                                    autoComplete="email"
                                    placeholder="voce@empresa.com.br"
                                    aria-invalid={!!erros.email}
                                    aria-describedby={erros.email ? "erro-email" : undefined}
                                    className={`mt-2 ${classeDoCampo(!!erros.email)}`}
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
                                        autoComplete="new-password"
                                        placeholder="Pelo menos 8 caracteres"
                                        aria-invalid={!!erros.password}
                                        aria-describedby={erros.password ? "erro-senha" : undefined}
                                        className={`${classeDoCampo(!!erros.password)} pr-12`}
                                        {...form.register("password")}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setMostrarSenha(v => !v)}
                                        aria-label={mostrarSenha ? "Ocultar senhas" : "Mostrar senhas"}
                                        aria-pressed={mostrarSenha}
                                        className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-zinc-200"
                                    >
                                        {mostrarSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                                {erros.password && <p id="erro-senha" className="mt-1.5 text-[13px] text-rose-400">{erros.password.message}</p>}
                            </div>

                            <div>
                                <Label htmlFor="confirmPassword" className="text-[13px] font-medium text-zinc-300">Repita a senha</Label>
                                <Input
                                    id="confirmPassword"
                                    type={mostrarSenha ? "text" : "password"}
                                    autoComplete="new-password"
                                    placeholder="Digite a senha de novo"
                                    aria-invalid={!!erros.confirmPassword}
                                    aria-describedby={erros.confirmPassword ? "erro-confirmacao" : undefined}
                                    className={`mt-2 ${classeDoCampo(!!erros.confirmPassword)}`}
                                    {...form.register("confirmPassword")}
                                />
                                {erros.confirmPassword && <p id="erro-confirmacao" className="mt-1.5 text-[13px] text-rose-400">{erros.confirmPassword.message}</p>}
                            </div>

                            <Button
                                type="submit"
                                disabled={registerMutation.isPending}
                                className="h-12 w-full rounded-lg bg-white text-[15px] font-semibold text-zinc-950 hover:bg-zinc-200 disabled:opacity-70"
                            >
                                {registerMutation.isPending ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Criando conta...</>) : "Criar conta"}
                            </Button>
                        </form>

                        <div className="mt-8 border-t border-zinc-900 pt-6 text-[14px] text-zinc-400">
                            Já tem conta?{" "}
                            <Link href="/login" className="font-medium text-zinc-100 underline decoration-zinc-600 underline-offset-4 hover:text-white">Entrar</Link>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
