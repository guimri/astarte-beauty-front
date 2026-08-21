import { useParams } from "react-router-dom";


function ProductsDetail() {
    const {id} = useParams()

    return (
        <div>
            <h2>Detalhe do produto</h2>
            <p>ID do produto: {id}</p>
        </div>
    )
}

export default ProductsDetail