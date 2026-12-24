import React from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { createHashRouter, RouterProvider } from "react-router-dom";
import { AuthProvider } from "./PrivateRouter/AuthContext.jsx";
import { StoreProvider } from "./PrivateRouter/StoreContext.jsx";
import PrivateRoute from "./PrivateRouter/PrivateRouter.jsx";
import { AdminProvider } from "./PrivateRouter/AdminContext.jsx";
import { Toaster } from "react-hot-toast";
import Loader from "./Components/CommenComponents/Loader.jsx";

// Lazy Load Main Components
const Home = React.lazy(() => import("./Components/Home/Home.jsx"));


const Login = React.lazy(() => import("./Auth/Login.jsx"));
const Register = React.lazy(() => import("./Auth/Register.jsx"));

// Lazy Load Admin Components
const AdminPanel = React.lazy(() => import("./Admin/AdminPanel.jsx"));
const Dashboard = React.lazy(() => import("./Admin/Dashboard.jsx"));
const ProductList = React.lazy(() => import("./Admin/Products/Allproducts.jsx"));
const ProductForm = React.lazy(() => import("./Admin/Products/AddProducts.jsx"));
const CategoryManager = React.lazy(() => import("./Admin/Categories/Category.jsx"));
const AdminSettings = React.lazy(() => import("./Admin/Settings/Settings.jsx"));
const LocationSettings = React.lazy(() => import("./Admin/Settings/LocationSettings.jsx"));
const ReceiptSettings = React.lazy(() => import("./Admin/Settings/ReceiptSettings.jsx"));
const GstSettings = React.lazy(() => import("./Admin/Settings/GstSettings.jsx"));
const AdminProfile = React.lazy(() => import("./Admin/Settings/Profile.jsx"));
const Coupons = React.lazy(() => import("./Admin/Settings/Coupons.jsx"));
const TagOffers = React.lazy(() => import("./Admin/Settings/TagOffers.jsx"));
const DeliverySettings = React.lazy(() => import("./Admin/Settings/DeliverySettings.jsx"));
const PaymentSettings = React.lazy(() => import("./Admin/Settings/PaymentSettings.jsx"));
const BannerManagement = React.lazy(() => import("./Admin/Banners/BannerManagement.jsx"));
const VideoManagement = React.lazy(() => import("./Admin/Banners/VideoManagement.jsx"));

// Lazy Load Super Admin Components
const SuperAdminPanel = React.lazy(() => import("./SuperAdmin/SuperAdminPanel.jsx"));
const SuperDashboard = React.lazy(() => import("./SuperAdmin/SuperDashboard.jsx"));
const SuperProfile = React.lazy(() => import("./SuperAdmin/SuperSettings/SuperProfile.jsx"));
const SuperSettings = React.lazy(() => import("./SuperAdmin/SuperSettings/SuperSettings.jsx"));
const CodeSettings = React.lazy(() => import("./Admin/Settings/CodeSettings.jsx"));
const AllIceCreamShop = React.lazy(() => import("./SuperAdmin/IceCreamShopmanegement/AllIceCreamShop.jsx"));
const IceCreamShopDetails = React.lazy(() => import("./SuperAdmin/IceCreamShopmanegement/IceCreamShopDetails.jsx"));

const ErrorPage = React.lazy(() => import("./Admin/Pages/ErrorPage.jsx"));

const router = createHashRouter([
  {
    path: "/",
    element: <App />,
    errorElement: <ErrorPage />,
    children: [
      { path: "/", element: <Home /> },
      
    ],
  },
  { path: "/login", element: <Login /> },
  { path: "/register", element: <Register /> },
  {
    path: "/admin",
    element: (
      <PrivateRoute allowedRoles={["admin"]}>
        <AdminProvider>
          <AdminPanel />
        </AdminProvider>
      </PrivateRoute>
    ),
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "products/all", element: <ProductList /> },
      { path: "products/add", element: <ProductForm /> },
      { path: "products/add/:id", element: <ProductForm /> },
      { path: "products/view/:id", element: <ProductForm /> },
      { path: "products/category", element: <CategoryManager /> },
      { path: "products/category/:action", element: <CategoryManager /> },
      { path: "products/category/:id/:action", element: <CategoryManager /> },
      { path: "settings", element: <AdminSettings /> },
      { path: "settings/location", element: <LocationSettings /> },
      { path: "settings/delivery", element: <DeliverySettings /> },
      { path: "settings/payments", element: <PaymentSettings /> },
      { path: "settings/receipt", element: <ReceiptSettings /> },
      { path: "settings/gst", element: <GstSettings /> },
      { path: "settings/codes", element: <CodeSettings backTo="/admin/settings" scope="admin" /> },
      { path: "settings/code-generation", element: <CodeSettings backTo="/admin/settings" scope="admin" /> },
      { path: "settings/profile", element: <AdminProfile /> },
      { path: "coupons", element: <Coupons /> },
      { path: "tagoffers", element: <TagOffers /> },
      { path: "profile", element: <AdminProfile /> },
      { path: "banners", element: <BannerManagement /> },
      { path: "videos", element: <VideoManagement /> },
    ],
  },
  {
    path: "/superadmin",
    element: (
      <PrivateRoute allowedRoles={["superadmin"]}>
        <SuperAdminPanel />
      </PrivateRoute>
    ),
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <SuperDashboard /> },
      { path: "profile", element: <SuperProfile /> },
      { path: "settings", element: <SuperSettings /> },
      { path: "code-settings", element: <CodeSettings backTo="/superadmin/settings" scope="superadmin" /> },
      { path: "branches", element: <AllIceCreamShop /> },
      { path: "branches/:id", element: <IceCreamShopDetails /> },
      { path: "materials", element: <ProductList basePath="/superadmin/materials" /> },
      { path: "materials/add", element: <ProductForm /> },
      { path: "materials/add/:id", element: <ProductForm /> },
      { path: "materials/view/:id", element: <ProductForm /> },
      { path: "agencies", element: <AllIceCreamShop /> },
      { path: "agencies/:id", element: <IceCreamShopDetails /> },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <AuthProvider>
    <StoreProvider>
      <Toaster position="top-left" reverseOrder={false} />
      <React.Suspense fallback={<Loader />}>
        <RouterProvider router={router} />
      </React.Suspense>
    </StoreProvider>
  </AuthProvider>
);
