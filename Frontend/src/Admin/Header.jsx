import { useState, useRef, useEffect } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import api from "../api";
import {
  Menu,
  Search,
  Bell,
  User,
  LogOut,
  ChevronDown,
  ShoppingBag,
  Package,
  X,
  ArrowRight,
  LayoutDashboard,
  IceCreamCone,
  ClipboardList,
  Users,
  CreditCard,
  Handshake,
  Image,
  Video,
  MessageSquare,
  BarChart3,
  Receipt,
  Wallet,
  Settings,
  Calendar,
  Printer,
  Truck,
  Hash,
  MapPin,
  Tag,
  Percent,
} from "lucide-react";

import { useAuth } from "../PrivateRouter/AuthContext";
import { resolveMediaUrl } from "../utils/media";

const extractList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
};

const formatBookingCode = (order) =>
  order?.booking_code ||
  order?.booking_id ||
  order?.order_id ||
  `DN-${String(order?.id || "").padStart(5, "0")}`;

const pageMeta = {
  "/admin": { title: "Dashboard", subtitle: "Shop & product overview", icon: LayoutDashboard },
  "/admin/products/all": { title: "All Products", subtitle: "Manage ice cream catalog", icon: IceCreamCone },
  "/admin/products/view": { title: "Product Details", subtitle: "Product specifications & images", icon: IceCreamCone },
  "/admin/products/add": { title: "Add Product", subtitle: "Create an ice cream product", icon: IceCreamCone },
  "/admin/products/edit": { title: "Edit Product", subtitle: "Update product information", icon: IceCreamCone },
  "/admin/products/category": { title: "Product Categories", subtitle: "Product master data", icon: IceCreamCone },
  "/admin/products": { title: "Products", subtitle: "Product management", icon: IceCreamCone },
  "/admin/orders/billing": { title: "Order Payments", subtitle: "Invoices & transactions", icon: CreditCard },
  "/admin/orders/shop-create": { title: "Create Order", subtitle: "New shop order", icon: ClipboardList },
  "/admin/orders/new": { title: "New Orders", subtitle: "Pending order requests", icon: ClipboardList },
  "/admin/orders/all": { title: "All Orders", subtitle: "Complete order history", icon: ClipboardList },
  "/admin/orders/delivery": { title: "Delivery Orders", subtitle: "Dispatched & active deliveries", icon: ClipboardList },
  "/admin/orders/cancelled": { title: "Cancelled Orders", subtitle: "Cancelled orders", icon: ClipboardList },
  "/admin/orders": { title: "Orders", subtitle: "Order operations", icon: ClipboardList },
  "/admin/users/all": { title: "Customers", subtitle: "Registered accounts", icon: Users },
  "/admin/drivers": { title: "Staff & Employees", subtitle: "Manage delivery & shop staff", icon: Users },
  "/admin/drivers/view": { title: "Staff Details", subtitle: "Staff profile & KYC", icon: Users },
  "/admin/drivers/assigned": { title: "Assigned Deliveries", subtitle: "Assigned & available staff", icon: Users },
  "/admin/drivers/add": { title: "Add Staff", subtitle: "Staff onboarding", icon: Users },
  "/admin/users/new": { title: "New Users", subtitle: "Recent sign-ups", icon: Users },
  "/admin/banners": { title: "Banners & Promos", subtitle: "Campaign banners", icon: Image },
  "/admin/videos": { title: "Video Gallery", subtitle: "Showcase videos", icon: Video },
  "/admin/dealers": { title: "Partners", subtitle: "Partner network", icon: Handshake },
  "/admin/dealers/add": { title: "Add Partner", subtitle: "Onboard new partner", icon: Handshake },
  "/admin/invoices/add": { title: "Partner Invoice", subtitle: "Partner billing", icon: Handshake },
  "/admin/reviews": { title: "Customer Reviews", subtitle: "Customer feedback", icon: MessageSquare },
  "/admin/funds": { title: "Fund Management", subtitle: "Treasury, accounts & cashflow", icon: Wallet },
  "/admin/reports": { title: "Reports", subtitle: "Analytics & exports", icon: BarChart3 },
  "/admin/expenses": { title: "Expenses", subtitle: "Track shop and operating costs", icon: Receipt },
  "/admin/settings": { title: "Settings", subtitle: "System preferences", icon: Settings },
  "/admin/settings/location": { title: "Shop Location", subtitle: "Shop details & address", icon: MapPin },
  "/admin/settings/delivery": { title: "Delivery & Charges", subtitle: "Rates, zones & express fees", icon: Truck },
  "/admin/settings/payments": { title: "Payment Methods", subtitle: "Checkout options & UPI", icon: CreditCard },
  "/admin/settings/receipt": { title: "Receipt Settings", subtitle: "Invoice branding & footer", icon: Printer },
  "/admin/settings/gst": { title: "GST & Tax Settings", subtitle: "Tax slabs, CGST/SGST & SAC", icon: Percent },
  "/admin/settings/codes": { title: "Code Generation", subtitle: "Prefixes & sequence format", icon: Hash },
  "/admin/settings/code-generation": { title: "Code Generation", subtitle: "Prefixes & sequence format", icon: Hash },
  "/admin/coupons": { title: "Coupon Management", subtitle: "Promo codes & rules", icon: Tag },
  "/admin/tagoffers": { title: "Tag Offers", subtitle: "Header promotions & discounts", icon: Percent },
  "/admin/profile": { title: "Profile", subtitle: "Account details", icon: User },
  "/admin/settings/profile": { title: "Profile", subtitle: "Account details", icon: User },
};

const getOrderStatusBadgeClass = (status) => {
  switch (status) {
    case "Order Placed":
    case "New Order":
      return "bg-[#FFD76A]/25 text-[#26033D] border-[#D4A017]/40";
    case "Delivered":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Cancelled":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-amber-50 text-amber-800 border-amber-200";
  }
};

const Header = ({ onMenuClick }) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileSearch, setShowMobileSearch] = useState(false);
  const [notifications, setNotifications] = useState({ today: [], earlier: [] });
  const [unreadCount, setUnreadCount] = useState(0);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [allOrders, setAllOrders] = useState([]);

  const desktopSearchRef = useRef(null);
  const desktopSearchInputRef = useRef(null);
  const mobileSearchRef = useRef(null);
  const mobileSearchInputRef = useRef(null);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const { user, profileName, role, email, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (showMobileSearch && mobileSearchInputRef.current) {
      setTimeout(() => mobileSearchInputRef.current?.focus(), 100);
    }
  }, [showMobileSearch]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (window.innerWidth >= 768) {
          desktopSearchInputRef.current?.focus();
        } else {
          setShowMobileSearch(true);
        }
      }
      if (e.key === "Escape") {
        setShowSearchResults(false);
        setShowNotifications(false);
        setShowDropdown(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const getCurrentPageMeta = () => {
    if (pageMeta[location.pathname]) return pageMeta[location.pathname];
    for (const [path, meta] of Object.entries(pageMeta)) {
      if (location.pathname.startsWith(path + "/")) return meta;
    }
    return pageMeta["/admin"];
  };

  const currentMeta = getCurrentPageMeta();
  const PageIcon = currentMeta.icon;

  const handleLogout = async () => {
    try {
      setShowDropdown(false);
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await api.get("/orders");
        const data = extractList(response.data);

        const pendingOrders = data.filter(
          (o) => o.status?.trim() === "Order Placed" || o.status?.trim() === "New Order"
        );

        const nowLocal = new Date();
        const todayY = nowLocal.getFullYear();
        const todayM = nowLocal.getMonth();
        const todayD = nowLocal.getDate();

        const isSameDay = (dateValue) => {
          if (!dateValue) return false;
          const d = new Date(dateValue);
          if (Number.isNaN(d.getTime())) return false;
          return (
            d.getFullYear() === todayY &&
            d.getMonth() === todayM &&
            d.getDate() === todayD
          );
        };

        const categorized = pendingOrders.reduce(
          (acc, order) => {
            const dateVal = order.created_at || order.order_date || order.date || null;
            if (isSameDay(dateVal)) {
              acc.today.push(order);
            } else {
              acc.earlier.push(order);
            }
            return acc;
          },
          { today: [], earlier: [] }
        );

        setNotifications(categorized);
        setUnreadCount(pendingOrders.length);
      } catch (error) {
        console.error("Failed to fetch notifications:", error);
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const loadAllOrders = async () => {
      try {
        const res = await api.get("/orders");
        setAllOrders(extractList(res.data));
      } catch (e) {
        console.error("Failed to preload orders for search", e);
      }
    };
    loadAllOrders();
  }, []);

  const filterMatchedOrders = (ordersList, rawQuery) => {
    const lower = rawQuery.toLowerCase().trim();
    if (!lower) return [];
    return ordersList
      .filter((o) => {
        const bookingCode = formatBookingCode(o).toLowerCase();
        const legacyId = `ord-0${o.id}`;
        return [
          bookingCode,
          legacyId,
          String(o.id),
          o.customer_name,
          o.customer_phone,
          o.customer_email,
          o.vehicle?.name,
          o.vehicle_number,
          o.driver_name,
          o.pickup_location,
          o.drop_location,
        ]
          .filter(Boolean)
          .some((val) => String(val).toLowerCase().includes(lower));
      })
      .slice(0, 6);
  };

  const handleSearchInput = async (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    setShowSearchResults(true);
    if (allOrders.length === 0) {
      setSearchLoading(true);
      try {
        const res = await api.get("/orders", { params: { status: "All" } });
        const list = extractList(res.data);
        setAllOrders(list);
        setSearchResults(filterMatchedOrders(list, q));
      } catch (err) {
        console.error("Failed to search orders:", err);
        setSearchResults([]);
      } finally {
        setSearchLoading(false);
      }
      return;
    }

    setSearchResults(filterMatchedOrders(allOrders, q));
    setSearchLoading(false);
  };

  const handleSearchResultClick = (orderId) => {
    navigate(`/admin/orders/${orderId}`);
    setSearchQuery("");
    setSearchResults([]);
    setShowSearchResults(false);
    setShowMobileSearch(false);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
    setShowSearchResults(false);
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      const clickedInsideDesktopSearch = desktopSearchRef.current?.contains(e.target);
      const clickedInsideMobileSearch = mobileSearchRef.current?.contains(e.target);
      if (!clickedInsideDesktopSearch && !clickedInsideMobileSearch) {
        setShowSearchResults(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNotificationClick = (orderId) => {
    navigate(`/admin/orders/${orderId}`);
    setShowNotifications(false);
  };

  const toggleNotifications = () => {
    setShowNotifications((prev) => !prev);
    setShowDropdown(false);
    setShowSearchResults(false);
  };

  const toggleProfileDropdown = () => {
    setShowDropdown((prev) => !prev);
    setShowNotifications(false);
    setShowSearchResults(false);
  };

  const userName = profileName || "Admin";
  const userRole = role
    ? role.charAt(0).toUpperCase() + role.slice(1)
    : "Administrator";

  const [todayLabel] = useState(() =>
    new Date().toLocaleDateString("en-IN", {
      weekday: "short",
      day: "2-digit",
      month: "short",
    })
  );

  const renderSearchResultsDropdown = () => {
    if (!showSearchResults) return null;

    return (
      <div className="absolute top-full left-0 right-0 mt-2.5 bg-white border border-[#eadff0] rounded-2xl shadow-[0_20px_50px_rgba(59,7,91,0.18)] z-[200] overflow-hidden">
        {searchLoading ? (
          <div className="px-4 py-3 text-xs text-[#6B5B78] font-semibold">
            Searching orders...
          </div>
        ) : searchResults.length > 0 ? (
          <div className="divide-y divide-[#f1eaf4] max-h-[320px] overflow-y-auto">
            <div className="px-4 py-2 bg-[#fbf8fc] flex items-center justify-between">
              <p className="text-[10px] font-bold text-[#50066F] uppercase tracking-wider">
                {searchResults.length} Result{searchResults.length > 1 ? "s" : ""} found
              </p>
            </div>
            {searchResults.map((order) => (
              <button
                key={order.id}
                type="button"
                onClick={() => handleSearchResultClick(order.id)}
                className="w-full px-4 py-3 flex items-center gap-3 hover:bg-[#fbf8fc] transition-colors text-left cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-[#f4eff7] border border-[#eadff0] flex items-center justify-center text-[#50066F] text-xs font-bold shrink-0">
                  {(order.customer_name || "?").charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#321344] truncate">
                      {order.customer_name || "Unknown"}
                    </p>
                    <span className="text-[10px] font-bold text-[#50066F] bg-[#f4eff7] px-1.5 py-0.5 rounded-md shrink-0">
                      {formatBookingCode(order)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[11px] text-[#786485] font-medium truncate">
                      {order.customer_phone || "No phone"}
                    </span>
                    <span className="text-[10px] text-[#b8a8c3]">•</span>
                    <span className="text-[11px] font-bold text-[#50066F]">
                      ₹{Number(order.total_amount || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
                <span
                  className={`text-[9px] font-bold px-2 py-0.5 rounded-md border uppercase tracking-wide shrink-0 ${getOrderStatusBadgeClass(
                    order.status
                  )}`}
                >
                  {order.status}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div className="px-4 py-6 text-center">
            <Search className="w-6 h-6 text-[#d9c7e4] mx-auto mb-2" />
            <p className="text-xs font-bold text-[#321344]">No orders found</p>
            <p className="text-[11px] text-[#786485] mt-0.5">
              Try customer name, phone, or order ID
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[#eadff0] bg-white/95 shadow-sm backdrop-blur-md">
      <div className="flex items-center justify-between h-[72px] px-4 sm:px-6 gap-3">
        {/* LEFT: MOBILE MENU + ICON + PAGE TITLE */}
        <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            className="lg:hidden flex items-center justify-center w-10 h-10 rounded-xl bg-[#f4eff7] hover:bg-[#efe4f4] text-[#3B075B] hover:text-[#50066F] border border-[#d9c7e4] transition-all active:scale-95 shrink-0 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="hidden sm:flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#50066F] to-[#3B075B] border border-[#D4A017]/35 text-[#F8E7C2] shrink-0">
            <PageIcon className="w-[18px] h-[18px]" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-extrabold text-[#321344] tracking-tight truncate leading-none">
                {currentMeta.title}
              </h1>
              <span className="hidden xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#D4A017]/20 text-[#3B075B] border border-[#D4A017]/40">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4A017] animate-pulse" />
                Live
              </span>
            </div>
            <p className="hidden sm:flex items-center gap-1.5 text-[11px] text-[#786485] font-medium mt-1 truncate">
              <span>{currentMeta.subtitle}</span>
              <span className="text-[#b8a8c3]">•</span>
              <span className="text-[#50066F] font-semibold">Hi, {userName}</span>
            </p>
          </div>
        </div>

        {/* RIGHT: SEARCH, DATE CHIP, ALERTS, NOTIFICATIONS & PROFILE */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* DESKTOP INLINE SEARCH */}
          <div className="hidden md:block relative w-60 lg:w-72" ref={desktopSearchRef}>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#897695]" />
            <input
              ref={desktopSearchInputRef}
              type="text"
              value={searchQuery}
              onChange={handleSearchInput}
              onFocus={() => searchQuery && setShowSearchResults(true)}
              placeholder="Search orders, customer, phone..."
              className="w-full h-10 bg-white hover:bg-[#fbf8fc] focus:bg-white border border-[#eadff0] rounded-xl pl-10 pr-14 text-xs font-medium text-[#321344] placeholder:text-[#897695] focus:outline-none focus:ring-2 focus:ring-[#D4A017]/25 focus:border-[#D4A017]/70 transition-all"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#786485] hover:text-[#321344] hover:bg-[#f4eff7] transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none hidden lg:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold text-[#786485] bg-[#f8f2fb] border border-[#eadff0] absolute right-2.5 top-1/2 -translate-y-1/2">
                Ctrl K
              </kbd>
            )}
            {renderSearchResultsDropdown()}
          </div>

          {/* DATE CHIP */}
          <div className="hidden xl:flex items-center gap-1.5 h-10 px-3 rounded-xl bg-white border border-[#eadff0] text-[#563b65] text-xs font-semibold">
            <Calendar className="w-3.5 h-3.5 text-[#50066F]" />
            <span>{todayLabel}</span>
          </div>

          {/* MOBILE SEARCH TOGGLE */}
          <button
            type="button"
            onClick={() => setShowMobileSearch((prev) => !prev)}
            aria-label="Search bookings"
            className={`md:hidden flex items-center justify-center w-10 h-10 rounded-xl border transition-all active:scale-95 cursor-pointer ${
              showMobileSearch
                ? "bg-[#D4A017]/20 text-[#3B075B] border-[#D4A017]/50"
                : "bg-white text-[#50066F] border-[#eadff0] hover:bg-[#f8f2fb]"
            }`}
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          {/* NOTIFICATIONS */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={toggleNotifications}
              aria-label="Order notifications"
              title="New Orders"
              className={`relative flex items-center justify-center w-10 h-10 rounded-xl border transition-all active:scale-95 cursor-pointer ${
                showNotifications
                  ? "bg-[#D4A017]/20 text-[#3B075B] border-[#D4A017]/50 ring-2 ring-[#D4A017]/20"
                  : "bg-white text-[#50066F] border-[#eadff0] hover:bg-[#f8f2fb] hover:border-[#D4A017]/50"
              }`}
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 px-1 items-center justify-center rounded-full bg-[#D4A017] text-[10px] font-extrabold text-[#3B075B] ring-2 ring-white shadow-sm">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-3 w-[min(21rem,calc(100vw-2rem))] bg-white border border-[#eadff0] rounded-2xl shadow-[0_20px_50px_rgba(59,7,91,0.18)] z-50 overflow-hidden">
                <div className="px-4 py-3.5 border-b border-[#eadff0] flex items-center justify-between bg-[#fbf8fc]">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-[#f4eff7] flex items-center justify-center text-[#50066F]">
                      <Bell className="w-4 h-4" />
                    </span>
                    <h3 className="text-xs font-bold text-[#321344] uppercase tracking-wide">
                      New Orders
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold bg-[#f4eff7] text-[#50066F] border border-[#d9c7e4] px-2 py-0.5 rounded-full">
                    {(notifications.today?.length || 0) + (notifications.earlier?.length || 0)} Pending
                  </span>
                </div>

                <div className="max-h-[400px] overflow-y-auto">
                  {notifications.today?.length > 0 || notifications.earlier?.length > 0 ? (
                    <div className="divide-y divide-[#f1eaf4]">
                      {notifications.today?.length > 0 && (
                        <>
                          <div className="px-4 py-2 bg-[#fbf8fc] sticky top-0 z-10">
                            <p className="text-[10px] font-bold text-[#50066F] uppercase tracking-wider">
                              Today&apos;s Orders
                            </p>
                          </div>
                          {notifications.today.map((order) => (
                            <button
                              key={order.id}
                              type="button"
                              onClick={() => handleNotificationClick(order.id)}
                              className="w-full px-4 py-3 flex items-start gap-3 hover:bg-[#fbf8fc] transition-colors text-left group cursor-pointer"
                            >
                              <div className="w-9 h-9 rounded-xl bg-[#f4eff7] border border-[#eadff0] flex items-center justify-center text-[#50066F] shrink-0 group-hover:scale-105 transition-transform">
                                <ShoppingBag className="w-4 h-4" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-0.5">
                                  <p className="text-xs font-bold text-[#321344]">
                                    {formatBookingCode(order)}
                                  </p>
                                  <p className="text-xs text-[#50066F] font-bold">
                                    ₹{Number(order.total_amount || 0).toLocaleString("en-IN")}
                                  </p>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-[11px] text-[#786485] font-medium truncate">
                                    {order.customer_name || "New Customer"}
                                  </p>
                                  <span className="text-[9px] bg-[#f4eff7] text-[#50066F] font-bold px-1.5 py-0.5 rounded uppercase shrink-0">
                                    {order.status}
                                  </span>
                                </div>
                              </div>
                            </button>
                          ))}
                        </>
                      )}

                      {notifications.earlier?.length > 0 && (
                        <>
                          <div className="px-4 py-2 bg-[#fbf8fc] sticky top-0 z-10">
                            <p className="text-[10px] font-bold text-[#786485] uppercase tracking-wider">
                              Earlier Pending
                            </p>
                          </div>
                          {notifications.earlier.map((order) => {
                            const createdDate = order.created_at ? new Date(order.created_at) : null;
                            const hasValidDate = createdDate && !Number.isNaN(createdDate.getTime());

                            return (
                              <button
                                key={order.id}
                                type="button"
                                onClick={() => handleNotificationClick(order.id)}
                                className="w-full px-4 py-3 flex items-start gap-3 hover:bg-[#fbf8fc] transition-colors text-left group cursor-pointer"
                              >
                                <div className="w-9 h-9 rounded-xl bg-[#f4eff7] flex items-center justify-center text-[#786485] shrink-0 group-hover:scale-105 transition-transform">
                                  <ShoppingBag className="w-4 h-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between mb-0.5">
                                    <p className="text-xs font-bold text-[#321344]">
                                      {formatBookingCode(order)}
                                    </p>
                                    <p className="text-xs text-[#321344] font-bold">
                                      ₹{Number(order.total_amount || 0).toLocaleString("en-IN")}
                                    </p>
                                  </div>
                                  <div className="flex items-center justify-between gap-2">
                                    <p className="text-[11px] text-[#786485] font-medium truncate">
                                      {order.customer_name || "New Customer"}
                                    </p>
                                    <span className="text-[9px] bg-[#f4eff7] text-[#50066F] font-bold px-1.5 py-0.5 rounded uppercase shrink-0">
                                      {order.status}
                                    </span>
                                  </div>
                                  {hasValidDate && (
                                    <p className="text-[10px] text-[#897695] font-medium mt-1.5 flex items-center justify-between">
                                      <span>{createdDate.toLocaleDateString()}</span>
                                      <span>
                                        {createdDate.toLocaleTimeString([], {
                                          hour: "2-digit",
                                          minute: "2-digit",
                                        })}
                                      </span>
                                    </p>
                                  )}
                                </div>
                              </button>
                            );
                          })}
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="px-6 py-10 text-center text-[#786485]">
                      <Package className="mx-auto w-9 h-9 text-[#d9c7e4] mb-2" />
                      <p className="text-xs font-semibold text-[#563B65]">
                        All orders processed
                      </p>
                    </div>
                  )}
                </div>

                {(notifications.today?.length > 0 || notifications.earlier?.length > 0) && (
                  <Link
                    to="/admin/orders/new"
                    onClick={() => setShowNotifications(false)}
                    className="flex items-center justify-center gap-1.5 w-full py-3 text-[11px] font-bold text-[#50066F] uppercase tracking-wider bg-[#fbf8fc] hover:bg-[#f4eff7] transition-colors border-t border-[#eadff0]"
                  >
                    <span>View New Orders</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="hidden sm:block h-6 w-px bg-[#eadff0] mx-0.5" />

          {/* PROFILE */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={toggleProfileDropdown}
              aria-label="Account menu"
              className={`flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-2xl border transition-all active:scale-95 cursor-pointer ${
                showDropdown
                  ? "bg-[#f4eff7] border-[#D4A017]/60 ring-2 ring-[#D4A017]/20"
                  : "bg-white border-[#eadff0] hover:bg-[#f8f2fb] hover:border-[#d9c7e4]"
              }`}
            >
              <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-[#50066F] to-[#3B075B] flex items-center justify-center text-white text-xs font-bold ring-1 ring-[#D4A017]/40 overflow-hidden shrink-0">
                {user?.profile_image ? (
                  <img
                    src={resolveMediaUrl(user.profile_image)}
                    alt={userName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  userName.charAt(0).toUpperCase()
                )}
              </div>

              <div className="hidden md:block text-left leading-tight max-w-[120px]">
                <p className="text-xs font-bold text-[#321344] truncate">{userName}</p>
                <p className="text-[10px] text-[#50066F] font-semibold uppercase tracking-wider truncate">
                  {userRole}
                </p>
              </div>

              <ChevronDown
                className={`hidden sm:block w-3.5 h-3.5 text-[#786485] transition-transform duration-200 ${
                  showDropdown ? "rotate-180 text-[#50066F]" : ""
                }`}
              />
            </button>

            {showDropdown && (
              <div className="absolute right-0 mt-3 w-56 bg-white border border-[#eadff0] rounded-2xl shadow-[0_20px_50px_rgba(59,7,91,0.18)] z-50 p-1.5 overflow-hidden">
                <div className="px-3 py-2.5 border-b border-[#eadff0] mb-1">
                  <p className="text-xs font-bold text-[#321344] truncate">{userName}</p>
                  <p className="text-[11px] text-[#786485] truncate mt-0.5">
                    {email || userRole}
                  </p>
                </div>

                <Link
                  to="/admin/settings"
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#f4eff7] text-xs font-semibold text-[#50066F] transition-colors"
                >
                  <Settings className="w-4 h-4 text-[#786485]" />
                  <span>Settings</span>
                </Link>

                <Link
                  to="/admin/profile"
                  onClick={() => setShowDropdown(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#f4eff7] text-xs font-semibold text-[#50066F] transition-colors"
                >
                  <User className="w-4 h-4 text-[#786485]" />
                  <span>Profile</span>
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-rose-50 text-xs font-semibold text-rose-600 w-full transition-colors cursor-pointer mt-0.5"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MOBILE SEARCH DRAWER */}
      {showMobileSearch && (
        <div className="md:hidden px-4 pb-3 pt-2 border-t border-[#eadff0] bg-[#fbf8fc]">
          <div className="relative" ref={mobileSearchRef}>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#897695]" />
            <input
              ref={mobileSearchInputRef}
              type="text"
              value={searchQuery}
              onChange={handleSearchInput}
              onFocus={() => searchQuery && setShowSearchResults(true)}
              placeholder="Search orders, customer, phone..."
              className="w-full h-10 bg-white border border-[#eadff0] rounded-xl pl-10 pr-8 text-xs font-medium text-[#321344] placeholder:text-[#897695] focus:outline-none focus:ring-2 focus:ring-[#D4A017]/25 focus:border-[#D4A017]/70"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-[#786485] hover:text-[#321344]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            {renderSearchResultsDropdown()}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
