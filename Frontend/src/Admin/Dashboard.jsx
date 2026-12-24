import { useContext, useEffect, useState } from "react";
import { AuthContext } from "../PrivateRouter/AuthContext";
import api from "../api";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { resolveMediaUrl } from "../utils/media";
import {
  FiAlertTriangle,
  FiArrowRight,
  FiBox,
  FiCheckCircle,
  FiEye,
  FiRefreshCw,
  FiStar,
  FiTag,
} from "react-icons/fi";
import { FaIceCream, FaRupeeSign } from "react-icons/fa";

const formatInr = (amount) =>
  `₹${Math.round(Number(amount) || 0).toLocaleString("en-IN")}`;

const formatNumber = (value) => (Number(value) || 0).toLocaleString("en-IN");

const getDashboardImageUrl = (image) => {
  const imageValue = Array.isArray(image) ? image[0] : image;
  const imagePath = imageValue && typeof imageValue === "object" ? imageValue.url : imageValue;
  return typeof imagePath === "string" ? resolveMediaUrl(imagePath.trim()) : "";
};

const getProductStatusStyle = (status) =>
  status === "Active"
    ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
    : "bg-slate-100 text-slate-600 border border-slate-200";

const statCardThemes = [
  {
    iconBg: "from-[#1AA728] to-emerald-600 shadow-emerald-500/25",
    glow: "bg-emerald-400",
    dot: "bg-[#1AA728]",
    hoverBorder: "hover:border-emerald-300/70",
  },
  {
    iconBg: "from-sky-500 to-blue-600 shadow-sky-500/25",
    glow: "bg-sky-400",
    dot: "bg-sky-500",
    hoverBorder: "hover:border-sky-300/70",
  },
  {
    iconBg: "from-amber-500 to-orange-500 shadow-amber-500/25",
    glow: "bg-amber-400",
    dot: "bg-amber-500",
    hoverBorder: "hover:border-amber-300/70",
  },
  {
    iconBg: "from-[#004D40] to-[#0F766E] shadow-emerald-900/20",
    glow: "bg-teal-400",
    dot: "bg-[#0F766E]",
    hoverBorder: "hover:border-teal-300/70",
  },
];

async function fetchDashboardData() {
  const response = await api.get("/products/dashboard");
  if (!response.data?.summary) {
    throw new Error("The product dashboard returned incomplete data.");
  }
  return response.data;
}

const Dashboard = () => {
  const navigate = useNavigate();
  const { profileName } = useContext(AuthContext);
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;
    fetchDashboardData()
      .then((data) => {
        if (active) {
          setDashboardData(data);
          setLoadError("");
        }
      })
      .catch((error) => {
        if (active) {
          const message = error.response?.data?.message || error.message || "Unable to load dashboard data.";
          setLoadError(message);
          toast.error(message);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshDashboard = async () => {
    setRefreshing(true);
    try {
      setDashboardData(await fetchDashboardData());
      setLoadError("");
      toast.success("Product dashboard refreshed.");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Unable to refresh dashboard data.");
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 py-24">
        <div className="h-11 w-11 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
        <p className="text-sm font-semibold text-slate-500">Loading MIC Monaco dashboard...</p>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-xl flex-col items-center justify-center px-5 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <FiAlertTriangle size={24} />
        </div>
        <h2 className="text-lg font-extrabold text-slate-900">Dashboard data is unavailable</h2>
        <p className="mt-2 text-sm text-slate-500">{loadError}</p>
        <button
          type="button"
          onClick={refreshDashboard}
          disabled={refreshing}
          className="mt-5 rounded-xl bg-[#004D40] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#002F28]"
        >
          {refreshing ? "Retrying..." : "Try again"}
        </button>
      </div>
    );
  }

  const {
    summary,
    categories = [],
    lowStockProducts = [],
    recentProducts = [],
    featuredProducts = [],
  } = dashboardData;
  const totalProducts = Number(summary.totalProducts) || 0;
  const activeProducts = Number(summary.activeProducts) || 0;
  const inactiveProducts = Number(summary.inactiveProducts) || 0;
  const availableUnits = Number(summary.availableUnits) || 0;
  const lowStockCount = Number(summary.lowStockProducts) || 0;
  const outOfStockCount = Number(summary.outOfStockProducts) || 0;
  const activePercentage = totalProducts ? Math.round((activeProducts / totalProducts) * 100) : 0;
  const statusChart = totalProducts
    ? `conic-gradient(#1AA728 0% ${activePercentage}%, #f59e0b ${activePercentage}% 100%)`
    : "#e2e8f0";

  const stats = [
    { label: "Total Products", value: formatNumber(totalProducts), note: "Across all categories", icon: <FaIceCream size={18} /> },
    { label: "Active Products", value: formatNumber(activeProducts), note: "Visible on the customer website", icon: <FiCheckCircle size={18} /> },
    { label: "Inactive Products", value: formatNumber(inactiveProducts), note: "Currently hidden from customers", icon: <FiBox size={18} /> },
    { label: "Units in Stock", value: formatNumber(availableUnits), note: "Total available product units", icon: <FiTag size={18} /> },
    { label: "Low Stock", value: formatNumber(lowStockCount), note: `${formatNumber(outOfStockCount)} currently out of stock`, icon: <FiAlertTriangle size={18} /> },
    { label: "Featured Products", value: formatNumber(summary.featuredProducts), note: "Featured on the storefront", icon: <FiStar size={18} /> },
    { label: "Offer Products", value: formatNumber(summary.offerProducts), note: "Marked as active offers", icon: <FaRupeeSign size={17} /> },
    { label: "Stock Value", value: formatInr(summary.estimatedStockValue), note: "Estimated at selling prices", icon: <FaRupeeSign size={17} /> },
  ];

  const quickActions = [
    {
      label: "Add Product",
      desc: "Create an ice cream listing",
      icon: <FaIceCream size={17} />,
      iconGradient: "from-[#002F28] to-[#004D40] shadow-emerald-950/20",
      hoverRing: "hover:border-[#004D40]/40 hover:bg-emerald-50/40",
      badgeText: "Catalog",
      path: "/admin/products/add",
    },
    {
      label: "All Products",
      desc: "Edit prices, images & stock",
      icon: <FiBox size={17} />,
      iconGradient: "from-sky-500 to-blue-600 shadow-sky-500/25",
      hoverRing: "hover:border-sky-300 hover:bg-sky-50/40",
      badgeText: "Products",
      path: "/admin/products/all",
    },
    {
      label: "Categories",
      desc: "Organize your flavors",
      icon: <FiTag size={17} />,
      iconGradient: "from-[#1AA728] to-emerald-600 shadow-emerald-500/25",
      hoverRing: "hover:border-emerald-300 hover:bg-emerald-50/40",
      badgeText: "Masters",
      path: "/admin/products/category",
    },
    {
      label: "Stock Alerts",
      desc: "Review low stock products",
      icon: <FiAlertTriangle size={17} />,
      iconGradient: "from-amber-500 to-orange-500 shadow-amber-500/25",
      hoverRing: "hover:border-amber-300 hover:bg-amber-50/40",
      badgeText: "Inventory",
      path: "/admin/products/all",
    },
    {
      label: "Featured Items",
      desc: "Manage storefront highlights",
      icon: <FiStar size={17} />,
      iconGradient: "from-teal-500 to-emerald-700 shadow-teal-500/25",
      hoverRing: "hover:border-teal-300 hover:bg-teal-50/40",
      badgeText: "Storefront",
      path: "/admin/products/all",
    },
    {
      label: "Customer Store",
      desc: "Preview the shop website",
      icon: <FiEye size={17} />,
      iconGradient: "from-rose-500 to-red-600 shadow-rose-500/25",
      hoverRing: "hover:border-rose-300 hover:bg-rose-50/40",
      badgeText: "Website",
      path: "/",
    },
  ];

  const maxCategoryCount = Math.max(
    1,
    ...categories.map((category) => Number(category.product_count) || 0),
  );

  return (
    <div className="space-y-6 pb-8">
      <section className="relative flex min-h-[210px] items-center overflow-hidden rounded-3xl border border-primary/35 bg-[#071210] px-6 py-8 text-white shadow-[0_18px_44px_rgba(7,18,16,0.22)] sm:min-h-[250px] sm:px-9 sm:py-10">
        <img
          src="/Images/Adminwelcome.png"
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071210]/80 via-[#071210]/55 to-[#071210]/25" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071210]/75 via-transparent to-[#071210]/25" />

        <div className="relative z-10 w-full">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-light/40 bg-primary/25 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-primary-light backdrop-blur-md">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary-light" />
              Live Product &amp; Inventory Data
            </span>
            <button
              type="button"
              onClick={refreshDashboard}
              disabled={refreshing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md transition hover:bg-white/20 disabled:cursor-wait"
            >
              <FiRefreshCw className={refreshing ? "animate-spin" : ""} />
              {refreshing ? "Refreshing" : "Refresh data"}
            </button>
          </div>
          <h2 className="text-2xl font-black leading-tight tracking-tight drop-shadow-sm sm:text-3xl">
            Welcome back, <span className="text-primary-light">{profileName || "Admin"}</span>
          </h2>
          <p className="mt-2.5 max-w-xl text-xs leading-relaxed text-white/85 drop-shadow-sm sm:text-sm">
            Your MIC Monaco ice cream shop is ready. Monitor product listings, frozen stock,
            featured flavors, and customer offers from one place.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const theme = statCardThemes[index % statCardThemes.length];
          return (
            <article
              key={stat.label}
              className={`group relative overflow-hidden rounded-2xl border border-white/85 bg-white/65 p-5 shadow-[0_8px_28px_rgba(16,41,37,0.06),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:bg-white/85 hover:shadow-[0_16px_34px_rgba(16,41,37,0.1)] ${theme.hoverBorder}`}
            >
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/65 via-transparent to-transparent" />
              <div className={`pointer-events-none absolute -right-6 -top-6 h-28 w-28 rounded-full blur-2xl opacity-20 transition-opacity group-hover:opacity-35 ${theme.glow}`} />
              <div className="relative flex flex-col gap-4">
                <div className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ring-4 ring-white/75 ${theme.iconBg}`}>
                  {stat.icon}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate text-2xl font-black leading-none tracking-tight text-slate-900 sm:text-[27px]">
                    {stat.value}
                  </h3>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${theme.dot}`} />
                    <p className="truncate text-xs font-bold text-slate-600">{stat.label}</p>
                  </div>
                </div>
                <p className="truncate border-t border-slate-900/[0.06] pt-2.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {stat.note}
                </p>
              </div>
            </article>
          );
        })}
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-[#F8FAF9] via-white to-[#F8FAF9] px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#002F28] to-[#004D40] text-[#F5C45E] shadow-xs">
              <FiBox size={16} />
            </span>
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-900">Quick Actions</h3>
              <p className="text-xs text-slate-500">Jump directly to common product workflows</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#004D40]/15 bg-[#EAFBEE] px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-[#004D40]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#1AA728]" />
            {quickActions.length} Shortcuts
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          {quickActions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={() => navigate(action.path)}
              className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-4 text-left shadow-[0_4px_16px_rgba(16,41,37,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${action.hoverRing}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md transition-transform duration-200 group-hover:scale-105 ${action.iconGradient}`}>
                  {action.icon}
                </div>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100/80 text-slate-400 transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-[#004D40] group-hover:text-[#F5C45E]">
                  <FiArrowRight size={13} />
                </span>
              </div>
              <div className="mt-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{action.badgeText}</span>
                <p className="mt-0.5 truncate text-sm font-extrabold text-slate-800 group-hover:text-[#004D40]">{action.label}</p>
                <p className="mt-0.5 truncate text-xs text-slate-500">{action.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <article className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-xs lg:col-span-6">
          <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-[#F8FAF9] via-white to-[#F8FAF9] px-5 py-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#002F28] to-[#004D40] text-[#F5C45E] shadow-xs">
              <FaIceCream size={16} />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Product Categories</h3>
              <p className="text-xs text-slate-500">Catalog size by category</p>
            </div>
          </div>
          <div className="flex-1 space-y-5 p-5">
            {categories.length ? (
              categories.map((category) => {
                const count = Number(category.product_count) || 0;
                const percentage = Math.round((count / maxCategoryCount) * 100);
                return (
                  <div key={category.id}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-bold text-slate-700">{category.name}</span>
                      <span className="shrink-0 font-extrabold text-[#004D40]">
                        {formatNumber(count)} {count === 1 ? "product" : "products"}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#004D40] to-[#1AA728] transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex min-h-[230px] flex-col items-center justify-center text-center">
                <FaIceCream size={26} className="text-slate-300" />
                <p className="mt-2 text-xs font-bold text-slate-700">No product categories yet</p>
                <button
                  type="button"
                  onClick={() => navigate("/admin/products/category")}
                  className="mt-2 text-xs font-bold text-[#004D40] hover:underline"
                >
                  Create a category
                </button>
              </div>
            )}
          </div>
        </article>

        <article className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-xs lg:col-span-3">
          <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-r from-[#F8FAF9] via-white to-[#F8FAF9] px-5 py-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0F766E] to-[#1AA728] text-white shadow-xs">
              <FiCheckCircle size={16} />
            </span>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">Catalog Status</h3>
              <p className="text-xs text-slate-500">Active and inactive products</p>
            </div>
          </div>
          <div className="flex flex-1 flex-col items-center justify-center p-5">
            <div
              className="relative flex h-40 w-40 items-center justify-center rounded-full"
              style={{ background: statusChart }}
              aria-label={`${formatNumber(activeProducts)} active, ${formatNumber(inactiveProducts)} inactive products`}
            >
              <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white">
                <span className="text-2xl font-black leading-none text-[#002F28]">{formatNumber(totalProducts)}</span>
                <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">Products</span>
              </div>
            </div>
            <div className="mt-5 w-full space-y-2.5">
              {[
                { label: "Active", value: activeProducts, color: "bg-[#1AA728]" },
                { label: "Inactive", value: inactiveProducts, color: "bg-amber-500" },
              ].map((item) => (
                <div key={item.label} className="flex items-center justify-between rounded-xl border border-slate-100 bg-[#F8FAF9]/70 px-3 py-2 text-xs">
                  <span className="flex items-center gap-2 font-bold text-slate-700">
                    <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                    {item.label}
                  </span>
                  <span className="font-extrabold text-slate-900">{formatNumber(item.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-xs lg:col-span-3">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-gradient-to-r from-[#F8FAF9] via-white to-[#F8FAF9] px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-xs">
                <FiAlertTriangle size={15} />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-base font-extrabold text-slate-900">Low Stock</h3>
                <p className="truncate text-xs text-slate-500">Products needing attention</p>
              </div>
            </div>
            <button type="button" onClick={() => navigate("/admin/products/all")} className="shrink-0 text-xs font-bold text-[#004D40] hover:underline">
              All
            </button>
          </div>
          <div className="flex flex-1 flex-col justify-between gap-4 p-5">
            {lowStockProducts.length ? (
              <div className="max-h-[340px] space-y-2.5 overflow-y-auto">
                {lowStockProducts.map((product) => {
                  const stock = Number(product.totalStock ?? product.total_stock) || 0;
                  const minimum = Number(product.minimumStock ?? product.minimum_stock) || 0;
                  const imageUrl = getDashboardImageUrl(product.image);
                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => navigate(`/admin/products/add/${product.id}`)}
                      className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-100 bg-[#F8FAF9]/60 p-3 text-left transition hover:border-[#004D40]/25 hover:bg-white hover:shadow-xs"
                    >
                      {imageUrl ? (
                        <img src={imageUrl} alt="" className="h-10 w-12 shrink-0 rounded-xl border border-slate-200 object-cover" />
                      ) : (
                        <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded-xl bg-[#002F28] text-[#F5C45E]">
                          <FaIceCream size={16} />
                        </div>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-extrabold text-slate-800 group-hover:text-[#004D40]">{product.name}</span>
                        <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                          {product.category || "Uncategorized"} · Min. {formatNumber(minimum)}
                        </span>
                      </span>
                      <span className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-bold ${stock === 0 ? "border-rose-200 bg-rose-50 text-rose-700" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
                        {stock === 0 ? "Out" : `${formatNumber(stock)} left`}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex min-h-[210px] flex-col items-center justify-center px-4 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAFBEE] text-[#004D40]">
                  <FiCheckCircle size={22} />
                </div>
                <p className="text-xs font-extrabold text-slate-800">Stock levels look good</p>
                <p className="mt-1 text-[11px] text-slate-500">No active products are below minimum stock.</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => navigate("/admin/products/all")}
              className="w-full cursor-pointer rounded-xl border border-slate-200 bg-[#F8FAF9] py-2 text-xs font-bold text-[#004D40] transition hover:border-[#004D40] hover:bg-[#004D40] hover:text-white"
            >
              Manage Product Stock
            </button>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <article className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-xs lg:col-span-8">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-[#F8FAF9] via-white to-[#F8FAF9] px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#002F28] to-[#004D40] text-[#F5C45E] shadow-xs">
                <FiBox size={15} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Recently Added Products</h3>
                <p className="text-xs text-slate-500">Latest additions to the ice cream catalog</p>
              </div>
            </div>
            <button type="button" onClick={() => navigate("/admin/products/all")} className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#004D40] hover:underline">
              <span>View All</span>
              <FiArrowRight size={13} />
            </button>
          </div>
          <div className="flex-1 p-5">
            <div className="overflow-hidden rounded-2xl border border-[#E2E8E5]">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-gradient-to-r from-[#002F28] to-[#004D40]">
                      <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[#F5C45E]">Product</th>
                      <th className="px-3 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[#F5C45E]">Category</th>
                      <th className="px-3 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[#F5C45E]">Stock</th>
                      <th className="px-3 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[#F5C45E]">Price</th>
                      <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider text-[#F5C45E]">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentProducts.length ? (
                      recentProducts.map((product) => (
                        <tr key={product.id} className="group transition-colors hover:bg-green-light/25">
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={() => navigate(`/admin/products/add/${product.id}`)}
                              className="cursor-pointer text-left"
                            >
                              <span className="block text-xs font-extrabold text-[#004D40] group-hover:underline">{product.name}</span>
                              <span className="mt-0.5 block text-[10px] text-slate-400">{product.product_code}</span>
                            </button>
                          </td>
                          <td className="px-3 py-3.5 text-xs text-slate-600">{product.category || "—"}</td>
                          <td className="px-3 py-3.5 text-xs font-bold text-slate-700">{formatNumber(product.totalStock ?? product.total_stock)}</td>
                          <td className="px-3 py-3.5 whitespace-nowrap text-xs font-bold text-slate-900">{formatInr(product.sellingPrice ?? product.selling_price)}</td>
                          <td className="px-4 py-3.5">
                            <span className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${getProductStatusStyle(product.status)}`}>{product.status}</span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-sm font-semibold text-slate-400">
                          No products found. Add your first ice cream product to get started.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </article>

        <article className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-xs lg:col-span-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-[#F8FAF9] via-white to-[#F8FAF9] px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#1AA728] to-emerald-600 text-white shadow-xs">
                <FiStar size={15} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">Featured Products</h3>
                <p className="text-xs text-slate-500">Active storefront highlights</p>
              </div>
            </div>
            <button type="button" onClick={() => navigate("/admin/products/all")} className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#004D40] hover:underline">
              <span>Manage</span>
              <FiArrowRight size={13} />
            </button>
          </div>
          <div className="flex-1 space-y-3 p-5">
            {featuredProducts.length ? (
              featuredProducts.map((product, index) => {
                const imageUrl = getDashboardImageUrl(product.image);
                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => navigate(`/admin/products/add/${product.id}`)}
                    className="group w-full cursor-pointer rounded-xl border border-slate-100 bg-[#F8FAF9]/60 p-3 text-left transition-all hover:border-[#004D40]/25 hover:bg-white hover:shadow-xs"
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative shrink-0">
                        {imageUrl ? (
                          <img src={imageUrl} alt="" className="h-12 w-14 rounded-xl border border-slate-200 object-cover" />
                        ) : (
                          <div className="flex h-12 w-14 items-center justify-center rounded-xl bg-[#002F28] text-[#F5C45E]">
                            <FaIceCream size={18} />
                          </div>
                        )}
                        <span className={`absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black shadow ${index === 0 ? "bg-gradient-to-br from-[#D4A017] to-[#F5C45E] text-[#002F28]" : "bg-[#002F28] text-white"}`}>
                          {index + 1}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-extrabold text-slate-900 group-hover:text-[#004D40]">{product.name}</p>
                        <p className="mt-0.5 truncate text-[11px] font-medium text-slate-500">{product.category || "Uncategorized"}</p>
                      </div>
                      <span className="shrink-0 rounded-lg bg-[#EAFBEE] px-2 py-1 text-xs font-black text-[#004D40]">
                        {formatInr(product.sellingPrice ?? product.selling_price)}
                      </span>
                    </div>
                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-slate-200/70">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${index === 0 ? "bg-gradient-to-r from-[#D4A017] to-[#1AA728]" : "bg-gradient-to-r from-[#004D40] to-[#0F766E]"}`}
                        style={{ width: `${Math.max(20, 100 - index * 15)}%` }}
                      />
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-[#004D40]">
                  <FaIceCream size={18} />
                </div>
                <p className="text-xs font-bold text-slate-700">No featured products yet</p>
                <p className="mt-1 text-[11px] text-slate-400">Mark a product as featured to highlight it here.</p>
              </div>
            )}
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        <article className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#004D40] bg-gradient-to-br from-[#002F28] via-[#004D40] to-[#0F766E] p-5 text-white shadow-sm">
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[#F5C45E]/15 blur-2xl" />
          <div className="relative">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#F5C45E]">Inventory Overview</span>
            <p className="mt-3 text-2xl font-black tracking-tight">{formatInr(summary.estimatedStockValue)}</p>
            <p className="text-xs text-emerald-100/80">Estimated value at current selling prices</p>
          </div>
          <div className="relative mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 text-xs">
            <div>
              <p className="text-emerald-100/70">Available Units</p>
              <p className="mt-0.5 text-sm font-extrabold text-white">{formatNumber(availableUnits)}</p>
            </div>
            <div>
              <p className="text-emerald-100/70">Low Stock Products</p>
              <p className="mt-0.5 text-sm font-extrabold text-[#F5C45E]">{formatNumber(lowStockCount)}</p>
            </div>
          </div>
        </article>

        <article className="flex flex-col justify-between rounded-2xl border border-[#E2E8E5] bg-white p-5 shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-[#004D40]">
                  <FiTag size={15} />
                </span>
                <h3 className="text-sm font-extrabold text-slate-900">Storefront Collections</h3>
              </div>
              <button type="button" onClick={() => navigate("/admin/products/all")} className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#004D40] hover:underline">
                Products <FiArrowRight size={12} />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-emerald-200/80 bg-[#EAFBEE]/60 p-3">
                <p className="text-lg font-black leading-none text-[#004D40]">{formatNumber(summary.featuredProducts)}</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700">Featured</p>
              </div>
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-3">
                <p className="text-lg font-black leading-none text-amber-800">{formatNumber(summary.offerProducts)}</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-amber-700">Offers</p>
              </div>
            </div>
          </div>
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500">
            Product display flags control which items appear on your shop website.
          </p>
        </article>

        <article className="flex flex-col justify-between rounded-2xl border border-[#E2E8E5] bg-white p-5 shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <FiCheckCircle size={15} />
                </span>
                <h3 className="text-sm font-extrabold text-slate-900">Catalog Availability</h3>
              </div>
              <button type="button" onClick={() => navigate("/admin/products/all")} className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#004D40] hover:underline">
                All Products <FiArrowRight size={12} />
              </button>
            </div>
            <div className="mt-4 flex items-end justify-between">
              <div>
                <p className="text-2xl font-black text-slate-900">{activePercentage}%</p>
                <p className="text-xs text-slate-500">Products active on the website</p>
              </div>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                {formatNumber(activeProducts)} / {formatNumber(totalProducts)}
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#004D40] to-[#0F766E] transition-all duration-500"
                style={{ width: `${activePercentage}%` }}
              />
            </div>
          </div>
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500">
            {formatNumber(inactiveProducts)} inactive {inactiveProducts === 1 ? "product is" : "products are"} hidden from customers.
          </p>
        </article>
      </section>
    </div>
  );
};

export default Dashboard;
