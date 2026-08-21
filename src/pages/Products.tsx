import { Link } from "react-router-dom"

function Products() {
    return(
        <div>
            <h2>Todos os produtos</h2>
            <ul>
                <li><Link to="/produtos/1">Batom Matte</Link></li>
                <li><Link to="/produtos/2">Base Líquida</Link></li>
            </ul>
        </div>
    )
}

export default Products