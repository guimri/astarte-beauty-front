import { Route, Routes } from 'react-router-dom'
import { AppWatchers } from './controllers/AppWatchers'
import Header from './views/components/Header'
import Footer from './views/components/Footer'
import Chatbot from './views/components/Chatbot'
import ProtectedRoute from './views/components/ProtectedRoute'
import Home from './views/pages/Home'
import Products from './views/pages/Products'
import ProductDetail from './views/pages/ProductDetail'
import Cart from './views/pages/Cart'
import Checkout from './views/pages/Checkout'
import Account from './views/pages/Account'
import Login from './views/pages/Login'
import Register from './views/pages/Register'
import Orders from './views/pages/Orders'
import AdminLayout from './views/pages/admin/AdminLayout'
import AdminProducts from './views/pages/admin/AdminProducts'
import AdminCustomers from './views/pages/admin/AdminCustomers'
import AdminCustomerDetail from './views/pages/admin/AdminCustomerDetail'
import AdminStock from './views/pages/admin/AdminStock'
import AdminSales from './views/pages/admin/AdminSales'
import AdminExchanges from './views/pages/admin/AdminExchanges'
import AdminAnalytics from './views/pages/admin/AdminAnalytics'
import AdminParams from './views/pages/admin/AdminParams'
import AdminRecomendacao from './views/pages/admin/AdminRecomendacao'
import AdminLogs from './views/pages/admin/AdminLogs'

function App() {
  return (
    <div>
      <AppWatchers />
      <Header />

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/produtos" element={<Products />} />
        <Route path="/produtos/:id" element={<ProductDetail />} />
        <Route path="/carrinho" element={<Cart />} />
        <Route path="/entrar" element={<Login />} />
        <Route path="/cadastrar" element={<Register />} />

        <Route
          path="/checkout"
          element={
            <ProtectedRoute>
              <Checkout />
            </ProtectedRoute>
          }
        />
        <Route
          path="/conta"
          element={
            <ProtectedRoute>
              <Account />
            </ProtectedRoute>
          }
        />
        <Route
          path="/pedidos"
          element={
            <ProtectedRoute>
              <Orders />
            </ProtectedRoute>
          }
        />

        {/* área administrativa restrita aos perfis ADMINISTRADOR e GERENTE */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute exigeAdmin>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminAnalytics />} />
          <Route path="analise" element={<AdminAnalytics />} />
          <Route path="produtos" element={<AdminProducts />} />
          <Route path="estoque" element={<AdminStock />} />
          <Route path="vendas" element={<AdminSales />} />
          <Route path="trocas" element={<AdminExchanges />} />
          <Route path="clientes" element={<AdminCustomers />} />
          <Route path="clientes/:id" element={<AdminCustomerDetail />} />
          <Route path="recomendacao" element={<AdminRecomendacao />} />
          <Route path="parametros" element={<AdminParams />} />
          <Route path="logs" element={<AdminLogs />} />
        </Route>
      </Routes>

      <Footer />
      <Chatbot />
    </div>
  )
}

export default App
