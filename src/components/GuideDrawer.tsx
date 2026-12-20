import { X } from 'lucide-react';
import { POLYTOPES } from '../math/polytopes';

interface GuideDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function GuideDrawer({ open, onClose }: GuideDrawerProps) {
  return (
    <aside
      aria-label="Guia geométrico 4D e 5D"
      aria-hidden={!open}
      className={`fixed top-0 right-0 bottom-0 z-30 w-full max-w-[420px] bg-[#0d1118] border-l border-white/10 transition-transform duration-200 ease-out flex flex-col ${
        open ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'
      }`}
    >
      <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
        <div>
          <h2 className="text-[17px] font-semibold tracking-tight text-[#eef2f8]">
            Politopos 4D e 5D
          </h2>
          <p className="text-xs text-[#9aa6b8] mt-0.5">
            Guia da quarta e da quinta dimensão
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar guia"
          className="h-9 w-9 flex items-center justify-center rounded-md text-[#b6c1d1] hover:text-white hover:bg-white/10 transition-colors focus-visible:outline-1 focus-visible:outline-[#d4af6a]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto studio-scroll px-6 py-5 space-y-7 text-[13.5px] leading-relaxed text-[#c6d0de]">
        <section>
          <h3 className="text-sm font-semibold text-[#eef2f8] mb-2">
            01. Catálogo de formas regulares
          </h3>
          <p className="mb-3">
            Em 4D existem exatamente seis politopos regulares convexos; em 5D existem apenas
            três (além dos demicubos alternados). Este explorador projeta oito dessas formas
            diretamente de <span className="font-mono text-[#efd49b]">ℝ⁴</span> e{' '}
            <span className="font-mono text-[#b79bff]">ℝ⁵</span> para o espaço 3D.
          </p>

          <div className="border-t border-white/10">
            <div className="grid grid-cols-[1fr_36px_38px_40px_40px] gap-1 py-2 text-[11px] font-medium text-[#8e9bae] border-b border-white/10">
              <span>Forma</span>
              <span className="text-right">Dim.</span>
              <span className="text-right">Vért.</span>
              <span className="text-right">Arest.</span>
              <span className="text-right">Faces</span>
            </div>
            {POLYTOPES.map((row) => (
              <div
                key={row.id}
                className="grid grid-cols-[1fr_36px_38px_40px_40px] gap-1 py-2 text-[12.5px] border-b border-white/5 text-[#c6d0de]"
              >
                <span className="text-[#eef2f8] truncate">{row.name}</span>
                <span
                  className={`text-right font-mono tabular-nums ${
                    row.dimension === 5 ? 'text-[#b79bff]' : 'text-[#efd49b]'
                  }`}
                >
                  {row.dimension}D
                </span>
                <span className="text-right font-mono tabular-nums">{row.vertexCount}</span>
                <span className="text-right font-mono tabular-nums">{row.edgeCount}</span>
                <span className="text-right font-mono tabular-nums">{row.faceCount}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-sm font-semibold text-[#eef2f8] mb-2">
            02. Projeção em cascata (5D → 4D → 3D)
          </h3>
          <p>
            Formas da quinta dimensão possuem um quinto eixo espacial chamado{' '}
            <span className="font-mono text-[#b79bff]">V</span>. Primeiro elas giram nos 10
            planos de <span className="font-mono">SO(5)</span>, depois são projetadas em 4D ao
            longo de <span className="font-mono text-[#b79bff]">V</span>, e por fim em 3D ao
            longo de <span className="font-mono text-[#efd49b]">W</span>.
          </p>
          <p className="mt-2.5 text-[#a4b0c2] text-[12.5px]">
            A cor e a espessura dos feixes de luz respondem simultaneamente à profundidade nos
            eixos <span className="font-mono text-[#efd49b]">W</span> e{' '}
            <span className="font-mono text-[#b79bff]">V</span>.
          </p>
        </section>

        <section>
          <h3 className="text-sm font-semibold text-[#eef2f8] mb-2">
            03. Destaques geométricos
          </h3>
          <div className="space-y-2.5 text-[12.5px] text-[#aeb9c9]">
            <p>
              <strong className="text-[#eef2f8] font-medium">24-células (4D):</strong> único
              politopo regular autoduplo sem equivalente em nenhuma outra dimensão — composto
              por 24 octaedros entrelaçados.
            </p>
            <p>
              <strong className="text-[#eef2f8] font-medium">Penterato (5D):</strong> dois
              tesseratos conectados por 16 novas arestas ao longo de V, totalizando 80 arestas e
              10 hipercélulas 4D.
            </p>
            <p>
              <strong className="text-[#eef2f8] font-medium">Demipenterato (5D):</strong>{' '}
              obtido selecionando metade alternada dos vértices do penterato, criando uma malha
              triangular extremamente simétrica.
            </p>
          </div>
        </section>

        <section>
          <h3 className="text-sm font-semibold text-[#eef2f8] mb-2">
            04. Atalhos rápidos
          </h3>
          <div className="space-y-2 text-[12.5px] text-[#aeb9c9]">
            <div className="flex items-center justify-between py-1 border-b border-white/5">
              <span>Arrastar no espaço</span>
              <span className="font-mono text-[#eef2f8]">Orbitar câmera</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-white/5">
              <span>Clicar em um vértice</span>
              <span className="font-mono text-[#eef2f8]">Fixar coordenadas</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-white/5">
              <span>Pausar ou retomar rotação</span>
              <span className="font-mono text-[#eef2f8]">Espaço</span>
            </div>
            <div className="flex items-center justify-between py-1 border-b border-white/5">
              <span>Restaurar ângulos e câmera</span>
              <span className="font-mono text-[#eef2f8]">R</span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span>Ocultar ou mostrar painel</span>
              <span className="font-mono text-[#eef2f8]">H</span>
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
}
