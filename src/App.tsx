import { Routes, Route } from 'react-router-dom'
import Header from './views/components/Header'
import Footer from './views/components/Footer'
import Chatbot from './views/components/Chatbot'
import Home from './pages/Home'
import Products from './pages/Products'
import ProductsDetail from './pages/ProductsDetail'
import Cart from './pages/Cart'
import Account from './pages/Account'
import Checkout from './pages/Checkout'
import Login from './pages/Login'
import Register from './pages/Register'
import Orders from './pages/Orders'
import AdminLayout from './pages/admin/AdminLayout'
import AdminProducts from './pages/admin/AdminProducts'
import AdminCustomers from './pages/admin/AdminCustomers'
import AdminCustomerDetail from './pages/admin/AdminCustomerDetail'
import AdminStock from './pages/admin/AdminStock'
import AdminSales from './pages/admin/AdminSales'
import AdminExchanges from './pages/admin/AdminExchanges'
import AdminAnalytics from './pages/admin/AdminAnalytics'


function App() {
  return (
    <div>
      <Header/>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/produtos" element={<Products />} />
        <Route path="/produtos/:id" element={<ProductsDetail/>} />
        <Route path="/carrinho" element={<Cart />} />
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/conta" element={<Account />} />
        <Route path="/entrar" element={<Login />} />
        <Route path="/cadastrar" element={<Register />} />
        <Route path="/pedidos" element={<Orders />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route path="produtos" element={<AdminProducts />} />
          <Route path="clientes" element={<AdminCustomers />} />
          <Route path="clientes/:id" element={<AdminCustomerDetail />} />
          <Route path="estoque" element={<AdminStock />} />
          <Route path="vendas" element={<AdminSales />} />
          <Route path="trocas" element={<AdminExchanges />} />
          <Route path="analise" element={<AdminAnalytics />} />
        </Route>
      </Routes>
      <Footer />
      <Chatbot />
    </div>
  )
}

export default App
