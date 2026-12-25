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
  FiLayers,
  FiPackage,
  FiPlus,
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
  const imagePath =
    imageValue && typeof imageValue === "object" ? imageValue.url : imageValue;
  return typeof imagePath === "string" ? resolveMediaUrl(imagePath.trim()) : "";
};

const getProductStatusStyle = (status) =>
  status === "Active"
    ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
    : "bg-[#3B075B]/[0.06] text-[#563B65] border border-[#3B075B]/15";

const statCardThemes = [
  {
    iconBg: "from-[#3B075B] to-[#6A1686] text-[#FFD76A] shadow-[#3B075B]/25",
    glow: "bg-[#6A1686]",
    dot: "bg-[#3B075B]",
    bar: "from-[#3B075B] to-[#D4A017]",
    hoverBorder: "hover:border-[#6A1686]/45",
  },
  {
    iconBg: "from-emerald-600 to-emerald-500 text-white shadow-emerald-600/25",
    glow: "bg-emerald-400",
    dot: "bg-emerald-500",
    bar: "from-emerald-600 to-emerald-400",
    hoverBorder: "hover:border-emerald-300",
  },
  {
    iconBg: "from-slate-600 to-slate-500 text-white shadow-slate-500/20",
    glow: "bg-slate-400",
    dot: "bg-slate-500",
    bar: "from-slate-500 to-slate-400",
    hoverBorder: "hover:border-slate-300",
  },
  {
    iconBg: "from-blue-700 to-blue-500 text-white shadow-blue-600/25",
    glow: "bg-blue-400",
    dot: "bg-blue-600",
    bar: "from-blue-700 to-blue-400",
    hoverBorder: "hover:border-blue-300",
  },
  {
    iconBg: "from-amber-600 to-amber-500 text-white shadow-amber-500/25",
    glow: "bg-amber-400",
    dot: "bg-amber-500",
    bar: "from-amber-500 to-orange-400",
    hoverBorder: "hover:border-amber-300",
  },
  {
    iconBg: "from-[#A66B00] via-[#D4A017] to-[#FFD76A] text-[#26033D] shadow-[#D4A017]/30",
    glow: "bg-[#FFD76A]",
    dot: "bg-[#D4A017]",
    bar: "from-[#A66B00] to-[#FFD76A]",
    hoverBorder: "hover:border-[#D4A017]/60",
  },
  {
    iconBg: "from-rose-700 to-rose-500 text-white shadow-rose-500/25",
    glow: "bg-rose-400",
    dot: "bg-rose-600",
    bar: "from-rose-600 to-pink-400",
    hoverBorder: "hover:border-rose-300",
  },
  {
    iconBg: "from-teal-700 to-teal-500 text-white shadow-teal-600/25",
    glow: "bg-teal-400",
    dot: "bg-teal-600",
    bar: "from-teal-700 to-teal-400",
    hoverBorder: "hover:border-teal-300",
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
          const message =
            error.response?.data?.message ||
            error.message ||
            "Unable to load dashboard data.";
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
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Unable to refresh dashboard data."
      );
    } finally {
      setRefreshing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 py-24">
        <div className="relative flex h-14 w-14 items-center justify-center">
          <div className="h-14 w-14 animate-spin rounded-full border-4 border-[#3B075B]/15 border-t-[#D4A017]" />
          <FaIceCream className="absolute text-[#3B075B]" size={18} />
        </div>
        <p className="text-sm font-semibold text-[#563B65]">
          Loading MIC Monaco dashboard...
        </p>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-xl flex-col items-center justify-center px-5 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-600 shadow-sm">
          <FiAlertTriangle size={24} />
        </div>
        <h2 className="text-lg font-extrabold text-[#26033D]">
          Dashboard data is unavailable
        </h2>
        <p className="mt-2 text-sm text-[#6B5B78]">{loadError}</p>
        <button
          type="button"
          onClick={refreshDashboard}
          disabled={refreshing}
          className="mt-5 cursor-pointer rounded-xl bg-gradient-to-r from-[#3B075B] to-[#50066F] px-5 py-2.5 text-sm font-bold text-[#FFD76A] shadow-md transition hover:brightness-110 disabled:cursor-wait"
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
  const activePercentage = totalProducts
    ? Math.round((activeProducts / totalProducts) * 100)
    : 0;
  const inactivePercentage = totalProducts ? 100 - activePercentage : 0;

  const statusChart = totalProducts
    ? `conic-gradient(#10B981 0% ${activePercentage}%, #F59E0B ${activePercentage}% 100%)`
    : "rgba(59, 7, 91, 0.1)";

  const stats = [
    {
      label: "Total Products",
      value: formatNumber(totalProducts),
      note: "Across all categories",
      icon: <FaIceCream size={18} />,
    },
    {
      label: "Active Products",
      value: formatNumber(activeProducts),
      note: "Visible on customer site",
      icon: <FiCheckCircle size={18} />,
    },
    {
      label: "Inactive Products",
      value: formatNumber(inactiveProducts),
      note: "Hidden from storefront",
      icon: <FiBox size={18} />,
    },
    {
      label: "Units in Stock",
      value: formatNumber(availableUnits),
      note: "Total available units",
      icon: <FiPackage size={18} />,
    },
    {
      label: "Low Stock",
      value: formatNumber(lowStockCount),
      note: `${formatNumber(outOfStockCount)} out of stock`,
      icon: <FiAlertTriangle size={18} />,
    },
    {
      label: "Featured Items",
      value: formatNumber(summary.featuredProducts),
      note: "Highlighted on home",
      icon: <FiStar size={18} />,
    },
    {
      label: "Offer Products",
      value: formatNumber(summary.offerProducts),
      note: "Marked as active deals",
      icon: <FiTag size={18} />,
    },
    {
      label: "Stock Value",
      value: formatInr(summary.estimatedStockValue),
      note: "Estimated at selling price",
      icon: <FaRupeeSign size={17} />,
    },
  ];

  const quickActions = [
    {
      label: "Add Product",
      desc: "Create an ice cream listing",
      icon: <FiPlus size={18} />,
      iconGradient: "from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-[#3B075B]/25",
      hoverRing: "hover:border-[#6A1686]/45 hover:bg-[#3B075B]/[0.025]",
      badgeText: "Catalog",
      path: "/admin/products/add",
    },
    {
      label: "All Products",
      desc: "Edit prices, images & stock",
      icon: <FiBox size={17} />,
      iconGradient: "from-blue-700 to-blue-500 text-white shadow-blue-600/25",
      hoverRing: "hover:border-blue-300 hover:bg-blue-50/40",
      badgeText: "Products",
      path: "/admin/products/all",
    },
    {
      label: "Categories",
      desc: "Organize your flavors",
      icon: <FiLayers size={17} />,
      iconGradient: "from-[#A66B00] via-[#D4A017] to-[#FFD76A] text-[#26033D] shadow-[#D4A017]/25",
      hoverRing: "hover:border-[#D4A017]/60 hover:bg-[#FFD76A]/10",
      badgeText: "Masters",
      path: "/admin/products/category",
    },
    {
      label: "Stock Alerts",
      desc: "Review low stock items",
      icon: <FiAlertTriangle size={17} />,
      iconGradient: "from-amber-600 to-orange-500 text-white shadow-amber-500/25",
      hoverRing: "hover:border-amber-300 hover:bg-amber-50/50",
      badgeText: "Inventory",
      path: "/admin/products/all",
    },
    {
      label: "Featured Items",
      desc: "Storefront highlights",
      icon: <FiStar size={17} />,
      iconGradient: "from-emerald-600 to-teal-600 text-white shadow-emerald-600/25",
      hoverRing: "hover:border-emerald-300 hover:bg-emerald-50/40",
      badgeText: "Showcase",
      path: "/admin/products/all",
    },
    {
      label: "Customer Store",
      desc: "Preview the shop website",
      icon: <FiEye size={17} />,
      iconGradient: "from-rose-700 to-rose-500 text-white shadow-rose-500/25",
      hoverRing: "hover:border-rose-300 hover:bg-rose-50/40",
      badgeText: "Website",
      path: "/",
    },
  ];

  const maxCategoryCount = Math.max(
    1,
    ...categories.map((category) => Number(category.product_count) || 0)
  );

  return (
    <div className="space-y-6 pb-8">
      {/* ========== HERO WELCOME BANNER ========== */}
      <section className="admin-dash-hero relative flex min-h-[235px] items-center overflow-hidden rounded-3xl border px-6 py-8 text-white sm:min-h-[268px] sm:px-10 sm:py-10">
        <img
          src="/Images/Adminwelcome.png"
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
        />
        <div className="admin-dash-hero-overlay-x pointer-events-none absolute inset-0" />
        <div className="admin-dash-hero-overlay-y pointer-events-none absolute inset-0" />

        <div className="relative z-10 max-w-2xl">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#FFD76A]/40 bg-[#D4A017]/20 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFD76A] backdrop-blur-md">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FFD76A] opacity-70" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#FFD76A]" />
              </span>
              Live Catalog &amp; Inventory
            </span>

            <button
              type="button"
              onClick={refreshDashboard}
              disabled={refreshing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F8E7C2]/25 bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F8E7C2] backdrop-blur-md transition hover:border-[#FFD76A]/50 hover:bg-white/18 disabled:cursor-wait"
            >
              <FiRefreshCw className={refreshing ? "animate-spin" : ""} size={11} />
              {refreshing ? "Refreshing..." : "Refresh Data"}
            </button>
          </div>

          <h2 className="text-2xl font-black leading-tight tracking-tight text-white drop-shadow-sm sm:text-4xl">
            Welcome back,{" "}
            <span className="admin-dash-gold-text">{profileName || "Admin"}</span>
          </h2>
          <p className="mt-2.5 max-w-lg text-xs leading-relaxed text-[#F8E7C2]/90 sm:text-sm">
            Your MIC Monaco ice cream shop is ready. Monitor flavors, frozen
            stock, featured collections, and active offers from one place.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/admin/products/add")}
              className="admin-dash-cta-gold inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold tracking-wide transition hover:-translate-y-0.5"
            >
              <FiPlus size={15} />
              <span>Add New Product</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin/products/all")}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#F8E7C2]/30 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:-translate-y-0.5 hover:border-[#FFD76A]/55 hover:bg-white/18"
            >
              <span>Manage Catalog</span>
              <FiArrowRight size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* ========== KPI METRICS GRID ========== */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const theme = statCardThemes[index % statCardThemes.length];
          return (
            <article
              key={stat.label}
              className={`admin-dash-stat group relative overflow-hidden rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-1 ${theme.hoverBorder}`}
            >
              <div
                className={`pointer-events-none absolute -right-7 -top-7 h-24 w-24 rounded-full opacity-15 blur-2xl transition-opacity duration-300 group-hover:opacity-30 ${theme.glow}`}
              />

              <div className="relative flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${theme.dot}`} />
                    <p className="truncate text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B5B78]">
                      {stat.label}
                    </p>
                  </div>
                  <h3 className="mt-2.5 truncate text-[28px] font-black leading-none tracking-tight text-[#26033D] tabular-nums">
                    {stat.value}
                  </h3>
                </div>

                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br shadow-md ring-4 ring-white transition-transform duration-300 group-hover:scale-105 ${theme.iconBg}`}
                >
                  {stat.icon}
                </div>
              </div>

              <div className="relative mt-4 flex items-center justify-between border-t border-[#3B075B]/[0.07] pt-3">
                <p className="truncate text-[11px] font-semibold text-[#7A6889]">
                  {stat.note}
                </p>
                <span
                  className={`h-1 w-8 shrink-0 rounded-full bg-gradient-to-r opacity-75 transition-all duration-300 group-hover:w-12 group-hover:opacity-100 ${theme.bar}`}
                />
              </div>
            </article>
          );
        })}
      </section>

      {/* ========== QUICK ACTIONS ========== */}
      <section className="admin-dash-panel overflow-hidden rounded-2xl border">
        <div className="admin-dash-panel-head flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-sm">
              <FiBox size={16} />
            </span>
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#26033D]">
                Quick Actions
              </h3>
              <p className="text-xs text-[#6B5B78]">
                Jump directly to common ice cream shop workflows
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D4A017]/35 bg-[#FFD76A]/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-[#26033D]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#D4A017]" />
            {quickActions.length} Shortcuts
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 p-5 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
          {quickActions.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={() => navigate(action.path)}
              className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl border border-[#3B075B]/10 bg-white p-4 text-left shadow-[0_4px_14px_rgba(38,3,61,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_26px_rgba(38,3,61,0.09)] ${action.hoverRing}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-md transition-transform duration-200 group-hover:scale-105 ${action.iconGradient}`}
                >
                  {action.icon}
                </div>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#3B075B]/[0.05] text-[#7A6889] transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-[#3B075B] group-hover:text-[#FFD76A]">
                  <FiArrowRight size={13} />
                </span>
              </div>

              <div className="mt-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#A66B00]">
                  {action.badgeText}
                </span>
                <p className="mt-0.5 truncate text-sm font-extrabold text-[#26033D]">
                  {action.label}
                </p>
                <p className="mt-0.5 truncate text-xs text-[#6B5B78]">
                  {action.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ========== ANALYTICS ROW ========== */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Product Categories */}
        <article className="admin-dash-panel flex flex-col overflow-hidden rounded-2xl border lg:col-span-6">
          <div className="admin-dash-panel-head flex items-center justify-between gap-3 border-b px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-sm">
                <FaIceCream size={16} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[#26033D]">
                  Product Categories
                </h3>
                <p className="text-xs text-[#6B5B78]">
                  Catalog distribution across flavors
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/admin/products/category")}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#50066F] hover:text-[#A66B00] hover:underline"
            >
              <span>Manage</span>
              <FiArrowRight size={13} />
            </button>
          </div>

          <div className="flex-1 space-y-4 p-5">
            {categories.length ? (
              categories.map((category) => {
                const count = Number(category.product_count) || 0;
                const activeCount = Number(category.active_products) || 0;
                const percentage = Math.round((count / maxCategoryCount) * 100);
                const categoryImg = getDashboardImageUrl(category.category_image);

                return (
                  <div
                    key={category.id}
                    className="rounded-xl border border-[#3B075B]/[0.07] bg-[#FAF7FC] p-3 transition hover:border-[#D4A017]/40 hover:bg-white"
                  >
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        {categoryImg ? (
                          <img
                            src={categoryImg}
                            alt=""
                            className="h-8 w-8 shrink-0 rounded-lg border border-[#3B075B]/10 object-cover"
                          />
                        ) : (
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#3B075B] to-[#6A1686] text-[#FFD76A]">
                            <FaIceCream size={13} />
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-[#26033D]">
                            {category.name}
                          </p>
                          <p className="text-[10px] font-medium text-[#7A6889]">
                            {formatNumber(activeCount)} active
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-[#3B075B]/12 bg-white px-2.5 py-0.5 text-[11px] font-extrabold text-[#3B075B] tabular-nums">
                        {formatNumber(count)} {count === 1 ? "item" : "items"}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#3B075B]/[0.08]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#26033D] via-[#6A1686] to-[#D4A017] transition-all duration-500"
                        style={{ width: `${Math.max(count ? 6 : 0, percentage)}%` }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#3B075B]/[0.07] text-[#3B075B]">
                  <FaIceCream size={22} />
                </div>
                <p className="text-xs font-bold text-[#26033D]">
                  No product categories yet
                </p>
                <p className="mt-1 text-[11px] text-[#7A6889]">
                  Group your scoops, tubs, and cones to organize the menu.
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/admin/products/category")}
                  className="mt-3 cursor-pointer rounded-xl bg-gradient-to-r from-[#3B075B] to-[#50066F] px-3.5 py-2 text-xs font-bold text-[#FFD76A] transition hover:brightness-110"
                >
                  Create a category
                </button>
              </div>
            )}
          </div>
        </article>

        {/* Catalog Status Donut */}
        <article className="admin-dash-panel flex flex-col overflow-hidden rounded-2xl border lg:col-span-3">
          <div className="admin-dash-panel-head flex items-center gap-3 border-b px-5 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-sm">
              <FiCheckCircle size={16} />
            </span>
            <div className="min-w-0">
              <h3 className="truncate text-base font-extrabold text-[#26033D]">
                Catalog Status
              </h3>
              <p className="truncate text-xs text-[#6B5B78]">
                Active vs inactive split
              </p>
            </div>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center p-5">
            <div
              className="relative flex h-44 w-44 items-center justify-center rounded-full shadow-[inset_0_2px_10px_rgba(38,3,61,0.08)]"
              style={{ background: statusChart }}
              aria-label={`${formatNumber(activeProducts)} active, ${formatNumber(inactiveProducts)} inactive products`}
            >
              <div className="flex h-[120px] w-[120px] flex-col items-center justify-center rounded-full bg-white shadow-sm ring-4 ring-white/60">
                <span className="text-3xl font-black leading-none text-[#26033D] tabular-nums">
                  {formatNumber(totalProducts)}
                </span>
                <span className="mt-1 text-[10px] font-bold uppercase tracking-widest text-[#7A6889]">
                  Products
                </span>
                <span className="mt-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                  {activePercentage}% live
                </span>
              </div>
            </div>

            <div className="mt-6 w-full space-y-2.5">
              {[
                {
                  label: "Active",
                  value: activeProducts,
                  pct: activePercentage,
                  color: "bg-emerald-500",
                },
                {
                  label: "Inactive",
                  value: inactiveProducts,
                  pct: inactivePercentage,
                  color: "bg-amber-500",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between rounded-xl border border-[#3B075B]/[0.08] bg-[#FAF7FC] px-3.5 py-2.5 text-xs"
                >
                  <span className="flex items-center gap-2 font-bold text-[#3B075B]">
                    <span className={`h-2.5 w-2.5 rounded-full ${item.color}`} />
                    {item.label}
                  </span>
                  <span className="flex items-center gap-2 tabular-nums">
                    <span className="text-[11px] font-semibold text-[#7A6889]">
                      {item.pct}%
                    </span>
                    <span className="font-black text-[#26033D]">
                      {formatNumber(item.value)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </article>

        {/* Low Stock Alerts */}
        <article className="admin-dash-panel flex flex-col overflow-hidden rounded-2xl border lg:col-span-3">
          <div className="admin-dash-panel-head flex items-center justify-between gap-2 border-b px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm">
                <FiAlertTriangle size={15} />
              </span>
              <div className="min-w-0">
                <h3 className="truncate text-base font-extrabold text-[#26033D]">
                  Low Stock
                </h3>
                <p className="truncate text-xs text-[#6B5B78]">
                  Items needing restock
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/admin/products/all")}
              className="shrink-0 cursor-pointer text-xs font-bold text-[#50066F] hover:text-[#A66B00] hover:underline"
            >
              All
            </button>
          </div>

          <div className="flex flex-1 flex-col justify-between gap-4 p-5">
            {lowStockProducts.length ? (
              <div className="max-h-[320px] space-y-2.5 overflow-y-auto">
                {lowStockProducts.map((product) => {
                  const stock =
                    Number(product.totalStock ?? product.total_stock) || 0;
                  const minimum =
                    Number(product.minimumStock ?? product.minimum_stock) || 0;
                  const imageUrl = getDashboardImageUrl(product.image);

                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => navigate(`/admin/products/add/${product.id}`)}
                      className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-[#3B075B]/[0.08] bg-[#FAF7FC] p-2.5 text-left transition hover:border-[#D4A017]/50 hover:bg-white hover:shadow-sm"
                    >
                      {imageUrl ? (
                        <img
                          src={imageUrl}
                          alt=""
                          className="h-10 w-12 shrink-0 rounded-xl border border-[#3B075B]/10 object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#26033D] to-[#50066F] text-[#FFD76A]">
                          <FaIceCream size={15} />
                        </div>
                      )}
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-extrabold text-[#26033D] group-hover:text-[#50066F]">
                          {product.name}
                        </span>
                        <span className="mt-0.5 block truncate text-[10.5px] text-[#7A6889]">
                          {product.category || "Uncategorized"} · Min{" "}
                          {formatNumber(minimum)}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-extrabold tabular-nums ${
                          stock === 0
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-amber-200 bg-amber-50 text-amber-800"
                        }`}
                      >
                        {stock === 0 ? "Out" : `${formatNumber(stock)} left`}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex min-h-[210px] flex-col items-center justify-center px-4 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-600">
                  <FiCheckCircle size={22} />
                </div>
                <p className="text-xs font-extrabold text-[#26033D]">
                  Stock levels look great
                </p>
                <p className="mt-1 text-[11px] text-[#7A6889]">
                  No active products are below minimum stock.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate("/admin/products/all")}
              className="w-full cursor-pointer rounded-xl border border-[#3B075B]/20 bg-[#FAF7FC] py-2.5 text-xs font-bold text-[#3B075B] transition hover:border-[#3B075B] hover:bg-gradient-to-r hover:from-[#3B075B] hover:to-[#50066F] hover:text-[#FFD76A]"
            >
              Manage Product Stock
            </button>
          </div>
        </article>
      </section>

      {/* ========== RECENT & FEATURED PRODUCTS ========== */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Recently Added Table */}
        <article className="admin-dash-panel flex flex-col overflow-hidden rounded-2xl border lg:col-span-8">
          <div className="admin-dash-panel-head flex items-center justify-between gap-3 border-b px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-sm">
                <FiBox size={15} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[#26033D]">
                  Recently Added Products
                </h3>
                <p className="text-xs text-[#6B5B78]">
                  Latest additions to the ice cream catalog
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/admin/products/all")}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#50066F] hover:text-[#A66B00] hover:underline"
            >
              <span>View All</span>
              <FiArrowRight size={13} />
            </button>
          </div>

          <div className="flex-1 p-5">
            <div className="overflow-hidden rounded-2xl border border-[#3B075B]/12">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="admin-dash-table-head">
                      <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider">
                        Product
                      </th>
                      <th className="px-3 py-3.5 text-[11px] font-bold uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-3 py-3.5 text-[11px] font-bold uppercase tracking-wider">
                        Stock
                      </th>
                      <th className="px-3 py-3.5 text-[11px] font-bold uppercase tracking-wider">
                        Price
                      </th>
                      <th className="px-4 py-3.5 text-[11px] font-bold uppercase tracking-wider">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3B075B]/[0.07]">
                    {recentProducts.length ? (
                      recentProducts.map((product) => {
                        const imageUrl = getDashboardImageUrl(product.image);
                        return (
                          <tr
                            key={product.id}
                            className="group bg-white transition-colors even:bg-[#3B075B]/[0.02] hover:bg-[#FFD76A]/[0.12]"
                          >
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() =>
                                  navigate(`/admin/products/add/${product.id}`)
                                }
                                className="flex cursor-pointer items-center gap-3 text-left"
                              >
                                {imageUrl ? (
                                  <img
                                    src={imageUrl}
                                    alt=""
                                    className="h-9 w-11 shrink-0 rounded-lg border border-[#3B075B]/10 object-cover"
                                  />
                                ) : (
                                  <span className="flex h-9 w-11 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#26033D] to-[#50066F] text-[#FFD76A]">
                                    <FaIceCream size={14} />
                                  </span>
                                )}
                                <span className="min-w-0">
                                  <span className="block truncate text-xs font-extrabold text-[#26033D] group-hover:text-[#50066F] group-hover:underline">
                                    {product.name}
                                  </span>
                                  <span className="mt-0.5 block text-[10px] font-semibold text-[#7A6889]">
                                    {product.product_code}
                                  </span>
                                </span>
                              </button>
                            </td>
                            <td className="px-3 py-3 text-xs font-medium text-[#563B65]">
                              {product.category || "—"}
                            </td>
                            <td className="px-3 py-3 text-xs font-bold text-[#3B075B] tabular-nums">
                              {formatNumber(
                                product.totalStock ?? product.total_stock
                              )}
                            </td>
                            <td className="px-3 py-3 whitespace-nowrap text-xs font-extrabold text-[#26033D] tabular-nums">
                              {formatInr(
                                product.sellingPrice ?? product.selling_price
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-bold ${getProductStatusStyle(
                                  product.status
                                )}`}
                              >
                                {product.status}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-12 text-center text-sm font-semibold text-[#7A6889]"
                        >
                          No products found. Add your first ice cream product to
                          get started.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </article>

        {/* Featured Products */}
        <article className="admin-dash-panel flex flex-col overflow-hidden rounded-2xl border lg:col-span-4">
          <div className="admin-dash-panel-head flex items-center justify-between gap-3 border-b px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#A66B00] via-[#D4A017] to-[#FFD76A] text-[#26033D] shadow-sm">
                <FiStar size={15} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[#26033D]">
                  Featured Products
                </h3>
                <p className="text-xs text-[#6B5B78]">
                  Active storefront highlights
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/admin/products/all")}
              className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#50066F] hover:text-[#A66B00] hover:underline"
            >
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
                    className="group w-full cursor-pointer rounded-xl border border-[#3B075B]/[0.08] bg-[#FAF7FC] p-3 text-left transition-all hover:border-[#D4A017]/55 hover:bg-white hover:shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="relative shrink-0">
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt=""
                            className="h-12 w-14 rounded-xl border border-[#3B075B]/10 object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-[#26033D] to-[#50066F] text-[#FFD76A]">
                            <FaIceCream size={18} />
                          </div>
                        )}
                        <span
                          className={`absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black shadow ${
                            index === 0
                              ? "bg-gradient-to-br from-[#FFD76A] to-[#D4A017] text-[#26033D]"
                              : "bg-[#3B075B] text-[#FFD76A]"
                          }`}
                        >
                          {index + 1}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-extrabold text-[#26033D] group-hover:text-[#50066F]">
                          {product.name}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] font-medium text-[#7A6889]">
                          {product.category || "Uncategorized"}
                        </p>
                      </div>

                      <span className="shrink-0 rounded-lg border border-[#D4A017]/35 bg-[#FFD76A]/20 px-2 py-1 text-xs font-black text-[#26033D] tabular-nums">
                        {formatInr(
                          product.sellingPrice ?? product.selling_price
                        )}
                      </span>
                    </div>

                    <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#3B075B]/[0.08]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          index === 0
                            ? "bg-gradient-to-r from-[#A66B00] via-[#D4A017] to-[#FFD76A]"
                            : "bg-gradient-to-r from-[#26033D] via-[#6A1686] to-[#D4A017]"
                        }`}
                        style={{ width: `${Math.max(20, 100 - index * 15)}%` }}
                      />
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4A017]/30 bg-[#FFD76A]/20 text-[#A66B00]">
                  <FaIceCream size={18} />
                </div>
                <p className="text-xs font-bold text-[#26033D]">
                  No featured products yet
                </p>
                <p className="mt-1 text-[11px] text-[#7A6889]">
                  Mark a product as featured to highlight it here.
                </p>
              </div>
            )}
          </div>
        </article>
      </section>

      {/* ========== BOTTOM SUMMARY TRIO ========== */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {/* Inventory Overview (Royal Purple Highlight Card) */}
        <article className="admin-dash-inventory-card relative flex flex-col justify-between overflow-hidden rounded-2xl border p-5 text-white">
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-[#FFD76A]/18 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-10 -left-10 h-28 w-28 rounded-full bg-[#6A1686]/40 blur-2xl" />

          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD76A]/30 bg-[#D4A017]/18 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFD76A]">
              Inventory Overview
            </span>
            <p className="mt-3 text-3xl font-black tracking-tight text-white tabular-nums">
              {formatInr(summary.estimatedStockValue)}
            </p>
            <p className="mt-1 text-xs text-[#F8E7C2]/80">
              Estimated value at current selling prices
            </p>
          </div>

          <div className="relative mt-5 grid grid-cols-2 gap-3 border-t border-[#F8E7C2]/15 pt-4 text-xs">
            <div className="rounded-xl border border-[#F8E7C2]/10 bg-white/[0.06] px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-[#F8E7C2]/65">
                Available Units
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-white tabular-nums">
                {formatNumber(availableUnits)}
              </p>
            </div>
            <div className="rounded-xl border border-[#FFD76A]/20 bg-[#D4A017]/15 px-3 py-2">
              <p className="text-[10px] uppercase tracking-wider text-[#FFD76A]/85">
                Low Stock
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-[#FFD76A] tabular-nums">
                {formatNumber(lowStockCount)}
              </p>
            </div>
          </div>
        </article>

        {/* Storefront Collections */}
        <article className="admin-dash-panel flex flex-col justify-between rounded-2xl border p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#3B075B] to-[#6A1686] text-[#FFD76A]">
                  <FiTag size={15} />
                </span>
                <h3 className="text-sm font-extrabold text-[#26033D]">
                  Storefront Collections
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigate("/admin/products/all")}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#50066F] hover:text-[#A66B00] hover:underline"
              >
                Products <FiArrowRight size={12} />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[#D4A017]/35 bg-[#FFD76A]/18 p-3.5">
                <p className="text-xl font-black leading-none text-[#26033D] tabular-nums">
                  {formatNumber(summary.featuredProducts)}
                </p>
                <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-[#A66B00]">
                  Featured
                </p>
              </div>
              <div className="rounded-xl border border-[#3B075B]/15 bg-[#3B075B]/[0.05] p-3.5">
                <p className="text-xl font-black leading-none text-[#3B075B] tabular-nums">
                  {formatNumber(summary.offerProducts)}
                </p>
                <p className="mt-1.5 text-[10px] font-bold uppercase tracking-wider text-[#6A1686]">
                  Offers
                </p>
              </div>
            </div>
          </div>

          <p className="mt-4 border-t border-[#3B075B]/[0.08] pt-3 text-xs font-medium text-[#6B5B78]">
            Product display flags control which flavors appear on your shop
            website.
          </p>
        </article>

        {/* Catalog Availability */}
        <article className="admin-dash-panel flex flex-col justify-between rounded-2xl border p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#A66B00] to-[#FFD76A] text-[#26033D]">
                  <FiCheckCircle size={15} />
                </span>
                <h3 className="text-sm font-extrabold text-[#26033D]">
                  Catalog Availability
                </h3>
              </div>
              <button
                type="button"
                onClick={() => navigate("/admin/products/all")}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-[#50066F] hover:text-[#A66B00] hover:underline"
              >
                All Products <FiArrowRight size={12} />
              </button>
            </div>

            <div className="mt-4 flex items-end justify-between">
              <div>
                <p className="text-3xl font-black leading-none text-[#26033D] tabular-nums">
                  {activePercentage}%
                </p>
                <p className="mt-1 text-xs text-[#6B5B78]">
                  Products live on the website
                </p>
              </div>
              <span className="rounded-lg border border-[#3B075B]/12 bg-[#FAF7FC] px-2.5 py-1 text-[11px] font-bold text-[#3B075B] tabular-nums">
                {formatNumber(activeProducts)} / {formatNumber(totalProducts)}
              </span>
            </div>

            <div className="mt-3.5 h-2.5 overflow-hidden rounded-full bg-[#3B075B]/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#26033D] via-[#6A1686] to-[#D4A017] transition-all duration-500"
                style={{ width: `${activePercentage}%` }}
              />
            </div>
          </div>

          <p className="mt-4 border-t border-[#3B075B]/[0.08] pt-3 text-xs font-medium text-[#6B5B78]">
            {formatNumber(inactiveProducts)} inactive{" "}
            {inactiveProducts === 1 ? "product is" : "products are"} hidden from
            customers.
          </p>
        </article>
      </section>
    </div>
  );
};

export default Dashboard;
