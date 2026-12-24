import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useLocation } from "react-router-dom";
import { ArrowLeft, ImagePlus, Plus, Save, Star, Trash2, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api";

const fieldClass = "mt-1.5 w-full rounded-xl border border-[#D8C99E] bg-white px-3.5 py-3 text-sm text-[#321344] outline-none transition placeholder:text-slate-400 focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/20 disabled:bg-slate-100";
const labelClass = "text-xs font-bold uppercase tracking-wider text-[#5C4568]";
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
  subcategoryId: "",
  flavorId: "",
  productTypeId: "",
  barcode: "",
  shortDescription: "",
  description: "",
  netWeight: "",
  weightUnit: "ML",
  mrp: "",
  offerAmount: "0",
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
  otherAllergen: "",
};
const standardAllergens = options.allergens.filter((item) => item !== "Other");
const apiOrigin = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");

function imageUrl(path) {
  return path?.startsWith("blob:") ? path : `${apiOrigin}${path || ""}`;
}

function Section({ title, description, children }) {
  return (
    <section className="rounded-2xl border border-[#E9DFC5] bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 border-b border-[#F0E9D8] pb-4">
        <h2 className="text-base font-extrabold text-[#3B075B]">{title}</h2>
        {description && <p className="mt-1 text-xs text-slate-500">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function TextField({ label, name, value, onChange, type = "text", required = false, min, step, placeholder, readOnly = false }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}{required && <span className="ml-1 text-red-500">*</span>}</span>
      <input
        className={fieldClass}
        name={name}
        value={value ?? ""}
        onChange={onChange}
        type={type}
        required={required}
        min={min}
        step={step}
        placeholder={placeholder}
        readOnly={readOnly}
      />
    </label>
  );
}

function SelectField({ label, name, value, onChange, items, required = false, disabled = false, emptyLabel = "Select..." }) {
  return (
    <label className="block">
      <span className={labelClass}>{label}{required && <span className="ml-1 text-red-500">*</span>}</span>
      <select className={fieldClass} name={name} value={value ?? ""} onChange={onChange} required={required} disabled={disabled}>
        <option value="">{emptyLabel}</option>
        {items.map((item) => (
          <option key={item.id ?? item} value={item.id ?? item}>{item.name ?? item}</option>
        ))}
      </select>
    </label>
  );
}

function Switch({ label, checked, onChange, disabled = false }) {
  return (
    <label className={`flex items-center justify-between gap-4 rounded-xl border border-[#E9DFC5] bg-[#FFFCF5] px-4 py-3 ${disabled ? "opacity-70" : "cursor-pointer"}`}>
      <span className="text-sm font-semibold text-[#3B075B]">{label}</span>
      <input
        type="checkbox"
        checked={Boolean(checked)}
        onChange={onChange}
        disabled={disabled}
        className="h-5 w-5 accent-[#50066F]"
      />
    </label>
  );
}

export default function AddProducts() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const readOnly = location.pathname.includes("/view/");
  const editing = Boolean(id) && !readOnly;
  const [form, setForm] = useState(emptyForm);
  const [masters, setMasters] = useState({ categories: [], subcategories: [], flavors: [], productTypes: [] });
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [masterType, setMasterType] = useState("category");
  const [masterName, setMasterName] = useState("");
  const [masterCategoryId, setMasterCategoryId] = useState("");
  const [savingMaster, setSavingMaster] = useState(false);
  const imagesRef = useRef(images);

  const subcategories = useMemo(
    () => masters.subcategories.filter((item) => String(item.categoryId) === String(form.categoryId)),
    [masters.subcategories, form.categoryId],
  );
  const sellingPrice = Math.max(0, Number(form.mrp || 0) - Number(form.offerAmount || 0));
  const discountPercentage = Number(form.mrp) > 0
    ? Math.min(100, (Number(form.offerAmount || 0) / Number(form.mrp)) * 100)
    : 0;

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
        const selectedAllergens = product.allergens.filter((item) => standardAllergens.includes(item));
        const customAllergen = product.allergens.find((item) => !standardAllergens.includes(item));
        setForm({
          productCode: product.product_code || "",
          productName: product.product_name || "",
          categoryId: String(product.categoryId || product.category_id || ""),
          subcategoryId: String(product.subcategoryId || product.subcategory_id || ""),
          flavorId: String(product.flavorId || product.flavor_id || ""),
          productTypeId: String(product.productTypeId || product.product_type_id || ""),
          barcode: product.barcode || "",
          shortDescription: product.short_description || "",
          description: product.description || "",
          netWeight: product.netWeight ?? product.net_weight ?? "",
          weightUnit: product.weight_unit || "ML",
          mrp: product.mrp ?? "",
          offerAmount: product.offerAmount ?? product.offer_amount ?? 0,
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
          createdAt: product.created_at ? new Date(product.created_at).toLocaleString() : "",
          updatedAt: product.updated_at ? new Date(product.updated_at).toLocaleString() : "",
          createdBy: product.created_by ?? "",
          updatedBy: product.updated_by ?? "",
          ingredients: product.ingredients?.length ? product.ingredients : [""],
          allergens: customAllergen && !selectedAllergens.includes("Other") ? [...selectedAllergens, "Other"] : selectedAllergens,
          otherAllergen: customAllergen || "",
        });
        const existingImages = (product.images || []).map((image) => ({
          path: image.path,
          primary: Boolean(Number(image.isPrimary ?? image.is_primary)),
        }));
        if (existingImages.length && !existingImages.some((image) => image.primary)) {
          existingImages[0].primary = true;
        }
        setImages(existingImages);
      } catch (error) {
        toast.error(error.response?.data?.message || "Could not load product details.");
        if (id) navigate("/admin/products/all");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [id, navigate]);

  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  useEffect(() => () => {
    imagesRef.current.forEach((image) => {
      if (image.path?.startsWith("blob:")) URL.revokeObjectURL(image.path);
    });
  }, []);

  function setValue(name, value) {
    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "categoryId" ? { subcategoryId: "" } : {}),
    }));
    setErrors((previous) => ({ ...previous, [name]: "" }));
  }

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setValue(name, type === "checkbox" ? checked : value);
  }

  function handleImageSelect(event) {
    const files = Array.from(event.target.files || []);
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
        accepted.push({ file, path: URL.createObjectURL(file), primary: images.length + accepted.length === 0 });
      }
    }
    if (accepted.length) setImages((current) => [...current, ...accepted]);
    event.target.value = "";
  }

  function choosePrimary(index) {
    setImages((current) => current.map((image, imageIndex) => ({ ...image, primary: imageIndex === index })));
  }

  function removeImage(index) {
    setImages((current) => {
      const next = current.filter((_, imageIndex) => imageIndex !== index);
      if (current[index]?.path?.startsWith("blob:")) URL.revokeObjectURL(current[index].path);
      if (next.length && !next.some((image) => image.primary)) next[0] = { ...next[0], primary: true };
      return next;
    });
  }

  function updateIngredient(index, value) {
    setForm((previous) => ({
      ...previous,
      ingredients: previous.ingredients.map((ingredient, ingredientIndex) => ingredientIndex === index ? value : ingredient),
    }));
  }

  function toggleAllergen(allergen) {
    setForm((previous) => ({
      ...previous,
      allergens: previous.allergens.includes(allergen)
        ? previous.allergens.filter((item) => item !== allergen)
        : [...previous.allergens, allergen],
    }));
  }

  async function createMaster(event) {
    event.preventDefault();
    if (savingMaster) return;
    setSavingMaster(true);
    try {
      const { data } = await api.post(`/products/masters/${masterType}`, {
        name: masterName,
        ...(masterType === "subcategory" ? { categoryId: masterCategoryId } : {}),
      });
      const { data: nextMasters } = await api.get("/products/masters");
      setMasters(nextMasters);
      if (masterType === "category") setValue("categoryId", String(data.master.id));
      if (masterType === "subcategory") setValue("subcategoryId", String(data.master.id));
      if (masterType === "flavor") setValue("flavorId", String(data.master.id));
      if (masterType === "productType") setValue("productTypeId", String(data.master.id));
      setMasterName("");
      toast.success(data.message || "Master value added.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not add the master value.");
    } finally {
      setSavingMaster(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (readOnly || saving) return;
    const nextErrors = {};
    if (!form.productName.trim()) nextErrors.productName = "Product name is required.";
    if (!form.categoryId) nextErrors.categoryId = "Choose a category.";
    if (Number(form.offerAmount) > Number(form.mrp)) nextErrors.offerAmount = "Offer cannot exceed MRP.";
    if (Number(form.mrp) < 0 || Number(form.offerAmount) < 0 || Number(form.totalStock) < 0 || Number(form.minimumStock) < 0) {
      nextErrors.mrp = "Prices and stock cannot be negative.";
    }
    if (form.allergens.includes("Other") && !form.otherAllergen.trim()) nextErrors.otherAllergen = "Enter the custom allergen.";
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
      ingredients: form.ingredients.map((name) => name.trim()).filter(Boolean),
      images: imageManifest,
      primaryImageIndex: Math.max(0, images.findIndex((image) => image.primary)),
    };
    formData.append("product", JSON.stringify(payload));
    try {
      const response = editing
        ? await api.put(`/products/${id}`, formData)
        : await api.post("/products", formData);
      toast.success(response.data.message || (editing ? "Product updated." : "Product created."));
      navigate("/admin/products/all");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save the product.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="flex min-h-72 items-center justify-center"><div className="h-10 w-10 animate-spin rounded-full border-4 border-[#D4A017]/30 border-t-[#50066F]" /></div>;
  }

  const title = readOnly ? "Product details" : editing ? "Edit product" : "Add a product";

  return (
    <main className="mx-auto max-w-6xl space-y-6 pb-12">
      <header className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#3B075B] to-[#50066F] p-6 text-[#F8E7C2] shadow-lg sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Link to="/admin/products/all" aria-label="Back to products" className="rounded-xl border border-white/20 p-2 text-white transition hover:bg-white/10"><ArrowLeft size={19} /></Link>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D4A017]">MIC Monaco · Product management</p>
            <h1 className="mt-1 text-2xl font-extrabold">{title}</h1>
            <p className="mt-1 text-sm text-white/70">{form.productCode || "Product code is generated automatically"}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/products/all" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10">Cancel</Link>
          {!readOnly && (
            <button form="product-form" type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#D4A017] px-4 py-2.5 text-sm font-extrabold text-[#26033D] shadow transition hover:bg-[#FFD76A] disabled:opacity-60">
              <Save size={16} />{saving ? "Saving..." : editing ? "Update product" : "Save product"}
            </button>
          )}
        </div>
      </header>

      <form id="product-form" onSubmit={handleSubmit} className="space-y-5">
        <fieldset disabled={readOnly} className="space-y-5">
          <Section title="Basic information" description="Product identity and database-backed classifications.">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <TextField label="Product code" name="productCode" value={form.productCode} onChange={handleChange} placeholder="Generated on save (ICE001)" />
              <TextField label="Product name" name="productName" value={form.productName} onChange={handleChange} required placeholder="e.g. Belgian Chocolate" />
              <div>
                <SelectField label="Category" name="categoryId" value={form.categoryId} onChange={handleChange} items={masters.categories} required emptyLabel={masters.categories.length ? "Select category" : "No active categories in database"} />
                {errors.categoryId && <p className="mt-1 text-xs font-semibold text-red-600">{errors.categoryId}</p>}
              </div>
              <SelectField label="Subcategory" name="subcategoryId" value={form.subcategoryId} onChange={handleChange} items={subcategories} disabled={!form.categoryId} emptyLabel="Optional subcategory" />
              <SelectField label="Flavor" name="flavorId" value={form.flavorId} onChange={handleChange} items={masters.flavors} emptyLabel="Optional flavor" />
              <SelectField label="Product type" name="productTypeId" value={form.productTypeId} onChange={handleChange} items={masters.productTypes} emptyLabel="Optional product type" />
              <TextField label="Barcode" name="barcode" value={form.barcode} onChange={handleChange} placeholder="Enter barcode (optional)" />
              <SelectField label="Product status" name="status" value={form.status} onChange={handleChange} items={["Active", "Inactive"]} />
            </div>
            {!masters.categories.length && <p className="mt-3 text-xs text-amber-700">Add active categories, subcategories, flavors, and product types to the product master tables to populate these selectors.</p>}
          </Section>

          {!readOnly && (
            <details className="rounded-2xl border border-[#E9DFC5] bg-white p-5 shadow-sm sm:p-6">
              <summary className="cursor-pointer text-sm font-extrabold text-[#50066F]">Add a missing category, subcategory, flavor, or product type</summary>
              <div className="mt-4 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SelectField label="Master type" name="masterType" value={masterType} onChange={(event) => setMasterType(event.target.value)} items={[
                  { id: "category", name: "Category" },
                  { id: "subcategory", name: "Subcategory" },
                  { id: "flavor", name: "Flavor" },
                  { id: "productType", name: "Product type" },
                ]} />
                {masterType === "subcategory" && <SelectField label="Parent category" name="masterCategoryId" value={masterCategoryId} onChange={(event) => setMasterCategoryId(event.target.value)} items={masters.categories} required />}
                <label className="block">
                  <span className={labelClass}>Name</span>
                  <input className={fieldClass} value={masterName} maxLength="120" onChange={(event) => setMasterName(event.target.value)} placeholder={`New ${masterType}`} />
                </label>
                <button type="button" onClick={createMaster} disabled={savingMaster || !masterName.trim() || (masterType === "subcategory" && !masterCategoryId)} className="rounded-xl bg-[#50066F] px-4 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{savingMaster ? "Adding..." : "Add to database"}</button>
              </div>
            </details>
          )}

          <Section title="Descriptions">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block">
                <span className={labelClass}>Short description</span>
                <textarea className={fieldClass} rows="3" maxLength="500" value={form.shortDescription} onChange={(event) => setValue("shortDescription", event.target.value)} placeholder="A concise product summary" />
              </label>
              <label className="block">
                <span className={labelClass}>Product description</span>
                <textarea className={fieldClass} rows="3" maxLength="12000" value={form.description} onChange={(event) => setValue("description", event.target.value)} placeholder="Ingredients, texture, taste and serving details" />
              </label>
            </div>
          </Section>

          <Section title="Product images" description="JPG, JPEG, PNG or WEBP · up to 5 MB each · maximum 12 images.">
            <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D8C99E] bg-[#FFFCF5] p-5 text-center transition hover:border-[#D4A017]">
              <ImagePlus className="mb-2 text-[#8A5A00]" size={24} />
              <span className="text-sm font-bold text-[#3B075B]">Choose product images</span>
              <span className="mt-1 text-xs text-slate-500">The first image is primary by default; select a star to change it.</span>
              <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple onChange={handleImageSelect} className="sr-only" />
            </label>
            {images.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {images.map((image, index) => (
                  <div key={image.id || image.path} className={`group relative aspect-square overflow-hidden rounded-xl border-2 ${image.primary ? "border-[#D4A017]" : "border-[#E9DFC5]"}`}>
                    <img src={imageUrl(image.path)} alt={`Product image ${index + 1}`} className="h-full w-full object-cover" />
                    <button type="button" disabled={readOnly} title="Set as primary" onClick={() => choosePrimary(index)} className={`absolute left-2 top-2 rounded-full p-1.5 ${image.primary ? "bg-[#D4A017] text-[#26033D]" : "bg-black/45 text-white"}`}>
                      <Star size={15} fill={image.primary ? "currentColor" : "none"} />
                    </button>
                    {image.primary && <span className="absolute bottom-2 left-2 rounded-md bg-[#3B075B]/90 px-2 py-1 text-[10px] font-bold text-[#F8E7C2]">Primary</span>}
                    {!readOnly && <button type="button" title="Remove image" onClick={() => removeImage(index)} className="absolute right-2 top-2 rounded-full bg-red-600 p-1.5 text-white opacity-0 transition group-hover:opacity-100"><X size={14} /></button>}
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Net weight and pricing" description="Selling price and discount are recalculated automatically.">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <TextField label="Net weight" name="netWeight" type="number" min="0" step="0.001" value={form.netWeight} onChange={handleChange} required placeholder="0" />
              <SelectField label="Unit" name="weightUnit" value={form.weightUnit} onChange={handleChange} items={options.units} required />
              <TextField label="MRP (₹)" name="mrp" type="number" min="0" step="0.01" value={form.mrp} onChange={handleChange} required placeholder="0.00" />
              <TextField label="Offer amount (₹)" name="offerAmount" type="number" min="0" step="0.01" value={form.offerAmount} onChange={handleChange} required placeholder="0.00" />
              <div className="rounded-xl border border-[#E9DFC5] bg-[#FFFCF5] px-4 py-3">
                <p className={labelClass}>Selling price</p>
                <p className="mt-1.5 text-lg font-extrabold text-[#3B075B]">₹{sellingPrice.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-800">Discount</p>
                <p className="mt-1.5 text-lg font-extrabold text-emerald-700">{discountPercentage.toFixed(1)}%</p>
              </div>
            </div>
            {errors.offerAmount && <p className="mt-2 text-xs font-semibold text-red-600">{errors.offerAmount}</p>}
          </Section>

          <Section title="Ingredients and allergens">
            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <p className={labelClass}>Ingredients</p>
                <div className="mt-2 space-y-2">
                  {form.ingredients.map((ingredient, index) => (
                    <div key={`ingredient-${index}`} className="flex gap-2">
                      <input className={fieldClass} value={ingredient} maxLength="180" onChange={(event) => updateIngredient(index, event.target.value)} placeholder={`Ingredient ${index + 1}`} />
                      {!readOnly && <button type="button" onClick={() => setForm((previous) => ({ ...previous, ingredients: previous.ingredients.filter((_, itemIndex) => itemIndex !== index) }))} disabled={form.ingredients.length === 1} className="rounded-xl border border-[#E9DFC5] px-3 text-slate-500 disabled:opacity-30" aria-label="Remove ingredient"><Trash2 size={16} /></button>}
                    </div>
                  ))}
                  {!readOnly && <button type="button" onClick={() => setForm((previous) => ({ ...previous, ingredients: [...previous.ingredients, ""] }))} className="inline-flex items-center gap-2 rounded-lg px-2 py-2 text-sm font-bold text-[#50066F] hover:bg-[#50066F]/5"><Plus size={16} /> Add ingredient</button>}
                </div>
              </div>
              <div>
                <p className={labelClass}>Allergen information</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {options.allergens.map((allergen) => (
                    <label key={allergen} className="flex items-center gap-2 rounded-lg border border-[#E9DFC5] bg-[#FFFCF5] px-3 py-2.5 text-sm text-[#3B075B]">
                      <input type="checkbox" checked={form.allergens.includes(allergen)} onChange={() => toggleAllergen(allergen)} className="h-4 w-4 accent-[#50066F]" />
                      {allergen}
                    </label>
                  ))}
                </div>
                {form.allergens.includes("Other") && <TextField label="Custom allergen" name="otherAllergen" value={form.otherAllergen} onChange={handleChange} required placeholder="Specify allergen" />}
                {errors.otherAllergen && <p className="mt-1 text-xs font-semibold text-red-600">{errors.otherAllergen}</p>}
              </div>
            </div>
          </Section>

          <Section title="Website display settings">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Switch label="Featured product" checked={form.isFeatured} onChange={handleChange} />
              <Switch label="New arrival" checked={form.isNewArrival} onChange={handleChange} />
              <Switch label="Trending product" checked={form.isTrending} onChange={handleChange} />
              <Switch label="Offer product" checked={form.isOffer} onChange={handleChange} />
            </div>
          </Section>

          <Section title="Rating, storage and shelf life">
            <div className="grid gap-5 lg:grid-cols-[1fr_2fr]">
              <div>
                <p className={labelClass}>Rating</p>
                <div className="mt-2 flex items-center gap-1" role="radiogroup" aria-label="Product rating">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button key={rating} type="button" role="radio" aria-checked={Number(form.rating) === rating} disabled={readOnly} onClick={() => setValue("rating", rating)} className="p-1 text-[#D4A017] disabled:cursor-default">
                      <Star size={25} fill={Number(form.rating) >= rating ? "currentColor" : "none"} />
                    </button>
                  ))}
                  <span className="ml-2 text-sm font-semibold text-slate-600">{Number(form.rating) ? `${form.rating} / 5` : "Not rated"}</span>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <SelectField label="Storage type" name="storageType" value={form.storageType} onChange={handleChange} items={options.storageTypes} emptyLabel="Select storage type" />
                <TextField label="Temperature" name="storageTemperature" value={form.storageTemperature} onChange={handleChange} placeholder="e.g. -18°C" />
                <TextField label="Shelf life" name="shelfLife" type="number" min="0" step="0.1" value={form.shelfLife} onChange={handleChange} placeholder="Optional" />
                <SelectField label="Shelf life unit" name="shelfLifeUnit" value={form.shelfLifeUnit} onChange={handleChange} items={options.shelfLifeUnits} />
              </div>
            </div>
            <label className="mt-4 block">
              <span className={labelClass}>Storage instructions</span>
              <textarea className={fieldClass} rows="2" maxLength="2000" value={form.storageInstructions} onChange={(event) => setValue("storageInstructions", event.target.value)} placeholder="Keep frozen and avoid repeated thawing" />
            </label>
          </Section>

          <Section title="Stock management" description="Stock is stored at product level and can be extended with branch-wise inventory later.">
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField label="Total stock" name="totalStock" type="number" min="0" step="0.001" value={form.totalStock} onChange={handleChange} required />
              <TextField label="Minimum stock" name="minimumStock" type="number" min="0" step="0.001" value={form.minimumStock} onChange={handleChange} required />
            </div>
            {Number(form.totalStock) <= Number(form.minimumStock) && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">Low stock: quantity is at or below the minimum threshold.</p>}
          </Section>
        </fieldset>
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E9DFC5] bg-white p-4 sm:flex-row sm:items-center">
          <Link to="/admin/products/all" className="inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-50"><X size={16} /> Cancel</Link>
          <div className="flex gap-2">
            {readOnly && id && <Link to={`/admin/products/add/${id}`} className="rounded-xl bg-[#50066F] px-5 py-3 text-sm font-bold text-white">Edit product</Link>}
            {!readOnly && <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-5 py-3 text-sm font-extrabold text-[#26033D] disabled:opacity-60"><Save size={16} />{saving ? "Saving..." : editing ? "Update product" : "Save product"}</button>}
          </div>
        </div>
      </form>
      {readOnly && (
        <section className="grid gap-3 rounded-2xl border border-[#E9DFC5] bg-white p-5 text-xs text-slate-600 sm:grid-cols-2 lg:grid-cols-4">
          <p><span className="font-bold text-[#50066F]">Created:</span> {form.createdAt || "See product audit record"}</p>
          <p><span className="font-bold text-[#50066F]">Updated:</span> {form.updatedAt || "See product audit record"}</p>
          <p><span className="font-bold text-[#50066F]">Created by user ID:</span> {form.createdBy || "—"}</p>
          <p><span className="font-bold text-[#50066F]">Updated by user ID:</span> {form.updatedBy || "—"}</p>
        </section>
      )}
    </main>
  );
}
