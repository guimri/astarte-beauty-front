type ProductCardProps = {
    name: string
    price: number
}

function ProductCard({name, price}: ProductCardProps) {
    return (
        <div>
            <p>{name}</p>
            <p>R$ {price.toFixed(2)}</p>
        </div>
    )
}

export default ProductCard