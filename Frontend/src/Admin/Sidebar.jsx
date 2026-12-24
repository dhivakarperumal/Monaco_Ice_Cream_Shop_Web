import { useState, useEffect } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  IceCreamCone,
  ClipboardList,
  Users,
  UserRound,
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
  BarChart3,
  Receipt,
  Wallet,
  Settings,
  LogOut,
  Tags,
  Crown,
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
      {
        label: "Staff & Employees",
        icon: Users,
        children: [
          { path: "/admin/drivers", label: "All Employees", icon: List, exact: true },
          { path: "/admin/drivers/add", label: "Add Staff", icon: PlusCircle },
        ],
      },
      { path: "/admin/users/all", label: "Customers", icon: UserRound },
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
          { path: "/admin/banners", label: "Banners & Promos", icon: Image },
          { path: "/admin/videos", label: "Video Gallery", icon: Video },
          { path: "/admin/reviews", label: "Customer Reviews", icon: MessageSquare },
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

const pathMatches = (currentPath, targetPath, exact = false) => {
  if (!targetPath) return false;
  if (targetPath === "/" || targetPath === "/admin" || exact) {
    return currentPath === targetPath;
  }
  return currentPath === targetPath || currentPath.startsWith(targetPath + "/");
};

const findActiveGroupLabel = (pathname) => {
  const activeItem = allNavItems.find(
    (item) =>
      item.children &&
      item.children.some((child) => pathMatches(pathname, child.path, child.exact))
  );
  return activeItem ? activeItem.label : null;
};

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

  const [menuState, setMenuState] = useState(() => ({
    pathname: location.pathname,
    openMenu: findActiveGroupLabel(location.pathname),
  }));

  const activeGroupForRoute = findActiveGroupLabel(location.pathname);
  const openMenu =
    menuState.pathname === location.pathname
      ? menuState.openMenu
      : activeGroupForRoute ?? menuState.openMenu;

  const setOpenMenu = (valueOrUpdater) => {
    setMenuState((prev) => {
      const current =
        prev.pathname === location.pathname
          ? prev.openMenu
          : activeGroupForRoute ?? prev.openMenu;
      const next =
        typeof valueOrUpdater === "function"
          ? valueOrUpdater(current)
          : valueOrUpdater;
      return { pathname: location.pathname, openMenu: next };
    });
  };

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
        if (error?.response?.status !== 404) {
          console.error("Error fetching order counts:", error);
        }
      }
    };

    fetchOrderCounts();
    const interval = setInterval(fetchOrderCounts, 30000);
    return () => clearInterval(interval);
  }, []);

  /* ================= HELPERS & LOGIC ================= */
  const isActiveRoute = (item) => {
    const currentPath = location.pathname;
    if (item.children) {
      return item.children.some((child) =>
        pathMatches(currentPath, child.path, child.exact)
      );
    }
    return pathMatches(currentPath, item.path, item.exact);
  };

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

  const getSubBadge = (label, isActive) => {
    if (label === "New Orders") {
      return {
        count: orderCounts.new,
        tone: isActive
          ? "bg-[#26033D]/15 text-[#26033D] border-[#26033D]/25"
          : "bg-[#D4A017]/20 text-[#FFD76A] border-[#D4A017]/35",
      };
    }
    if (label === "All Orders") {
      return {
        count: orderCounts.all,
        tone: isActive
          ? "bg-[#26033D]/15 text-[#26033D] border-[#26033D]/25"
          : "bg-[#F8E7C2]/10 text-[#F8E7C2]/85 border-[#F8E7C2]/15",
      };
    }
    if (label === "Delivery Orders") {
      return {
        count: orderCounts.delivery,
        tone: isActive
          ? "bg-[#26033D]/15 text-[#26033D] border-[#26033D]/25"
          : "bg-amber-500/15 text-amber-300 border-amber-400/30",
      };
    }
    if (label === "Cancelled Orders") {
      return {
        count: orderCounts.cancelled,
        tone: isActive
          ? "bg-[#26033D]/15 text-[#26033D] border-[#26033D]/25"
          : "bg-rose-500/15 text-rose-300 border-rose-400/30",
      };
    }
    return { count: 0, tone: "" };
  };

  const displayName = profileName || "Admin User";
  const displayRole = role
    ? `${role.charAt(0).toUpperCase()}${role.slice(1)}`
    : "Admin";

  return (
    <>
      {/* ========== MOBILE OVERLAY ========== */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/55 backdrop-blur-sm lg:hidden transition-opacity duration-300 ${
          isOpen ? "opacity-100 visible" : "opacity-0 invisible"
        }`}
      />

      {/* ========== SIDEBAR ========== */}
      <aside
        className={`
          admin-sidebar-shell
          fixed top-0 left-0 z-50 h-full border-r
          font-sans flex flex-col transition-all duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
          ${collapsed ? "w-[min(20rem,88vw)] lg:w-20" : "w-[min(20rem,88vw)] lg:w-80"}
        `}
      >
        {/* Subtle ambient royal gold & plum lighting */}
        <div className="admin-sidebar-glow-top pointer-events-none absolute inset-x-0 top-0 h-44" />
        <div className="admin-sidebar-glow-bottom pointer-events-none absolute inset-x-0 bottom-0 h-40" />

        {/* ========== BRAND HEADER ========== */}
        <div
          className={`admin-sidebar-header relative flex items-center h-24 shrink-0 overflow-hidden transition-all duration-300 ${
            collapsed
              ? "px-4 justify-between lg:justify-center lg:px-0"
              : "px-5 justify-between"
          }`}
        >
          {/* Decorative soft sheen & crest rings */}
          <div className="admin-sidebar-brand-sheen pointer-events-none absolute inset-0" />
          <div
            aria-hidden="true"
            className={`admin-sidebar-crest-ring pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full border ${
              collapsed ? "lg:hidden" : ""
            }`}
          />
          <div
            aria-hidden="true"
            className={`admin-sidebar-crest-ring pointer-events-none absolute -right-5 -top-5 h-24 w-24 rounded-full border ${
              collapsed ? "lg:hidden" : ""
            }`}
          />
          <Crown
            aria-hidden="true"
            className={`pointer-events-none absolute right-4 bottom-2.5 w-11 h-11 text-[#FFD76A]/[0.07] -rotate-12 ${
              collapsed ? "lg:hidden" : ""
            }`}
          />

          <NavLink
            to="/admin"
            onClick={() => isOpen && onClose()}
            className={`admin-sidebar-control relative z-10 flex items-center gap-3.5 min-w-0 rounded-2xl group ${
              collapsed ? "lg:justify-center lg:gap-0" : "flex-1 pr-2"
            }`}
          >
            {/* Layered metallic gold emblem frame */}
            <div className="relative shrink-0 flex items-center justify-center">
              <div
                aria-hidden="true"
                className={`admin-sidebar-logo-aura pointer-events-none absolute -inset-2.5 rounded-full blur-md transition-opacity duration-300 opacity-85 group-hover:opacity-100 ${
                  collapsed ? "lg:-inset-1.5" : ""
                }`}
              />
              <div
                className={`admin-sidebar-logo-ring relative p-[2px] rounded-2xl transition-all duration-300 group-hover:scale-[1.04] ${
                  collapsed ? "w-14 h-14 lg:w-11 lg:h-11 lg:rounded-xl" : "w-14 h-14"
                }`}
              >
                <div
                  className={`admin-sidebar-logo w-full h-full flex items-center justify-center overflow-hidden ${
                    collapsed ? "rounded-[14px] lg:rounded-[10px]" : "rounded-[14px]"
                  }`}
                >
                  {logoError ? (
                    <IceCreamCone className="w-6 h-6 text-[#FFD76A]" />
                  ) : (
                    <img
                      src="/Images/logo.png"
                      alt="MIC Monaco Ice Cream logo"
                      className="w-full h-full object-cover"
                      onError={() => setLogoError(true)}
                    />
                  )}
                </div>
              </div>
            </div>

            <div className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
              <p className="admin-sidebar-brand-title truncate">
                MIC <span className="admin-sidebar-brand-gold">Monaco</span>
              </p>
              <p className="admin-sidebar-brand-subtitle mt-0.5 text-[11px] font-medium tracking-[0.05em] truncate">
                Italian Ice Cream Shop
              </p>
              <div className="mt-1.5 flex items-center">
                <span className="admin-sidebar-brand-badge inline-flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[9px] font-bold uppercase tracking-[0.16em] whitespace-nowrap">
                  <span className="relative flex h-1.5 w-1.5 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FFD76A] opacity-65" />
                    <span className="admin-sidebar-brand-dot relative inline-flex h-1.5 w-1.5 rounded-full" />
                  </span>
                  <span>Admin Panel</span>
                </span>
              </div>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="admin-sidebar-control relative z-10 p-2 rounded-xl text-[#F8E7C2]/65 hover:text-white hover:bg-[#F8E7C2]/10 lg:hidden border border-[#F8E7C2]/15 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Tapered gold bottom hairline divider */}
          <div
            aria-hidden="true"
            className="admin-sidebar-header-divider pointer-events-none absolute inset-x-0 bottom-0 h-px"
          />
        </div>

        {/* ========== COLLAPSE BUTTON (aligned on header divider) ========== */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="
            admin-sidebar-collapse admin-sidebar-control
            hidden lg:flex absolute -right-3.5 top-24 -translate-y-1/2 z-50
            w-7 h-7 rounded-full border
            items-center justify-center
            hover:scale-105 transition-all duration-200 cursor-pointer
          "
        >
          <ChevronLeft
            className={`w-3.5 h-3.5 transition-transform duration-300 ${
              collapsed ? "rotate-180" : ""
            }`}
          />
        </button>

        {/* ========== NAVIGATION ========== */}
        <nav
          aria-label="Admin navigation"
          className="relative flex-1 px-3.5 py-5 space-y-5 overflow-y-auto hide-scrollbar"
        >
          {navSections.map((section, sectionIdx) => (
            <div key={section.title} className="space-y-1.5">
              {/* Section Heading */}
              <div
                className={`flex items-center gap-2 px-3 pb-1 ${
                  collapsed ? "lg:hidden" : ""
                }`}
              >
                <span className="admin-sidebar-section-dash h-[1.5px] w-3 rounded-full shrink-0" />
                <p className="admin-sidebar-section-label text-[10px] font-bold uppercase tracking-[0.2em]">
                  {section.title}
                </p>
              </div>
              {collapsed && sectionIdx > 0 && (
                <div className="hidden lg:block mx-auto my-2.5 w-8 border-t border-[#F8E7C2]/12" />
              )}

              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;

                  /* ===== DROPDOWN ITEM ===== */
                  if (item.children) {
                    const hasActiveChild = isActiveRoute(item);
                    const isMenuOpen = openMenu === item.label;
                    const showGoldParent = hasActiveChild && !isMenuOpen;
                    const parentStateClass = showGoldParent
                      ? "admin-nav-link-active"
                      : isMenuOpen && hasActiveChild
                        ? collapsed
                          ? "admin-nav-link-parent-active admin-nav-link-parent-active-collapsed"
                          : "admin-nav-link-parent-active"
                        : isMenuOpen
                          ? "admin-nav-link-parent-open"
                          : "admin-nav-link-idle";

                    const parentIconClass = showGoldParent
                      ? "admin-nav-icon-active"
                      : hasActiveChild
                        ? "admin-nav-icon-parent-active"
                        : "admin-nav-icon-idle";

                    return (
                      <div key={item.label} className="space-y-1">
                        <button
                          type="button"
                          onClick={() => toggleMenu(item.label)}
                          aria-expanded={isMenuOpen}
                          title={collapsed ? item.label : undefined}
                          className={`
                            admin-nav-link group relative w-full flex items-center min-h-[46px] rounded-2xl border cursor-pointer
                            ${collapsed ? "lg:justify-center lg:px-0 px-3 py-2 gap-3 lg:gap-0" : "px-3 py-2 gap-3"}
                            ${parentStateClass}
                          `}
                        >
                          <span
                            className={`relative flex items-center justify-center w-9 h-9 rounded-xl shrink-0 transition-all duration-200 ${parentIconClass}`}
                          >
                            <Icon className="w-[18px] h-[18px]" />
                            {collapsed &&
                              item.label === "Orders" &&
                              orderCounts.all > 0 && (
                                <span className="hidden lg:block absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FFD76A] ring-2 ring-[#26033D]" />
                              )}
                          </span>

                          <span
                            className={`flex-1 text-left text-[13.5px] tracking-wide truncate ${
                              showGoldParent || hasActiveChild
                                ? "font-bold"
                                : "font-semibold"
                            } ${collapsed ? "lg:hidden" : ""}`}
                          >
                            {item.label}
                          </span>

                          {item.label === "Orders" && orderCounts.all > 0 && (
                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                                showGoldParent
                                  ? "bg-[#26033D]/15 text-[#26033D] border-[#26033D]/25"
                                  : "bg-[#D4A017]/18 text-[#FFD76A] border-[#D4A017]/35"
                              } ${collapsed ? "lg:hidden" : ""}`}
                            >
                              {orderCounts.all}
                            </span>
                          )}

                          <ChevronDown
                            className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                              showGoldParent
                                ? "text-[#26033D]/75"
                                : isMenuOpen
                                  ? "rotate-180 text-[#FFD76A]"
                                  : "text-[#F8E7C2]/45 group-hover:text-[#F8E7C2]/80"
                            } ${collapsed ? "lg:hidden" : ""}`}
                          />
                        </button>

                        {/* ===== SUB MENU ===== */}
                        <div
                          className={`grid transition-all duration-300 ease-in-out ${
                            collapsed ? "lg:hidden" : ""
                          } ${
                            isMenuOpen
                              ? "grid-rows-[1fr] opacity-100"
                              : "grid-rows-[0fr] opacity-0"
                          }`}
                        >
                            <div className="overflow-hidden">
                              <div className="admin-submenu-rail ml-[29px] pl-3.5 py-1 my-0.5 border-l space-y-1">
                                {item.children.map((sub) => {
                                  const SubIcon = sub.icon;
                                  const subActive = pathMatches(
                                    location.pathname,
                                    sub.path,
                                    sub.exact
                                  );
                                  const { count: badgeCount, tone } = getSubBadge(
                                    sub.label,
                                    subActive
                                  );

                                  return (
                                    <NavLink
                                      key={sub.path}
                                      to={sub.path}
                                      end={sub.exact}
                                      aria-current={subActive ? "page" : undefined}
                                      onClick={() => isOpen && onClose()}
                                      className={`
                                        admin-nav-link group/sub relative flex items-center gap-2.5 px-3 py-2 rounded-xl border text-[12.5px]
                                        ${
                                          subActive
                                            ? "admin-submenu-link-active font-bold"
                                            : "admin-submenu-link-idle font-medium"
                                        }
                                      `}
                                    >
                                      {subActive && (
                                        <span
                                          aria-hidden="true"
                                          className="admin-submenu-dot-active absolute -left-[19px] top-1/2 -translate-y-1/2 w-2 h-2 rounded-full ring-2 ring-[#26033D]"
                                        />
                                      )}
                                      <SubIcon
                                        className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                                          subActive
                                            ? "text-[#26033D]"
                                            : "text-[#F8E7C2]/45 group-hover/sub:text-[#FFD76A]"
                                        }`}
                                      />
                                      <span className="flex-1 truncate">{sub.label}</span>
                                      {badgeCount > 0 && (
                                        <span
                                          className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full border leading-none ${tone}`}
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
                      aria-current={isActive ? "page" : undefined}
                      title={collapsed ? item.label : undefined}
                      onClick={() => {
                        setOpenMenu(null);
                        if (isOpen) onClose();
                      }}
                      className={`
                        admin-nav-link group relative flex items-center min-h-[46px] rounded-2xl border
                        ${collapsed ? "lg:justify-center lg:px-0 px-3 py-2 gap-3 lg:gap-0" : "px-3 py-2 gap-3"}
                        ${isActive ? "admin-nav-link-active" : "admin-nav-link-idle"}
                      `}
                    >
                      <span
                        className={`flex items-center justify-center w-9 h-9 rounded-xl shrink-0 transition-all duration-200 ${
                          isActive ? "admin-nav-icon-active" : "admin-nav-icon-idle"
                        }`}
                      >
                        <Icon className="w-[18px] h-[18px]" />
                      </span>

                      <span
                        className={`flex-1 text-[13.5px] tracking-wide truncate ${
                          isActive ? "font-bold" : "font-semibold"
                        } ${collapsed ? "lg:hidden" : ""}`}
                      >
                        {item.label}
                      </span>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className={`admin-nav-indicator w-2 h-2 rounded-full ring-4 shrink-0 ${
                            collapsed ? "lg:hidden" : ""
                          }`}
                        />
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* ========== FOOTER: COMPACT UNIFIED PROFILE & ACTIONS BAR ========== */}
        <div
          className={`admin-sidebar-footer relative pb-3 pt-2.5 shrink-0 ${
            collapsed ? "px-3.5 lg:px-2.5" : "px-3.5"
          }`}
        >
          {/* Tapered gold top hairline divider */}
          <div
            aria-hidden="true"
            className="admin-sidebar-footer-divider pointer-events-none absolute inset-x-0 top-0 h-px"
          />

          <div
            title={collapsed ? `${displayName} · ${displayRole}` : undefined}
            className={`admin-sidebar-footer-card flex items-center rounded-2xl border ${
              collapsed
                ? "px-2.5 py-2 gap-2.5 lg:flex-col lg:p-2 lg:gap-1.5"
                : "px-2.5 py-2 gap-2.5"
            }`}
          >
            {/* Unclipped avatar wrapper so online dot never clips inside corner */}
            <div className="relative shrink-0">
              <div className="admin-sidebar-avatar w-9 h-9 rounded-xl flex items-center justify-center overflow-hidden ring-1 ring-[#FFD76A]/50">
                {user?.profile_image ? (
                  <img
                    src={resolveMediaUrl(user.profile_image)}
                    alt={displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-black text-xs">
                    {displayName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
              <span className="admin-sidebar-avatar-status absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2" />
            </div>

            <div className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
              <p className="text-[13px] font-bold text-white truncate leading-none">
                {displayName}
              </p>
              <span className="admin-sidebar-role-badge mt-1 inline-flex items-center max-w-full rounded-full border px-1.5 py-[1px] text-[8.5px] font-bold uppercase tracking-[0.14em] truncate leading-tight">
                {displayRole}
              </span>
            </div>

            {/* Compact inline action buttons */}
            <div
              className={`admin-sidebar-footer-sep flex items-center shrink-0 gap-1 ${
                collapsed
                  ? "pl-2 border-l lg:pl-0 lg:pt-1.5 lg:border-l-0 lg:border-t lg:flex-col"
                  : "pl-2 border-l"
              }`}
            >
              <NavLink
                to="/"
                title="Customer Site"
                aria-label="Customer Site"
                onClick={() => isOpen && onClose()}
                className={`admin-sidebar-footer-action admin-sidebar-control flex items-center justify-center rounded-xl transition-all duration-200 ${
                  collapsed ? "w-8 h-8 lg:w-7 lg:h-7 lg:rounded-lg" : "w-8 h-8"
                }`}
              >
                <Home className="w-4 h-4 text-[#FFD76A]" />
              </NavLink>

              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className={`admin-sidebar-footer-logout admin-sidebar-control flex items-center justify-center rounded-xl transition-all duration-200 cursor-pointer ${
                  collapsed ? "w-8 h-8 lg:w-7 lg:h-7 lg:rounded-lg" : "w-8 h-8"
                }`}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
