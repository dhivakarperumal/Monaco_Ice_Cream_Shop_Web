import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CirclePlus, Eye, Pencil, Search, Trash2, RefreshCw, ChevronLeft, ChevronRight, IceCreamCone } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api";

const apiOrigin = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api\/?$/, "");
const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value) || 0);
const imageUrl = (path) => path ? `${apiOrigin}${path}` : "";

function StockBadge({ product }) {
  const low = Number(product.totalStock) <= Number(product.minimumStock);
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${low ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
      {low && <span className="mr-1">Low ·</span>}{Number(product.totalStock).toLocaleString("en-IN")}
    </span>
  );
}

export default function Allproducts({ basePath = "/admin/products" }) {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [masters, setMasters] = useState({ categories: [], flavors: [] });
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [flavorId, setFlavorId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    const timeout = window.setTimeout(() => setSearchTerm(search.trim()), 250);
    return () => window.clearTimeout(timeout);
  }, [search]);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data: payload } = await api.get("/products", {
        params: { page, pageSize, search: searchTerm, categoryId, flavorId, status },
      });
      if (!Array.isArray(payload.products)) throw new Error("Product API returned an invalid response.");
      setProducts(payload.products);
      setTotal(Number(payload.total) || 0);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not load products.");
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, searchTerm, categoryId, flavorId, status]);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  useEffect(() => {
    api.get("/products/masters")
      .then(({ data }) => setMasters(data))
      .catch((error) => toast.error(error.response?.data?.message || "Could not load product filters."));
  }, []);

  const visiblePages = useMemo(() => {
    const first = Math.max(1, Math.min(page - 2, totalPages - 4));
    return Array.from({ length: Math.min(5, totalPages) }, (_, index) => first + index);
  }, [page, totalPages]);

  async function deleteProduct(product) {
    if (!window.confirm(`Delete "${product.product_name}" (${product.product_code})? This also removes its images.`)) return;
    try {
      await api.delete(`/products/${product.id}`);
      toast.success("Product deleted.");
      if (products.length === 1 && page > 1) setPage((current) => current - 1);
      else await loadProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete product.");
    }
  }

  async function toggleStatus(product) {
    const nextStatus = product.status === "Active" ? "Inactive" : "Active";
    try {
      await api.patch(`/products/${product.id}/status`, { status: nextStatus });
      toast.success(`Product ${nextStatus.toLowerCase()}.`);
      await loadProducts();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update product status.");
    }
  }

  function clearFilters() {
    setSearch("");
    setCategoryId("");
    setFlavorId("");
    setStatus("");
    setPage(1);
  }

  return (
    <main className="mx-auto max-w-[1500px] space-y-6 pb-10">
      <header className="flex flex-col justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#3B075B] to-[#50066F] p-6 text-[#F8E7C2] shadow-lg sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/10 p-3 text-[#D4A017]"><IceCreamCone size={24} /></div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#D4A017]">MIC Monaco · Catalog</p>
            <h1 className="mt-1 text-2xl font-extrabold">Product management</h1>
            <p className="mt-1 text-sm text-white/70">Search, review and manage your ice cream products.</p>
          </div>
        </div>
        <button onClick={() => navigate(`${basePath}/add`)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-5 py-3 text-sm font-extrabold text-[#26033D] shadow transition hover:bg-[#FFD76A]">
          <CirclePlus size={18} /> Add product
        </button>
      </header>

      <section className="rounded-2xl border border-[#E9DFC5] bg-white p-4 shadow-sm sm:p-5">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-[minmax(220px,2fr)_1fr_1fr_1fr_auto_auto]">
          <label className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
            <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name, code or barcode" className="w-full rounded-xl border border-[#E9DFC5] py-3 pl-10 pr-3 text-sm text-[#321344] outline-none focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/20" />
          </label>
          <select value={categoryId} onChange={(event) => { setCategoryId(event.target.value); setPage(1); }} className="rounded-xl border border-[#E9DFC5] bg-white px-3 py-3 text-sm text-[#321344]">
            <option value="">All categories</option>
            {masters.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <select value={flavorId} onChange={(event) => { setFlavorId(event.target.value); setPage(1); }} className="rounded-xl border border-[#E9DFC5] bg-white px-3 py-3 text-sm text-[#321344]">
            <option value="">All flavors</option>
            {masters.flavors.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </select>
          <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="rounded-xl border border-[#E9DFC5] bg-white px-3 py-3 text-sm text-[#321344]">
            <option value="">All statuses</option><option value="Active">Active</option><option value="Inactive">Inactive</option>
          </select>
          <button onClick={clearFilters} className="rounded-xl border border-[#E9DFC5] px-4 py-3 text-sm font-bold text-[#50066F] hover:bg-[#FFFCF5]">Clear</button>
          <button onClick={loadProducts} disabled={loading} aria-label="Refresh products" className="rounded-xl border border-[#E9DFC5] px-4 py-3 text-[#50066F] hover:bg-[#FFFCF5] disabled:opacity-50"><RefreshCw className={loading ? "animate-spin" : ""} size={17} /></button>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[#E9DFC5] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#F0E9D8] px-5 py-4">
          <div><h2 className="font-extrabold text-[#3B075B]">Products <span className="ml-1 text-xs font-semibold text-slate-400">({total})</span></h2><p className="mt-1 text-xs text-slate-500">Page {page} of {totalPages}</p></div>
        </div>
        {loading ? (
          <div className="flex min-h-64 items-center justify-center"><div className="h-9 w-9 animate-spin rounded-full border-4 border-[#D4A017]/30 border-t-[#50066F]" /></div>
        ) : products.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1250px] text-left text-sm">
                <thead className="bg-[#FFFCF5] text-[10px] uppercase tracking-wider text-[#6E5B78]">
                  <tr>{["Product", "Category / flavor", "Net weight", "MRP", "Offer", "Selling price", "Stock", "Rating", "Status", "Actions"].map((heading) => <th key={heading} className="px-4 py-3 font-extrabold">{heading}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-[#F0E9D8]">
                  {products.map((product) => {
                    const primaryImage = product.images.find((image) => Number(image.isPrimary) === 1) || product.images[0];
                    return (
                      <tr key={product.id} className="transition hover:bg-[#FFFCF5]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F3EDF5]">
                              {primaryImage ? <img src={imageUrl(primaryImage.path)} alt={product.product_name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[#50066F]"><IceCreamCone size={19} /></div>}
                            </div>
                            <div><p className="font-bold text-[#321344]">{product.product_name}</p><p className="mt-0.5 text-xs font-semibold text-slate-500">{product.product_code}{product.barcode ? ` · ${product.barcode}` : ""}</p></div>
                          </div>
                        </td>
                        <td className="px-4 py-3"><p className="font-semibold text-slate-700">{product.category_name || "—"}</p><p className="mt-0.5 text-xs text-slate-500">{product.flavor_name || "No flavor"}</p></td>
                        <td className="px-4 py-3 font-medium text-slate-600">{Number(product.netWeight).toLocaleString("en-IN")} {product.weight_unit}</td>
                        <td className="px-4 py-3 text-slate-600">{money(product.mrp)}</td>
                        <td className="px-4 py-3 text-rose-700">{money(product.offerAmount)}</td>
                        <td className="px-4 py-3 font-extrabold text-[#50066F]">{money(product.sellingPrice)}</td>
                        <td className="px-4 py-3"><StockBadge product={product} /></td>
                        <td className="px-4 py-3"><span className="text-[#D4A017]">{"★".repeat(Math.round(Number(product.rating) || 0))}</span><span className="ml-1 text-xs text-slate-500">{Number(product.rating).toFixed(1)}</span></td>
                        <td className="px-4 py-3"><button onClick={() => toggleStatus(product)} className={`rounded-full px-3 py-1 text-xs font-bold ${product.status === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>{product.status}</button></td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button onClick={() => navigate(`${basePath}/view/${product.id}`)} title="View product" className="rounded-lg p-2 text-[#50066F] hover:bg-[#50066F]/10"><Eye size={16} /></button>
                            <button onClick={() => navigate(`${basePath}/add/${product.id}`)} title="Edit product" className="rounded-lg p-2 text-[#8A5A00] hover:bg-[#D4A017]/15"><Pencil size={16} /></button>
                            <button onClick={() => deleteProduct(product)} title="Delete product" className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 size={16} /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <footer className="flex flex-col items-center justify-between gap-3 border-t border-[#F0E9D8] px-5 py-4 sm:flex-row">
              <p className="text-xs text-slate-500">Showing {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} of {total} products</p>
              <div className="flex items-center gap-1">
                <button disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-lg border border-[#E9DFC5] p-2 text-[#50066F] disabled:opacity-40"><ChevronLeft size={16} /></button>
                {visiblePages.map((number) => <button key={number} onClick={() => setPage(number)} className={`h-9 min-w-9 rounded-lg px-2 text-sm font-bold ${page === number ? "bg-[#50066F] text-white" : "text-[#50066F] hover:bg-[#50066F]/10"}`}>{number}</button>)}
                <button disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)} className="rounded-lg border border-[#E9DFC5] p-2 text-[#50066F] disabled:opacity-40"><ChevronRight size={16} /></button>
              </div>
            </footer>
          </>
        ) : (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
            <div className="rounded-2xl bg-[#F3EDF5] p-4 text-[#50066F]"><IceCreamCone size={28} /></div>
            <h3 className="mt-4 font-extrabold text-[#3B075B]">No products found</h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">Add a product or adjust your filters. Categories and other options are loaded from product master tables.</p>
            <button onClick={() => navigate("/admin/products/add")} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#D4A017] px-4 py-2.5 text-sm font-extrabold text-[#26033D]"><CirclePlus size={16} /> Add product</button>
          </div>
        )}
      </section>
    </main>
  );
}
