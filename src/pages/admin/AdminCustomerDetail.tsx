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
        return <p>Cliente não encontrado</p>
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
            <h3>Editar Cliente</h3>

            <form onSubmit={handleSave}>
                <div>
                    <label>Nome:</label>
                    <input value={nome} onChange={(e) => setNome(e.target.value)} required />
                </div>

                <div>
                    <label>Email:</label>
                    <input value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>

                <button type="submit">Salvar</button>
            </form>

            <button onClick={handleToggleActive}>
                {customer.ativo ? 'Inativar cliente' : 'Ativar cliente'}
            </button>
        </div>
    )
}

export default AdminCustomerDetail