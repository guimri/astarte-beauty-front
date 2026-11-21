/* RNF0044-IA item 3 - acompanhamento do treinamento do modelo de recomendação:
   dados usados, procedimento, resultado de cada versão, recomendações que o
   modelo atual gera para cada cliente e o feedback registrado no chatbot. */

import { useCallback, useEffect, useState } from 'react'
import {
  recomendacaoAdminApi,
  type AvaliacaoRegistrada,
  type ModeloTreinado,
  type RankingCliente,
} from '../../../api/chatApi'
import { mensagemDoErro } from '../../../api/http'
import Feedback from '../../components/Feedback'

const MOTIVOS: Record<ModeloTreinado['motivo'], string> = {
  INICIAL: 'Treino inicial',
  NOVOS_DADOS: 'Novas vendas ou produtos',
  FEEDBACK: 'Avaliação no chat',
  PREFERENCIAS: 'Preferências alteradas',
  MANUAL: 'Treino manual',
}

const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' })
const pct = (valor: number) => `${(valor * 100).toFixed(1).replace('.', ',')}%`
const num = (valor: number) => valor.toFixed(3).replace('.', ',')

function buscarDados() {
  return Promise.all([recomendacaoAdminApi.modelos(), recomendacaoAdminApi.clientes(), recomendacaoAdminApi.avaliacoes()])
}

function AdminRecomendacao() {
  const [modelos, setModelos] = useState<ModeloTreinado[]>([])
  const [clientes, setClientes] = useState<RankingCliente[]>([])
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoRegistrada[]>([])
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')
  const [treinando, setTreinando] = useState(false)

  const aplicar = useCallback(([m, c, a]: [ModeloTreinado[], RankingCliente[], AvaliacaoRegistrada[]]) => {
    setModelos(m)
    setClientes(c)
    setAvaliacoes(a)
    setErros([])
  }, [])

  const carregar = useCallback(
    () =>
      buscarDados()
        .then(aplicar)
        .catch((erro) => setErros([mensagemDoErro(erro)])),
    [aplicar]
  )

  useEffect(() => {
    buscarDados()
      .then(aplicar)
      .catch((erro) => setErros([mensagemDoErro(erro)]))
  }, [aplicar])

  async function treinar() {
    setTreinando(true)
    try {
      const modelo = await recomendacaoAdminApi.treinar()
      setSucesso(`Versão ${modelo.versao} treinada em ${modelo.duracaoMs} ms.`)
      await carregar()
    } catch (erro) {
      setErros([mensagemDoErro(erro)])
    } finally {
      setTreinando(false)
    }
  }

  const atual = modelos[0]

  return (
    <div>
      <p className="eyebrow tracking-luxe">Inteligência artificial</p>
      <h1>Recomendação personalizada</h1>
      <p className="eyebrow">
        O chatbot usa a IA generativa Google Gemini para conversar e um modelo de recomendação treinado com as vendas,
        o feedback do chat e as preferências dos clientes para escolher o que sugerir.
      </p>

      {/* como o modelo é treinado */}
      <div className="card" style={{ marginTop: 'var(--space-5)', maxWidth: 'none' }} data-cy="recomendacao-procedimento">
        <p className="eyebrow tracking-luxe">Treinamento do modelo</p>
        <ul style={{ margin: 0, paddingLeft: 'var(--space-5)', lineHeight: 1.6 }}>
          <li>
            <strong>Dados:</strong> compras com pagamento aprovado (quantidade por cliente e produto), avaliações
            “útil” e “não útil” das respostas do chatbot para os produtos sugeridos, preferências dos clientes e
            categorias e indicação de uso dos produtos ativos.
          </li>
          <li>
            <strong>Procedimento:</strong> fatoração de matriz híbrida (cliente × produto) com {atual?.dimensoes ?? 8}{' '}
            fatores latentes, treinada por descida de gradiente estocástica ({atual?.epocas ?? 80} épocas) minimizando a
            perda logística. Compras e respostas úteis são exemplos positivos, respostas não úteis são negativos, e
            produtos sem interação são sorteados como negativos.
          </li>
          <li>
            <strong>Dados novos:</strong> cada avaliação no chat e cada alteração de preferências retreina o modelo
            na hora; novas vendas e produtos são verificados a cada minuto. Cada treino gera uma nova versão.
          </li>
          <li>
            <strong>Uso:</strong> a cada mensagem, o modelo ranqueia os produtos para o cliente e o Gemini redige a
            resposta seguindo esse ranking.
          </li>
        </ul>
      </div>

      {/* versão atual */}
      <div className="card" style={{ marginTop: 'var(--space-5)', maxWidth: 'none' }} data-cy="recomendacao-modelo-atual">
        <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <p className="eyebrow tracking-luxe" style={{ margin: 0 }}>
            Modelo atual {atual ? `· versão ${atual.versao}` : ''}
          </p>
          <div className="row">
            <button className="btn-outline" onClick={carregar} data-cy="recomendacao-atualizar">
              Atualizar
            </button>
            <button onClick={treinar} disabled={treinando} data-cy="recomendacao-treinar">
              {treinando ? 'Treinando...' : 'Treinar agora'}
            </button>
          </div>
        </div>
        {atual ? (
          <p style={{ marginBottom: 0 }}>
            Treinado em {dataHora(atual.dataTreino)} ({MOTIVOS[atual.motivo]}) com {atual.clientes} clientes,{' '}
            {atual.produtos} produtos, {atual.pedidos} pedidos ({atual.itensVendidos} itens vendidos),{' '}
            {atual.feedbacksUteis} avaliações úteis, {atual.feedbacksNaoUteis} não úteis e {atual.preferencias}{' '}
            preferências. Perda {num(atual.perdaInicial)} → {num(atual.perdaFinal)}; AUC {pct(atual.acuracia)}.
          </p>
        ) : (
          <p style={{ marginBottom: 0 }}>Nenhum treino realizado ainda.</p>
        )}
        <Feedback erros={erros} sucesso={sucesso} />
      </div>

      {/* recomendações por cliente */}
      <div className="card" style={{ marginTop: 'var(--space-5)', maxWidth: 'none' }}>
        <p className="eyebrow tracking-luxe">Recomendações do modelo atual por cliente</p>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table" data-cy="recomendacao-clientes">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Preferências</th>
                <th>Comprou (unidades)</th>
                <th>Recomendações (chance de interesse)</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((c) => (
                <tr key={c.clienteId}>
                  <td>
                    {c.nome}
                    <br />
                    <small>{c.email}</small>
                  </td>
                  <td>{c.preferencias.join(', ') || '—'}</td>
                  <td>{c.comprou.join(', ') || '—'}</td>
                  <td>{c.recomendacoes.map((r) => `${r.nome} (${pct(r.pontuacao)})`).join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* histórico de treinos */}
      <div className="card" style={{ marginTop: 'var(--space-5)', maxWidth: 'none' }}>
        <p className="eyebrow tracking-luxe">Histórico de treinos (últimas 20 versões)</p>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table" data-cy="recomendacao-historico">
            <thead>
              <tr>
                <th>Versão</th>
                <th>Data</th>
                <th>Motivo</th>
                <th>Clientes</th>
                <th>Itens vendidos</th>
                <th>Úteis / não úteis</th>
                <th>Perda inicial → final</th>
                <th>AUC</th>
              </tr>
            </thead>
            <tbody>
              {modelos.map((m) => (
                <tr key={m.versao}>
                  <td>{m.versao}</td>
                  <td>{dataHora(m.dataTreino)}</td>
                  <td>{MOTIVOS[m.motivo]}</td>
                  <td>{m.clientes}</td>
                  <td>{m.itensVendidos}</td>
                  <td>
                    {m.feedbacksUteis} / {m.feedbacksNaoUteis}
                  </td>
                  <td>
                    {num(m.perdaInicial)} → {num(m.perdaFinal)}
                  </td>
                  <td>{pct(m.acuracia)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* feedback registrado */}
      <div className="card" style={{ marginTop: 'var(--space-5)', maxWidth: 'none' }}>
        <p className="eyebrow tracking-luxe">Avaliações registradas no chatbot (últimas 50)</p>
        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table" data-cy="recomendacao-avaliacoes">
            <thead>
              <tr>
                <th>Data</th>
                <th>Cliente</th>
                <th>Pergunta</th>
                <th>Produtos sugeridos</th>
                <th>Avaliação</th>
              </tr>
            </thead>
            <tbody>
              {avaliacoes.map((a) => (
                <tr key={a.interacaoId}>
                  <td>{dataHora(a.dataAvaliacao)}</td>
                  <td>{a.cliente}</td>
                  <td title={a.resposta}>{a.pergunta}</td>
                  <td>{a.produtosSugeridos.join(', ') || '—'}</td>
                  <td>{a.util ? 'Útil' : 'Não útil'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

export default AdminRecomendacao
