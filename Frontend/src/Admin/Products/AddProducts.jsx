import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Boxes,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Eye,
  FileText,
  Flame,
  FlaskConical,
  ImagePlus,
  IndianRupee,
  Package,
  Pencil,
  Plus,
  PlusCircle,
  Save,
  Sparkles,
  Star,
  Tag,
  ThermometerSnowflake,
  Trash2,
  User,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api";

const fieldClass =
  "w-full rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] px-3.5 py-2.5 text-sm font-medium text-[#26033D] outline-none transition placeholder:text-[#9684A3] hover:border-[#3B075B]/30 focus:border-[#D4A017] focus:bg-white focus:ring-4 focus:ring-[#D4A017]/15 disabled:cursor-not-allowed disabled:bg-slate-100/80 disabled:text-slate-500";
const selectClass = `${fieldClass} appearance-none pr-10 cursor-pointer`;
const labelClass =
  "text-[11px] font-bold uppercase tracking-[0.14em] text-[#563B65]";

const options = {
  units: ["ML", "Litre", "Gram", "KG", "Pieces"],
  storageTypes: ["Frozen", "Refrigerated", "Other"],
  shelfLifeUnits: ["Days", "Months"],
  allergens: ["Milk", "Nuts", "Soy", "Gluten", "Eggs", "Peanuts", "Other"],
};

const emptyForm = {
  productCode: "",
  productName: "",
  categoryId: "",
  flavorId: "",
  productTypeId: "",
  barcode: "",
  shortDescription: "",
  description: "",
  netWeight: "",
  weightUnit: "ML",
  mrp: "",
  offerAmount: "0",
  offerDiscount: "10",
  isFeatured: false,
  isNewArrival: false,
  isTrending: false,
  isOffer: false,
  rating: 0,
  storageType: "",
  storageTemperature: "",
  storageInstructions: "",
  shelfLife: "",
  shelfLifeUnit: "Days",
  totalStock: "0",
  minimumStock: "0",
  status: "Active",
  createdAt: "",
  updatedAt: "",
  createdBy: "",
  updatedBy: "",
  ingredients: [""],
  allergens: [],
  otherAllergens: [""],
};

const standardAllergens = options.allergens.filter((item) => item !== "Other");
const apiOrigin = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

function imageUrl(path) {
  return path?.startsWith("blob:") ? path : `${apiOrigin}${path || ""}`;
}

function formatMoney(value) {
  return Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function Section({
  icon: Icon,
  iconTone = "purple",
  title,
  description,
  badge,
  children,
}) {
  const toneClass =
    iconTone === "gold"
      ? "from-[#A66B00] via-[#D4A017] to-[#FFD76A] text-[#26033D]"
      : iconTone === "teal"
        ? "from-teal-700 to-emerald-500 text-white"
        : iconTone === "amber"
          ? "from-amber-600 to-orange-500 text-white"
          : iconTone === "rose"
            ? "from-rose-700 to-rose-500 text-white"
            : iconTone === "blue"
              ? "from-blue-700 to-sky-500 text-white"
              : "from-[#26033D] to-[#50066F] text-[#FFD76A]";

  return (
    <section className="admin-dash-panel overflow-hidden rounded-2xl border">
      <div className="admin-dash-panel-head flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          {Icon && (
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-sm ${toneClass}`}
            >
              <Icon className="h-[17px] w-[17px]" />
            </span>
          )}
          <div>
            <h2 className="text-[15px] font-extrabold text-[#26033D]">
              {title}
            </h2>
            {description && (
              <p className="mt-0.5 text-xs text-[#6B5B78]">{description}</p>
            )}
          </div>
        </div>
        {badge && (
          <span className="inline-flex items-center rounded-full border border-[#D4A017]/35 bg-[#FFD76A]/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#26033D]">
            {badge}
          </span>
        )}
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

function FieldError({ message }) {
  if (!message) return null;
  return (
    <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-rose-600">
      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

function TextField({
  label,
  name,
  value,
  onChange,
  type = "text",
  required = false,
  min,
  max,
  step,
  placeholder,
  readOnly = false,
  prefix,
  suffix,
  error,
}) {
  return (
    <label className="block">
      <span className={labelClass}>
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </span>
      <div className="relative mt-1.5">
        {prefix && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#6A1686]">
            {prefix}
          </span>
        )}
        {suffix && (
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-[#6A1686]">
            {suffix}
          </span>
        )}
        <input
          className={`${fieldClass} ${prefix ? "pl-8" : ""} ${suffix ? "pr-8" : ""} ${
            error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15" : ""
          }`}
          name={name}
          value={value ?? ""}
          onChange={onChange}
          type={type}
          required={required}
          min={min}
          max={max}
          step={step}
          placeholder={placeholder}
          readOnly={readOnly}
        />
      </div>
      <FieldError message={error} />
    </label>
  );
}

function SelectField({
  label,
  name,
  value,
  onChange,
  items,
  required = false,
  disabled = false,
  emptyLabel = "Select...",
  error,
}) {
  return (
    <label className="block">
      <span className={labelClass}>
        {label}
        {required && <span className="ml-1 text-rose-500">*</span>}
      </span>
      <div className="relative mt-1.5">
        <select
          className={`${selectClass} ${
            error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15" : ""
          }`}
          name={name}
          value={value ?? ""}
          onChange={onChange}
          required={required}
          disabled={disabled}
        >
          <option value="">{emptyLabel}</option>
          {items.map((item) => (
            <option key={item.id ?? item} value={item.id ?? item}>
              {item.name ?? item}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B5B78]" />
      </div>
      <FieldError message={error} />
    </label>
  );
}

function ToggleCard({
  label,
  description,
  icon: Icon,
  checked,
  onToggle,
  disabled = false,
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={Boolean(checked)}
      disabled={disabled}
      onClick={onToggle}
      className={`group flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all duration-200 ${
        checked
          ? "border-[#D4A017]/55 bg-gradient-to-br from-[#3B075B]/[0.06] to-[#FFD76A]/18 shadow-sm"
          : "border-[#3B075B]/12 bg-[#FCF9FF] hover:border-[#3B075B]/25 hover:bg-white"
      } ${disabled ? "cursor-not-allowed opacity-70" : "cursor-pointer"}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
            checked
              ? "bg-gradient-to-br from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-sm"
              : "bg-[#3B075B]/[0.06] text-[#6B5B78] group-hover:text-[#3B075B]"
          }`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold text-[#26033D]">
            {label}
          </p>
          <p className="truncate text-[11px] text-[#7A6889]">{description}</p>
        </div>
      </div>

      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
          checked
            ? "bg-gradient-to-r from-[#3B075B] to-[#6A1686]"
            : "bg-[#3B075B]/15"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full shadow transition-transform duration-200 ${
            checked
              ? "translate-x-6 bg-[#FFD76A]"
              : "translate-x-1 bg-white"
          }`}
        />
      </span>
    </button>
  );
}

export default function AddProducts() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const basePath = location.pathname.startsWith("/superadmin/")
    ? "/superadmin/materials"
    : "/admin/products";
  const readOnly = location.pathname.includes("/view/");
  const editing = Boolean(id) && !readOnly;

  const [form, setForm] = useState(emptyForm);
  const [masters, setMasters] = useState({
    categories: [],
    flavors: [],
    productTypes: [],
  });
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [isDragging, setIsDragging] = useState(false);
  const [masterType, setMasterType] = useState("category");
  const [masterName, setMasterName] = useState("");
  const [savingMaster, setSavingMaster] = useState(false);
  const imagesRef = useRef(images);

  const mrpNum = Number(form.mrp || 0);
  const offerNum = Number(form.offerAmount || 0);
  const sellingPrice = Math.max(0, mrpNum - offerNum);
  const discountPercentage =
    mrpNum > 0 ? Math.min(100, (offerNum / mrpNum) * 100) : 0;

  const totalStockNum = Number(form.totalStock || 0);
  const minStockNum = Number(form.minimumStock || 0);
  const isOutOfStock = totalStockNum <= 0;
  const isLowStock = !isOutOfStock && totalStockNum <= minStockNum;
  const stockHealthPct =
    minStockNum > 0
      ? Math.min(100, Math.round((totalStockNum / (minStockNum * 2)) * 100))
      : totalStockNum > 0
        ? 100
        : 0;

  const selectedCategoryName =
    masters.categories.find((item) => String(item.id) === String(form.categoryId))
      ?.name || "Uncategorized";
  const selectedFlavorName =
    masters.flavors.find((item) => String(item.id) === String(form.flavorId))
      ?.name || "";
  const primaryImage =
    images.find((image) => image.primary) || images[0] || null;

  const readinessChecks = [
    { label: "Product name", done: Boolean(form.productName.trim()) },
    { label: "Category selected", done: Boolean(form.categoryId) },
    { label: "MRP & weight set", done: Number(form.mrp) > 0 && Number(form.netWeight) > 0 },
    { label: "Product image added", done: images.length > 0 },
  ];
  const readyCount = readinessChecks.filter((c) => c.done).length;

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [masterResponse, productResponse] = await Promise.all([
          api.get("/products/masters"),
          id ? api.get(`/products/${id}`) : Promise.resolve(null),
        ]);
        if (!active) return;
        setMasters(masterResponse.data);
        if (!productResponse) return;
        const product = productResponse.data;
        const selectedAllergens = product.allergens.filter((item) =>
          standardAllergens.includes(item)
        );
        const customAllergens = product.allergens.filter(
          (item) => !standardAllergens.includes(item)
        );
        setForm({
          productCode: product.product_code || "",
          productName: product.product_name || "",
          categoryId: String(product.categoryId || product.category_id || ""),
          flavorId: String(product.flavorId || product.flavor_id || ""),
          productTypeId: String(
            product.productTypeId || product.product_type_id || ""
          ),
          barcode: product.barcode || "",
          shortDescription: product.short_description || "",
          description: product.description || "",
          netWeight: product.netWeight ?? product.net_weight ?? "",
          weightUnit: product.weight_unit || "ML",
          mrp: product.mrp ?? "",
          offerAmount: product.offerAmount ?? product.offer_amount ?? 0,
          offerDiscount: product.mrp
            ? String(Number(
              ((Number(product.offerAmount ?? product.offer_amount ?? 0) / Number(product.mrp)) * 100).toFixed(2)
            ))
            : "10",
          isFeatured: Boolean(product.is_featured),
          isNewArrival: Boolean(product.is_new_arrival),
          isTrending: Boolean(product.is_trending),
          isOffer: Boolean(product.is_offer),
          rating: Number(product.rating || 0),
          storageType: product.storage_type || "",
          storageTemperature: product.storage_temperature || "",
          storageInstructions: product.storage_instructions || "",
          shelfLife: product.shelf_life ?? "",
          shelfLifeUnit: product.shelf_life_unit || "Days",
          totalStock: product.totalStock ?? product.total_stock ?? 0,
          minimumStock: product.minimumStock ?? product.minimum_stock ?? 0,
          status: product.status || "Active",
          createdAt: product.created_at
            ? new Date(product.created_at).toLocaleString()
            : "",
          updatedAt: product.updated_at
            ? new Date(product.updated_at).toLocaleString()
            : "",
          createdBy: product.created_by ?? "",
          updatedBy: product.updated_by ?? "",
          ingredients: product.ingredients?.length ? product.ingredients : [""],
          allergens: customAllergens.length
            ? [...selectedAllergens, "Other"]
            : selectedAllergens,
          otherAllergens: customAllergens.length ? customAllergens : [""],
        });
        const existingImages = (product.images || []).map((image) => ({
          path: image.path,
          primary: Boolean(Number(image.isPrimary ?? image.is_primary)),
        }));
        if (
          existingImages.length &&
          !existingImages.some((image) => image.primary)
        ) {
          existingImages[0].primary = true;
        }
        setImages(existingImages);
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Could not load product details."
        );
        if (id) navigate(basePath);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, navigate, basePath]);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(
    () => () => {
      imagesRef.current.forEach((image) => {
        if (image.path?.startsWith("blob:")) URL.revokeObjectURL(image.path);
      });
    },
    []
  );

  function setValue(name, value) {
    setForm((previous) => {
      const next = { ...previous, [name]: value };
      if (name === "mrp" || name === "offerDiscount") {
        const mrp = Number(next.mrp || 0);
        const percentage = Math.min(100, Math.max(0, Number(next.offerDiscount || 0)));
        next.offerAmount = mrp > 0
          ? String(Number((mrp * percentage / 100).toFixed(2)))
          : "0";
      }
      return next;
    });
    setErrors((previous) => ({ ...previous, [name]: "" }));
  }

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setValue(name, type === "checkbox" ? checked : value);
  }

  function addImageFiles(fileList) {
    if (readOnly) return;
    const files = Array.from(fileList || []);
    const accepted = [];
    const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
    for (const file of files) {
      if (!allowed.has(file.type)) {
        toast.error(`${file.name}: choose a JPG, PNG, or WEBP image.`);
      } else if (file.size > 5 * 1024 * 1024) {
        toast.error(`${file.name}: image must be 5 MB or smaller.`);
      } else if (images.length + accepted.length >= 12) {
        toast.error("A product can have at most 12 images.");
        break;
      } else {
        accepted.push({
          file,
          path: URL.createObjectURL(file),
          primary: images.length + accepted.length === 0,
        });
      }
    }
    if (accepted.length) setImages((current) => [...current, ...accepted]);
  }

  function handleImageSelect(event) {
    addImageFiles(event.target.files);
    event.target.value = "";
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (readOnly) return;
    addImageFiles(event.dataTransfer?.files);
  }

  function choosePrimary(index) {
    setImages((current) =>
      current.map((image, imageIndex) => ({
        ...image,
        primary: imageIndex === index,
      }))
    );
  }

  function removeImage(index) {
    setImages((current) => {
      const next = current.filter((_, imageIndex) => imageIndex !== index);
      if (current[index]?.path?.startsWith("blob:")) {
        URL.revokeObjectURL(current[index].path);
      }
      if (next.length && !next.some((image) => image.primary)) {
        next[0] = { ...next[0], primary: true };
      }
      return next;
    });
  }

  function updateIngredient(index, value) {
    setForm((previous) => ({
      ...previous,
      ingredients: previous.ingredients.map((ingredient, ingredientIndex) =>
        ingredientIndex === index ? value : ingredient
      ),
    }));
  }

  function toggleAllergen(allergen) {
    if (readOnly) return;
    setForm((previous) => ({
      ...previous,
      allergens: previous.allergens.includes(allergen)
        ? previous.allergens.filter((item) => item !== allergen)
        : [...previous.allergens, allergen],
    }));
  }

  function updateCustomAllergen(index, value) {
    setForm((previous) => ({
      ...previous,
      otherAllergens: previous.otherAllergens.map((item, itemIndex) =>
        itemIndex === index ? value : item
      ),
    }));
  }

  function addCustomAllergen() {
    setForm((previous) => ({
      ...previous,
      otherAllergens: [...previous.otherAllergens, ""],
    }));
  }

  function removeCustomAllergen(index) {
    setForm((previous) => {
      const remaining = previous.otherAllergens.filter((_, itemIndex) => itemIndex !== index);
      return {
        ...previous,
        otherAllergens: remaining.length ? remaining : [""],
      };
    });
  }

  async function createMaster(event) {
    event.preventDefault();
    if (savingMaster || !masterName.trim()) return;
    setSavingMaster(true);
    try {
      const { data } = await api.post(`/products/masters/${masterType}`, {
        name: masterName,
      });
      const { data: nextMasters } = await api.get("/products/masters");
      setMasters(nextMasters);
      if (masterType === "category")
        setValue("categoryId", String(data.master.id));
      if (masterType === "flavor") setValue("flavorId", String(data.master.id));
      if (masterType === "productType")
        setValue("productTypeId", String(data.master.id));
      setMasterName("");
      toast.success(data.message || "Master value added.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not add the master value."
      );
    } finally {
      setSavingMaster(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (readOnly || saving) return;
    const nextErrors = {};
    if (!form.productName.trim()) {
      nextErrors.productName = "Product name is required.";
    }
    if (!form.categoryId) {
      nextErrors.categoryId = "Choose a category.";
    }
    if (Number(form.offerAmount) > Number(form.mrp)) {
      nextErrors.offerAmount = "Offer cannot exceed MRP.";
    }
    if (Number(form.offerDiscount) < 0 || Number(form.offerDiscount) > 100) {
      nextErrors.offerDiscount = "Offer discount must be between 0% and 100%.";
    }
    if (
      Number(form.mrp) < 0 ||
      Number(form.offerAmount) < 0 ||
      Number(form.totalStock) < 0 ||
      Number(form.minimumStock) < 0
    ) {
      nextErrors.mrp = "Prices and stock cannot be negative.";
    }
    const customAllergens = form.otherAllergens
      .map((item) => item.trim())
      .filter(Boolean);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      toast.error("Please correct the highlighted fields.");
      return;
    }

    setSaving(true);
    const formData = new FormData();
    let uploadIndex = 0;
    const imageManifest = images.map((image) => {
      if (image.file) {
        const currentIndex = uploadIndex;
        uploadIndex += 1;
        formData.append("images", image.file);
        return { uploadIndex: currentIndex };
      }
      return { path: image.path };
    });
    const payload = {
      ...form,
      offerAmount: Number((Number(form.mrp || 0) * Math.min(100, Math.max(0, Number(form.offerDiscount || 0))) / 100).toFixed(2)),
      allergens: form.otherAllergens.map((item) => item.trim()).filter(Boolean),
      ingredients: form.ingredients.map((name) => name.trim()).filter(Boolean),
      images: imageManifest,
      primaryImageIndex: Math.max(
        0,
        images.findIndex((image) => image.primary)
      ),
    };
    formData.append("product", JSON.stringify(payload));
    try {
      const response = editing
        ? await api.put(`/products/${id}`, formData)
        : await api.post("/products", formData);
      toast.success(
        response.data.message ||
          (editing ? "Product updated." : "Product created.")
      );
      navigate(basePath);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not save the product."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#3B075B]/15 border-t-[#D4A017]" />
        <p className="text-sm font-semibold text-[#563B65]">
          Loading product details...
        </p>
      </div>
    );
  }

  const title = readOnly
    ? "Product Details"
    : editing
      ? "Edit Product"
      : "Add a Product";

  const activeFlags = [
    form.isFeatured && "Featured",
    form.isNewArrival && "New",
    form.isTrending && "Trending",
    form.isOffer && "Offer",
  ].filter(Boolean);

  return (
    <main className="mx-auto max-w-[1440px] space-y-6 pb-10">
      {/* ========== HERO HEADER ========== */}
      <header className="admin-dash-inventory-card relative overflow-hidden rounded-3xl border px-6 py-6 text-white sm:px-8 sm:py-7">
        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#FFD76A]/18 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-12 left-1/4 h-36 w-36 rounded-full bg-[#6A1686]/45 blur-3xl" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-16 h-48 w-48 rounded-full border border-[#FFD76A]/10"
        />

        <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <Link
              to={basePath}
              aria-label="Back to products"
              className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F8E7C2]/20 bg-white/10 text-[#F8E7C2] backdrop-blur-md transition hover:border-[#FFD76A]/50 hover:bg-white/18 hover:text-[#FFD76A]"
            >
              <ArrowLeft size={18} />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD76A]/35 bg-[#D4A017]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#FFD76A]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#FFD76A]" />
                  MIC Monaco · Product Studio
                </span>
                <span className="rounded-full border border-[#F8E7C2]/15 bg-white/[0.08] px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#F8E7C2]/90">
                  {form.productCode || "Auto-generated code"}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-3xl">
                {title}
              </h1>
              <p className="mt-1 text-xs text-[#F8E7C2]/75 sm:text-sm">
                {readOnly
                  ? "Review complete product specifications, pricing, and inventory."
                  : editing
                    ? "Update flavor details, pricing, images, and storefront visibility."
                    : "Create a new ice cream listing with images, pricing, and stock controls."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={basePath}
              className="inline-flex items-center justify-center rounded-xl border border-[#F8E7C2]/25 bg-white/10 px-4 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:border-[#FFD76A]/45 hover:bg-white/18"
            >
              Cancel
            </Link>
            {readOnly && id && (
              <Link
                to={`${basePath}/add/${id}`}
                className="admin-dash-cta-gold inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition hover:-translate-y-0.5"
              >
                <Pencil size={15} />
                <span>Edit Product</span>
              </Link>
            )}
            {!readOnly && (
              <button
                form="product-form"
                type="submit"
                disabled={saving}
                className="admin-dash-cta-gold inline-flex cursor-pointer items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60"
              >
                <Save size={15} />
                <span>
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Update Product"
                      : "Save Product"}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ========== 2-COLUMN STUDIO LAYOUT ========== */}
      <form
        id="product-form"
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_350px]"
      >
        {/* LEFT COLUMN: FORM SECTIONS */}
        <div className="space-y-5 min-w-0">
          <fieldset disabled={readOnly} className="space-y-5">
            {/* BASIC INFORMATION */}
            <Section
              icon={Package}
              title="Basic Information"
              description="Product identity, category, flavor, and storefront status."
              badge={form.status}
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <TextField
                  label="Product Code"
                  name="productCode"
                  value={form.productCode}
                  onChange={handleChange}
                  placeholder="Auto (e.g. ICE001)"
                />
                <div className="sm:col-span-2 lg:col-span-2">
                  <TextField
                    label="Product Name"
                    name="productName"
                    value={form.productName}
                    onChange={handleChange}
                    required
                    placeholder="e.g. Belgian Dark Chocolate Gelato"
                    error={errors.productName}
                  />
                </div>
                <SelectField
                  label="Category"
                  name="categoryId"
                  value={form.categoryId}
                  onChange={handleChange}
                  items={masters.categories}
                  required
                  emptyLabel={
                    masters.categories.length
                      ? "Select category"
                      : "No active categories"
                  }
                  error={errors.categoryId}
                />
                <SelectField
                  label="Flavor"
                  name="flavorId"
                  value={form.flavorId}
                  onChange={handleChange}
                  items={masters.flavors}
                  emptyLabel="Optional flavor"
                />
                <SelectField
                  label="Product Type"
                  name="productTypeId"
                  value={form.productTypeId}
                  onChange={handleChange}
                  items={masters.productTypes}
                  emptyLabel="Optional product type"
                />
                <TextField
                  label="Barcode / SKU"
                  name="barcode"
                  value={form.barcode}
                  onChange={handleChange}
                  placeholder="Optional barcode"
                />
                <SelectField
                  label="Status"
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  items={["Active", "Inactive"]}
                />
              </div>

              {!masters.categories.length && (
                <p className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-800">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <span>
                    Add active categories below to populate these selectors.
                  </span>
                </p>
              )}

              {!readOnly && (
                <details className="group mt-5 overflow-hidden rounded-2xl border border-[#3B075B]/12 bg-[#FAF7FC]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-xs font-bold text-[#3B075B] transition hover:bg-[#3B075B]/[0.04]">
                    <span className="flex items-center gap-2">
                      <PlusCircle className="h-4 w-4 text-[#A66B00]" />
                      Add a missing category, flavor, or product type
                    </span>
                    <ChevronDown className="h-4 w-4 text-[#6B5B78] transition-transform group-open:rotate-180" />
                  </summary>
                  <div className="border-t border-[#3B075B]/10 bg-white p-4">
                    <div className="mb-3 flex flex-wrap gap-2">
                      {[
                        { id: "category", label: "Category" },
                        { id: "flavor", label: "Flavor" },
                        { id: "productType", label: "Product Type" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setMasterType(opt.id)}
                          className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition ${
                            masterType === opt.id
                              ? "border-[#3B075B] bg-[#3B075B] text-[#FFD76A]"
                              : "border-[#3B075B]/15 bg-[#FAF7FC] text-[#563B65] hover:border-[#3B075B]/35"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-col gap-2.5 sm:flex-row">
                      <input
                        className={fieldClass}
                        value={masterName}
                        maxLength="120"
                        onChange={(event) => setMasterName(event.target.value)}
                        placeholder={`Enter new ${
                          masterType === "productType"
                            ? "product type"
                            : masterType
                        } name`}
                      />
                      <button
                        type="button"
                        onClick={createMaster}
                        disabled={savingMaster || !masterName.trim()}
                        className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#26033D] to-[#50066F] px-5 py-2.5 text-xs font-bold text-[#FFD76A] shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Plus size={15} />
                        <span>{savingMaster ? "Adding..." : "Add Master"}</span>
                      </button>
                    </div>
                  </div>
                </details>
              )}
            </Section>

            {/* DESCRIPTIONS */}
            <Section
              icon={FileText}
              iconTone="blue"
              title="Descriptions"
              description="Craft appetizing copy that appears on your customer storefront."
            >
              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <div className="flex items-center justify-between">
                    <span className={labelClass}>Short Description</span>
                    <span className="text-[10px] font-semibold text-[#7A6889] tabular-nums">
                      {form.shortDescription.length} / 500
                    </span>
                  </div>
                  <textarea
                    className={`${fieldClass} mt-1.5 resize-y`}
                    rows="4"
                    maxLength="500"
                    value={form.shortDescription}
                    onChange={(event) =>
                      setValue("shortDescription", event.target.value)
                    }
                    placeholder="Rich single-origin Belgian chocolate swirled into silky Italian gelato..."
                  />
                </label>

                <label className="block">
                  <div className="flex items-center justify-between">
                    <span className={labelClass}>Full Product Description</span>
                    <span className="text-[10px] font-semibold text-[#7A6889] tabular-nums">
                      {form.description.length} / 12,000
                    </span>
                  </div>
                  <textarea
                    className={`${fieldClass} mt-1.5 resize-y`}
                    rows="4"
                    maxLength="12000"
                    value={form.description}
                    onChange={(event) =>
                      setValue("description", event.target.value)
                    }
                    placeholder="Describe ingredients, creaminess, tasting notes, and serving suggestions..."
                  />
                </label>
              </div>
            </Section>

            {/* PRODUCT IMAGES */}
            <Section
              icon={ImagePlus}
              iconTone="gold"
              title="Product Images"
              description="Drag & drop or browse JPG, PNG, or WEBP files · up to 5 MB each · max 12 images."
              badge={`${images.length} / 12`}
            >
              {!readOnly && (
                <label
                  onDragOver={(event) => {
                    event.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`flex min-h-32 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all duration-200 ${
                    isDragging
                      ? "border-[#D4A017] bg-[#FFD76A]/18 scale-[1.01]"
                      : "border-[#3B075B]/20 bg-[#FAF7FC] hover:border-[#D4A017] hover:bg-[#FFD76A]/10"
                  }`}
                >
                  <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#26033D] to-[#50066F] text-[#FFD76A] shadow-md">
                    <ImagePlus size={22} />
                  </span>
                  <span className="text-sm font-extrabold text-[#26033D]">
                    {isDragging
                      ? "Drop images to upload"
                      : "Click to upload or drag & drop"}
                  </span>
                  <span className="mt-1 text-xs text-[#6B5B78]">
                    First image is set as primary. Click the star icon on any
                    photo to change it.
                  </span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleImageSelect}
                    className="sr-only"
                  />
                </label>
              )}

              {images.length > 0 && (
                <div
                  className={`${
                    !readOnly ? "mt-5" : ""
                  } grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4`}
                >
                  {images.map((image, index) => (
                    <div
                      key={image.id || image.path}
                      className={`group relative aspect-square overflow-hidden rounded-2xl border-2 bg-[#FAF7FC] transition ${
                        image.primary
                          ? "border-[#D4A017] shadow-[0_8px_22px_rgba(212,160,23,0.28)]"
                          : "border-[#3B075B]/10 hover:border-[#3B075B]/30"
                      }`}
                    >
                      <img
                        src={imageUrl(image.path)}
                        alt={`Product image ${index + 1}`}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-black/50 to-transparent" />
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/55 to-transparent" />

                      <button
                        type="button"
                        disabled={readOnly}
                        title={
                          image.primary ? "Primary image" : "Set as primary"
                        }
                        onClick={() => choosePrimary(index)}
                        className={`absolute left-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full shadow transition ${
                          image.primary
                            ? "bg-gradient-to-br from-[#FFD76A] to-[#D4A017] text-[#26033D]"
                            : "bg-black/50 text-white hover:bg-[#D4A017] hover:text-[#26033D]"
                        } disabled:cursor-default`}
                      >
                        <Star
                          size={14}
                          fill={image.primary ? "currentColor" : "none"}
                        />
                      </button>

                      {!readOnly && (
                        <button
                          type="button"
                          title="Remove image"
                          aria-label="Remove image"
                          onClick={() => removeImage(index)}
                          className="absolute right-2 top-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-rose-600/90 text-white shadow transition hover:bg-rose-700 sm:opacity-85 sm:group-hover:opacity-100"
                        >
                          <X size={14} />
                        </button>
                      )}

                      {image.primary && (
                        <span className="absolute bottom-2 left-2 rounded-full border border-[#FFD76A]/45 bg-[#26033D]/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFD76A]">
                          Primary
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {readOnly && images.length === 0 && (
                <div className="flex min-h-28 flex-col items-center justify-center rounded-2xl border border-dashed border-[#3B075B]/15 bg-[#FAF7FC] text-center">
                  <ImagePlus className="mb-2 text-[#9684A3]" size={24} />
                  <p className="text-xs font-semibold text-[#6B5B78]">
                    No product images uploaded
                  </p>
                </div>
              )}
            </Section>

            {/* NET WEIGHT & PRICING */}
            <Section
              icon={IndianRupee}
              iconTone="teal"
              title="Net Weight & Pricing"
              description="Final selling price and discount percentage update automatically."
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <TextField
                  label="Net Weight"
                  name="netWeight"
                  type="number"
                  min="0"
                  step="0.001"
                  value={form.netWeight}
                  onChange={handleChange}
                  required
                  placeholder="0"
                />
                <SelectField
                  label="Unit"
                  name="weightUnit"
                  value={form.weightUnit}
                  onChange={handleChange}
                  items={options.units}
                  required
                />
                <TextField
                  label="MRP"
                  name="mrp"
                  type="number"
                  min="0"
                  step="0.01"
                  prefix="₹"
                  value={form.mrp}
                  onChange={handleChange}
                  required
                  placeholder="0.00"
                  error={errors.mrp}
                />
                <TextField
                  label="Offer Discount"
                  name="offerDiscount"
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  suffix="%"
                  value={form.offerDiscount}
                  onChange={handleChange}
                  required
                  placeholder="0.00"
                  error={errors.offerDiscount}
                />
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded-2xl border border-[#3B075B]/15 bg-gradient-to-r from-[#26033D] via-[#3B075B] to-[#50066F] px-4 py-3.5 text-white shadow-sm">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#FFD76A]">
                      Selling Price
                    </p>
                    <p className="mt-0.5 text-2xl font-black tracking-tight tabular-nums">
                      ₹{formatMoney(sellingPrice)}
                    </p>
                  </div>
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFD76A]/18 text-[#FFD76A]">
                    <IndianRupee size={18} />
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/60 px-4 py-3.5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-700">
                      Customer Savings
                    </p>
                    <p className="mt-0.5 text-2xl font-black tracking-tight text-emerald-700 tabular-nums">
                      {discountPercentage.toFixed(1)}% OFF
                    </p>
                  </div>
                  <span className="rounded-xl border border-emerald-200 bg-white px-2.5 py-1 text-xs font-extrabold text-emerald-700 tabular-nums">
                    Save ₹{formatMoney(Math.min(mrpNum, offerNum))}
                  </span>
                </div>
              </div>
            </Section>

            {/* INGREDIENTS & ALLERGENS */}
            <Section
              icon={FlaskConical}
              iconTone="rose"
              title="Ingredients & Allergens"
              description="Help customers shop safely with transparent recipes and allergen tags."
            >
              <div className="grid gap-6 lg:grid-cols-2">
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <p className={labelClass}>Ingredients List</p>
                    <span className="rounded-full bg-[#3B075B]/[0.06] px-2 py-0.5 text-[10px] font-bold text-[#50066F] tabular-nums">
                      {form.ingredients.filter((i) => i.trim()).length} added
                    </span>
                  </div>
                  <div className="space-y-2">
                    {form.ingredients.map((ingredient, index) => (
                      <div
                        key={`ingredient-${index}`}
                        className="flex items-center gap-2"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#3B075B]/[0.07] text-[11px] font-extrabold text-[#3B075B] tabular-nums">
                          {index + 1}
                        </span>
                        <input
                          className={fieldClass}
                          value={ingredient}
                          maxLength="180"
                          onChange={(event) =>
                            updateIngredient(index, event.target.value)
                          }
                          placeholder={`Ingredient ${index + 1} (e.g. Fresh Cream)`}
                        />
                        {!readOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              setForm((previous) => ({
                                ...previous,
                                ingredients: previous.ingredients.filter(
                                  (_, itemIndex) => itemIndex !== index
                                ),
                              }))
                            }
                            disabled={form.ingredients.length === 1}
                            className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#3B075B]/15 bg-[#FCF9FF] text-[#6B5B78] transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                            aria-label="Remove ingredient"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    ))}
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={() =>
                          setForm((previous) => ({
                            ...previous,
                            ingredients: [...previous.ingredients, ""],
                          }))
                        }
                        className="mt-1 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#3B075B]/25 bg-[#FAF7FC] py-2.5 text-xs font-bold text-[#50066F] transition hover:border-[#D4A017] hover:bg-[#FFD76A]/15"
                      >
                        <Plus size={15} />
                        <span>Add Ingredient</span>
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <p className={`${labelClass} mb-2.5`}>Allergen Tags</p>
                  <div className="space-y-2">
                    {form.otherAllergens.map((item, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <span className="flex h-10 w-8 shrink-0 items-center justify-center rounded-lg bg-[#3B075B]/[0.07] text-xs font-bold text-[#3B075B]">
                          {index + 1}
                        </span>
                        <input
                          className={fieldClass}
                          value={item}
                          maxLength={180}
                          disabled={readOnly}
                          onChange={(event) => updateCustomAllergen(index, event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              if (item.trim()) addCustomAllergen();
                            }
                          }}
                          placeholder={`Allergen ${index + 1} (e.g. Milk)`}
                        />
                        {!readOnly && (
                          <button type="button" onClick={() => removeCustomAllergen(index)} aria-label={`Remove allergen ${index + 1}`} className="shrink-0 rounded-lg border border-rose-200 p-2.5 text-rose-600 hover:bg-rose-50">
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                    {!readOnly && (
                      <button
                        type="button"
                        onClick={addCustomAllergen}
                        className="mt-1 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#3B075B]/25 bg-[#FAF7FC] py-2.5 text-xs font-bold text-[#50066F] transition hover:border-[#D4A017] hover:bg-[#FFD76A]/15"
                      >
                        <Plus size={15} />
                        <span>Add Allergen Tag</span>
                      </button>
                    )}
                    <FieldError message={errors.otherAllergens} />
                  </div>
                </div>
              </div>
            </Section>

            {/* WEBSITE DISPLAY SETTINGS */}
            <Section
              icon={Sparkles}
              iconTone="gold"
              title="Storefront Display Settings"
              description="Highlight this product inside curated collections on the website."
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <ToggleCard
                  label="Featured Product"
                  description="Showcase on the home page"
                  icon={Star}
                  checked={form.isFeatured}
                  disabled={readOnly}
                  onToggle={() => setValue("isFeatured", !form.isFeatured)}
                />
                <ToggleCard
                  label="New Arrival"
                  description="Label as freshly launched"
                  icon={Sparkles}
                  checked={form.isNewArrival}
                  disabled={readOnly}
                  onToggle={() => setValue("isNewArrival", !form.isNewArrival)}
                />
                <ToggleCard
                  label="Trending Product"
                  description="Mark as customer favorite"
                  icon={Flame}
                  checked={form.isTrending}
                  disabled={readOnly}
                  onToggle={() => setValue("isTrending", !form.isTrending)}
                />
                <ToggleCard
                  label="Offer Product"
                  description="Feature in special offers"
                  icon={Tag}
                  checked={form.isOffer}
                  disabled={readOnly}
                  onToggle={() => setValue("isOffer", !form.isOffer)}
                />
              </div>
            </Section>

            {/* RATING, STORAGE & SHELF LIFE */}
            <Section
              icon={ThermometerSnowflake}
              iconTone="blue"
              title="Rating, Storage & Shelf Life"
              description="Cold-chain handling guidance and default storefront rating."
            >
              <div className="grid gap-5 lg:grid-cols-[1fr_2fr]">
                <div className="rounded-2xl border border-[#3B075B]/10 bg-[#FAF7FC] p-4">
                  <p className={labelClass}>Product Rating</p>
                  <div
                    className="mt-3 flex items-center gap-1"
                    role="radiogroup"
                    aria-label="Product rating"
                  >
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        role="radio"
                        aria-checked={Number(form.rating) === rating}
                        disabled={readOnly}
                        onClick={() => setValue("rating", rating)}
                        className="cursor-pointer p-1 text-[#D4A017] transition hover:scale-110 disabled:cursor-default disabled:hover:scale-100"
                      >
                        <Star
                          size={24}
                          fill={
                            Number(form.rating) >= rating
                              ? "currentColor"
                              : "none"
                          }
                        />
                      </button>
                    ))}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="rounded-full border border-[#D4A017]/30 bg-[#FFD76A]/20 px-2.5 py-0.5 text-[11px] font-bold text-[#26033D]">
                      {Number(form.rating)
                        ? `${form.rating} / 5 Stars`
                        : "Not rated"}
                    </span>
                    {!readOnly && Number(form.rating) > 0 && (
                      <button
                        type="button"
                        onClick={() => setValue("rating", 0)}
                        className="cursor-pointer text-[11px] font-semibold text-[#6B5B78] hover:text-rose-600"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    label="Storage Type"
                    name="storageType"
                    value={form.storageType}
                    onChange={handleChange}
                    items={options.storageTypes}
                    emptyLabel="Select storage type"
                  />
                  <TextField
                    label="Temperature"
                    name="storageTemperature"
                    value={form.storageTemperature}
                    onChange={handleChange}
                    placeholder="e.g. -18°C"
                  />
                  <TextField
                    label="Shelf Life"
                    name="shelfLife"
                    type="number"
                    min="0"
                    step="0.1"
                    value={form.shelfLife}
                    onChange={handleChange}
                    placeholder="Optional"
                  />
                  <SelectField
                    label="Shelf Life Unit"
                    name="shelfLifeUnit"
                    value={form.shelfLifeUnit}
                    onChange={handleChange}
                    items={options.shelfLifeUnits}
                  />
                </div>
              </div>

              <label className="mt-4 block">
                <span className={labelClass}>Storage Instructions</span>
                <textarea
                  className={`${fieldClass} mt-1.5 resize-y`}
                  rows="2"
                  maxLength="2000"
                  value={form.storageInstructions}
                  onChange={(event) =>
                    setValue("storageInstructions", event.target.value)
                  }
                  placeholder="Keep frozen at -18°C and avoid repeated thawing."
                />
              </label>
            </Section>

            {/* STOCK MANAGEMENT */}
            <Section
              icon={Boxes}
              iconTone="amber"
              title="Stock Management"
              description="Track inventory quantity and configure low-stock alert thresholds."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label="Total Stock"
                  name="totalStock"
                  type="number"
                  min="0"
                  step="0.001"
                  value={form.totalStock}
                  onChange={handleChange}
                  required
                />
                <TextField
                  label="Minimum Stock Alert"
                  name="minimumStock"
                  type="number"
                  min="0"
                  step="0.001"
                  value={form.minimumStock}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mt-4 rounded-2xl border border-[#3B075B]/10 bg-[#FAF7FC] p-3.5">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#3B075B]">Stock Health</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                      isOutOfStock
                        ? "bg-rose-100 text-rose-700"
                        : isLowStock
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {isOutOfStock
                      ? "Out of Stock"
                      : isLowStock
                        ? "Low Stock Alert"
                        : "Healthy Stock"}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#3B075B]/10">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isOutOfStock
                        ? "bg-rose-500"
                        : isLowStock
                          ? "bg-amber-500"
                          : "bg-gradient-to-r from-[#3B075B] via-emerald-500 to-emerald-400"
                    }`}
                    style={{ width: `${Math.max(4, stockHealthPct)}%` }}
                  />
                </div>
                {(isOutOfStock || isLowStock) && (
                  <p className="mt-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Quantity is at or below the minimum alert threshold.
                    </span>
                  </p>
                )}
              </div>
            </Section>
          </fieldset>

          {/* BOTTOM ACTION BAR */}
          <div className="admin-dash-panel flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center">
            <Link
              to={basePath}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#3B075B]/15 px-4 py-2.5 text-xs font-bold text-[#563B65] transition hover:bg-[#FAF7FC]"
            >
              <X size={15} />
              <span>Cancel</span>
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              {readOnly && id && (
                <Link
                  to={`${basePath}/add/${id}`}
                  className="admin-dash-cta-gold inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold"
                >
                  <Pencil size={15} />
                  <span>Edit Product</span>
                </Link>
              )}
              {!readOnly && (
                <button
                  type="submit"
                  disabled={saving}
                  className="admin-dash-cta-gold inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-2.5 text-xs font-extrabold transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60"
                >
                  <Save size={15} />
                  <span>
                    {saving
                      ? "Saving..."
                      : editing
                        ? "Update Product"
                        : "Save Product"}
                  </span>
                </button>
              )}
            </div>
          </div>

          {readOnly && (
            <section className="admin-dash-panel grid gap-3 rounded-2xl border p-5 text-xs text-[#563B65] sm:grid-cols-2 lg:grid-cols-4">
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#A66B00]" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A6889]">
                    Created
                  </p>
                  <p className="mt-0.5 font-semibold text-[#26033D]">
                    {form.createdAt || "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#A66B00]" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A6889]">
                    Updated
                  </p>
                  <p className="mt-0.5 font-semibold text-[#26033D]">
                    {form.updatedAt || "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-[#50066F]" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A6889]">
                    Created By ID
                  </p>
                  <p className="mt-0.5 font-semibold text-[#26033D]">
                    {form.createdBy || "—"}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <User className="mt-0.5 h-4 w-4 shrink-0 text-[#50066F]" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A6889]">
                    Updated By ID
                  </p>
                  <p className="mt-0.5 font-semibold text-[#26033D]">
                    {form.updatedBy || "—"}
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN: STICKY LIVE PREVIEW & READINESS */}
        <aside className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          {/* Live Storefront Card Preview */}
          <div className="admin-dash-panel overflow-hidden rounded-2xl border">
            <div className="admin-dash-panel-head flex items-center justify-between border-b px-4 py-3.5">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-[#50066F]" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#26033D]">
                  Live Preview
                </h3>
              </div>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  form.status === "Active"
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-[#3B075B]/[0.07] text-[#563B65]"
                }`}
              >
                {form.status}
              </span>
            </div>

            <div className="p-4">
              <div className="overflow-hidden rounded-2xl border border-[#3B075B]/12 bg-white shadow-sm">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-br from-[#26033D] via-[#3B075B] to-[#50066F]">
                  {primaryImage ? (
                    <img
                      src={imageUrl(primaryImage.path)}
                      alt="Preview"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#FFD76A]/80">
                      <ImagePlus size={30} />
                      <span className="text-[11px] font-semibold">
                        Upload product photo
                      </span>
                    </div>
                  )}

                  {activeFlags.length > 0 && (
                    <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
                      {activeFlags.slice(0, 2).map((flag) => (
                        <span
                          key={flag}
                          className="rounded-full border border-[#FFD76A]/50 bg-[#26033D]/90 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-[#FFD76A] backdrop-blur-sm"
                        >
                          {flag}
                        </span>
                      ))}
                    </div>
                  )}

                  {discountPercentage > 0 && (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-gradient-to-r from-[#FFD76A] to-[#D4A017] px-2 py-0.5 text-[10px] font-black text-[#26033D] shadow">
                      {Math.round(discountPercentage)}% OFF
                    </span>
                  )}
                </div>

                <div className="p-3.5">
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-[#A66B00]">
                    <span className="truncate">{selectedCategoryName}</span>
                    {form.netWeight && (
                      <span className="shrink-0 text-[#6B5B78]">
                        {form.netWeight} {form.weightUnit}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 truncate text-sm font-extrabold text-[#26033D]">
                    {form.productName || "Your Ice Cream Name"}
                  </p>

                  {(selectedFlavorName || form.shortDescription) && (
                    <p className="mt-1 line-clamp-2 text-[11px] text-[#6B5B78]">
                      {form.shortDescription || `${selectedFlavorName} flavor`}
                    </p>
                  )}

                  <div className="mt-3 flex items-end justify-between border-t border-[#3B075B]/[0.07] pt-2.5">
                    <div>
                      <span className="text-base font-black text-[#26033D] tabular-nums">
                        ₹{formatMoney(sellingPrice)}
                      </span>
                      {offerNum > 0 && mrpNum > 0 && (
                        <span className="ml-1.5 text-[11px] font-semibold text-[#9684A3] line-through tabular-nums">
                          ₹{formatMoney(mrpNum)}
                        </span>
                      )}
                    </div>
                    {Number(form.rating) > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FFD76A]/20 px-2 py-0.5 text-[10px] font-extrabold text-[#26033D]">
                        <Star
                          size={10}
                          className="text-[#D4A017]"
                          fill="currentColor"
                        />
                        {form.rating}.0
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Listing Readiness Checklist */}
          {!readOnly && (
            <div className="admin-dash-panel overflow-hidden rounded-2xl border p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#26033D]">
                  Listing Readiness
                </h3>
                <span className="rounded-full bg-[#3B075B]/[0.07] px-2 py-0.5 text-[10px] font-extrabold text-[#3B075B] tabular-nums">
                  {readyCount} / {readinessChecks.length}
                </span>
              </div>

              <div className="mb-3.5 h-1.5 overflow-hidden rounded-full bg-[#3B075B]/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#3B075B] via-[#6A1686] to-[#D4A017] transition-all duration-300"
                  style={{
                    width: `${(readyCount / readinessChecks.length) * 100}%`,
                  }}
                />
              </div>

              <ul className="space-y-2">
                {readinessChecks.map((check) => (
                  <li
                    key={check.label}
                    className={`flex items-center gap-2 text-xs font-semibold ${
                      check.done ? "text-emerald-700" : "text-[#7A6889]"
                    }`}
                  >
                    <CheckCircle2
                      size={15}
                      className={
                        check.done ? "text-emerald-500" : "text-[#3B075B]/25"
                      }
                    />
                    <span>{check.label}</span>
                  </li>
                ))}
              </ul>

              <button
                type="submit"
                disabled={saving}
                className="admin-dash-cta-gold mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60"
              >
                <Save size={15} />
                <span>
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Update Product"
                      : "Save Product"}
                </span>
              </button>
            </div>
          )}
        </aside>
      </form>
    </main>
  );
}
