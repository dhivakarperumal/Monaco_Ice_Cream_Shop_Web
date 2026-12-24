import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, Check, ChevronLeft, ChevronRight, CirclePlus, Eye, ImagePlus,
  Pencil, Search, Tags, Trash2, X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api";

const apiOrigin = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");
const imageUrl = (path) => path ? `${apiOrigin}${path}` : "";
const listPath = "/admin/products/category";
const initialForm = () => ({
  categoryName: "",
  description: "",
  status: "Active",
  subcategories: [{ id: null, name: "" }],
});

const inputClass = "w-full rounded-xl border border-[#d9c7e4] bg-white px-3.5 py-2.5 text-sm text-[#321344] outline-none transition focus:border-[#50066F] focus:ring-2 focus:ring-[#50066F]/15 disabled:bg-[#f4eff7]";
const labelClass = "mb-1.5 block text-sm font-semibold text-[#452756]";
const cardClass = "rounded-2xl border border-[#eadff0] bg-white p-5 shadow-sm md:p-6";

function userLabel(id, name) {
  return name || (id ? `User #${id}` : "—");
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString("en-IN") : "—";
}

function CategoryForm({ categoryId, viewOnly, modal = false }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(Boolean(categoryId));
  const [saving, setSaving] = useState(false);
  const [category, setCategory] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [removeImage, setRemoveImage] = useState(false);

  useEffect(() => {
    if (!categoryId) return undefined;
    let active = true;
    api.get(`/categories/${categoryId}`)
      .then(({ data }) => {
        if (!active) return;
        setCategory(data);
        setForm({
          categoryName: data.category_name || "",
          description: data.description || "",
          status: data.status || "Active",
          subcategories: (data.subcategories || []).map((item) => ({
            id: item.id,
            name: item.subcategory_name || item.name || "",
          })),
        });
        setImagePreview(data.category_image || "");
      })
      .catch((error) => {
        toast.error(error.response?.data?.message || "Could not load category.");
        navigate(listPath, { replace: true });
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [categoryId, navigate]);

  useEffect(() => () => {
    if (imagePreview.startsWith("blob:")) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  const updateForm = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  function chooseImage(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Category images must be 5 MB or smaller.");
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setRemoveImage(false);
  }

  function clearImage() {
    setImageFile(null);
    setImagePreview("");
    setRemoveImage(Boolean(category?.category_image));
  }

  function updateSubcategory(index, field, value) {
    setForm((current) => ({
      ...current,
      subcategories: current.subcategories.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item),
    }));
  }

  function addSubcategory() {
    setForm((current) => ({
      ...current,
      subcategories: [...current.subcategories, { id: null, name: "" }],
    }));
  }

  function removeSubcategory(index) {
    setForm((current) => {
      const remaining = current.subcategories.filter((_item, itemIndex) => itemIndex !== index);
      return {
        ...current,
        subcategories: remaining.length ? remaining : [{ id: null, name: "" }],
      };
    });
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.categoryName.trim()) {
      toast.error("Category name is required.");
      return;
    }
    const subcategories = form.subcategories
      .filter((item) => item.name.trim())
      .map((item) => ({ id: item.id, name: item.name.trim() }));
    if (form.subcategories.some((item) => !item.name.trim() && item.id)) {
      toast.error("Enter a name for each subcategory or remove the empty row.");
      return;
    }

    const payload = {
      categoryName: form.categoryName.trim(),
      description: form.description,
      status: form.status,
      subcategories,
      removeImage,
    };
    const body = new FormData();
    body.append("category", JSON.stringify(payload));
    if (imageFile) body.append("image", imageFile);
    setSaving(true);
    try {
      if (categoryId) {
        await api.put(`/categories/${categoryId}`, body);
        toast.success("Category updated.");
      } else {
        await api.post("/categories", body);
        toast.success("Category created.");
      }
      navigate(listPath);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save category.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    const loader = <div className="p-8 text-center text-[#6e5879]">Loading category…</div>;
    return modal ? (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
        <div role="dialog" aria-modal="true" aria-label="Loading category" className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div className="bg-[#3B075B] px-6 py-4 text-sm font-bold uppercase tracking-wider text-[#D4A017]">Category Management</div>
          {loader}
        </div>
      </div>
    ) : loader;
  }

  const formContent = (
    <div className={`mx-auto space-y-5 ${modal ? "max-w-none px-5 pb-6 sm:px-8" : "max-w-5xl pb-8"}`}>
      <div className={`flex flex-wrap items-center justify-between gap-3 ${modal ? "-mx-5 rounded-t-2xl border-b-4 border-[#D4A017] bg-[#3B075B] px-5 py-4 sm:-mx-8 sm:px-8" : ""}`}>
        <div>
          {!modal && <button type="button" onClick={() => navigate(listPath)} className="mb-2 inline-flex items-center gap-2 text-sm font-semibold text-[#6c4a7c] hover:text-[#3B075B]">
            <ArrowLeft size={16} /> Categories
          </button>}
          {modal && <p className="mb-1 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#D4A017]">Category Management</p>}
          <div className="flex items-center gap-2">
            {modal && <Tags size={21} className="text-[#D4A017]" />}
            <h1 id="category-form-title" className={`text-2xl font-extrabold ${modal ? "text-[#F8E7C2]" : "text-[#321344]"}`}>{viewOnly ? "Category Details" : categoryId ? "Edit Category" : "Add Category"}</h1>
          </div>
          {!modal && <p className="mt-1 text-sm text-[#786485]">Manage category information and its subcategories.</p>}
        </div>
        {viewOnly ? (
          <button type="button" onClick={() => navigate(`${listPath}/${categoryId}/edit`)} className="inline-flex items-center gap-2 rounded-xl bg-[#3B075B] px-4 py-2.5 text-sm font-bold text-[#F8E7C2] hover:bg-[#50066F]">
            <Pencil size={16} /> Edit Category
          </button>
        ) : modal ? (
          <button type="button" onClick={() => navigate(listPath)} aria-label="Close category form" className="rounded-lg border border-[#eadff0]/50 p-2 text-[#F8E7C2] hover:bg-white/10">
            <X size={19} />
          </button>
        ) : null}
      </div>

      {viewOnly ? (
        <>
          <section className={cardClass}>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <h2 className="mb-4 text-lg font-bold text-[#3B075B]">Category Information</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Detail label="Category ID" value={category?.id} />
                  <Detail label="Category Code" value={category?.category_code} />
                  <Detail label="Category Name" value={category?.category_name} />
                  <Detail label="Status" value={category?.status} />
                  <Detail label="Description" value={category?.description || "—"} wide />
                  <div className="sm:col-span-2">
                    <p className={labelClass}>Category Image</p>
                    {category?.category_image
                      ? <img src={imageUrl(category.category_image)} alt={category.category_name} className="h-40 w-56 rounded-xl border border-[#eadff0] object-cover" />
                      : <p className="text-sm text-[#786485]">No category image.</p>}
                  </div>
                </div>
              </div>
            </div>
          </section>
          <section className={cardClass}>
            <h2 className="mb-4 text-lg font-bold text-[#3B075B]">Subcategories ({category?.subcategories?.length || 0})</h2>
            {category?.subcategories?.length ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-[#eadff0] text-xs uppercase tracking-wide text-[#786485]">
                    <tr><th className="px-3 py-3">Subcategory Name</th></tr>
                  </thead>
                  <tbody>{category.subcategories.map((item) => (
                    <tr key={item.id} className="border-b border-[#f1eaf4] last:border-0">
                      <td className="px-3 py-3 font-semibold text-[#321344]">{item.subcategory_name || item.name}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            ) : <p className="text-sm text-[#786485]">No subcategories added.</p>}
          </section>
          <section className={`${cardClass} grid gap-4 sm:grid-cols-2`}>
            <Detail label="Created At" value={formatDate(category?.created_at)} />
            <Detail label="Created By" value={userLabel(category?.created_by, category?.created_by_name)} />
            <Detail label="Updated At" value={formatDate(category?.updated_at)} />
            <Detail label="Updated By" value={userLabel(category?.updated_by, category?.updated_by_name)} />
          </section>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <section className={modal ? "space-y-5" : cardClass}>
            <h2 className="mb-5 text-lg font-bold text-[#3B075B]">Category Information</h2>
            {categoryId && <div className="mb-4 grid gap-4 sm:grid-cols-2"><Detail label="Category ID" value={category?.id} /><Detail label="Category Code" value={category?.category_code} /></div>}
            <div className="grid gap-4 sm:grid-cols-2">
              <label>
                <span className={labelClass}>Category Name <span className="text-red-600">*</span></span>
                <input className={inputClass} value={form.categoryName} placeholder="Enter category name" maxLength={150} onChange={(event) => updateForm("categoryName", event.target.value)} required />
              </label>
              {form.subcategories.map((item, index) => (
                <div key={item.id || index} className={index > 0 ? "sm:col-span-2" : ""}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor={`subcategory-name-${item.id || index}`} className={labelClass}>Subcategory Name</label>
                    {index === 0 && <button type="button" onClick={addSubcategory} title="Add subcategory" aria-label="Add subcategory" className="rounded-md p-0.5 text-[#50066F] hover:bg-[#f8f2fb]"><CirclePlus size={19} /></button>}
                  </div>
                  <div className="flex items-center gap-2">
                    <input id={`subcategory-name-${item.id || index}`} className={inputClass} value={item.name} placeholder="Enter subcategory name" maxLength={150} onChange={(event) => updateSubcategory(index, "name", event.target.value)} />
                    <button type="button" onClick={() => removeSubcategory(index)} aria-label={`Remove subcategory ${index + 1}`} className="shrink-0 rounded-lg border border-red-200 p-2.5 text-red-600 hover:bg-red-50"><Trash2 size={17} /></button>
                  </div>
                </div>
              ))}
              <label>
                <span className={labelClass}>Description</span>
                <textarea className={`${inputClass} min-h-2 resize-y`} value={form.description} placeholder="Enter category description" maxLength={12000} onChange={(event) => updateForm("description", event.target.value)} />
              </label>
              <label>
                <span className={labelClass}>Status</span>
                <select className={inputClass} value={form.status} onChange={(event) => updateForm("status", event.target.value)}>
                  <option>Active</option><option>Inactive</option>
                </select>
              </label>
              <div className="w-full sm:col-span-2">
                <span className={labelClass}>Category Image <span className="font-normal text-[#786485]">(JPG, PNG, WEBP · up to 5 MB)</span></span>
                <div className="flex w-full flex-col items-start gap-3">
                  {imagePreview ? (
                    <div className="relative w-full">
                      <img src={imagePreview.startsWith("blob:") ? imagePreview : imageUrl(imagePreview)} alt="Category preview" className="h-48 w-full rounded-xl border border-[#eadff0] bg-[#fbf8fc] object-contain" />
                      <button type="button" onClick={clearImage} aria-label="Remove category image" className="absolute -right-2 -top-2 rounded-full bg-red-600 p-1.5 text-white shadow"><X size={15} /></button>
                    </div>
                  ) : (
                    <label className="flex h-36 w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#d9c7e4] bg-[#fbf8fc] text-[#725d7d] hover:border-[#50066F]">
                      <ImagePlus size={25} /><span className="mt-2 text-sm font-semibold">Choose image</span>
                      <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={chooseImage} className="sr-only" />
                    </label>
                  )}
                  {imagePreview && <label className="cursor-pointer rounded-lg border border-[#d9c7e4] px-3 py-2 text-sm font-semibold text-[#50066F] hover:bg-[#f8f2fb]">Replace image<input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={chooseImage} className="sr-only" /></label>}
                </div>
              </div>
            </div>
          </section>

          {category && (
            <section className={modal ? "grid gap-4 border-t border-[#eadff0] pt-4 sm:grid-cols-2" : `${cardClass} grid gap-4 sm:grid-cols-2`}>
              <Detail label="Created At" value={formatDate(category.created_at)} />
              <Detail label="Created By" value={userLabel(category.created_by, category.created_by_name)} />
              <Detail label="Updated At" value={formatDate(category.updated_at)} />
              <Detail label="Updated By" value={userLabel(category.updated_by, category.updated_by_name)} />
            </section>
          )}
          <div className={`flex flex-wrap justify-end gap-3 ${modal ? "rounded-xl border border-[#eadff0] bg-[#f4eff7] p-4" : ""}`}>
            <button type="button" onClick={() => navigate(listPath)} className="rounded-xl border border-[#d9c7e4] px-5 py-2.5 text-sm font-bold text-[#563b65] hover:bg-[#f8f2fb]">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#3B075B] px-5 py-2.5 text-sm font-bold text-[#F8E7C2] hover:bg-[#50066F] disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? "Saving…" : <><Check size={17} /> {categoryId ? "Update Category" : "Save Category"}</>}
            </button>
          </div>
        </form>
      )}
    </div>
  );

  if (!modal) return formContent;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-6">
      <div role="dialog" aria-modal="true" aria-labelledby="category-form-title" className="max-h-[94vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {formContent}
      </div>
    </div>
  );
}

function Detail({ label, value, wide = false }) {
  return <div className={wide ? "sm:col-span-2" : ""}><p className="text-xs font-bold uppercase tracking-wide text-[#897695]">{label}</p><p className="mt-1 break-words text-sm font-semibold text-[#321344]">{value || "—"}</p></div>;
}

function CategoryList() {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const pageSize = 10;
  const filtered = useMemo(() => categories.filter((item) => {
    const term = search.trim().toLowerCase();
    const matchesTerm = !term || [item.category_name, item.category_code, item.description].some((value) => String(value || "").toLowerCase().includes(term));
    return matchesTerm && (!status || item.status === status);
  }), [categories, search, status]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const currentItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  useEffect(() => {
    let active = true;
    api.get("/categories")
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error("Category API returned an invalid response.");
        if (active) setCategories(data);
      })
      .catch((error) => {
        if (active) toast.error(error.response?.data?.message || error.message || "Could not load categories.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function reloadCategories() {
    try {
      const { data } = await api.get("/categories");
      if (!Array.isArray(data)) throw new Error("Category API returned an invalid response.");
      setCategories(data);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }

  async function deleteCategory(category) {
    if (!window.confirm(`Delete "${category.category_name}"? This also removes its subcategories and image.`)) return;
    try {
      await api.delete(`/categories/${category.id}`);
      toast.success("Category deleted.");
      setLoading(true);
      await reloadCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete category.");
    }
  }

  async function toggleStatus(category) {
    const nextStatus = category.status === "Active" ? "Inactive" : "Active";
    try {
      await api.patch(`/categories/${category.id}/status`, { status: nextStatus });
      toast.success(`Category ${nextStatus.toLowerCase()}.`);
      setLoading(true);
      await reloadCategories();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update category status.");
    }
  }

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold text-[#321344]">Categories</h1><p className="mt-1 text-sm text-[#786485]">Manage product categories, images and subcategories.</p></div>
        <button type="button" onClick={() => navigate(`${listPath}/add`)} className="inline-flex items-center gap-2 rounded-xl bg-[#3B075B] px-4 py-2.5 text-sm font-bold text-[#F8E7C2] hover:bg-[#50066F]"><CirclePlus size={17} /> Add Category</button>
      </div>

      <section className={cardClass}>
        <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_200px]">
          <label className="relative"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#897695]" /><input className={`${inputClass} pl-10`} value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name, code or description" /></label>
          <select className={inputClass} value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">All statuses</option><option>Active</option><option>Inactive</option></select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="border-b border-[#eadff0] bg-[#fbf8fc] text-xs uppercase tracking-wide text-[#786485]">
              <tr><th className="px-3 py-3">Image</th><th className="px-3 py-3">ID / Code</th><th className="px-3 py-3">Category Name</th><th className="px-3 py-3">Subcategories</th><th className="px-3 py-3">Created By / At</th><th className="px-3 py-3">Updated By / At</th><th className="px-3 py-3">Status</th><th className="px-3 py-3">Actions</th></tr>
            </thead>
            <tbody>
              {loading ? <tr><td colSpan="8" className="px-3 py-10 text-center text-[#786485]">Loading categories…</td></tr>
                : currentItems.length === 0 ? <tr><td colSpan="8" className="px-3 py-10 text-center text-[#786485]">No categories found.</td></tr>
                  : currentItems.map((category) => (
                    <tr key={category.id} className="border-b border-[#f1eaf4] last:border-0 hover:bg-[#fdfbfe]">
                      <td className="px-3 py-3">{category.category_image ? <img src={imageUrl(category.category_image)} alt="" className="h-12 w-14 rounded-lg object-cover" /> : <span className="flex h-12 w-14 items-center justify-center rounded-lg bg-[#f4eff7] text-[#9b87a6]"><ImagePlus size={18} /></span>}</td>
                      <td className="px-3 py-3"><div className="font-bold text-[#321344]">#{category.id}</div><div className="text-xs text-[#786485]">{category.category_code}</div></td>
                      <td className="px-3 py-3 font-semibold text-[#321344]">{category.category_name}</td>
                      <td className="px-3 py-3">{Number(category.total_subcategories) || 0}</td>
                      <td className="px-3 py-3"><div>{userLabel(category.created_by, category.created_by_name)}</div><div className="text-xs text-[#897695]">{formatDate(category.created_at)}</div></td>
                      <td className="px-3 py-3"><div>{userLabel(category.updated_by, category.updated_by_name)}</div><div className="text-xs text-[#897695]">{formatDate(category.updated_at)}</div></td>
                      <td className="px-3 py-3"><button type="button" onClick={() => toggleStatus(category)} className={`rounded-full px-2.5 py-1 text-xs font-bold ${category.status === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>{category.status}</button></td>
                      <td className="px-3 py-3"><div className="flex items-center gap-1">
                        <button type="button" title="View" onClick={() => navigate(`${listPath}/${category.id}/view`)} className="rounded-lg p-2 text-[#50066F] hover:bg-[#f3eaf7]"><Eye size={17} /></button>
                        <button type="button" title="Edit" onClick={() => navigate(`${listPath}/${category.id}/edit`)} className="rounded-lg p-2 text-[#50066F] hover:bg-[#f3eaf7]"><Pencil size={17} /></button>
                        <button type="button" title="Delete" onClick={() => deleteCategory(category)} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={17} /></button>
                      </div></td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-[#786485]">
          <span>{filtered.length ? `Showing ${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filtered.length)} of ${filtered.length}` : "0 categories"}</span>
          <div className="flex items-center gap-2">
            <button type="button" disabled={currentPage <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-[#eadff0] p-2 disabled:opacity-40"><ChevronLeft size={17} /></button>
            <span>Page {currentPage} of {pageCount}</span>
            <button type="button" disabled={currentPage >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} className="rounded-lg border border-[#eadff0] p-2 disabled:opacity-40"><ChevronRight size={17} /></button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function Category() {
  const { id, action } = useParams();
  if (!id && !action) return <CategoryList />;
  if (action === "view") return <CategoryForm categoryId={id} viewOnly />;
  return (
    <>
      <CategoryList />
      <CategoryForm categoryId={id} viewOnly={false} modal />
    </>
  );
}
