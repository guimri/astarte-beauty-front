import { useParams, useNavigate } from "react-router-dom";
import { useApp } from "../../controllers/AppController";
import { useEffect, useState } from "react";

function AdminCustomerDetail() {
    const { id } = useParams();
    const { customers, updateCustomer } = useApp();
    const navigate = useNavigate();

    const customer = customers.find((c) => c.id === id)

    const [nome, setNome] = useState(' ')
    const [email, setEmail] = useState(' ')

    useEffect(() => {
        if (customer) {
            setNome(customer.nome)
            setEmail(customer.email)
        }
    }, [customer])

    if (!customer) {
        return (
            <div>
                <p>Cliente não encontrado</p>
            </div>
        )
    }


    function handleSave(event: React.FormEvent) {
        event.preventDefault()
        updateCustomer(customer!.id, { nome, email })
        navigate('/admin/clientes')
    }

    function handleToggleActive() {
        updateCustomer(customer!.id, { ativo: !customer!.ativo })
    }

    return (
        <div>
            <p className="eyebrow tracking-luxe">Cadastro de clientes</p>
            <h1>Editar cliente</h1>

            <form onSubmit={handleSave} className="card">
                <label>Nome:</label>
                <input value={nome} onChange={(e) => setNome(e.target.value)} required />


                <label>Email:</label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} required />


                <div className="row" style={{ marginTop: 'var(--space-3)' }}>
                    <button type="submit">Salvar</button>


                    <button type="button" className="btn-outline" onClick={handleToggleActive}>
                        {customer.ativo ? 'Inativar cliente' : 'Ativar cliente'}
                    </button>
                </div>
            </form>
        </div>
    )
}

export default AdminCustomerDetail