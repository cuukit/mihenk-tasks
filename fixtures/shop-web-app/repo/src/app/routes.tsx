import { Navigate, type RouteObject } from 'react-router';
import { AdminOrdersPage } from '../features/admin/AdminOrdersPage';
import { AdminProductsPage } from '../features/admin/AdminProductsPage';
import { CartPage } from '../features/cart/CartPage';
import { CheckoutPage } from '../features/checkout/CheckoutPage';
import { OrderConfirmationPage } from '../features/checkout/OrderConfirmationPage';
import { OrderHistoryPage } from '../features/orders/OrderHistoryPage';
import { ProductDetailPage } from '../features/products/ProductDetailPage';
import { ProductListPage } from '../features/products/ProductListPage';
import { SavedPage } from '../features/saved/SavedPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ReturnsPolicyPage } from '../pages/ReturnsPolicyPage';
import { Layout } from './Layout';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { index: true, element: <Navigate to="/products" replace /> },
      { path: 'products', element: <ProductListPage /> },
      { path: 'products/:productId', element: <ProductDetailPage /> },
      { path: 'saved', element: <SavedPage /> },
      { path: 'cart', element: <CartPage /> },
      { path: 'checkout', element: <CheckoutPage /> },
      { path: 'orders', element: <OrderHistoryPage /> },
      { path: 'orders/:orderId', element: <OrderConfirmationPage /> },
      { path: 'returns', element: <ReturnsPolicyPage /> },
      { path: 'admin/products', element: <AdminProductsPage /> },
      { path: 'admin/orders', element: <AdminOrdersPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
