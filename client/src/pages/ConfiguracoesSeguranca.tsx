import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, KeyRound, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";

export default function ConfiguracoesSeguranca() {
    const { user } = useAuth();
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const updatePasswordMutation = trpc.auth.updatePassword.useMutation({
        onSuccess: () => {
            toast.success("Senha atualizada com sucesso!");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
        },
        onError: (error) => {
            toast.error(error.message || "Não foi possível atualizar a senha");
        }
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            toast.error("A nova senha e a confirmação não correspondem!");
            return;
        }

        if (newPassword.length < 6) {
            toast.error("A nova senha deve ter pelo menos 6 caracteres.");
            return;
        }

        updatePasswordMutation.mutate({ currentPassword, newPassword });
    };

    const isLocalAuth = user?.loginMethod === "local";

    return (
        <Card className="brutalist-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Lock className="w-5 h-5" />
                    Segurança
                </CardTitle>
                <CardDescription>Gerencie a segurança da sua conta e suas senhas de acesso</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-2 border-border/50 bg-[#192E40]/10 rounded-sm mb-8">
                    <div className="flex items-center gap-4">
                        <div className="bg-[#11AEBF]/10 p-3 rounded-full shrink-0">
                            <ShieldCheck className="w-8 h-8 text-[#05F2DB]" />
                        </div>
                        <div>
                            <h4 className="font-mono font-bold text-lg text-white">Método de Autenticação</h4>
                            <p className="text-sm text-muted-foreground">
                                Sua conta está conectada via {isLocalAuth ? "Autenticação Local (E-mail)" : "Provedor Externo (OAuth)"}
                            </p>
                        </div>
                    </div>
                    <div className="self-start sm:self-auto shrink-0 whitespace-nowrap px-3 py-1 bg-green-900/40 border border-green-500/50 text-green-400 rounded-sm font-mono text-sm font-bold shadow-[0_0_15px_rgba(34,197,94,0.2)]">
                        CONTA ATIVA
                    </div>
                </div>

                {isLocalAuth ? (
                    <div>
                        <h4 className="font-mono font-bold text-lg mb-4 flex items-center gap-2">
                            <KeyRound className="w-4 h-4 text-yellow-500" />
                            Alterar Senha
                        </h4>
                        <form onSubmit={handleSubmit} className="space-y-4 bg-black/10 p-6 rounded-sm border border-border/15">
                            <div className="space-y-2">
                                <Label htmlFor="currentPassword" className="font-mono text-sm text-muted-foreground">Senha Atual</Label>
                                <Input
                                    id="currentPassword"
                                    type="password"
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    className="brutalist-input h-10 border-[#11AEBF]/15 focus:border-[#05F2DB]"
                                    placeholder="Sua senha antiga"
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-border/15">
                                <div className="space-y-2">
                                    <Label htmlFor="newPassword" className="font-mono text-sm text-[#05F2DB]">Nova Senha</Label>
                                    <Input
                                        id="newPassword"
                                        type="password"
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        className="brutalist-input h-10"
                                        placeholder="Mínimo 6 caracteres"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="confirmPassword" className="font-mono text-sm text-[#05F2DB]">Confirmar Nova Senha</Label>
                                    <Input
                                        id="confirmPassword"
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        className="brutalist-input h-10"
                                        placeholder="Repita a nova senha"
                                    />
                                </div>
                            </div>

                            <Button
                                type="submit"
                                disabled={updatePasswordMutation.isPending || !currentPassword || !newPassword || !confirmPassword}
                                className="w-full mt-6 bg-yellow-500 hover:bg-yellow-400 text-black font-mono font-bold h-12"
                            >
                                {updatePasswordMutation.isPending ? "Validando..." : "ATUALIZAR SENHA"}
                            </Button>
                        </form>
                    </div>
                ) : (
                    <div className="p-6 text-center border-2 border-dashed border-border/40 rounded-sm bg-muted/5">
                        <h4 className="font-mono font-bold text-lg text-muted-foreground mb-2">Sem senha definida</h4>
                        <p className="text-sm text-muted-foreground max-w-md mx-auto">
                            Sua conta é gerenciada externamente (Google/Manus). A alteração de senha deve ser feita diretamente no seu provedor.
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
