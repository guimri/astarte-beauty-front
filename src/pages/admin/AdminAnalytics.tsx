import { useState } from 'react'
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    Legend,
} from 'recharts'
import { useApp } from '../../controllers/AppController'
import {
    getAvailableCategories,
    buildMonthlySalesByCategory,
    formatCurrencyBRL,
} from '../../models/AnalyticsModel'

const LINE_COLORS = ['#8884d8', '#82ca9d', '#ff7300', '#d84343', '#00b0b0']

function AdminAnalytics() {
    const { orders } = useApp()

    const AvailableCategories = getAvailableCategories(orders)

    const [SelectedCategories, setSelectedCategories] = useState<string[]>(
        AvailableCategories
    )
    const [dataInicio, setDataInicio] = useState('')
    const [dataFim, setDataFim] = useState('')
    const [erro, setErro] = useState('')

    function toggleCategory(categoria: string) {
        setSelectedCategories((prev) =>
            prev.includes(categoria) ? prev.filter((c) => c !== categoria) : [...prev, categoria]
        )
    }

    function handleFilter(event: React.FormEvent) {
        event.preventDefault()
        setErro('')

        if (dataInicio && dataFim && dataFim < dataInicio) {
            setErro('A data de fim não pode ser anterior à data de inicio.')
            return
        }
    }

    const dados = buildMonthlySalesByCategory(
        orders,
        SelectedCategories,
        dataInicio,
        dataFim
    )

    function handleExport() {
        const cabecalho = ['Mês/Ano', ...SelectedCategories]
        const linhas = dados.map((ponto) => [
            ponto.mesAnoLabel,
            ...SelectedCategories.map((categoria) => String(ponto[categoria] ?? 0)),
        ])

        const conteudoCsv = [cabecalho, ...linhas].map((linha) => linha.join(';')).join('/n')

        const blob = new Blob([conteudoCsv], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)

        const link = document.createElement('a')
        link.href = url
        link.download = 'analise-vendas.csv'
        link.click()

        URL.revokeObjectURL(url)
    }

    return (
        <div>
            <h3>Análise de vendas</h3>
            
            <form onSubmit={handleFilter}>
                <label>
                    Data Início:
                    <input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
                </label>
                {' '}
                <label>
                    Data Fim:
                    <input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
                </label>
                {' '}
                <button type="submit">Filtrar</button>
            </form>

            {erro && <p style={{ color: 'red' }} >{erro}</p>}

            <div>
                <p>Categorias:</p>
                {SelectedCategories.length === 0 && <p>Nenhuma venda registrada ainda.</p>}
                {AvailableCategories.map((categoria) => (
                    <label key={categoria} style={{ marginRight: 10 }}>
                        <input
                            type="checkbox"
                            checked={SelectedCategories.includes(categoria)}
                            onChange={() => toggleCategory(categoria)} />
                            {' '}
                            {categoria}
                    </label>
                ))}
            </div>

            {dados.length > 0 && ( 
                <>
                <ResponsiveContainer width="100%" height={350}>
                    <LineChart data={dados}>
                        <CartesianGrid strokeDasharray=" 3 3" />
                        <XAxis dataKey="mesAnoLabel" />
                        <YAxis tickFormatter={(valor) => formatCurrencyBRL(Number(valor))} width={110} />
                        <Tooltip formatter={(valor) => formatCurrencyBRL(Number(valor))} />
                        <Legend />
                        {SelectedCategories.map((categoria, index) => (
                            <Line
                            key={categoria}
                            type="monotone"
                            dataKey={categoria}
                            stroke={LINE_COLORS[index % LINE_COLORS.length]} />
                        ))}
                    </LineChart>
                </ResponsiveContainer>

                <button onClick={handleExport}>Exportar dados (CSV)</button>
                </>
            )}

            {dados.length === 0 && SelectedCategories.length > 0 && (
                <p>Nenhuma venda encontrada para o período/categorias selecionadas</p>
            )}
        </div>
    )
}

export default AdminAnalytics