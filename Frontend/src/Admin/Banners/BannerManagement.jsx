import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  FileText,
  Grid3X3,
  Image as ImageIcon,
  Layers,
  Link2,
  List,
  LoaderCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Slash,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api";
import { useAuth } from "../../PrivateRouter/AuthContext";
import { resolveMediaUrl } from "../../utils/media";

const EMPTY_BANNER = {
  title: "",
  subtitle: "",
  description: "",
  image: "",
  mobile_image: "",
  link: "",
  type: "hero",
  active: true,
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] px-4 py-2.5 text-sm font-medium text-[#26033D] outline-none transition placeholder:text-[#9684A3] hover:border-[#3B075B]/30 focus:border-[#D4A017] focus:bg-white focus:ring-4 focus:ring-[#D4A017]/15";
const labelClass =
  "block text-[11px] font-bold uppercase tracking-[0.14em] text-[#563B65]";

function getBannerCode(banner) {
  return banner?.BannerId || `BAR${String(banner?.id || 0).padStart(3, "0")}`;
}

function BannerManagement() {
  const { user } = useAuth();
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [bannersError, setBannersError] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [activeFilter, setActiveFilter] = useState("all");
  const [viewMode, setViewMode] = useState("table");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentBanner, setCurrentBanner] = useState(EMPTY_BANNER);
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [mobileUploading, setMobileUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [previewBanner, setPreviewBanner] = useState(null);

  const refreshBanners = useCallback(async (showSpinner = true) => {
    if (showSpinner) setRefreshing(true);
    try {
      const response = await api.get("/banners/manage");
      if (!Array.isArray(response.data)) {
        throw new Error("The server returned invalid banner data.");
      }
      setBanners(response.data);
      setBannersError(false);
      return response.data;
    } catch (error) {
      setBannersError(true);
      throw error;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get("/banners/manage")
      .then((response) => {
        if (!Array.isArray(response.data)) {
          throw new Error("The server returned invalid banner data.");
        }
        if (active) {
          setBanners(response.data);
          setBannersError(false);
        }
      })
      .catch((error) => {
        console.error("Could not load admin banners:", error);
        if (active) setBannersError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const anyModalOpen = isModalOpen || Boolean(previewBanner);
    if (!anyModalOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (previewBanner) {
          setPreviewBanner(null);
        } else if (isModalOpen && !saving && !uploading && !mobileUploading) {
          setIsModalOpen(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen, mobileUploading, previewBanner, saving, uploading]);

  const handleDelete = async (banner) => {
    if (refreshing) return;
    const code = getBannerCode(banner);
    if (!window.confirm(`Delete banner "${banner.title || code}" (${code})?`))
      return;
    try {
      await api.delete(`/banners/${banner.id}`);
      setBanners((current) => current.filter((item) => item.id !== banner.id));
      toast.success("Banner deleted successfully.");
    } catch (error) {
      console.error("Error deleting banner:", error);
      toast.error(error.response?.data?.message || "Failed to delete banner.");
    }
  };

  const handleToggleStatus = async (banner) => {
    if (togglingId === banner.id) return;
    setTogglingId(banner.id);
    try {
      const nextActive = !banner.active;
      await api.put(`/banners/${banner.id}`, {
        title: banner.title || "",
        subtitle: banner.subtitle || "",
        description: banner.description || "",
        image: banner.image || "",
        mobile_image: banner.mobile_image || "",
        link: banner.link || "",
        type: banner.type || "hero",
        active: nextActive,
        user_id: user?.user_id || banner.user_id || null,
      });
      setBanners((prev) =>
        prev.map((item) =>
          item.id === banner.id ? { ...item, active: nextActive } : item
        )
      );
      toast.success(`Banner ${nextActive ? "published" : "moved to draft"}.`);
    } catch (error) {
      console.error("Failed to toggle banner status:", error);
      toast.error(
        error.response?.data?.message || "Could not update banner status."
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleOpenModal = (banner = EMPTY_BANNER) => {
    if (refreshing) return;
    setCurrentBanner({
      ...EMPTY_BANNER,
      ...banner,
      active: banner.active !== false,
    });
    setIsEditing(Boolean(banner?.id));
    setIsModalOpen(true);
  };

  const handleImageUpload = async (event, isMobile = false) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image too large! Max 5MB.");
      return;
    }

    if (isMobile) setMobileUploading(true);
    else setUploading(true);

    try {
      const formData = new FormData();
      formData.append("type", currentBanner.type || "hero");
      formData.append("image", file);
      const response = await api.post("/banners/upload", formData);
      const imageUrl = response.data?.url;
      if (typeof imageUrl !== "string") {
        throw new Error("The server did not return an image URL.");
      }
      if (isMobile) {
        setCurrentBanner((prev) => ({ ...prev, mobile_image: imageUrl }));
      } else {
        setCurrentBanner((prev) => ({ ...prev, image: imageUrl }));
      }
      toast.success(`${isMobile ? "Mobile" : "Desktop"} image ready!`);
    } catch (error) {
      console.error("Error uploading banner image:", error);
      toast.error(
        error.response?.data?.message || error.message || "Image upload failed."
      );
    } finally {
      if (isMobile) setMobileUploading(false);
      else setUploading(false);
    }
  };

  const handleSubmit = async (event, shouldContinue = false) => {
    event.preventDefault();
    if (refreshing || saving) return;
    if (!currentBanner.title.trim() || !currentBanner.image) {
      toast.error("Add a banner title and upload a desktop image.");
      return;
    }

    setSaving(true);
    try {
      const bannerPayload = {
        ...currentBanner,
        title: currentBanner.title.trim(),
        subtitle: (currentBanner.subtitle || "").trim(),
        description: (currentBanner.description || "").trim(),
        link: (currentBanner.link || "").trim(),
        user_id: user?.user_id || currentBanner.user_id || null,
      };
      if (isEditing) {
        await api.put(`/banners/${currentBanner.id}`, bannerPayload);
        toast.success("Banner updated successfully.");
      } else {
        await api.post("/banners", bannerPayload);
        toast.success("Banner added successfully.");
      }
      await refreshBanners(false);

      if (shouldContinue && !isEditing) {
        setCurrentBanner({
          ...EMPTY_BANNER,
          type: currentBanner.type,
        });
        toast.success("Ready for next banner!");
      } else {
        setIsModalOpen(false);
      }
    } catch (error) {
      console.error("Error saving banner:", error);
      toast.error(error.response?.data?.message || "Failed to save banner.");
    } finally {
      setSaving(false);
    }
  };

  const filteredBanners = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return banners.filter((banner) => {
      const code = getBannerCode(banner).toLowerCase();
      const matchesSearch =
        !needle ||
        (banner.title || "").toLowerCase().includes(needle) ||
        (banner.subtitle || "").toLowerCase().includes(needle) ||
        (banner.link || "").toLowerCase().includes(needle) ||
        code.includes(needle);
      const matchesType = typeFilter === "all" || banner.type === typeFilter;
      const matchesActive =
        activeFilter === "all" ||
        (activeFilter === "active" ? banner.active : !banner.active);
      return matchesSearch && matchesType && matchesActive;
    });
  }, [activeFilter, banners, searchTerm, typeFilter]);

  const totalBanners = banners.length;
  const heroBanners = banners.filter((banner) => banner.type === "hero").length;
  const offerBanners = banners.filter((banner) => banner.type === "offer").length;
  const publishedBanners = banners.filter((banner) => banner.active).length;

  const totalPages = Math.max(
    1,
    Math.ceil(filteredBanners.length / itemsPerPage)
  );
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedBanners = filteredBanners.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    typeFilter !== "all" ||
    activeFilter !== "all";

  const resetFilters = () => {
    setSearchTerm("");
    setTypeFilter("all");
    setActiveFilter("all");
    setCurrentPage(1);
  };

  const summaryCards = [
    {
      key: "total",
      label: "Total Banners",
      count: totalBanners,
      note: "All creative assets",
      icon: ImageIcon,
      accent: "from-[#26033D] to-[#50066F] text-[#FFD76A]",
      glow: "bg-[#6A1686]",
      selected: typeFilter === "all" && activeFilter === "all",
      onClick: () => {
        setTypeFilter("all");
        setActiveFilter("all");
        setCurrentPage(1);
      },
    },
    {
      key: "hero",
      label: "Hero Section",
      count: heroBanners,
      note: "Main homepage sliders",
      icon: Layers,
      accent: "from-[#A66B00] via-[#D4A017] to-[#FFD76A] text-[#26033D]",
      glow: "bg-[#FFD76A]",
      selected: typeFilter === "hero",
      onClick: () => {
        setTypeFilter((prev) => (prev === "hero" ? "all" : "hero"));
        setCurrentPage(1);
      },
    },
    {
      key: "offer",
      label: "Offer Banners",
      count: offerBanners,
      note: "Promotional highlights",
      icon: Sparkles,
      accent: "from-blue-700 to-sky-500 text-white",
      glow: "bg-blue-400",
      selected: typeFilter === "offer",
      onClick: () => {
        setTypeFilter((prev) => (prev === "offer" ? "all" : "offer"));
        setCurrentPage(1);
      },
    },
    {
      key: "published",
      label: "Published Live",
      count: publishedBanners,
      note: `${totalBanners - publishedBanners} saved as draft`,
      icon: Check,
      accent: "from-emerald-600 to-teal-500 text-white",
      glow: "bg-emerald-400",
      selected: activeFilter === "active",
      onClick: () => {
        setActiveFilter((prev) => (prev === "active" ? "all" : "active"));
        setCurrentPage(1);
      },
    },
  ];

  const paginationBar = (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p className="text-xs font-semibold text-[#6B5B78]">
        Showing {filteredBanners.length === 0 ? 0 : startIndex + 1} to{" "}
        {Math.min(startIndex + itemsPerPage, filteredBanners.length)} of{" "}
        {filteredBanners.length} banner
        {filteredBanners.length === 1 ? "" : "s"}
      </p>
      <div className="flex items-center gap-3">
        <select
          value={itemsPerPage}
          onChange={(event) => {
            setItemsPerPage(Number(event.target.value));
            setCurrentPage(1);
          }}
          aria-label="Banners per page"
          className="cursor-pointer rounded-xl border border-[#3B075B]/15 bg-white px-2.5 py-1.5 text-xs font-bold text-[#3B075B] outline-none focus:border-[#D4A017]"
        >
          <option value={10}>10 / page</option>
          <option value={25}>25 / page</option>
          <option value={50}>50 / page</option>
        </select>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            disabled={safePage <= 1}
            aria-label="Previous page"
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#3B075B]/15 bg-white px-3 py-1.5 text-xs font-bold text-[#3B075B] transition hover:bg-[#FAF7FC] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft size={14} /> Prev
          </button>
          <span className="px-2.5 text-xs font-bold text-[#26033D] tabular-nums">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() =>
              setCurrentPage((prev) => Math.min(totalPages, prev + 1))
            }
            disabled={safePage >= totalPages}
            aria-label="Next page"
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#3B075B]/15 bg-white px-3 py-1.5 text-xs font-bold text-[#3B075B] transition hover:bg-[#FAF7FC] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* ========== HERO HEADER ========== */}
      <header className="admin-dash-inventory-card relative isolate overflow-hidden rounded-3xl border px-6 py-6 text-white sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-12 -top-24 h-64 w-64 rounded-full bg-[#FFD76A]/18 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-14 left-1/4 h-36 w-36 rounded-full bg-[#6A1686]/45 blur-3xl" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-28 h-72 w-72 rounded-full border border-[#FFD76A]/12"
        />

        <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD76A]/35 bg-[#D4A017]/20 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFD76A]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FFD76A]" />
              MIC Monaco · Storefront Marketing
            </span>
            <h1 className="mt-2.5 text-2xl font-black tracking-tight sm:text-3xl">
              Banners &amp; <span className="admin-dash-gold-text">Promotions</span>
            </h1>
            <p className="mt-1 max-w-2xl text-xs text-[#F8E7C2]/80 sm:text-sm">
              Manage desktop and mobile hero sliders, seasonal offer banners,
              and storefront destination links.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void refreshBanners(true)}
              disabled={loading || refreshing}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#F8E7C2]/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-[#F8E7C2] backdrop-blur-md transition hover:border-[#FFD76A]/50 hover:bg-white/18 disabled:opacity-60"
            >
              <RefreshCw
                size={14}
                className={refreshing || loading ? "animate-spin" : ""}
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => handleOpenModal()}
              disabled={refreshing}
              className="admin-dash-cta-gold inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              <Plus size={15} />
              New Promotion
            </button>
          </div>
        </div>
      </header>

      {/* ========== SUMMARY KPI CARDS ========== */}
      <section
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Banner summary"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.key}
              type="button"
              onClick={card.onClick}
              className={`admin-dash-stat group relative flex cursor-pointer items-center gap-4 overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 hover:-translate-y-1 ${
                card.selected
                  ? "border-[#D4A017]/70 ring-2 ring-[#D4A017]/25"
                  : ""
              }`}
            >
              <div
                className={`pointer-events-none absolute -right-7 -top-7 h-24 w-24 rounded-full opacity-15 blur-2xl transition-opacity group-hover:opacity-30 ${card.glow}`}
              />
              <div
                className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br shadow-md ring-4 ring-white transition-transform duration-300 group-hover:scale-105 ${card.accent}`}
              >
                <Icon size={20} />
              </div>
              <div className="relative min-w-0">
                <p className="truncate text-[11px] font-bold uppercase tracking-[0.12em] text-[#6B5B78]">
                  {card.label}
                </p>
                <h2 className="my-1 text-2xl font-black leading-none text-[#26033D] tabular-nums">
                  {loading && banners.length === 0
                    ? "—"
                    : card.count.toLocaleString("en-IN")}
                </h2>
                <p className="truncate text-[11px] font-medium text-[#7A6889]">
                  {card.note}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* ========== FILTER TOOLBAR ========== */}
      <section className="admin-dash-panel flex flex-col gap-3 rounded-2xl border p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="w-full lg:max-w-sm">
          <label className="relative block w-full">
            <span className="sr-only">Search banners</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A6889]"
            />
            <input
              type="text"
              placeholder="Search banner ID, title, subtitle, link..."
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setCurrentPage(1);
              }}
              className="w-full rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] py-2.5 pl-10 pr-4 text-sm font-medium text-[#26033D] outline-none transition placeholder:text-[#9684A3] focus:border-[#D4A017] focus:bg-white focus:ring-4 focus:ring-[#D4A017]/15"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <select
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter banners by section type"
            className="cursor-pointer rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] px-3.5 py-2.5 text-xs font-bold text-[#3B075B] outline-none focus:border-[#D4A017]"
          >
            <option value="all">All Types</option>
            <option value="hero">Hero Section</option>
            <option value="offer">Offers Section</option>
          </select>

          <select
            value={activeFilter}
            onChange={(event) => {
              setActiveFilter(event.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter banners by visibility status"
            className="cursor-pointer rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] px-3.5 py-2.5 text-xs font-bold text-[#3B075B] outline-none focus:border-[#D4A017]"
          >
            <option value="all">All Status</option>
            <option value="active">Published</option>
            <option value="inactive">Draft</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#3B075B]/15 bg-[#FAF7FC] px-3 py-2.5 text-xs font-bold text-[#50066F] transition hover:border-[#D4A017] hover:bg-[#FFD76A]/15"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          )}

          <div className="flex items-center gap-1 rounded-xl border border-[#3B075B]/15 bg-[#FAF7FC] p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Table mode"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === "table"
                  ? "bg-gradient-to-r from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-xs"
                  : "text-[#6B5B78] hover:text-[#26033D]"
              }`}
            >
              <List size={14} /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode("card")}
              aria-label="Card mode"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === "card"
                  ? "bg-gradient-to-r from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-xs"
                  : "text-[#6B5B78] hover:text-[#26033D]"
              }`}
            >
              <Grid3X3 size={14} /> Cards
            </button>
          </div>
        </div>
      </section>

      {bannersError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <AlertCircle size={16} />
            Banner data could not be refreshed.{" "}
            {banners.length > 0
              ? "Showing the saved banner data."
              : "Try refreshing the page."}
          </span>
          <button
            type="button"
            onClick={() => void refreshBanners(true)}
            className="cursor-pointer rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-amber-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* ========== MAIN CONTENT ========== */}
      {loading && banners.length === 0 ? (
        <div
          role="status"
          className="admin-dash-panel flex min-h-64 items-center justify-center gap-2.5 rounded-2xl border p-12 text-sm font-semibold text-[#563B65]"
        >
          <LoaderCircle size={20} className="animate-spin text-[#D4A017]" />
          Loading banners...
        </div>
      ) : paginatedBanners.length === 0 ? (
        <div className="admin-dash-panel rounded-2xl border border-dashed border-[#3B075B]/25 p-14 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#3B075B]/[0.07] text-[#3B075B]">
            <ImageIcon size={28} />
          </span>
          <p className="mt-4 font-extrabold text-[#26033D]">No banners found</p>
          <p className="mt-1 text-sm text-[#6B5B78]">
            {hasActiveFilters
              ? "Adjust your search or filters to see matching banners."
              : "Upload a hero or promotional offer banner to get started."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-[#26033D] to-[#50066F] px-4 py-2 text-xs font-bold text-[#FFD76A] transition hover:brightness-110"
            >
              <RotateCcw size={13} /> Clear filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="admin-dash-cta-gold mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold"
            >
              <Plus size={14} /> New Promotion
            </button>
          )}
        </div>
      ) : viewMode === "table" ? (
        <div className="admin-dash-panel overflow-hidden rounded-2xl border">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] border-collapse text-left">
              <thead>
                <tr className="admin-dash-table-head text-[11px] font-bold uppercase tracking-[0.14em]">
                  <th className="px-5 py-4">Banner ID</th>
                  <th className="px-4 py-4">Visual Assets</th>
                  <th className="px-4 py-4">Promotion Details</th>
                  <th className="px-4 py-4">Section</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3B075B]/[0.07] text-sm">
                {paginatedBanners.map((banner) => (
                  <tr
                    key={banner.id}
                    className="bg-white transition-colors even:bg-[#3B075B]/[0.02] hover:bg-[#FFD76A]/[0.12]"
                  >
                    <td className="px-5 py-4">
                      <span className="inline-flex rounded-lg border border-[#D4A017]/35 bg-[#FFD76A]/18 px-2.5 py-1 font-mono text-xs font-black text-[#26033D]">
                        {getBannerCode(banner)}
                      </span>
                      {banner.created_at && (
                        <p className="mt-1.5 text-[11px] text-[#7A6889]">
                          {new Date(banner.created_at).toLocaleDateString()}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setPreviewBanner(banner)}
                          title="Preview desktop banner"
                          className="group relative h-12 w-24 cursor-pointer overflow-hidden rounded-xl border border-[#3B075B]/15 bg-[#FAF7FC] shadow-xs"
                        >
                          {banner.image ? (
                            <img
                              src={resolveMediaUrl(banner.image)}
                              alt={banner.title || "Desktop banner"}
                              className="h-full w-full object-cover transition group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[#9684A3]">
                              <ImageIcon size={16} />
                            </div>
                          )}
                          <span className="absolute right-1 top-1 rounded bg-[#26033D]/90 px-1 text-[8px] font-black text-[#FFD76A]">
                            D
                          </span>
                        </button>
                        {banner.mobile_image && (
                          <button
                            type="button"
                            onClick={() => setPreviewBanner(banner)}
                            title="Preview mobile banner"
                            className="relative h-12 w-8 cursor-pointer overflow-hidden rounded-xl border border-[#3B075B]/15 bg-[#FAF7FC] shadow-xs"
                          >
                            <img
                              src={resolveMediaUrl(banner.mobile_image)}
                              alt={`${banner.title || "Banner"} mobile`}
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute right-0.5 top-0.5 rounded bg-[#26033D]/90 px-1 text-[8px] font-black text-[#FFD76A]">
                              M
                            </span>
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="max-w-xs px-4 py-4">
                      <p className="truncate font-extrabold text-[#26033D]">
                        {banner.title || "Untitled Banner"}
                      </p>
                      {banner.subtitle && (
                        <p className="mt-0.5 truncate text-xs text-[#6B5B78]">
                          {banner.subtitle}
                        </p>
                      )}
                      {banner.link && (
                        <p className="mt-0.5 truncate font-mono text-[11px] text-[#6A1686]">
                          {banner.link}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                          banner.type === "hero"
                            ? "border border-[#D4A017]/35 bg-[#FFD76A]/22 text-[#26033D]"
                            : "border border-[#3B075B]/15 bg-[#3B075B]/[0.07] text-[#50066F]"
                        }`}
                      >
                        {banner.type === "hero"
                          ? "Hero Section"
                          : "Offer Banner"}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(banner)}
                        disabled={togglingId === banner.id}
                        title="Toggle Published / Draft"
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition ${
                          banner.active
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border border-[#3B075B]/15 bg-[#3B075B]/[0.06] text-[#563B65] hover:bg-[#3B075B]/10"
                        }`}
                      >
                        {togglingId === banner.id ? (
                          <LoaderCircle size={12} className="animate-spin" />
                        ) : banner.active ? (
                          <Check size={12} />
                        ) : (
                          <Slash size={12} />
                        )}
                        {banner.active ? "Published" : "Draft"}
                      </button>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewBanner(banner)}
                          title="Preview creative"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#3B075B]/15 bg-white px-2.5 py-1.5 text-xs font-bold text-[#3B075B] transition hover:bg-[#FAF7FC]"
                        >
                          <Eye size={13} /> Preview
                        </button>
                        <button
                          type="button"
                          disabled={refreshing}
                          onClick={() => handleOpenModal(banner)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-[#26033D] to-[#50066F] px-2.5 py-1.5 text-xs font-bold text-[#FFD76A] transition hover:brightness-110 disabled:opacity-50"
                        >
                          <Edit2 size={13} /> Edit
                        </button>
                        <button
                          type="button"
                          disabled={refreshing}
                          onClick={() => void handleDelete(banner)}
                          aria-label={`Delete ${banner.title || getBannerCode(banner)}`}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="border-t border-[#3B075B]/[0.08] bg-[#FAF7FC] px-5 py-3.5">
            {paginationBar}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {paginatedBanners.map((banner) => (
              <article
                key={banner.id}
                className="admin-dash-panel flex h-full flex-col overflow-hidden rounded-2xl border transition hover:-translate-y-0.5 hover:border-[#D4A017]/55 hover:shadow-md"
              >
                <div className="relative aspect-[16/9] overflow-hidden bg-gradient-to-br from-[#26033D] to-[#50066F]">
                  {banner.image ? (
                    <img
                      src={resolveMediaUrl(banner.image)}
                      alt={banner.title || "Banner"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#FFD76A]/50">
                      <ImageIcon size={36} aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#180226]/65 to-transparent" />
                  <span className="absolute left-3 top-3 rounded-lg border border-[#FFD76A]/45 bg-[#26033D]/90 px-2.5 py-1 font-mono text-[10px] font-black text-[#FFD76A] shadow-xs">
                    {getBannerCode(banner)}
                  </span>
                  <span
                    className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase shadow-xs ${
                      banner.type === "hero"
                        ? "bg-gradient-to-r from-[#FFD76A] to-[#D4A017] text-[#26033D]"
                        : "bg-white/95 text-[#3B075B]"
                    }`}
                  >
                    {banner.type || "banner"}
                  </span>
                  {banner.mobile_image && (
                    <div className="absolute bottom-3 right-3 h-14 w-10 overflow-hidden rounded-md border-2 border-white bg-white shadow-md">
                      <img
                        src={resolveMediaUrl(banner.mobile_image)}
                        alt={`${banner.title || "Banner"} mobile preview`}
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-[#26033D]/85 py-0.5 text-center text-[8px] font-bold uppercase tracking-wide text-[#FFD76A]">
                        Mobile
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex-1">
                    <h3 className="line-clamp-2 text-base font-extrabold leading-snug text-[#26033D]">
                      {banner.title || "Untitled Banner"}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-[#6B5B78]">
                      {banner.subtitle || "No subtitle"}
                    </p>
                    {banner.description && (
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#6B5B78]">
                        {banner.description}
                      </p>
                    )}
                    {banner.link && (
                      <p className="mt-2 truncate font-mono text-[11px] font-semibold text-[#6A1686]">
                        {banner.link}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#3B075B]/[0.07] pt-3">
                    <button
                      type="button"
                      onClick={() => void handleToggleStatus(banner)}
                      disabled={togglingId === banner.id}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                        banner.active
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-[#3B075B]/[0.06] text-[#563B65]"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          banner.active ? "bg-emerald-500" : "bg-[#9684A3]"
                        }`}
                      />
                      {banner.active ? "Published" : "Draft"}
                    </button>
                    <span className="text-[10px] font-bold uppercase tracking-wide text-[#7A6889]">
                      {banner.mobile_image ? "Desktop + Mobile" : "Desktop Only"}
                    </span>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewBanner(banner)}
                      className="cursor-pointer rounded-xl border border-[#3B075B]/15 px-3 py-2 text-xs font-bold text-[#3B075B] transition hover:bg-[#FAF7FC]"
                    >
                      <Eye size={13} className="inline" />
                    </button>
                    <button
                      type="button"
                      disabled={refreshing}
                      onClick={() => handleOpenModal(banner)}
                      className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#26033D] to-[#50066F] px-3 py-2 text-xs font-bold text-[#FFD76A] transition hover:brightness-110 disabled:opacity-50"
                    >
                      <Edit2 size={13} /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={refreshing}
                      onClick={() => void handleDelete(banner)}
                      aria-label={`Delete ${banner.title || getBannerCode(banner)}`}
                      className="cursor-pointer rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="admin-dash-panel rounded-2xl border px-5 py-3.5">
            {paginationBar}
          </div>
        </div>
      )}

      {/* ========== PREVIEW MODAL ========== */}
      {previewBanner &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#180226]/75 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setPreviewBanner(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="preview-banner-heading"
              className="max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-3xl border border-[#D4A017]/30 bg-white shadow-[0_30px_90px_rgba(24,2,38,0.5)] flex flex-col"
            >
              <header className="flex shrink-0 items-center justify-between gap-4 bg-gradient-to-r from-[#26033D] via-[#3B075B] to-[#50066F] px-6 py-4 text-white">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFD76A]">
                    {getBannerCode(previewBanner)} ·{" "}
                    {previewBanner.type === "hero"
                      ? "Hero Section"
                      : "Offer Banner"}
                  </p>
                  <h2
                    id="preview-banner-heading"
                    className="mt-0.5 truncate text-lg font-black"
                  >
                    {previewBanner.title || "Banner Preview"}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewBanner(null)}
                  aria-label="Close banner preview"
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/10 p-2 text-[#F8E7C2] transition hover:bg-white/20"
                >
                  <X size={20} />
                </button>
              </header>

              <div className="space-y-5 overflow-y-auto p-6">
                <div className="grid gap-5 md:grid-cols-3">
                  <div
                    className={
                      previewBanner.mobile_image
                        ? "md:col-span-2"
                        : "md:col-span-3"
                    }
                  >
                    <p className={`${labelClass} mb-2`}>Desktop Creative</p>
                    <div className="overflow-hidden rounded-2xl border border-[#3B075B]/12 bg-[#FAF7FC]">
                      <img
                        src={resolveMediaUrl(previewBanner.image)}
                        alt={previewBanner.title || "Desktop banner"}
                        className="max-h-[420px] w-full object-contain"
                      />
                    </div>
                  </div>
                  {previewBanner.mobile_image && (
                    <div>
                      <p className={`${labelClass} mb-2`}>Mobile Creative</p>
                      <div className="overflow-hidden rounded-2xl border border-[#3B075B]/12 bg-[#FAF7FC]">
                        <img
                          src={resolveMediaUrl(previewBanner.mobile_image)}
                          alt={previewBanner.title || "Mobile banner"}
                          className="max-h-[420px] w-full object-contain"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid gap-3 rounded-2xl border border-[#3B075B]/10 bg-[#FAF7FC] p-4 text-xs sm:grid-cols-3">
                  <div>
                    <span className="font-bold text-[#7A6889]">Subtitle</span>
                    <p className="mt-0.5 font-semibold text-[#26033D]">
                      {previewBanner.subtitle || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="font-bold text-[#7A6889]">
                      Destination Link
                    </span>
                    <p className="mt-0.5 truncate font-mono font-semibold text-[#6A1686]">
                      {previewBanner.link || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="font-bold text-[#7A6889]">Visibility</span>
                    <p className="mt-0.5 font-semibold text-[#26033D]">
                      {previewBanner.active
                        ? "Published Live"
                        : "Saved as Draft"}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>,
          document.body
        )}

      {/* ========== ADD / EDIT BANNER MODAL ========== */}
      {isModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#180226]/70 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget &&
                !saving &&
                !uploading &&
                !mobileUploading
              ) {
                setIsModalOpen(false);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="banner-modal-heading"
              className="max-h-[92vh] w-full max-w-2xl overflow-hidden rounded-3xl border border-[#D4A017]/30 bg-white shadow-[0_30px_90px_rgba(24,2,38,0.5)] flex flex-col"
            >
              <header className="flex shrink-0 items-start justify-between gap-4 bg-gradient-to-r from-[#26033D] via-[#3B075B] to-[#50066F] px-6 py-5 text-white">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFD76A]">
                    Banner Studio
                  </p>
                  <h2
                    id="banner-modal-heading"
                    className="mt-1 text-xl font-black"
                  >
                    {isEditing
                      ? "Edit Promotional Banner"
                      : "New Promotional Banner"}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#F8E7C2]/80">
                    Upload desktop and mobile creatives and configure storefront
                    placement.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    !saving &&
                    !uploading &&
                    !mobileUploading &&
                    setIsModalOpen(false)
                  }
                  aria-label="Close banner modal"
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/10 p-2 text-[#F8E7C2] transition hover:bg-white/20"
                >
                  <X size={20} />
                </button>
              </header>

              <form
                onSubmit={(event) => void handleSubmit(event, false)}
                className="space-y-6 overflow-y-auto p-6"
              >
                {/* Visual Assets */}
                <div className="space-y-2.5">
                  <span className={labelClass}>
                    Media Assets (JPG, PNG, WEBP · Max 5MB)
                  </span>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {/* Desktop Visual */}
                    <div className="group relative flex min-h-40 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#3B075B]/20 bg-[#FAF7FC] p-4 text-center transition hover:border-[#D4A017] hover:bg-[#FFD76A]/10">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => void handleImageUpload(event, false)}
                        disabled={uploading}
                        className="absolute inset-0 z-10 cursor-pointer opacity-0"
                      />
                      {currentBanner.image ? (
                        <div className="absolute inset-0">
                          <img
                            src={resolveMediaUrl(currentBanner.image)}
                            alt="Desktop preview"
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-[#180226]/50 text-white opacity-0 transition group-hover:opacity-100">
                            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-bold text-[#26033D]">
                              <UploadCloud size={14} /> Replace Desktop
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-2">
                          <UploadCloud size={24} className="text-[#A66B00]" />
                          <p className="text-xs font-bold text-[#26033D]">
                            Upload Desktop Banner{" "}
                            <span className="text-rose-500">*</span>
                          </p>
                          <p className="text-[11px] text-[#7A6889]">
                            Recommended 16:9 widescreen
                          </p>
                        </div>
                      )}
                      {uploading && (
                        <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/85">
                          <LoaderCircle
                            size={22}
                            className="animate-spin text-[#D4A017]"
                          />
                        </div>
                      )}
                      <span className="absolute left-3 top-3 rounded-full border border-[#FFD76A]/45 bg-[#26033D]/90 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#FFD76A] shadow-xs">
                        Desktop
                      </span>
                    </div>

                    {/* Mobile Visual */}
                    <div className="space-y-1.5">
                      <div className="group relative flex min-h-40 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-[#3B075B]/20 bg-[#FAF7FC] p-4 text-center transition hover:border-[#D4A017] hover:bg-[#FFD76A]/10">
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(event) =>
                            void handleImageUpload(event, true)
                          }
                          disabled={mobileUploading}
                          className="absolute inset-0 z-10 cursor-pointer opacity-0"
                        />
                        {currentBanner.mobile_image ? (
                          <div className="absolute inset-0">
                            <img
                              src={resolveMediaUrl(currentBanner.mobile_image)}
                              alt="Mobile preview"
                              className="h-full w-full object-cover"
                            />
                            <div className="absolute inset-0 flex items-center justify-center bg-[#180226]/50 text-white opacity-0 transition group-hover:opacity-100">
                              <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-bold text-[#26033D]">
                                <UploadCloud size={14} /> Replace Mobile
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-2">
                            <UploadCloud size={24} className="text-[#A66B00]" />
                            <p className="text-xs font-bold text-[#26033D]">
                              Upload Mobile Banner (Optional)
                            </p>
                            <p className="text-[11px] text-[#7A6889]">
                              Portrait / compact crop
                            </p>
                          </div>
                        )}
                        {mobileUploading && (
                          <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/85">
                            <LoaderCircle
                              size={22}
                              className="animate-spin text-[#D4A017]"
                            />
                          </div>
                        )}
                        <span className="absolute left-3 top-3 rounded-full border border-[#FFD76A]/45 bg-[#26033D]/90 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[#FFD76A] shadow-xs">
                          Mobile
                        </span>
                      </div>
                      {currentBanner.mobile_image && (
                        <button
                          type="button"
                          onClick={() =>
                            setCurrentBanner((prev) => ({
                              ...prev,
                              mobile_image: "",
                            }))
                          }
                          className="cursor-pointer text-xs font-bold text-rose-600 hover:underline"
                        >
                          Remove mobile image
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Text Fields */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <label className="block">
                    <span className={labelClass}>
                      Headline <span className="text-rose-500">*</span>
                    </span>
                    <input
                      type="text"
                      required
                      maxLength={191}
                      placeholder="e.g. Summer Gelato Festival — 20% Off"
                      value={currentBanner.title}
                      onChange={(event) =>
                        setCurrentBanner((prev) => ({
                          ...prev,
                          title: event.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </label>

                  <label className="block">
                    <span className={labelClass}>Subtitle</span>
                    <input
                      type="text"
                      maxLength={255}
                      placeholder="e.g. Fresh Italian scoops delivered chilled"
                      value={currentBanner.subtitle}
                      onChange={(event) =>
                        setCurrentBanner((prev) => ({
                          ...prev,
                          subtitle: event.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </label>
                </div>

                <label className="block">
                  <span className={labelClass}>Description</span>
                  <div className="relative mt-1.5">
                    <FileText
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-3 text-[#7A6889]"
                    />
                    <textarea
                      rows={3}
                      maxLength={5000}
                      placeholder="Describe the promotion, featured flavors, or offer highlights..."
                      value={currentBanner.description}
                      onChange={(event) =>
                        setCurrentBanner((prev) => ({
                          ...prev,
                          description: event.target.value,
                        }))
                      }
                      className="w-full resize-none rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] py-2.5 pl-10 pr-4 text-sm font-medium text-[#26033D] outline-none transition placeholder:text-[#9684A3] focus:border-[#D4A017] focus:bg-white focus:ring-4 focus:ring-[#D4A017]/15"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className={labelClass}>Action Destination Link</span>
                  <div className="relative mt-1.5">
                    <Link2
                      size={15}
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A6889]"
                    />
                    <input
                      type="text"
                      placeholder="e.g. /products or /offers or https://..."
                      value={currentBanner.link}
                      onChange={(event) =>
                        setCurrentBanner((prev) => ({
                          ...prev,
                          link: event.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] py-2.5 pl-10 pr-4 text-sm font-semibold text-[#26033D] outline-none transition placeholder:text-[#9684A3] focus:border-[#D4A017] focus:bg-white focus:ring-4 focus:ring-[#D4A017]/15"
                    />
                  </div>
                  <span className="mt-1.5 block text-[11px] font-medium text-[#7A6889]">
                    Use a site route like{" "}
                    <code className="font-mono text-[#50066F]">/products</code>{" "}
                    or{" "}
                    <code className="font-mono text-[#50066F]">/offers</code>,
                    or an HTTP(S) URL.
                  </span>
                </label>

                {/* Placement & Visibility */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <span className={labelClass}>Target Section</span>
                    <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#3B075B]/12 bg-[#FAF7FC] p-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentBanner((prev) => ({ ...prev, type: "hero" }))
                        }
                        className={`cursor-pointer rounded-xl py-2.5 text-xs font-extrabold transition ${
                          currentBanner.type === "hero"
                            ? "bg-gradient-to-r from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-xs"
                            : "text-[#6B5B78] hover:text-[#26033D]"
                        }`}
                      >
                        Hero Section
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCurrentBanner((prev) => ({
                            ...prev,
                            type: "offer",
                          }))
                        }
                        className={`cursor-pointer rounded-xl py-2.5 text-xs font-extrabold transition ${
                          currentBanner.type === "offer"
                            ? "bg-gradient-to-r from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-xs"
                            : "text-[#6B5B78] hover:text-[#26033D]"
                        }`}
                      >
                        Offers Section
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className={labelClass}>Visibility</span>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentBanner((prev) => ({
                          ...prev,
                          active: !prev.active,
                        }))
                      }
                      className={`flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-extrabold transition ${
                        currentBanner.active
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-[#3B075B]/15 bg-[#FAF7FC] text-[#6B5B78]"
                      }`}
                    >
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          currentBanner.active
                            ? "bg-emerald-500"
                            : "bg-[#9684A3]"
                        }`}
                      />
                      {currentBanner.active
                        ? "Published on Website"
                        : "Held as Draft"}
                    </button>
                  </div>
                </div>

                {/* Submit Buttons */}
                <div className="flex flex-col-reverse gap-3 border-t border-[#3B075B]/[0.08] pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    disabled={saving || uploading || mobileUploading}
                    className="cursor-pointer rounded-xl border border-[#3B075B]/20 px-5 py-2.5 text-xs font-bold text-[#563B65] transition hover:bg-[#FAF7FC]"
                  >
                    Cancel
                  </button>
                  {!isEditing && (
                    <button
                      type="button"
                      disabled={
                        saving ||
                        uploading ||
                        mobileUploading ||
                        !currentBanner.image
                      }
                      onClick={(event) => void handleSubmit(event, true)}
                      className="cursor-pointer rounded-xl border border-[#3B075B]/20 bg-[#FAF7FC] px-5 py-2.5 text-xs font-extrabold text-[#3B075B] transition hover:border-[#D4A017] hover:bg-[#FFD76A]/18 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Save &amp; Add Another
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={
                      saving ||
                      uploading ||
                      mobileUploading ||
                      !currentBanner.image
                    }
                    className="admin-dash-cta-gold inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-xs font-extrabold transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving && (
                      <LoaderCircle size={15} className="animate-spin" />
                    )}
                    {saving
                      ? "Saving..."
                      : isEditing
                        ? "Save Changes"
                        : "Save & Publish"}
                  </button>
                </div>
              </form>
            </section>
          </div>,
          document.body
        )}
    </div>
  );
}

export default BannerManagement;
