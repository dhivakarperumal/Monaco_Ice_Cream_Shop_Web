import { useState, useEffect } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CarFront,
  IceCreamCone,
  ClipboardList,
  Users,
  MessageSquare,
  X,
  ChevronDown,
  ChevronLeft,
  Home,
  PlusCircle,
  List,
  Truck,
  XCircle,
  Archive,
  Video,
  Image,
  CreditCard,
  BarChart3,
  Receipt,
  Wallet,
  Settings,
  UserCheck,
  LogOut,
  ExternalLink,
  Tags,
} from "lucide-react";

import { useAuth } from "../PrivateRouter/AuthContext";
import { resolveMediaUrl } from "../utils/media";
import api from "../api";

/* ================= NAV SECTIONS ================= */
const navSections = [
  {
    title: "Overview",
    items: [
      { path: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
    ],
  },
  {
    title: "Operations",
    items: [
      {
        label: "Orders",
        icon: ClipboardList,
        children: [
          { path: "/admin/orders/new", label: "New Orders", icon: List },
          { path: "/admin/orders/all", label: "All Orders", icon: Archive },
          { path: "/admin/orders/delivery", label: "Delivery Orders", icon: Truck },
          { path: "/admin/orders/cancelled", label: "Cancelled Orders", icon: XCircle },
        ],
      },
      {
        label: "Products",
        icon: IceCreamCone,
        children: [
          { path: "/admin/products/all", label: "All Products", icon: List },
          { path: "/admin/products/add", label: "Add Product", icon: PlusCircle },
          { path: "/admin/products/category", label: "Categories", icon: Tags },
        ],
      },
      // { path: "/admin/orders/billing", label: "Booking Payments", icon: CreditCard },
      {
        label: "Staff & Employees",
        icon: Users,
        children: [
          { path: "/admin/drivers", label: "All Employees", icon: List, exact: true },
          // { path: "/admin/drivers/assigned", label: "Driver Assigned", icon: UserCheck },
          { path: "/admin/drivers/add", label: "Add New Driver", icon: PlusCircle },
        ],
      },
      { path: "/admin/users/all", label: "Riders & Customers", icon: Users },
    ],
  },
  {
    title: "Finance",
    items: [
      { path: "/admin/funds", label: "Fund Management", icon: Wallet },
      { path: "/admin/reports", label: "Reports", icon: BarChart3 },
      { path: "/admin/expenses", label: "Expenses", icon: Receipt },
    ],
  },
  {
    title: "Content",
    items: [
      {
        label: "Marketing & Media",
        icon: Image,
        children: [
          { path: "/admin/banners", label: "Travel Promotions", icon: Image },
          { path: "/admin/videos", label: "Fleet Gallery", icon: Video },
          { path: "/admin/reviews", label: "Ride Reviews", icon: MessageSquare },
        ],
      },
    ],
  },
  {
    title: "System",
    items: [
      { path: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

const allNavItems = navSections.flatMap((section) => section.items);

/* ================= SIDEBAR ================= */
const Sidebar = ({ isOpen, onClose, collapsed, onToggleCollapse }) => {
  const { user, profileName, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [logoError, setLogoError] = useState(false);
  const [orderCounts, setOrderCounts] = useState({
    all: 0,
    new: 0,
    delivery: 0,
    cancelled: 0,
  });

  /* ================= FETCH ORDER COUNTS ================= */
  useEffect(() => {
    const fetchOrderCounts = async () => {
      try {
        const response = await api.get("/orders");
        const orders = Array.isArray(response.data)
          ? response.data
          : response.data?.data || [];

        const counts = {
          all: orders.length,
          new: orders.filter(
            (o) => o.status === "New Order" || o.status === "Order Placed"
          ).length,
          delivery: orders.filter(
            (o) =>
              o.status === "Delivery" ||
              o.status === "Shipped" ||
              o.status === "Driver Assigned" ||
              o.status === "Trip in Progress"
          ).length,
          cancelled: orders.filter((o) => o.status === "Cancelled").length,
        };

        setOrderCounts(counts);
      } catch (error) {
        console.error("Error fetching order counts:", error);
      }
    };

    fetchOrderCounts();
    const interval = setInterval(fetchOrderCounts, 30000);
    return () => clearInterval(interval);
  }, []);

  /* ================= HELPERS & LOGIC ================= */
  const isActiveRoute = (item) => {
    const currentPath = location.pathname;

    if (item.path === "/" || item.path === "/admin" || item.exact) {
      return currentPath === item.path;
    }

    if (item.children) {
      return item.children.some(
        (child) =>
          currentPath === child.path || currentPath.startsWith(child.path + "/")
      );
    }

    if (item.path) {
      return currentPath === item.path || currentPath.startsWith(item.path + "/");
    }

    return false;
  };

  const [openMenu, setOpenMenu] = useState(() => {
    const activeItem = allNavItems.find(
      (item) => item.children && isActiveRoute(item)
    );
    return activeItem ? activeItem.label : null;
  });

  const toggleMenu = (label) => {
    if (collapsed) {
      onToggleCollapse?.();
      setOpenMenu(label);
      return;
    }
    setOpenMenu((prev) => (prev === label ? null : label));
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const getSubBadge = (label) => {
    if (label === "New Bookings") {
      return {
        count: orderCounts.new,
        tone: "bg-[#D4A017]/25 text-[#F8E7C2] border-[#D4A017]/40",
      };
    }
    if (label === "All Bookings") {
      return {
        count: orderCounts.all,
        tone: "bg-white/10 text-white/80 border-white/15",
      };
    }
    if (label === "Upcoming Rides") {
      return {
        count: orderCounts.delivery,
        tone: "bg-amber-500/15 text-amber-300 border-amber-400/30",
      };
    }
    if (label === "Cancelled Bookings") {
      return {
        count: orderCounts.cancelled,
        tone: "bg-rose-500/15 text-rose-300 border-rose-400/30",
      };
    }
    return { count: 0, tone: "" };
  };

  const displayName = profileName || "Admin User";
  const displayRole = role
    ? `${role.charAt(0).toUpperCase()}${role.slice(1)}`
    : "Super Admin";

  return (
    <>
      {/* ========== MOBILE OVERLAY ========== */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300 ${
          isOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
      />

      {/* ========== SIDEBAR ========== */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-full
          bg-gradient-to-b from-[#3B075B] via-[#2B0643] to-[#1B032D]
          border-r border-white/[0.08]
          shadow-[8px_0_32px_rgba(0,0,0,0.22)]
          font-sans flex flex-col transition-all duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
          ${collapsed ? "lg:w-20 w-72" : "w-72 lg:w-80"}
        `}
      >
        {/* Ambient top emerald glow */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#D4A017]/15 via-[#D4A017]/[0.04] to-transparent" />

        {/* ========== BRAND HEADER ========== */}
        <div
          className={`relative flex items-center border-b border-white/[0.08] h-[72px] shrink-0 transition-all duration-300 ${
            collapsed ? "lg:justify-center lg:px-3 px-4 justify-between" : "px-4 justify-between"
          }`}
        >
          <NavLink
            to="/admin"
            onClick={() => isOpen && onClose()}
            className={`flex items-center gap-3 min-w-0 group ${
              collapsed ? "lg:justify-center" : ""
            }`}
          >
            <div className="relative w-11 h-11 rounded-2xl bg-[#D4A017] border border-[#D4A017] flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(212,160,23,0.22)] overflow-hidden group-hover:shadow-[0_0_24px_rgba(212,160,23,0.38)] transition-all duration-200">
              {logoError ? (
                <CarFront className="w-6 h-6 text-[#3B075B]" />
              ) : (
                <img
                  src="/Images/logo.png"
                  alt="MIC Monaco Ice Cream logo"
                  className="w-full h-full object-contain"
                  onError={() => setLogoError(true)}
                />
              )}
            </div>

            {!collapsed && (
              <div className="min-w-0">
                <p className="text-lg font-black tracking-tight text-white leading-none truncate">
                  MIC <span className="text-[#D4A017]">Monaco</span>
                </p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.22em] text-[#D4A017]/75 truncate">
                  Ice Cream Shop · Admin
                </p>
              </div>
            )}
          </NavLink>

          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/10 lg:hidden border border-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ========== COLLAPSE BUTTON ========== */}
        <button
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="
            hidden lg:flex absolute -right-3.5 top-1/2 -translate-y-1/2 z-50
            w-7 h-7 rounded-full
            bg-[#50066F] border border-white/15
            shadow-[0_4px_14px_rgba(0,0,0,0.35)]
            items-center justify-center
            text-white/75 hover:text-[#D4A017] hover:border-[#D4A017]/50 hover:scale-105
            transition-all duration-200 cursor-pointer
          "
        >
          <ChevronLeft
            className={`w-3.5 h-3.5 transition-transform duration-300 ${
              collapsed ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* ========== NAVIGATION ========== */}
        <nav className="flex-1 px-3 py-5 space-y-5 overflow-y-auto hide-scrollbar">
          {navSections.map((section, sectionIdx) => (
            <div key={section.title} className="space-y-1.5">
              {/* Section Heading */}
              {!collapsed ? (
                <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
                  {section.title}
                </p>
              ) : (
                sectionIdx > 0 && (
                  <div className="mx-3 my-2 border-t border-white/[0.07]" />
                )
              )}

              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;

                  /* ===== DROPDOWN ITEM ===== */
                  if (item.children) {
                    const isMenuOpen = !collapsed && openMenu === item.label;

                    return (
                      <div key={item.label} className="space-y-1">
                        <button
                          type="button"
                          onClick={() => toggleMenu(item.label)}
                          title={collapsed ? item.label : undefined}
                          className={`
                            group relative w-full flex items-center rounded-xl transition-all duration-200 cursor-pointer
                            ${collapsed ? "lg:justify-center lg:px-0 lg:py-2.5 px-3 py-2.5 gap-3" : "px-3 py-2.5 gap-3"}
                            ${
                              isMenuOpen
                                ? "bg-[#50066F] text-white border border-[#D4A017]/35"
                                : "text-white/60 hover:bg-white/[0.05] hover:text-white border border-transparent"
                            }
                          `}
                        >
                          <span
                            className={`relative flex items-center justify-center w-8 h-8 rounded-lg shrink-0 transition-colors ${
                              isMenuOpen
                                ? "bg-[#D4A017] text-[#3B075B]"
                                : "bg-white/[0.04] text-white/60 group-hover:text-white group-hover:bg-white/[0.08]"
                            }`}
                          >
                            <Icon className="w-[17px] h-[17px]" />
                            {collapsed &&
                              item.label === "Bookings" &&
                              orderCounts.all > 0 && (
                                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#D4A017] ring-2 ring-[#3B075B]" />
                              )}
                          </span>

                          {!collapsed && (
                            <>
                              <span className="flex-1 text-left text-[13px] font-semibold tracking-wide truncate">
                                {item.label}
                              </span>

                              {item.label === "Bookings" && orderCounts.all > 0 && (
                                <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-[#D4A017]/20 text-[#F8E7C2] border border-[#D4A017]/30">
                                  {orderCounts.all}
                                </span>
                              )}

                              <ChevronDown
                                className={`w-4 h-4 text-white/45 transition-transform duration-200 ${
                                  isMenuOpen ? "rotate-180 text-[#D4A017]" : ""
                                }`}
                              />
                            </>
                          )}
                        </button>

                        {/* ===== SUB MENU ===== */}
                        {!collapsed && (
                          <div
                            className={`grid transition-all duration-300 ease-in-out ${
                              isMenuOpen
                                ? "grid-rows-[1fr] opacity-100"
                                : "grid-rows-[0fr] opacity-0"
                            }`}
                          >
                            <div className="overflow-hidden">
                              <div className="ml-6 pl-3 pt-1 pb-1 space-y-1">
                                {item.children.map((sub) => {
                                  const SubIcon = sub.icon;
                                  const subActive =
                                    location.pathname === sub.path ||
                                    (!sub.exact &&
                                      sub.path !== "/admin" &&
                                      location.pathname.startsWith(sub.path + "/"));
                                  const { count: badgeCount, tone } = getSubBadge(
                                    sub.label
                                  );

                                  return (
                                    <NavLink
                                      key={sub.path}
                                      to={sub.path}
                                      onClick={() => isOpen && onClose()}
                                      className={`
                                        flex items-center gap-2.5 px-3 py-3.5 rounded-lg text-xs font-medium transition-all duration-150
                                        ${
                                          subActive
                                            ? "bg-[#D4A017] text-[#3B075B] border border-[#D4A017] font-semibold"
                                            : "text-white/50 hover:text-white hover:bg-white/[0.04] border border-transparent"
                                        }
                                      `}
                                    >
                                      <SubIcon
                                        className={`w-3.5 h-3.5 shrink-0 ${
                                          subActive ? "text-[#3B075B]" : "text-white/40"
                                        }`}
                                      />
                                      <span className="flex-1 truncate">{sub.label}</span>
                                      {badgeCount > 0 && (
                                        <span
                                          className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full border ${tone}`}
                                        >
                                          {badgeCount}
                                        </span>
                                      )}
                                    </NavLink>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  }

                  /* ===== NORMAL ITEM ===== */
                  const isActive = isActiveRoute(item);

                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.exact}
                      title={collapsed ? item.label : undefined}
                      onClick={() => {
                        setOpenMenu(null);
                        if (isOpen) onClose();
                      }}
                      className={`
                        group relative flex items-center rounded-xl transition-all duration-200
                        ${collapsed ? "lg:justify-center lg:px-0 lg:py-2.5 px-3 py-2.5 gap-3" : "px-3 py-2.5 gap-3"}
                        ${
                          isActive
                            ? "bg-[#D4A017] text-[#3B075B] border border-[#D4A017] shadow-sm shadow-[#D4A017]/20"
                            : "text-white/60 hover:bg-white/[0.05] hover:text-white border border-transparent"
                        }
                      `}
                    >
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-[#3B075B]" />
                      )}

                      <span
                        className={`flex items-center justify-center w-8 h-8 rounded-lg shrink-0 transition-colors ${
                          isActive
                            ? "bg-[#50066F] text-[#F8E7C2]"
                            : "bg-white/[0.04] text-white/60 group-hover:text-white group-hover:bg-white/[0.08]"
                        }`}
                      >
                        <Icon className="w-[17px] h-[17px]" />
                      </span>

                      {!collapsed && (
                        <span className="flex-1 text-[13px] font-semibold tracking-wide truncate">
                          {item.label}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* ========== FOOTER: CUSTOMER SITE & PROFILE ========== */}
        <div className="px-3 pb-4 pt-3 border-t border-white/[0.08] space-y-2.5 bg-black/20 shrink-0">
          <NavLink
            to="/"
            title={collapsed ? "Customer Site" : undefined}
            onClick={() => isOpen && onClose()}
            className={`group flex items-center rounded-xl text-white/65 hover:text-white hover:bg-white/[0.06] border border-white/[0.06] hover:border-white/15 transition-all duration-200 ${
              collapsed
                ? "lg:justify-center lg:px-0 lg:py-2.5 px-3 py-2 gap-3"
                : "px-3 py-2 gap-3"
            }`}
          >
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.04] text-[#D4A017] shrink-0 group-hover:bg-[#D4A017]/20 transition-colors">
              <Home className="w-4 h-4" />
            </span>
            {!collapsed && (
              <>
                <span className="flex-1 text-xs font-semibold tracking-wide truncate">
                  Customer Site
                </span>
                <ExternalLink className="w-3.5 h-3.5 text-white/35 group-hover:text-[#D4A017] transition-colors" />
              </>
            )}
          </NavLink>

          {/* Profile Card */}
          <div
            className={`flex items-center rounded-2xl bg-white/[0.04] border border-white/[0.08] transition-all ${
              collapsed ? "lg:justify-center lg:p-2 p-2.5 gap-3" : "p-2.5 gap-3"
            }`}
          >
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-[#50066F] to-[#3B075B] flex items-center justify-center shrink-0 overflow-hidden ring-1 ring-[#D4A017]/30">
              {user?.profile_image ? (
                <img
                  src={resolveMediaUrl(user.profile_image)}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-bold text-white text-sm">
                  {displayName.charAt(0).toUpperCase()}
                </span>
              )}
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#D4A017] ring-2 ring-[#3B075B]" />
            </div>

            {!collapsed && (
              <>
                <div className="overflow-hidden flex-1 min-w-0">
                  <p className="text-[13px] font-semibold text-white truncate">
                    {displayName}
                  </p>
                  <p className="text-[10px] text-[#D4A017]/80 font-semibold uppercase tracking-wider truncate">
                    {displayRole}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="p-2 rounded-lg text-white/45 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
