import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Building2, Save, Mail, Phone, MapPin, Briefcase, Clock, Factory, Globe } from "lucide-react";

export default function PerfilEmpresa() {
    const utils = trpc.useContext();
    const { data: perfil, isLoading } = trpc.empresa.getPerfil.useQuery();
    const atualizarPerfil = trpc.empresa.atualizarPerfil.useMutation();

    const [formData, setFormData] = useState({
        nomeEmpresa: "",
        descricao: "",
        fotoPerfil: "",
        capaFundo: "",
        metaProdutividadeDiaria: 100,
        horarioFuncionamento: "",
        setorAtuacao: "",
        telefone: "",
        emailContato: "",
        endereco: ""
    });

    useEffect(() => {
        if (perfil) {
            setFormData({
                nomeEmpresa: perfil.nomeEmpresa || "",
                descricao: perfil.descricao || "",
                fotoPerfil: perfil.fotoPerfil || "",
                capaFundo: perfil.capaFundo || "",
                metaProdutividadeDiaria: perfil.metaProdutividadeDiaria || 100,
                horarioFuncionamento: perfil.horarioFuncionamento || "",
                setorAtuacao: perfil.setorAtuacao || "",
                telefone: perfil.telefone || "",
                emailContato: perfil.emailContato || "",
                endereco: perfil.endereco || ""
            });
        }
    }, [perfil]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async () => {
        try {
            await atualizarPerfil.mutateAsync(formData);
            toast.success("Perfil da empresa atualizado com sucesso!");
            await utils.empresa.getPerfil.invalidate();
        } catch (error) {
            toast.error("Erro ao atualizar o perfil");
            console.error(error);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-[40vh]">
                <div className="w-8 h-8 rounded-full border-2 border-sky-500 border-t-transparent animate-spin" />
            </div>
        );
    }

    return (
        <div className="max-w-3xl mx-auto px-4 py-8 animate-in fade-in duration-500">

            {/* Header */}
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-white tracking-tight">Perfil da Empresa</h1>
                <p className="text-sm text-slate-500 mt-1">Gerencie as informações básicas da sua organização</p>
            </div>

            <div className="space-y-4">

                {/* Identidade */}
                <div className="rounded-2xl border border-slate-800/60 bg-slate-900/40 divide-y divide-slate-800/40">
                    <div className="px-6 py-4">
                        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Identidade</h2>
                    </div>

                    <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                                <Building2 className="w-3 h-3" /> Nome da Empresa
                            </label>
                            <Input
                                name="nomeEmpresa"
                                value={formData.nomeEmpresa}
                                onChange={handleChange}
                                className="h-10 bg-slate-950/50 border-slate-700/50 text-white rounded-lg focus:border-sky-500/60 focus:ring-0 text-sm"
                                placeholder="Ex: Têxtil Silva"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                                <Briefcase className="w-3 h-3" /> Setor de Atuação
                            </label>
                            <Input
                                name="setorAtuacao"
                                value={formData.setorAtuacao}
                                onChange={handleChange}
                                className="h-10 bg-slate-950/50 border-slate-700/50 text-white rounded-lg focus:border-sky-500/60 focus:ring-0 text-sm"
                                placeholder="Indústria Têxtil"
                            />
                        </div>
                    </div>

                    <div className="px-6 py-5 space-y-1.5">
                        <label className="text-xs font-medium text-slate-400">Descrição</label>
                        <Textarea
                            name="descricao"
                            value={formData.descricao}
                            onChange={handleChange}
                            className="min-h-[90px] bg-slate-950/50 border-slate-700/50 text-white rounded-lg resize-none focus:border-sky-500/60 focus:ring-0 text-sm"
                            placeholder="Missão, visão e valores da empresa..."
                        />
                    </div>
                </div>

                {/* Produção */}
                <div className="rounded-2xl border border-slate-800/60 bg-slate-900/40 divide-y divide-slate-800/40">
                    <div className="px-6 py-4">
                        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Produção</h2>
                    </div>

                    <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                                <Factory className="w-3 h-3" /> Produção Diária (horas)
                            </label>
                            <div className="flex items-center gap-3">
                                <Input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    name="metaProdutividadeDiaria"
                                    value={formData.metaProdutividadeDiaria === 0 ? '' : formData.metaProdutividadeDiaria}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(/[^0-9]/g, '');
                                        setFormData(prev => ({ ...prev, metaProdutividadeDiaria: val ? parseInt(val) : 0 }));
                                    }}
                                    style={{ width: '100px', minWidth: '100px' }}
                                    className="h-12 text-3xl font-bold bg-slate-950/60 border-slate-700/50 text-sky-400 text-center rounded-lg shrink-0 focus:border-sky-500/60 focus:ring-0"
                                />
                                <span className="text-slate-500 text-sm font-medium shrink-0">h/dia</span>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                                <Clock className="w-3 h-3" /> Horário de Funcionamento
                            </label>
                            <Input
                                name="horarioFuncionamento"
                                value={formData.horarioFuncionamento}
                                onChange={handleChange}
                                placeholder="Ex: Seg a Sex: 07:00 às 17:00"
                                className="h-10 bg-slate-950/50 border-slate-700/50 text-white rounded-lg focus:border-sky-500/60 focus:ring-0 text-sm"
                            />
                        </div>
                    </div>
                </div>

                {/* Contato */}
                <div className="rounded-2xl border border-slate-800/60 bg-slate-900/40 divide-y divide-slate-800/40">
                    <div className="px-6 py-4">
                        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Contato</h2>
                    </div>

                    <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                                <Phone className="w-3 h-3" /> Telefone
                            </label>
                            <Input
                                name="telefone"
                                value={formData.telefone}
                                onChange={handleChange}
                                className="h-10 bg-slate-950/50 border-slate-700/50 text-white rounded-lg focus:border-sky-500/60 focus:ring-0 text-sm"
                                placeholder="(00) 00000-0000"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                                <Mail className="w-3 h-3" /> E-mail
                            </label>
                            <Input
                                type="email"
                                name="emailContato"
                                value={formData.emailContato}
                                onChange={handleChange}
                                className="h-10 bg-slate-950/50 border-slate-700/50 text-white rounded-lg focus:border-sky-500/60 focus:ring-0 text-sm"
                                placeholder="contato@empresa.com"
                            />
                        </div>
                    </div>

                    <div className="px-6 py-5 space-y-1.5">
                        <label className="text-xs font-medium text-slate-400 flex items-center gap-1.5">
                            <MapPin className="w-3 h-3" /> Endereço
                        </label>
                        <Input
                            name="endereco"
                            value={formData.endereco}
                            onChange={handleChange}
                            className="h-10 bg-slate-950/50 border-slate-700/50 text-white rounded-lg focus:border-sky-500/60 focus:ring-0 text-sm"
                            placeholder="Cidade, Estado"
                        />
                    </div>
                </div>

                {/* Save */}
                <div className="flex justify-end pt-2">
                    <Button
                        onClick={handleSubmit}
                        disabled={atualizarPerfil.isPending}
                        className="bg-sky-600 hover:bg-sky-500 text-white font-semibold px-8 h-10 rounded-xl transition-all shadow-lg shadow-sky-900/30"
                    >
                        <Save className="w-4 h-4 mr-2" />
                        {atualizarPerfil.isPending ? "Salvando..." : "Salvar Alterações"}
                    </Button>
                </div>

            </div>
        </div>
    );
}
