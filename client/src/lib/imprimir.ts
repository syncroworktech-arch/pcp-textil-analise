import { toast } from 'sonner';

/**
 * Abre a tela de impressão do navegador — no computador e no celular.
 *
 * No celular a impressão só abre se `window.print()` for chamado direto no toque,
 * sem nada na frente (teclado aberto, aviso na tela). Alguns navegadores de dentro
 * de aplicativos (Instagram, Facebook, WebView) simplesmente não imprimem: nesses
 * casos avisamos a pessoa em vez de o botão "não fazer nada".
 */

const AVISO_ID = 'aviso-impressao';

export function navegadorDentroDeApp(ua: string = typeof navigator !== 'undefined' ? navigator.userAgent : ''): boolean {
  // WebView do Android ("; wv)") e navegadores embutidos de aplicativos
  return /; wv\)|FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|TikTok|musical_ly/i.test(ua);
}

export function ehCelular(ua: string = typeof navigator !== 'undefined' ? navigator.userAgent : ''): boolean {
  return /Android|iPhone|iPad|iPod/i.test(ua);
}

function avisarQueNaoAbriu() {
  const dentroDeApp = navegadorDentroDeApp();
  toast.error('A impressão não abriu neste navegador', {
    id: AVISO_ID,
    duration: 12000,
    description: dentroDeApp
      ? 'Você está no navegador de dentro de um aplicativo. Toque nos três pontinhos e escolha "Abrir no Chrome" (ou Safari), depois toque em Imprimir de novo.'
      : 'Toque no menu do navegador (três pontinhos ou o botão de compartilhar) e escolha "Imprimir". Se não aparecer, abra o sistema no Chrome ou no Safari.',
  });
}

export function imprimirPagina() {
  if (typeof window === 'undefined') return;

  if (typeof window.print !== 'function') {
    avisarQueNaoAbriu();
    return;
  }

  // Fecha o teclado / tira o foco: no celular um campo em edição impede a impressão de abrir
  const ativo = document.activeElement as HTMLElement | null;
  if (ativo && typeof ativo.blur === 'function') ativo.blur();

  // Nenhum aviso pode ficar na frente (nem sair no papel)
  toast.dismiss();

  let abriu = false;
  const marcar = () => { abriu = true; };
  window.addEventListener('beforeprint', marcar, { once: true });
  const mq = typeof window.matchMedia === 'function' ? window.matchMedia('print') : null;
  const aoMudar = (e: MediaQueryListEvent) => { if (e.matches) abriu = true; };
  mq?.addEventListener?.('change', aoMudar);
  // No Android a tela de impressão cobre a página: a página perde o foco / fica oculta
  window.addEventListener('blur', marcar, { once: true });
  document.addEventListener('visibilitychange', marcar, { once: true });

  try {
    // Chamado direto no toque: é o que o celular exige para abrir a pré-visualização
    window.print();
  } catch (erro) {
    console.error('Erro ao abrir impressão:', erro);
  }

  // Se em 2,5 s o navegador não entrou em modo de impressão, explica o que fazer
  window.setTimeout(() => {
    window.removeEventListener('beforeprint', marcar);
    mq?.removeEventListener?.('change', aoMudar);
    window.removeEventListener('blur', marcar);
    document.removeEventListener('visibilitychange', marcar);
    if (!abriu) avisarQueNaoAbriu();
  }, 2500);
}
