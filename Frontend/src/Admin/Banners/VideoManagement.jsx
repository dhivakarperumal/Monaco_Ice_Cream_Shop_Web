import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  Film,
  Grid3X3,
  List,
  LoaderCircle,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Slash,
  Trash2,
  UploadCloud,
  Video,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api";
import { useAuth } from "../../PrivateRouter/AuthContext";
import { resolveMediaUrl } from "../../utils/media";

function getYoutubeId(value) {
  if (!value || typeof value !== "string") return "";
  const trimmed = value.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.hostname === "youtu.be") {
      return url.pathname.split("/").filter(Boolean)[0] || "";
    }
    const vParam = url.searchParams.get("v");
    if (vParam) return vParam;
    const parts = url.pathname.split("/").filter(Boolean);
    if (["shorts", "embed", "live"].includes(parts[0])) {
      return parts[1] || "";
    }
    return "";
  } catch {
    return trimmed;
  }
}

function getVideoCode(video) {
  return video?.VideoId || `VID${String(video?.id || 0).padStart(3, "0")}`;
}

function getThumbnailSrc(video) {
  if (video?.thumbnail) return resolveMediaUrl(video.thumbnail);
  if (video?.type === "youtube") {
    const ytId = getYoutubeId(video.videoId);
    return ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : "";
  }
  return "";
}

const EMPTY_VIDEO = {
  title: "",
  videoId: "",
  thumbnail: "",
  type: "youtube",
  active: true,
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] px-4 py-2.5 text-sm font-medium text-[#26033D] outline-none transition placeholder:text-[#9684A3] hover:border-[#3B075B]/30 focus:border-[#D4A017] focus:bg-white focus:ring-4 focus:ring-[#D4A017]/15";
const labelClass =
  "block text-[11px] font-bold uppercase tracking-[0.14em] text-[#563B65]";

function VideoManagement() {
  const { user } = useAuth();
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [viewMode, setViewMode] = useState("table");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentVideo, setCurrentVideo] = useState(EMPTY_VIDEO);
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [thumbUploading, setThumbUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewVideo, setPreviewVideo] = useState(null);
  const [togglingId, setTogglingId] = useState(null);

  const fetchVideos = useCallback(async (showSpinner = true) => {
    if (showSpinner) setRefreshing(true);
    try {
      const response = await api.get("/videos");
      if (!Array.isArray(response.data)) {
        throw new Error("The server returned invalid video data.");
      }
      setVideos(response.data);
      setLoadError(null);
      return response.data;
    } catch (error) {
      setLoadError(error);
      throw error;
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get("/videos")
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error("The server returned invalid video data.");
        if (active) {
          setVideos(data);
          setLoadError(null);
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error);
          console.error("Could not load videos:", error);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const anyModalOpen = isModalOpen || Boolean(previewVideo);
    if (!anyModalOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        if (previewVideo) {
          setPreviewVideo(null);
        } else if (isModalOpen && !saving && !uploading && !thumbUploading) {
          setIsModalOpen(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isModalOpen, previewVideo, saving, thumbUploading, uploading]);

  const handleDelete = async (video) => {
    if (refreshing) return;
    if (
      !window.confirm(
        `Delete video "${video.title || getVideoCode(video)}" (${getVideoCode(video)})?`,
      )
    ) {
      return;
    }
    try {
      await api.delete(`/videos/${video.id}`);
      await fetchVideos(false);
      toast.success("Video deleted successfully.");
    } catch (error) {
      console.error("Error deleting video:", error);
      toast.error(error.response?.data?.message || "Failed to delete video.");
    }
  };

  const handleToggleStatus = async (video) => {
    if (togglingId === video.id) return;
    setTogglingId(video.id);
    try {
      const nextActive = video.active === false;
      await api.put(`/videos/${video.id}`, {
        title: video.title,
        videoId: video.videoId || video.video_id || "",
        thumbnail: video.thumbnail || "",
        type: video.type || "youtube",
        active: nextActive,
        user_id: user?.user_id || video.user_id || null,
      });
      setVideos((prev) =>
        prev.map((item) => (item.id === video.id ? { ...item, active: nextActive } : item)),
      );
      toast.success(`Video marked as ${nextActive ? "Active" : "Inactive"}.`);
    } catch (error) {
      console.error("Failed to toggle video status:", error);
      toast.error(error.response?.data?.message || "Failed to update video status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleOpenModal = (video = EMPTY_VIDEO) => {
    if (refreshing) return;
    setCurrentVideo({
      ...EMPTY_VIDEO,
      ...video,
      active: video.active !== false,
      videoId: video.videoId || video.video_id || "",
    });
    setIsEditing(Boolean(video?.id));
    setIsModalOpen(true);
  };

  const handleFileUpload = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (!["video/mp4", "video/quicktime", "video/webm"].includes(file.type)) {
      toast.error("Choose an MP4, MOV, or WEBM video.");
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      toast.error("File is too large! Max 50MB.");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("video", file);
      const response = await api.post("/videos/upload", formData);
      setCurrentVideo((previous) => ({
        ...previous,
        videoId: response.data.url,
        type: "custom",
      }));
      toast.success("Video uploaded successfully!");
    } catch (error) {
      console.error("Video upload failed:", error);
      toast.error(error.response?.data?.message || "Video upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleThumbnailUpload = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Choose a PNG, JPG, or WEBP thumbnail.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Thumbnail too large! Max 2MB.");
      return;
    }

    setThumbUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const response = await api.post("/videos/upload-thumbnail", formData);
      setCurrentVideo((previous) => ({ ...previous, thumbnail: response.data.url }));
      toast.success("Thumbnail ready!");
    } catch (error) {
      console.error("Thumbnail upload failed:", error);
      toast.error(error.response?.data?.message || "Thumbnail upload failed.");
    } finally {
      setThumbUploading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (refreshing) return;
    if (!currentVideo.title.trim() || !currentVideo.videoId.trim()) {
      toast.error("Add a video title and select a video source.");
      return;
    }

    setSaving(true);
    try {
      const videoPayload = {
        ...currentVideo,
        title: currentVideo.title.trim(),
        videoId: currentVideo.videoId.trim(),
        user_id: user?.user_id || currentVideo.user_id || null,
      };
      if (isEditing) {
        await api.put(`/videos/${currentVideo.id}`, videoPayload);
      } else {
        await api.post("/videos", videoPayload);
      }
      setIsModalOpen(false);
      await fetchVideos(false);
      toast.success(isEditing ? "Video updated successfully." : "Video added successfully.");
    } catch (error) {
      console.error("Error saving video:", error);
      toast.error(error.response?.data?.message || "Failed to save video.");
    } finally {
      setSaving(false);
    }
  };

  const filteredVideos = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return videos.filter((video) => {
      const code = getVideoCode(video).toLowerCase();
      const matchesSearch =
        !needle ||
        (video.title || "").toLowerCase().includes(needle) ||
        (video.videoId || "").toLowerCase().includes(needle) ||
        code.includes(needle);
      const isActive = video.active !== false;
      const matchesStatus =
        statusFilter === "all" || (statusFilter === "active" ? isActive : !isActive);
      const matchesType = typeFilter === "all" || video.type === typeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [searchTerm, statusFilter, typeFilter, videos]);

  const totalVideos = videos.length;
  const activeVideos = videos.filter((video) => video.active !== false).length;
  const inactiveVideos = videos.filter((video) => video.active === false).length;

  const totalPages = Math.max(1, Math.ceil(filteredVideos.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedVideos = filteredVideos.slice(startIndex, startIndex + itemsPerPage);

  const hasActiveFilters =
    Boolean(searchTerm.trim()) || statusFilter !== "all" || typeFilter !== "all";

  const resetFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setTypeFilter("all");
    setCurrentPage(1);
  };

  const summaryCards = [
    {
      key: "all",
      label: "Total Videos",
      count: totalVideos,
      note: "Ice cream showcase library",
      icon: Film,
      accent: "from-[#26033D] via-[#3B075B] to-[#6A1686] text-[#FFD76A]",
      glow: "bg-[#6A1686]",
    },
    {
      key: "active",
      label: "Active Videos",
      count: activeVideos,
      note: "Visible on storefront",
      icon: Check,
      accent: "from-emerald-600 to-teal-500 text-white",
      glow: "bg-emerald-400",
    },
    {
      key: "inactive",
      label: "Inactive Videos",
      count: inactiveVideos,
      note: "Hidden from showcase",
      icon: Slash,
      accent: "from-[#A66B00] via-[#D4A017] to-[#FFD76A] text-[#26033D]",
      glow: "bg-[#FFD76A]",
    },
  ];

  const paginationBar = (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p className="text-xs font-semibold text-[#6B5B78]">
        Showing {filteredVideos.length === 0 ? 0 : startIndex + 1} to{" "}
        {Math.min(startIndex + itemsPerPage, filteredVideos.length)} of {filteredVideos.length}{" "}
        video{filteredVideos.length === 1 ? "" : "s"}
      </p>
      <div className="flex items-center gap-3">
        <select
          value={itemsPerPage}
          onChange={(event) => {
            setItemsPerPage(Number(event.target.value));
            setCurrentPage(1);
          }}
          aria-label="Videos per page"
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
            onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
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

  const modalYoutubeId = currentVideo.type === "youtube" ? getYoutubeId(currentVideo.videoId) : "";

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
              MIC Monaco · Media Studio
            </span>
            <h1 className="mt-2.5 text-2xl font-black tracking-tight sm:text-3xl">
              Showcase <span className="admin-dash-gold-text">Videos</span>
            </h1>
            <p className="mt-1 max-w-2xl text-xs text-[#F8E7C2]/80 sm:text-sm">
              Manage YouTube clips and uploaded ice cream showcase videos shown on the storefront.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void fetchVideos(true)}
              disabled={loading || refreshing}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#F8E7C2]/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-[#F8E7C2] backdrop-blur-md transition hover:border-[#FFD76A]/50 hover:bg-white/18 disabled:opacity-60"
            >
              <RefreshCw size={14} className={refreshing || loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => handleOpenModal()}
              disabled={refreshing}
              className="admin-dash-cta-gold inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition hover:-translate-y-0.5 disabled:opacity-60"
            >
              <Plus size={15} />
              Add New Video
            </button>
          </div>
        </div>
      </header>

      {/* ========== SUMMARY KPI CARDS ========== */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Video summary">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isSelected = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                setStatusFilter((prev) =>
                  prev === card.key && card.key !== "all" ? "all" : card.key,
                );
                setCurrentPage(1);
              }}
              className={`admin-dash-stat group relative flex cursor-pointer items-center gap-4 overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 hover:-translate-y-1 ${
                isSelected ? "border-[#D4A017]/70 ring-2 ring-[#D4A017]/25" : ""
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
                  {loading && videos.length === 0 ? "—" : card.count.toLocaleString("en-IN")}
                </h2>
                <p className="truncate text-[11px] font-medium text-[#7A6889]">{card.note}</p>
              </div>
            </button>
          );
        })}
      </section>

      {/* ========== FILTER TOOLBAR ========== */}
      <section className="admin-dash-panel flex flex-col gap-3 rounded-2xl border p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="w-full lg:max-w-sm">
          <label className="relative block w-full">
            <span className="sr-only">Search videos</span>
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7A6889]"
            />
            <input
              type="text"
              placeholder="Search videos by title, ID, or URL..."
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
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter videos by status"
            className="cursor-pointer rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] px-3.5 py-2.5 text-xs font-bold text-[#3B075B] outline-none focus:border-[#D4A017]"
          >
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <select
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter videos by source"
            className="cursor-pointer rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] px-3.5 py-2.5 text-xs font-bold text-[#3B075B] outline-none focus:border-[#D4A017]"
          >
            <option value="all">All Sources</option>
            <option value="youtube">YouTube</option>
            <option value="custom">Uploaded File</option>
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

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <AlertCircle size={16} />
            {loadError.response?.data?.message || loadError.message || "Failed to load videos."}
          </span>
          <button
            type="button"
            onClick={() => void fetchVideos(true)}
            className="cursor-pointer rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-800"
          >
            Retry
          </button>
        </div>
      )}

      {/* ========== MAIN CONTENT ========== */}
      {loading && videos.length === 0 ? (
        <div
          role="status"
          className="admin-dash-panel flex min-h-64 items-center justify-center gap-2.5 rounded-3xl border p-12 text-sm font-semibold text-[#6B5B78]"
        >
          <LoaderCircle size={18} className="animate-spin text-[#6A1686]" />
          Loading showcase videos…
        </div>
      ) : paginatedVideos.length === 0 ? (
        <div className="admin-dash-panel rounded-3xl border border-dashed border-[#3B075B]/20 p-14 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#3B075B]/8 text-[#6A1686]">
            <Video size={26} />
          </div>
          <p className="mt-4 text-base font-extrabold text-[#26033D]">No videos found</p>
          <p className="mt-1 text-sm text-[#7A6889]">
            {hasActiveFilters
              ? "Adjust your search or filters to see matching videos."
              : "Add a YouTube link or upload a showcase video to get started."}
          </p>
          {hasActiveFilters ? (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-[#26033D] to-[#50066F] px-4 py-2.5 text-xs font-bold text-[#FFD76A] shadow-sm transition hover:opacity-95"
            >
              <RotateCcw size={13} /> Clear filters
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="admin-dash-cta-gold mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition hover:-translate-y-0.5"
            >
              <Plus size={14} /> Add New Video
            </button>
          )}
        </div>
      ) : viewMode === "table" ? (
        <div className="admin-dash-panel overflow-hidden rounded-3xl border">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="admin-dash-table-head text-[11px] font-extrabold uppercase tracking-[0.14em]">
                  <th className="px-5 py-4">Video ID</th>
                  <th className="px-4 py-4">Preview</th>
                  <th className="px-4 py-4">Title</th>
                  <th className="px-4 py-4">Source</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#3B075B]/8 text-sm">
                {paginatedVideos.map((video) => {
                  const thumb = getThumbnailSrc(video);
                  const isActive = video.active !== false;
                  return (
                    <tr key={video.id} className="transition hover:bg-[#FCF9FF]">
                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-lg border border-[#D4A017]/30 bg-[#FFD76A]/15 px-2.5 py-1 font-mono text-[11px] font-extrabold text-[#3B075B]">
                          {getVideoCode(video)}
                        </span>
                        {video.created_at && (
                          <p className="mt-1.5 text-[11px] font-medium text-[#8B7A99]">
                            {new Date(video.created_at).toLocaleDateString()}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => setPreviewVideo(video)}
                          title="Watch video preview"
                          className="group relative block h-16 w-28 cursor-pointer overflow-hidden rounded-xl border border-[#3B075B]/15 bg-[#FAF7FC] shadow-xs transition hover:border-[#D4A017]"
                        >
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={video.title || "Video thumbnail"}
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center bg-[#3B075B]/8 text-[#7A6889]">
                              <Video size={22} />
                            </div>
                          )}
                          <span className="absolute inset-0 flex items-center justify-center bg-[#180226]/35 transition group-hover:bg-[#180226]/55">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#FFD76A]/60 bg-[#26033D]/90 text-[#FFD76A] shadow-md transition group-hover:scale-110">
                              <Play size={13} className="ml-0.5 fill-[#FFD76A]" />
                            </span>
                          </span>
                        </button>
                      </td>

                      <td className="px-4 py-4">
                        <p className="max-w-xs font-bold text-[#26033D]">
                          {video.title || "Untitled Video"}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex flex-col gap-1">
                          <span
                            className={`inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                              video.type === "youtube"
                                ? "bg-rose-50 text-rose-700 ring-1 ring-rose-600/15"
                                : "bg-[#3B075B]/10 text-[#50066F] ring-1 ring-[#3B075B]/15"
                            }`}
                          >
                            {video.type === "youtube" ? (
                              <Play size={11} />
                            ) : (
                              <UploadCloud size={11} />
                            )}
                            {video.type === "youtube" ? "YouTube" : "Uploaded"}
                          </span>
                          <span className="max-w-[180px] truncate font-mono text-[11px] text-[#8B7A99]">
                            {video.type === "youtube" ? video.videoId : "Custom MP4 / WEBM"}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        <button
                          type="button"
                          onClick={() => void handleToggleStatus(video)}
                          disabled={togglingId === video.id}
                          title="Toggle showcase visibility"
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition disabled:opacity-60 ${
                            isActive
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20 hover:bg-emerald-100"
                              : "bg-[#FAF7FC] text-[#6B5B78] ring-1 ring-[#3B075B]/15 hover:bg-[#3B075B]/8"
                          }`}
                        >
                          {togglingId === video.id ? (
                            <LoaderCircle size={12} className="animate-spin" />
                          ) : isActive ? (
                            <Check size={12} />
                          ) : (
                            <Slash size={12} />
                          )}
                          {isActive ? "Active" : "Inactive"}
                        </button>
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewVideo(video)}
                            title="Preview video"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#3B075B]/15 bg-white px-2.5 py-1.5 text-xs font-bold text-[#3B075B] transition hover:border-[#D4A017] hover:bg-[#FCF9FF]"
                          >
                            <Eye size={13} /> Watch
                          </button>
                          <button
                            type="button"
                            disabled={refreshing}
                            onClick={() => handleOpenModal(video)}
                            title="Edit video"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-r from-[#26033D] to-[#50066F] px-3 py-1.5 text-xs font-bold text-[#FFD76A] shadow-xs transition hover:opacity-95 disabled:opacity-50"
                          >
                            <Edit2 size={13} /> Edit
                          </button>
                          <button
                            type="button"
                            disabled={refreshing}
                            onClick={() => void handleDelete(video)}
                            aria-label={`Delete ${video.title || getVideoCode(video)}`}
                            className="inline-flex cursor-pointer items-center justify-center rounded-xl p-2 text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="border-t border-[#3B075B]/10 bg-[#FCF9FF] px-5 py-3.5">
            {paginationBar}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {paginatedVideos.map((video) => {
              const thumb = getThumbnailSrc(video);
              const isActive = video.active !== false;
              return (
                <article
                  key={video.id}
                  className="admin-dash-panel group flex flex-col overflow-hidden rounded-3xl border transition-all duration-300 hover:-translate-y-1 hover:border-[#D4A017]/50"
                >
                  <button
                    type="button"
                    onClick={() => setPreviewVideo(video)}
                    className="relative h-48 w-full cursor-pointer overflow-hidden bg-[#26033D]/10"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
                        alt={video.title || "Video preview"}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#26033D]/10 to-[#6A1686]/15 text-[#6A1686]/60">
                        <Video size={36} />
                      </div>
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-[#180226]/30 transition group-hover:bg-[#180226]/50">
                      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[#FFD76A]/70 bg-[#26033D]/90 text-[#FFD76A] shadow-xl transition duration-300 group-hover:scale-110">
                        <Play size={18} className="ml-0.5 fill-[#FFD76A]" />
                      </span>
                    </span>
                    <span className="absolute left-3 top-3 rounded-lg border border-[#FFD76A]/35 bg-[#26033D]/90 px-2.5 py-1 font-mono text-[10px] font-black text-[#FFD76A] backdrop-blur-sm">
                      {getVideoCode(video)}
                    </span>
                    <span
                      className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-extrabold shadow-xs ${
                        isActive
                          ? "bg-emerald-600 text-white"
                          : "bg-[#26033D]/85 text-[#F8E7C2]"
                      }`}
                    >
                      {isActive ? "Active" : "Inactive"}
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col justify-between space-y-4 p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                            video.type === "youtube"
                              ? "bg-rose-50 text-rose-700 ring-1 ring-rose-600/15"
                              : "bg-[#3B075B]/10 text-[#50066F] ring-1 ring-[#3B075B]/15"
                          }`}
                        >
                          {video.type === "youtube" ? (
                            <Play size={10} />
                          ) : (
                            <UploadCloud size={10} />
                          )}
                          {video.type === "youtube" ? "YouTube" : "Uploaded File"}
                        </span>
                        {video.created_at && (
                          <span className="text-[11px] font-medium text-[#8B7A99]">
                            {new Date(video.created_at).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2.5 truncate text-base font-extrabold text-[#26033D]">
                        {video.title || "Untitled Video"}
                      </h3>
                      <p className="mt-0.5 truncate font-mono text-xs text-[#8B7A99]">
                        {video.type === "youtube" ? video.videoId : "Custom Uploaded Video"}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 border-t border-[#3B075B]/10 pt-3.5">
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(video)}
                        disabled={togglingId === video.id}
                        className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] px-3 py-2 text-xs font-bold text-[#3B075B] transition hover:border-[#D4A017] hover:bg-[#FFD76A]/15 disabled:opacity-60"
                      >
                        {togglingId === video.id && (
                          <LoaderCircle size={12} className="animate-spin" />
                        )}
                        {isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        type="button"
                        disabled={refreshing}
                        onClick={() => handleOpenModal(video)}
                        className="inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#26033D] to-[#50066F] py-2 text-xs font-bold text-[#FFD76A] shadow-xs transition hover:opacity-95 disabled:opacity-50"
                      >
                        <Edit2 size={12} />
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={refreshing}
                        onClick={() => void handleDelete(video)}
                        aria-label={`Delete ${video.title || getVideoCode(video)}`}
                        className="cursor-pointer rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-100 disabled:opacity-50"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="admin-dash-panel rounded-2xl border px-5 py-3.5">{paginationBar}</div>
        </div>
      )}

      {/* ========== VIDEO PLAYER PREVIEW MODAL ========== */}
      {previewVideo &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#180226]/75 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setPreviewVideo(null);
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="preview-video-heading"
              className="flex w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-[#D4A017]/30 bg-white shadow-[0_30px_90px_rgba(24,2,38,0.55)]"
            >
              <header className="flex items-center justify-between gap-4 bg-gradient-to-r from-[#26033D] via-[#3B075B] to-[#50066F] px-6 py-4 text-white">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFD76A]">
                    {getVideoCode(previewVideo)} ·{" "}
                    {previewVideo.type === "youtube" ? "YouTube" : "Uploaded Video"}
                  </p>
                  <h2 id="preview-video-heading" className="mt-0.5 truncate text-lg font-black">
                    {previewVideo.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewVideo(null)}
                  aria-label="Close video preview"
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/10 p-2 text-[#F8E7C2] transition hover:bg-white/20"
                >
                  <X size={20} />
                </button>
              </header>

              <div className="aspect-video w-full bg-[#12011D]">
                {previewVideo.type === "youtube" && getYoutubeId(previewVideo.videoId) ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${getYoutubeId(previewVideo.videoId)}?autoplay=1`}
                    title={previewVideo.title || "YouTube preview"}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                ) : (
                  <video
                    src={resolveMediaUrl(previewVideo.videoId)}
                    controls
                    autoPlay
                    className="h-full w-full"
                  />
                )}
              </div>

              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#3B075B]/10 bg-[#FCF9FF] px-6 py-3.5 text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      previewVideo.type === "youtube"
                        ? "bg-rose-50 text-rose-700 ring-1 ring-rose-600/15"
                        : "bg-[#3B075B]/10 text-[#50066F] ring-1 ring-[#3B075B]/15"
                    }`}
                  >
                    {previewVideo.type === "youtube" ? "YouTube" : "Uploaded"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      previewVideo.active !== false
                        ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20"
                        : "bg-white text-[#6B5B78] ring-1 ring-[#3B075B]/15"
                    }`}
                  >
                    {previewVideo.active !== false ? "Active on storefront" : "Hidden from showcase"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const target = previewVideo;
                    setPreviewVideo(null);
                    handleOpenModal(target);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#26033D] to-[#50066F] px-3.5 py-1.5 text-xs font-bold text-[#FFD76A] transition hover:opacity-95"
                >
                  <Edit2 size={12} />
                  Edit Video
                </button>
              </footer>
            </section>
          </div>,
          document.body,
        )}

      {/* ========== ADD / EDIT VIDEO MODAL ========== */}
      {isModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-[#180226]/70 p-4 backdrop-blur-sm"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving && !uploading && !thumbUploading) {
                setIsModalOpen(false);
              }
            }}
          >
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="video-modal-heading"
              className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-[#D4A017]/30 bg-white shadow-[0_30px_90px_rgba(24,2,38,0.5)]"
            >
              <header className="flex shrink-0 items-start justify-between gap-4 bg-gradient-to-r from-[#26033D] via-[#3B075B] to-[#50066F] px-6 py-5 text-white">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FFD76A]">
                    Storefront Media Studio
                  </p>
                  <h2 id="video-modal-heading" className="mt-1 text-xl font-black">
                    {isEditing ? "Edit Showcase Video" : "Add Showcase Video"}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#F8E7C2]/80">
                    Link a YouTube highlight or upload an ice cream showcase clip.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => !saving && !uploading && !thumbUploading && setIsModalOpen(false)}
                  aria-label="Close video modal"
                  className="cursor-pointer rounded-xl border border-white/15 bg-white/10 p-2 text-[#F8E7C2] transition hover:bg-white/20"
                >
                  <X size={20} />
                </button>
              </header>

              <form onSubmit={handleSubmit} className="space-y-5 overflow-y-auto p-6">
                <label className="block">
                  <span className={labelClass}>
                    Video Title <span className="text-rose-500">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={191}
                    placeholder="e.g. Belgian Dark Chocolate Gelato Pour"
                    value={currentVideo.title}
                    onChange={(event) =>
                      setCurrentVideo((prev) => ({ ...prev, title: event.target.value }))
                    }
                    className={inputClass}
                  />
                </label>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className={labelClass}>Cover Thumbnail (Optional)</span>
                    {currentVideo.thumbnail && (
                      <button
                        type="button"
                        onClick={() => setCurrentVideo((prev) => ({ ...prev, thumbnail: "" }))}
                        className="cursor-pointer text-xs font-bold text-rose-600 hover:underline"
                      >
                        Remove thumbnail
                      </button>
                    )}
                  </div>
                  <div className="group relative">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleThumbnailUpload}
                      disabled={thumbUploading}
                      className="absolute inset-0 z-10 cursor-pointer opacity-0"
                    />
                    <div
                      className={`flex items-center gap-4 rounded-2xl border-2 border-dashed p-3.5 transition ${
                        currentVideo.thumbnail
                          ? "border-[#D4A017]/60 bg-[#FFD76A]/10"
                          : "border-[#3B075B]/20 bg-[#FAF7FC] group-hover:border-[#D4A017] group-hover:bg-[#FFD76A]/10"
                      }`}
                    >
                      <div className="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#3B075B]/15 bg-white">
                        {currentVideo.thumbnail ? (
                          <img
                            src={resolveMediaUrl(currentVideo.thumbnail)}
                            alt="Thumbnail preview"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <UploadCloud size={22} className="text-[#6A1686]/50" />
                        )}
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-extrabold text-[#26033D]">
                          {currentVideo.thumbnail ? "Replace Cover Thumbnail" : "Upload Cover Image"}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#7A6889]">
                          PNG, JPG, or WEBP (Max 2MB)
                        </p>
                      </div>
                      {thumbUploading && (
                        <LoaderCircle size={18} className="animate-spin text-[#6A1686]" />
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className={labelClass}>Video Source</span>
                  <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[#3B075B]/15 bg-[#FAF7FC] p-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentVideo((prev) => ({
                          ...prev,
                          type: "youtube",
                          videoId: isEditing && prev.type === "youtube" ? prev.videoId : "",
                        }))
                      }
                      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                        currentVideo.type === "youtube"
                          ? "bg-gradient-to-r from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-xs"
                          : "text-[#6B5B78] hover:text-[#26033D]"
                      }`}
                    >
                      <Play size={13} />
                      YouTube Link / ID
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentVideo((prev) => ({
                          ...prev,
                          type: "custom",
                          videoId: isEditing && prev.type === "custom" ? prev.videoId : "",
                        }))
                      }
                      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-extrabold transition ${
                        currentVideo.type === "custom"
                          ? "bg-gradient-to-r from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-xs"
                          : "text-[#6B5B78] hover:text-[#26033D]"
                      }`}
                    >
                      <UploadCloud size={13} />
                      Upload Video File
                    </button>
                  </div>
                </div>

                {currentVideo.type === "youtube" ? (
                  <div className="space-y-2.5">
                    <label className="block">
                      <span className={labelClass}>
                        YouTube URL or Video ID <span className="text-rose-500">*</span>
                      </span>
                      <input
                        type="text"
                        required
                        placeholder="e.g. https://youtu.be/dQw4w9WgXcQ or 11-char ID"
                        value={currentVideo.videoId}
                        onChange={(event) =>
                          setCurrentVideo((prev) => ({ ...prev, videoId: event.target.value }))
                        }
                        className={inputClass}
                      />
                    </label>
                    {modalYoutubeId &&
                      /^[a-zA-Z0-9_-]{11}$/.test(modalYoutubeId) &&
                      !currentVideo.thumbnail && (
                        <div className="flex items-center gap-3 rounded-2xl border border-[#D4A017]/35 bg-[#FCF9FF] p-3">
                          <img
                            src={`https://img.youtube.com/vi/${modalYoutubeId}/hqdefault.jpg`}
                            alt="YouTube thumbnail preview"
                            className="h-12 w-20 rounded-xl border border-[#3B075B]/10 object-cover"
                          />
                          <p className="text-xs font-medium text-[#563B65]">
                            YouTube preview ready (
                            <span className="font-mono font-bold text-[#26033D]">
                              {modalYoutubeId}
                            </span>
                            ).
                          </p>
                        </div>
                      )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <span className={labelClass}>
                      Video File <span className="text-rose-500">*</span>
                    </span>
                    <div
                      className={`group relative rounded-2xl border-2 border-dashed p-6 text-center transition ${
                        currentVideo.videoId && currentVideo.type === "custom"
                          ? "border-emerald-400 bg-emerald-50/40"
                          : "border-[#3B075B]/20 bg-[#FAF7FC] hover:border-[#D4A017] hover:bg-[#FFD76A]/10"
                      }`}
                    >
                      <input
                        type="file"
                        accept="video/mp4,video/quicktime,video/webm"
                        onChange={handleFileUpload}
                        disabled={uploading}
                        className="absolute inset-0 z-10 cursor-pointer opacity-0"
                      />
                      <div className="flex flex-col items-center gap-2">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#3B075B]/10 bg-white text-[#6A1686] shadow-sm">
                          {uploading ? (
                            <LoaderCircle size={22} className="animate-spin" />
                          ) : (
                            <UploadCloud size={22} />
                          )}
                        </div>
                        <p className="text-xs font-extrabold text-[#26033D]">
                          {uploading
                            ? "Uploading video…"
                            : currentVideo.videoId
                              ? "Click to replace uploaded video"
                              : "Click to upload MP4, MOV, or WEBM"}
                        </p>
                        <p className="text-[11px] text-[#7A6889]">Maximum file size 50MB</p>
                      </div>
                    </div>
                    {currentVideo.videoId && currentVideo.type === "custom" && (
                      <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-800">
                        <Play size={14} className="fill-emerald-700" />
                        Video uploaded and ready to publish.
                      </div>
                    )}
                  </div>
                )}

                <label className="block">
                  <span className={labelClass}>Showcase Status</span>
                  <select
                    value={currentVideo.active === false ? "inactive" : "active"}
                    onChange={(event) =>
                      setCurrentVideo((prev) => ({
                        ...prev,
                        active: event.target.value === "active",
                      }))
                    }
                    className={`${inputClass} cursor-pointer`}
                  >
                    <option value="active">Active — visible in showcase</option>
                    <option value="inactive">Inactive — hidden from showcase</option>
                  </select>
                </label>

                <div className="flex flex-col-reverse gap-3 border-t border-[#3B075B]/10 pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    disabled={saving || uploading || thumbUploading}
                    className="cursor-pointer rounded-xl border border-[#3B075B]/15 bg-white px-5 py-2.5 text-xs font-bold text-[#563B65] transition hover:bg-[#FAF7FC] disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={uploading || thumbUploading || saving || !currentVideo.videoId}
                    className="admin-dash-cta-gold inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-xs font-extrabold transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {saving && <LoaderCircle size={15} className="animate-spin" />}
                    {saving ? "Saving…" : isEditing ? "Update Video" : "Save Video"}
                  </button>
                </div>
              </form>
            </section>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default VideoManagement;
