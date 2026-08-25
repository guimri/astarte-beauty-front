type AstarteMarkProps = {
    size?: number
    color?: string
}

function AstarteMark ({ size = 20, color = 'currentColor' }: AstarteMarkProps) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 100 100"
            fill={color}
            aria-hidden="true"
        >
            <path
                d="M50 0
                L58 38 L92 20 L62 46 L100 50
                L62 54 L92 80 L58 62 L50 100
                L42 62 L8 80 L38 54 L0 50
                L38 46 L8 20 L42 38 Z"
            />
        </svg>
    )
}

export default AstarteMark
