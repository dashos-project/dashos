import { createBrowserRouter, Navigate, RouterProvider } from "react-router"
import { AdminOnly } from "./components/auth/AdminOnly"
import { RequireSession } from "./components/auth/RequireSession"
import { AppLayout } from "./components/layout/AppLayout"
import { ToastProvider } from "./components/ui/toast"
import { TooltipProvider } from "./components/ui/tooltip"
import { ChangePassword } from "./pages/ChangePassword"
import { Clients } from "./pages/Clients"
import { Equipment } from "./pages/Equipment"
import { Home } from "./pages/Home"
import { Login } from "./pages/Login"
import { NewClient } from "./pages/NewClient"
import { NewEquipment } from "./pages/NewEquipment"
import { NewService } from "./pages/NewService"
import { NewServiceOrder } from "./pages/NewServiceOrder"
import { NewSupplier } from "./pages/NewSupplier"
import { NewUser } from "./pages/NewUser"
import { NewSale } from "./pages/NewSale"
import { NewStockItem } from "./pages/NewStockItem"
import { NewStockMovement } from "./pages/NewStockMovement"
import { SaleDetail } from "./pages/SaleDetail"
import { Sales } from "./pages/Sales"
import { ServiceOrderDetail } from "./pages/ServiceOrderDetail"
import { ServiceOrders } from "./pages/ServiceOrders"
import { Services } from "./pages/Services"
import { StockItems } from "./pages/StockItems"
import { StockMovements } from "./pages/StockMovements"
import { Suppliers } from "./pages/Suppliers"
import { UnderDevelopment } from "./pages/UnderDevelopment"
import { Users } from "./pages/Users"

const router = createBrowserRouter([
  { path: "/login", element: <Login /> },
  { path: "/trocar-senha", element: <ChangePassword /> },
  {
    path: "/",
    element: <RequireSession><AppLayout /></RequireSession>,
    children: [
      { index: true, element: <Home /> },
      {
        path: "ordens-de-servico",
        handle: { breadcrumb: "Ordem de serviço" },
        children: [
          { index: true, element: <ServiceOrders /> },
          { path: "nova", element: <NewServiceOrder />, handle: { breadcrumb: "Nova OS" } },
          { path: ":id", element: <ServiceOrderDetail />, handle: { breadcrumb: "Detalhes da OS", fitViewport: true } },
        ],
      },
      {
        path: "clientes",
        handle: { breadcrumb: "Clientes" },
        children: [
          { index: true, element: <Clients /> },
          { path: "novo", element: <NewClient />, handle: { breadcrumb: "Novo cliente" } },
        ],
      },
      {
        path: "equipamentos",
        handle: { breadcrumb: "Equipamentos" },
        children: [
          { index: true, element: <Equipment /> },
          { path: "novo", element: <NewEquipment />, handle: { breadcrumb: "Novo equipamento" } },
        ],
      },
      {
        path: "servicos",
        handle: { breadcrumb: "Serviços" },
        children: [
          { index: true, element: <Services /> },
          { path: "novo", element: <NewService />, handle: { breadcrumb: "Novo serviço" } },
        ],
      },
      {
        path: "fornecedores",
        handle: { breadcrumb: "Fornecedores" },
        children: [
          { index: true, element: <Suppliers /> },
          { path: "novo", element: <NewSupplier />, handle: { breadcrumb: "Novo fornecedor" } },
        ],
      },
      {
        path: "vendas",
        handle: { breadcrumb: "Vendas" },
        children: [
          { index: true, element: <Sales /> },
          { path: "nova", element: <NewSale />, handle: { breadcrumb: "Nova venda" } },
          { path: ":id", element: <SaleDetail />, handle: { breadcrumb: "Detalhes da venda", fitViewport: true } },
        ],
      },
      {
        path: "estoque",
        children: [
          { index: true, element: <Navigate replace to="/estoque/pecas" /> },
          {
            path: "pecas",
            handle: { breadcrumb: "Estoque de peças" },
            children: [
              { index: true, element: <StockItems key="part" kind="part" /> },
              { path: "nova", element: <NewStockItem kind="part" />, handle: { breadcrumb: "Nova peça" } },
            ],
          },
          {
            path: "produtos",
            handle: { breadcrumb: "Estoque de produtos" },
            children: [
              { index: true, element: <StockItems key="product" kind="product" /> },
              { path: "novo", element: <NewStockItem kind="product" />, handle: { breadcrumb: "Novo produto" } },
            ],
          },
          {
            path: "movimentacoes",
            handle: { breadcrumb: "Movimentações de estoque" },
            children: [
              { index: true, element: <StockMovements /> },
              { path: "nova", element: <NewStockMovement />, handle: { breadcrumb: "Nova movimentação" } },
            ],
          },
        ],
      },
      {
        path: "usuarios",
        element: <AdminOnly />,
        handle: { breadcrumb: "Usuários" },
        children: [
          { index: true, element: <Users /> },
          { path: "novo", element: <NewUser />, handle: { breadcrumb: "Novo usuário" } },
        ],
      },
      { path: "tecnicos", element: <Navigate replace to="/usuarios" /> },
      { path: "*", element: <UnderDevelopment section="Página não encontrada" /> },
    ],
  },
])

function App() {
  return (
    <TooltipProvider delayDuration={200}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </TooltipProvider>
  )
}

export default App
