/* Formulário de cartão de crédito (RN0024 / RN0025 / RF0027). */

import type { CreditCard } from '../../models/types'
import { BANDEIRAS } from '../../models/DomainData'
import { maskCardNumber, maskValidade } from '../../utils/masks'
import './Checkout.css'

type CardFormProps = {
  value: CreditCard
  onChange: (card: CreditCard) => void
}

function CardForm({ value, onChange }: CardFormProps) {
  function set<K extends keyof CreditCard>(campo: K, conteudo: CreditCard[K]) {
    onChange({ ...value, [campo]: conteudo })
  }

  return (
    <div>
      <div className="checkout-subcard__grid">
        <div>
          <label>Número do cartão</label>
          <input
            data-cy="cartao-numero"
            value={value.numero}
            placeholder="0000 0000 0000 0000"
            onChange={(e) => set('numero', maskCardNumber(e.target.value))}
          />
        </div>

        <div>
          <label>Nome impresso no cartão</label>
          <input data-cy="cartao-nome" value={value.nomeTitular} onChange={(e) => set('nomeTitular', e.target.value)} />
        </div>

        <div>
          <label>Bandeira</label>
          <select data-cy="cartao-bandeira" value={value.bandeira} onChange={(e) => set('bandeira', e.target.value)}>
            <option value="">Selecione</option>
            {BANDEIRAS.map((bandeira) => (
              <option key={bandeira} value={bandeira}>
                {bandeira}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label>Validade</label>
          <input
            data-cy="cartao-validade"
            value={value.validade}
            placeholder="MM/AAAA"
            onChange={(e) => set('validade', maskValidade(e.target.value))}
          />
        </div>

        <div>
          <label>Código de segurança</label>
          <input
            data-cy="cartao-cvv"
            value={value.cvv}
            placeholder="000"
            onChange={(e) => set('cvv', e.target.value.replace(/\D/g, '').slice(0, 4))}
          />
        </div>
      </div>

      <label className="row" style={{ marginTop: 'var(--space-4)', marginBottom: 0, width: 'auto' }}>
        <input
          type="checkbox"
          data-cy="cartao-preferencial"
          checked={value.preferencial}
          onChange={(e) => set('preferencial', e.target.checked)}
        />
        Definir como cartão preferencial
      </label>
    </div>
  )
}

export default CardForm
