/* Formulário de endereço reutilizado no cadastro, na conta e no checkout.
   Cobre a composição obrigatória do RN0023 e os tipos do RN0021/RN0022. */

import type { Address, TipoEndereco } from '../../models/types'
import { TIPOS_LOGRADOURO, TIPOS_RESIDENCIA } from '../../models/DomainData'
import { maskCEP } from '../../utils/masks'
import './Checkout.css'

type AddressFormProps = {
  value: Address
  onChange: (address: Address) => void
}

function AddressForm({ value, onChange }: AddressFormProps) {
  function set<K extends keyof Address>(campo: K, conteudo: Address[K]) {
    onChange({ ...value, [campo]: conteudo })
  }

  function toggleTipo(tipo: TipoEndereco) {
    const tipos = value.tipos.includes(tipo)
      ? value.tipos.filter((item) => item !== tipo)
      : [...value.tipos, tipo]
    onChange({ ...value, tipos })
  }

  return (
    <div>
      <div className="checkout-subcard__grid">
        <div>
          <label>Nome do endereço</label>
          <input
            data-cy="endereco-nome"
            value={value.nomeEndereco}
            placeholder="Ex.: Casa, Trabalho"
            onChange={(e) => set('nomeEndereco', e.target.value)}
          />
        </div>

        <div>
          <label>Tipo de residência</label>
          <select
            data-cy="endereco-tipo-residencia"
            value={value.tipoResidencia}
            onChange={(e) => set('tipoResidencia', e.target.value)}
          >
            <option value="">Selecione</option>
            {TIPOS_RESIDENCIA.map((tipo) => (
              <option key={tipo} value={tipo}>
                {tipo}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Tipo de logradouro</label>
          <select
            data-cy="endereco-tipo-logradouro"
            value={value.tipoLogradouro}
            onChange={(e) => set('tipoLogradouro', e.target.value)}
          >
            <option value="">Selecione</option>
            {TIPOS_LOGRADOURO.map((tipo) => (
              <option key={tipo} value={tipo}>
                {tipo}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Logradouro</label>
          <input data-cy="endereco-logradouro" value={value.logradouro} onChange={(e) => set('logradouro', e.target.value)} />
        </div>

        <div>
          <label>Número</label>
          <input data-cy="endereco-numero" value={value.numero} onChange={(e) => set('numero', e.target.value)} />
        </div>

        <div>
          <label>Bairro</label>
          <input data-cy="endereco-bairro" value={value.bairro} onChange={(e) => set('bairro', e.target.value)} />
        </div>

        <div>
          <label>CEP</label>
          <input
            data-cy="endereco-cep"
            value={value.cep}
            placeholder="00000-000"
            onChange={(e) => set('cep', maskCEP(e.target.value))}
          />
        </div>

        <div>
          <label>Cidade</label>
          <input data-cy="endereco-cidade" value={value.cidade} onChange={(e) => set('cidade', e.target.value)} />
        </div>

        <div>
          <label>Estado</label>
          <input data-cy="endereco-estado" value={value.estado} onChange={(e) => set('estado', e.target.value)} />
        </div>

        <div>
          <label>País</label>
          <input data-cy="endereco-pais" value={value.pais} onChange={(e) => set('pais', e.target.value)} />
        </div>

        <div>
          <label>Observações (opcional)</label>
          <input
            value={value.observacoes ?? ''}
            onChange={(e) => set('observacoes', e.target.value)}
          />
        </div>
      </div>

      <div className="row" style={{ marginTop: 'var(--space-4)', flexWrap: 'wrap' }}>
        <label className="row" style={{ marginBottom: 0, width: 'auto' }}>
          <input
            data-cy="endereco-tipo-entrega"
            type="checkbox"
            checked={value.tipos.includes('ENTREGA')}
            onChange={() => toggleTipo('ENTREGA')}
          />
          Endereço de entrega
        </label>
        <label className="row" style={{ marginBottom: 0, width: 'auto' }}>
          <input
            data-cy="endereco-tipo-cobranca"
            type="checkbox"
            checked={value.tipos.includes('COBRANCA')}
            onChange={() => toggleTipo('COBRANCA')}
          />
          Endereço de cobrança
        </label>
      </div>
    </div>
  )
}

export default AddressForm