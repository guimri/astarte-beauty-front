/* Exibição padronizada de erros e mensagens de sucesso, usando as classes
   .error-text e .success-text já definidas no Design System. */

type FeedbackProps = {
  erros?: string[]
  sucesso?: string
}

function Feedback({ erros = [], sucesso }: FeedbackProps) {
  if (erros.length === 0 && !sucesso) {
    return null
  }

  return (
    <div style={{ marginTop: 'var(--space-3)' }}>
      {erros.map((erro) => (
        <p key={erro} className="error-text" style={{ margin: '0 0 var(--space-1)' }}>
          {erro}
        </p>
      ))}
      {sucesso && (
        <p className="success-text" style={{ margin: 0 }}>
          {sucesso}
        </p>
      )}
    </div>
  )
}

export default Feedback
