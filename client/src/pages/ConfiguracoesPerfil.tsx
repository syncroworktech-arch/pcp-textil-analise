import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";

export default function ConfiguracoesPerfil() {
    const { user } = useAuth();

    const [name, setName] = useState(user?.name || "");
    const [email, setEmail] = useState(user?.email || "");

    const utils = trpc.useUtils();
    const updateProfileMutation = trpc.auth.updateProfile.useMutation({
        onSuccess: () => {
            toast.success("Perfil atualizado com sucesso!");
            // Ideally update the auth token or refresh context, we can just invalidate 'auth.me'
            utils.auth.me.invalidate();
        },
        onError: (error) => {
            toast.error(error.message || "Erro ao atualizar perfil");
        }
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        updateProfileMutation.mutate({ name, email });
    };

    return (
        <Card className="brutalist-card">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <User className="w-5 h-5" />
                    Perfil do Usuário
                </CardTitle>
                <CardDescription>Gerencie suas informações pessoais e de contato.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex items-center gap-4 sm:gap-6 mb-8 p-4 bg-[#192E40]/10 rounded-sm border border-[#11AEBF]/15">
                    <div className="w-14 h-14 sm:w-20 sm:h-20 shrink-0 rounded-full bg-primary/10 border-2 border-primary flex items-center justify-center">
                        <span className="text-4xl font-mono font-bold text-primary">
                            {name?.charAt(0)?.toUpperCase() || user?.name?.charAt(0)?.toUpperCase() || "U"}
                        </span>
                    </div>
                    <div>
                        <h3 className="font-mono font-bold text-xl text-white">{user?.name || "Usuário"}</h3>
                        <p className="text-muted-foreground">{user?.email || "email@exemplo.com"}</p>
                        <span className="inline-block mt-2 px-3 py-1 bg-[#11AEBF]/10 text-[#05F2DB] text-xs font-mono rounded-full border border-[#11AEBF]/50">
                            Membro da Equipe
                        </span>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="name" className="font-mono font-bold">Nome Completo</Label>
                            <Input
                                id="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="brutalist-input h-12"
                                placeholder="Seu nome"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="email" className="font-mono font-bold">Endereço de E-mail</Label>
                            <Input
                                id="email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="brutalist-input h-12"
                                placeholder="seu.email@exemplo.com"
                            />
                        </div>
                    </div>

                    <Button
                        type="submit"
                        disabled={updateProfileMutation.isPending}
                        className="w-full sm:w-auto bg-[#11AEBF] hover:bg-[#05F2DB] text-black font-mono font-bold h-12 px-8"
                    >
                        {updateProfileMutation.isPending ? "Salvando..." : "Salvar Alterações"}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}
