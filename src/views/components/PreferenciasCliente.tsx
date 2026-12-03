/* RNF0044-IA - preferências do cliente para a recomendação personalizada.
   Decisão de projeto (o DRS não define como obtê-las): o cliente marca aqui as
   categorias e indicações de uso que lhe interessam, e o chatbot também anota
   as que ele menciona na conversa. Elas são salvas no backend e usadas no
   treinamento do modelo de recomendação junto com as compras e o feedback. */

import { useEffect, useState } from 'react'
import { preferenciasApi, type Preferencias } from '../../api/chatApi'
import { mensagemDoErro } from '../../api/http'
import Feedback from './Feedback'

function PreferenciasCliente({ clienteId }: { clienteId: string }) {
  const [dados, setDados] = useState<Preferencias | null>(null)
  const [erros, setErros] = useState<string[]>([])
  const [sucesso, setSucesso] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    preferenciasApi
      .consultar(clienteId)
      .then(setDados)
      .catch((erro) => setErros([mensagemDoErro(erro)]))
  }, [clienteId])

  async function alternar(preferencia: string) {
    if (!dados || salvando) {
      return
    }
    const novas = dados.preferencias.includes(preferencia)
      ? dados.preferencias.filter((item) => item !== preferencia)
      : [...dados.preferencias, preferencia]
    setSalvando(true)
    try {
      setDados(await preferenciasApi.alterar(clienteId, novas))
      setErros([])
      setSucesso('Preferências salvas. As próximas recomendações do assistente já consideram a alteração.')
    } catch (erro) {
      setSucesso('')
      setErros([mensagemDoErro(erro)])
    } finally {
      setSalvando(false)
    }
  }

  function grupo(titulo: string, opcoes: string[]) {
    return (
      <>
        <p className="eyebrow tracking-luxe" style={{ marginTop: 'var(--space-4)' }}>
          {titulo}
        </p>
        <div className="row" style={{ flexWrap: 'wrap' }}>
          {opcoes.map((opcao) => (
            <button
              key={opcao}
              className={dados?.preferencias.includes(opcao) ? '' : 'btn-outline'}
              onClick={() => alternar(opcao)}
              disabled={salvando}
              aria-pressed={dados?.preferencias.includes(opcao)}
              data-cy={`preferencia-${opcao}`}
            >
              {opcao}
            </button>
          ))}
        </div>
      </>
    )
  }

  return (
    <div className="card" style={{ maxWidth: 'none', marginTop: 'var(--space-4)' }}>
      <p className="eyebrow tracking-luxe">Preferências para recomendação</p>
      <p style={{ color: 'var(--color-muted-foreground)', fontSize: '0.9rem' }}>
        Marque as categorias e indicações de uso que combinam com você. Elas são combinadas com o seu histórico de
        compras e com as suas avaliações no assistente para personalizar as sugestões. O assistente também anota aqui
        as preferências que você contar na conversa.
      </p>

      {dados && grupo('Categorias', dados.opcoes.categorias)}
      {dados && grupo('Tipo de pele, cabelo e uso', dados.opcoes.indicacoes)}

      <Feedback erros={erros} sucesso={sucesso} />
    </div>
  )
}

export default PreferenciasCliente
