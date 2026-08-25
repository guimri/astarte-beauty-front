import { Link } from "react-router-dom"
import { useApp } from "../controllers/AppController"


function Cart() {
    const { cart, updateCartQuantity, removeFromCart } = useApp()

    const total = cart.reduce(
        (soma, item) => soma + item.product.preco * item.quantidade, 0
    )

    if (cart.length === 0) {
        return (
            <div className="page">
                <h2>Carrinho</h2>
                <p>O carrinho está vazio.</p>
                <Link to="/produtos">Continuar comprando</Link>
            </div>
        )
    }

    return (
        <div className="page">
            <h2>Carrinho</h2>

            <div className="stack">
                {cart.map((item) => (
                    <div key={item.product.id} className="card row" style={{ justifyContent: 'space-between' }}>
                        {item.product.nome} - R$ {item.product.preco.toFixed(2)} x {' '}

                        <div>
                            <strong>{item.product.nome}</strong>
                            <p className="price" style={{ margin: 0 }}>R$ {item.product.preco.toFixed(2)}</p>
                        </div>

                        <div className="row">
                            <input
                                type="number"
                                value={item.quantidade}
                                min={1}
                                max={item.product.estoque}
                                style={{ maxWidth: 80, marginBottom: 0 }}
                                onChange={(e) =>
                                    updateCartQuantity(item.product.id, Number(e.target.value))
                                }
                            />
                            <button className="btn-outline" onClick={() => removeFromCart(item.product.id)}>Remover</button>
                        </div>
                    </div>
                ))}
            </div>

            <hr />

            <div className="row" style={{ justifyContent: 'space-between' }}>
                <h3>Total: <span className="price">R$ {total.toFixed(2)}</span></h3>
                <Link to="/checkout">
                    <button>Finalizar compra</button>
                </Link>
            </div>
        </div>
    )
}

export default Cart