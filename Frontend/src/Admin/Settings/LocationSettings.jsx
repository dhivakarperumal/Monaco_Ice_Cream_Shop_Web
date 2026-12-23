import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import { FiArrowLeft, FiMapPin, FiSave } from "react-icons/fi";
import api from "../../api";
import { fetchCurrentAddressDetails } from "../../utils/geolocation";

const EMPTY_LOCATION = {
  city: "",
  state: "",
  pincode: "",
  latitude: "",
  longitude: "",
};

const LocationSettings = () => {
  const [address, setAddress] = useState("");
  const [shopLocation, setShopLocation] = useState(EMPTY_LOCATION);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fetchingLocation, setFetchingLocation] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get("/receipt-settings")
      .then(({ data }) => {
        if (active) {
          setSettings(data);
          setAddress(data.address || "");
          setShopLocation({ ...EMPTY_LOCATION, ...(data.shopLocation || {}) });
        }
      })
      .catch((error) => {
        console.error("Failed to load shop location:", error);
        toast.error(error.response?.data?.message || "Could not load shop location.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const fetchLiveLocation = async () => {
    setFetchingLocation(true);
    try {
      const details = await fetchCurrentAddressDetails();
      const latitude = String(details.latitude);
      const longitude = String(details.longitude);
      const coordinateLabel = `${Number(latitude).toFixed(4)}, ${Number(longitude).toFixed(4)}`;
      const addressDetails = details.address === coordinateLabel ? "" : details.address || "";

      setAddress(addressDetails);
      setShopLocation({
        city: details.city || "",
        state: details.state || "",
        pincode: details.pinCode || "",
        latitude,
        longitude,
      });

      if (!addressDetails && !details.city && !details.state && !details.pinCode) {
        toast.error("Coordinates were found, but the address lookup failed. Enter the address manually.");
      } else if (!addressDetails || !details.city || !details.state || !details.pinCode) {
        toast.error("Location found. Review the address and fill any missing details.");
      } else {
        toast.success("Shop address and location details fetched.");
      }
    } catch (error) {
      console.error("Failed to fetch live shop address:", error);
      toast.error(error.message || "Could not fetch your live address.");
    } finally {
      setFetchingLocation(false);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!settings || saving) return;

    setSaving(true);
    try {
      const { data } = await api.put("/receipt-settings", {
        ...settings,
        address: address.trim(),
        shopLocation,
      });
      setSettings(data);
      setAddress(data.address || "");
      setShopLocation({ ...EMPTY_LOCATION, ...(data.shopLocation || {}) });
      toast.success("Shop location saved.");
    } catch (error) {
      console.error("Failed to save shop location:", error);
      toast.error(error.response?.data?.message || "Could not save shop location.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="rounded-2xl border border-[#E2E8E5] bg-gradient-to-r from-[#002F28] via-[#004D40] to-[#0F766E] p-6 text-white shadow-sm">
        <Link
          to="/admin/settings"
          className="inline-flex items-center gap-2 text-xs font-bold text-emerald-100/80 transition hover:text-white"
        >
          <FiArrowLeft /> Back to Settings
        </Link>
        <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#F5C45E]">
          Shop Details
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight">Shop Location</h1>
        <p className="mt-1 text-sm text-emerald-100/85">
          Add your shop address and location details.
        </p>
      </div>

      <section className="rounded-2xl border border-[#E2E8E5] bg-white p-6 shadow-xs">
        {loading ? (
          <p className="py-8 text-center text-sm font-semibold text-slate-500" role="status">
            Loading shop location...
          </p>
        ) : settings ? (
          <form onSubmit={handleSave} className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-lg text-[#004D40]">
                <FiMapPin />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-slate-800">Current Shop Address</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Fetch the address, city, state, PIN code, and coordinates from your current location.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-bold text-slate-600">
                Shop Name
                <input
                  readOnly
                  value={settings.businessName || ""}
                  className="mt-2 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-medium text-slate-700 outline-none"
                />
              </label>

              <label className="block text-xs font-bold text-slate-600 sm:col-span-2">
                Shop Address
                <textarea
                  required
                  rows={4}
                  maxLength={400}
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="Enter your shop's full address"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm font-medium text-slate-800 outline-none focus:border-[#004D40] focus:bg-white"
                />
              </label>

              <label className="block text-xs font-bold text-slate-600">
                City
                <input
                  type="text"
                  maxLength={100}
                  value={shopLocation.city}
                  onChange={(event) => setShopLocation((current) => ({ ...current, city: event.target.value }))}
                  placeholder="Enter city"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-[#004D40] focus:bg-white"
                />
              </label>

              <label className="block text-xs font-bold text-slate-600">
                State
                <input
                  type="text"
                  maxLength={100}
                  value={shopLocation.state}
                  onChange={(event) => setShopLocation((current) => ({ ...current, state: event.target.value }))}
                  placeholder="Enter state"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-[#004D40] focus:bg-white"
                />
              </label>

              <label className="block text-xs font-bold text-slate-600">
                PIN Code
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={16}
                  value={shopLocation.pincode}
                  onChange={(event) => setShopLocation((current) => ({ ...current, pincode: event.target.value }))}
                  placeholder="Enter PIN code"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-[#004D40] focus:bg-white"
                />
              </label>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={fetchLiveLocation}
                  disabled={fetchingLocation}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#004D40] px-4 py-2.5 text-xs font-extrabold text-[#004D40] transition hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <FiMapPin />
                  {fetchingLocation ? "Fetching address..." : "Fetch Current Address"}
                </button>
              </div>

              <label className="block text-xs font-bold text-slate-600">
                Latitude
                <input
                  type="number"
                  min="-90"
                  max="90"
                  step="any"
                  value={shopLocation.latitude}
                  onChange={(event) => setShopLocation((current) => ({ ...current, latitude: event.target.value }))}
                  placeholder="e.g. 13.0827"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-[#004D40] focus:bg-white"
                />
              </label>

              <label className="block text-xs font-bold text-slate-600">
                Longitude
                <input
                  type="number"
                  min="-180"
                  max="180"
                  step="any"
                  value={shopLocation.longitude}
                  onChange={(event) => setShopLocation((current) => ({ ...current, longitude: event.target.value }))}
                  placeholder="e.g. 80.2707"
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-[#004D40] focus:bg-white"
                />
              </label>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Address lookup sends your current coordinates to OpenStreetMap and BigDataCloud to find nearby address details.
            </p>

            <div className="flex justify-end border-t border-slate-100 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#004D40] px-6 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#002F28] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <FiSave />
                {saving ? "Saving..." : "Save Shop Location"}
              </button>
            </div>
          </form>
        ) : (
          <div className="py-8 text-center" role="alert">
            <p className="text-sm font-semibold text-rose-700">Unable to load shop location.</p>
            <Link
              to="/admin/settings"
              className="mt-3 inline-flex text-xs font-extrabold text-emerald-800 hover:underline"
            >
              Back to Settings
            </Link>
          </div>
        )}
      </section>
    </div>
  );
};

export default LocationSettings;
