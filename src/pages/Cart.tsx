import { Link } from "react-router-dom"
import { useApp } from "../controllers/AppController"


function Cart() {
    const { cart, updateCartQuantity, removeFromCart } = useApp()

    const total = cart.reduce(
        (soma, item) => soma + item.product.preco * item.quantidade,
        0
    )

    if (cart.length === 0) {
        return (
            <div>
                <h2>Carrinho</h2>
                <p>O carrinho está vazio.</p>
                <Link to="/produtos">Continuar comprando</Link>
            </div>
        )
    }

    return (
        <div>
            <h2>Carrinho</h2>
            <ul>
                {cart.map((item) => (
                    <li key={item.product.id}>
                        {item.product.nome} - R$ {item.product.preco.toFixed(2)} x {' '}
                        <input
                            type="number"
                            value={item.quantidade}
                            min= {1}
                            max= {item.product.estoque}
                            onChange={(e) =>
                                updateCartQuantity(item.product.id, Number(e.target.value))
                            }
                        />
                        {' '}
                        <button onClick={() => removeFromCart(item.product.id)}>Remover</button>
                    </li>
                ))}
            </ul>
            <p>Total: R$ {total.toFixed(2)}</p>
            <Link to="/checkout">Finalizar compra</Link>
        </div>
    )
}

export default Cart