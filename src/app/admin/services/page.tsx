"use client";

import React, { useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Clock, Sparkles, Package, Tag } from "lucide-react";
import { useSpa } from "@/context/SpaContext";
import {
  Button,
  Card,
  CircleAction,
  ConfirmDialog,
  Input,
  Modal,
  PillTabs,
  SearchField,
  Select,
  StatusBadge,
  Textarea,
  Toggle,
} from "@/components/ui/Primitives";
import { AccessDenied } from "@/components/layout/AccessDenied";
import { formatCurrency } from "@/lib/utils";
import type { ServiceCategory, ServicePackage, SpaService } from "@/types";

export default function ServicesPage() {
  const {
    state,
    can,
    addService,
    updateService,
    deleteService,
    addPackage,
    updatePackage,
    deletePackage,
    addServiceCategory,
    updateServiceCategory,
    deleteServiceCategory,
  } = useSpa();

  const [tab, setTab] = useState<"services" | "packages" | "categories">("services");
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");

  // Service modal
  const [srvModal, setSrvModal] = useState(false);
  const [editSrv, setEditSrv] = useState<SpaService | null>(null);
  const [srvName, setSrvName] = useState("");
  const [srvCat, setSrvCat] = useState("");
  const [srvDesc, setSrvDesc] = useState("");
  const [srvBenefits, setSrvBenefits] = useState("");
  const [srvDuration, setSrvDuration] = useState(60);
  const [srvPrice, setSrvPrice] = useState(2500);
  const [srvTaxable, setSrvTaxable] = useState(true);
  const [srvOnline, setSrvOnline] = useState(true);
  const [srvAvail, setSrvAvail] = useState(true);
  const [srvStaffIds, setSrvStaffIds] = useState<string[]>([]);
  const [srvImage, setSrvImage] = useState("");

  // Package modal
  const [pkgModal, setPkgModal] = useState(false);
  const [editPkg, setEditPkg] = useState<ServicePackage | null>(null);
  const [pkgName, setPkgName] = useState("");
  const [pkgDesc, setPkgDesc] = useState("");
  const [pkgServiceIds, setPkgServiceIds] = useState<string[]>([]);
  const [pkgPrice, setPkgPrice] = useState(4900);
  const [pkgOnline, setPkgOnline] = useState(true);
  const [pkgAvail, setPkgAvail] = useState(true);
  const [pkgStaffIds, setPkgStaffIds] = useState<string[]>([]);

  // Category modal
  const [catModal, setCatModal] = useState(false);
  const [editCat, setEditCat] = useState<ServiceCategory | null>(null);
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catColor, setCatColor] = useState("#c88a38");

  const [deleteTarget, setDeleteTarget] = useState<{ type: "service" | "package" | "category"; id: string; label: string } | null>(null);

  if (!can("services", "view")) return <AccessDenied moduleName="Services & Packages" />;

  const sym = state.settings.currencySymbol;
  const therapists = state.staff.filter((s) => s.designation !== "Receptionist");

  const filteredServices = useMemo(() => {
    return state.services.filter((s) => {
      const matchQ =
        !search.trim() ||
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.description.toLowerCase().includes(search.toLowerCase());
      const matchCat = catFilter === "all" || s.categoryId === catFilter;
      return matchQ && matchCat;
    });
  }, [state.services, search, catFilter]);

  const openAddSrv = () => {
    setEditSrv(null);
    setSrvName("");
    setSrvCat(state.serviceCategories[0]?.id ?? "");
    setSrvDesc("");
    setSrvBenefits("Deep relaxation\nImproved circulation");
    setSrvDuration(60);
    setSrvPrice(2500);
    setSrvTaxable(true);
    setSrvOnline(true);
    setSrvAvail(true);
    setSrvStaffIds(therapists.slice(0, 2).map((t) => t.id));
    setSrvImage("https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=900&q=80&auto=format&fit=crop");
    setSrvModal(true);
  };

  const openEditSrv = (s: SpaService) => {
    setEditSrv(s);
    setSrvName(s.name);
    setSrvCat(s.categoryId);
    setSrvDesc(s.description);
    setSrvBenefits(s.benefits.join("\n"));
    setSrvDuration(s.duration);
    setSrvPrice(s.price);
    setSrvTaxable(s.taxable);
    setSrvOnline(s.onlineBookingEnabled);
    setSrvAvail(s.available);
    setSrvStaffIds(s.eligibleStaffIds);
    setSrvImage(s.image);
    setSrvModal(true);
  };

  const saveSrv = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: srvName.trim(),
      categoryId: srvCat,
      description: srvDesc.trim(),
      benefits: srvBenefits.split("\n").map((b) => b.trim()).filter(Boolean),
      duration: Number(srvDuration),
      price: Number(srvPrice),
      taxable: srvTaxable,
      eligibleStaffIds: srvStaffIds,
      onlineBookingEnabled: srvOnline,
      available: srvAvail,
      image: srvImage.trim() || "https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=900&q=80&auto=format&fit=crop",
    };
    if (editSrv) {
      updateService(editSrv.id, payload);
      toast.success(`Updated "${payload.name}"`);
    } else {
      addService(payload);
      toast.success(`Added service "${payload.name}"`);
    }
    setSrvModal(false);
  };

  const openAddPkg = () => {
    setEditPkg(null);
    setPkgName("");
    setPkgDesc("");
    setPkgServiceIds(state.services.slice(0, 2).map((s) => s.id));
    setPkgPrice(4500);
    setPkgOnline(true);
    setPkgAvail(true);
    setPkgStaffIds(therapists.slice(0, 2).map((t) => t.id));
    setPkgModal(true);
  };

  const openEditPkg = (p: ServicePackage) => {
    setEditPkg(p);
    setPkgName(p.name);
    setPkgDesc(p.description);
    setPkgServiceIds(p.serviceIds);
    setPkgPrice(p.packagePrice);
    setPkgOnline(p.onlineBookingEnabled);
    setPkgAvail(p.available);
    setPkgStaffIds(p.eligibleStaffIds);
    setPkgModal(true);
  };

  const savePkg = (e: React.FormEvent) => {
    e.preventDefault();
    if (pkgServiceIds.length < 2) {
      toast.error("Include at least 2 services in a package.");
      return;
    }
    const duration = pkgServiceIds.reduce(
      (sum, id) => sum + (state.services.find((s) => s.id === id)?.duration ?? 60),
      0
    );
    const payload = {
      name: pkgName.trim(),
      description: pkgDesc.trim(),
      serviceIds: pkgServiceIds,
      packagePrice: Number(pkgPrice),
      duration,
      onlineBookingEnabled: pkgOnline,
      available: pkgAvail,
      eligibleStaffIds: pkgStaffIds,
      image: state.services.find((s) => s.id === pkgServiceIds[0])?.image ?? "https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=900&q=80&auto=format&fit=crop",
    };
    if (editPkg) {
      updatePackage(editPkg.id, payload);
      toast.success(`Updated package "${payload.name}"`);
    } else {
      addPackage(payload);
      toast.success(`Created package "${payload.name}"`);
    }
    setPkgModal(false);
  };

  const pkgIndividualTotal = pkgServiceIds.reduce(
    (sum, id) => sum + (state.services.find((s) => s.id === id)?.price ?? 0),
    0
  );

  const openAddCat = () => {
    setEditCat(null);
    setCatName("");
    setCatDesc("");
    setCatColor("#c88a38");
    setCatModal(true);
  };

  const saveCat = (e: React.FormEvent) => {
    e.preventDefault();
    if (editCat) {
      updateServiceCategory(editCat.id, { name: catName, description: catDesc, color: catColor });
      toast.success("Category updated");
    } else {
      addServiceCategory({ name: catName, description: catDesc, color: catColor });
      toast.success("Category added");
    }
    setCatModal(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillTabs
          active={tab}
          onChange={setTab}
          tabs={[
            { value: "services", label: "Spa Services", count: state.services.length },
            { value: "packages", label: "Service Packages", count: state.packages.length },
            { value: "categories", label: "Categories", count: state.serviceCategories.length },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2.5">
          {tab === "services" && (
            <>
              <SearchField value={search} onChange={setSearch} placeholder="Search services..." className="w-56" />
              <select
                value={catFilter}
                onChange={(e) => setCatFilter(e.target.value)}
                className="bg-white border border-[#e8e2d8] rounded-full px-4 py-2 text-xs font-medium text-[#5a5149] focus:outline-none"
              >
                <option value="all">All Categories</option>
                {state.serviceCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {can("services", "create") && (
                <Button onClick={openAddSrv}>
                  <Plus className="w-4 h-4" /> Add Service
                </Button>
              )}
            </>
          )}
          {tab === "packages" && can("services", "create") && (
            <Button onClick={openAddPkg}>
              <Plus className="w-4 h-4" /> Create Package
            </Button>
          )}
          {tab === "categories" && can("services", "create") && (
            <Button onClick={openAddCat}>
              <Plus className="w-4 h-4" /> Add Category
            </Button>
          )}
        </div>
      </div>

      {/* SERVICES GRID */}
      {tab === "services" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredServices.map((srv) => {
            const cat = state.serviceCategories.find((c) => c.id === srv.categoryId);
            const assignedNames = srv.eligibleStaffIds
              .map((id) => state.staff.find((s) => s.id === id)?.name.split(" ")[0])
              .filter(Boolean);
            return (
              <Card key={srv.id} className="overflow-hidden flex flex-col">
                <div className="relative h-44 bg-[#f5f3ee]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={srv.image} alt={srv.name} className="w-full h-full object-cover" />
                  <div className="absolute top-3 left-3 flex gap-1.5">
                    <span className="px-2.5 py-1 rounded-full bg-white/95 text-[#171412] text-[11px] font-semibold shadow-sm">
                      {cat?.name ?? "Spa"}
                    </span>
                    {!srv.available && <StatusBadge status="Inactive" />}
                  </div>
                  <div className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-[#16110d]/90 text-white text-xs font-bold">
                    {formatCurrency(srv.price, sym)}
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-[#171412]">{srv.name}</h3>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6f665d] shrink-0">
                        <Clock className="w-3 h-3" /> {srv.duration} min
                      </span>
                    </div>
                    <p className="text-xs text-[#6f665d] mt-1.5 line-clamp-2">{srv.description}</p>
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {assignedNames.map((n) => (
                        <span key={n} className="px-2 py-0.5 rounded-full bg-[#f5f3ee] text-[#5a5149] text-[10px] font-semibold">
                          {n}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="pt-3 border-t border-[#f0ece5] flex items-center justify-between gap-2">
                    <Toggle
                      checked={srv.onlineBookingEnabled}
                      onChange={(val) => {
                        updateService(srv.id, { onlineBookingEnabled: val });
                        toast.success(`Online booking ${val ? "enabled" : "disabled"} for ${srv.name}`);
                      }}
                      label="Online Booking"
                    />
                    <div className="flex gap-1.5">
                      {can("services", "edit") && (
                        <CircleAction tone="green" title="Edit Service" onClick={() => openEditSrv(srv)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </CircleAction>
                      )}
                      {can("services", "delete") && (
                        <CircleAction tone="rose" title="Delete Service" onClick={() => setDeleteTarget({ type: "service", id: srv.id, label: srv.name })}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </CircleAction>
                      )}
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* PACKAGES GRID */}
      {tab === "packages" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {state.packages.map((pkg) => {
            const indiv = pkg.serviceIds.reduce((s, id) => s + (state.services.find((x) => x.id === id)?.price ?? 0), 0);
            const savePct = indiv > 0 ? Math.round(((indiv - pkg.packagePrice) / indiv) * 100) : 0;
            return (
              <Card key={pkg.id} className="p-5 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-10 h-10 rounded-full bg-[#fdf4e8] text-[#c88a38] flex items-center justify-center">
                      <Package className="w-5 h-5" />
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold text-[#171412]">{formatCurrency(pkg.packagePrice, sym)}</div>
                      {savePct > 0 && (
                        <div className="text-[10px] font-bold text-[#2e8b57]">
                          Save {savePct}% (vs {formatCurrency(indiv, sym)})
                        </div>
                      )}
                    </div>
                  </div>
                  <h3 className="text-base font-bold text-[#171412] mt-3">{pkg.name}</h3>
                  <p className="text-xs text-[#6f665d] mt-1">{pkg.description}</p>
                  <div className="mt-3 space-y-1.5">
                    {pkg.serviceIds.map((sid) => {
                      const s = state.services.find((x) => x.id === sid);
                      return (
                        <div key={sid} className="flex items-center justify-between text-xs bg-[#faf8f4] px-3 py-1.5 rounded-lg">
                          <span className="font-medium text-[#171412] flex items-center gap-1.5">
                            <Sparkles className="w-3 h-3 text-[#c88a38]" /> {s?.name ?? "Service"}
                          </span>
                          <span className="text-[#9a9086]">{s?.duration ?? 0}m</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="pt-3 border-t border-[#f0ece5] flex items-center justify-between">
                  <Toggle
                    checked={pkg.onlineBookingEnabled}
                    onChange={(val) => updatePackage(pkg.id, { onlineBookingEnabled: val })}
                    label="Online"
                  />
                  <div className="flex gap-1.5">
                    {can("services", "edit") && (
                      <CircleAction tone="green" title="Edit Package" onClick={() => openEditPkg(pkg)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </CircleAction>
                    )}
                    {can("services", "delete") && (
                      <CircleAction tone="rose" title="Delete Package" onClick={() => setDeleteTarget({ type: "package", id: pkg.id, label: pkg.name })}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </CircleAction>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* CATEGORIES LIST */}
      {tab === "categories" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.serviceCategories.map((c) => {
            const count = state.services.filter((s) => s.categoryId === c.id).length;
            return (
              <Card key={c.id} className="p-5 flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white"
                    style={{ backgroundColor: c.color }}
                  >
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[#171412]">{c.name}</h4>
                    <p className="text-xs text-[#6f665d] mt-0.5">{c.description}</p>
                    <span className="inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#f5f3ee] text-[#6f665d]">
                      {count} service(s)
                    </span>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {can("services", "edit") && (
                    <CircleAction
                      tone="green"
                      title="Edit Category"
                      onClick={() => {
                        setEditCat(c);
                        setCatName(c.name);
                        setCatDesc(c.description);
                        setCatColor(c.color);
                        setCatModal(true);
                      }}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </CircleAction>
                  )}
                  {can("services", "delete") && (
                    <CircleAction tone="rose" title="Delete Category" onClick={() => setDeleteTarget({ type: "category", id: c.id, label: c.name })}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </CircleAction>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Service Modal */}
      <Modal open={srvModal} onClose={() => setSrvModal(false)} title={editSrv ? "Edit Spa Service" : "Add Spa Service"}>
        <form onSubmit={saveSrv} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Service Name *" value={srvName} onChange={(e) => setSrvName(e.target.value)} required />
            <Select label="Category" value={srvCat} onChange={(e) => setSrvCat(e.target.value)}>
              {state.serviceCategories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
            <Input label="Duration (minutes)" type="number" min={15} step={15} value={srvDuration} onChange={(e) => setSrvDuration(Number(e.target.value))} />
            <Input label={`Price (${sym})`} type="number" min={0} value={srvPrice} onChange={(e) => setSrvPrice(Number(e.target.value))} />
          </div>
          <Textarea label="Description" value={srvDesc} onChange={(e) => setSrvDesc(e.target.value)} />
          <Textarea label="Key Benefits (one per line)" value={srvBenefits} onChange={(e) => setSrvBenefits(e.target.value)} />
          <Input label="Cover Image URL" value={srvImage} onChange={(e) => setSrvImage(e.target.value)} />
          <div>
            <label className="block text-xs font-semibold text-[#5a5149] mb-2">Eligible Staff Members</label>
            <div className="flex flex-wrap gap-2">
              {therapists.map((t) => {
                const active = srvStaffIds.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSrvStaffIds((prev) => (prev.includes(t.id) ? prev.filter((x) => x !== t.id) : [...prev, t.id]))}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                      active ? "bg-[#16110d] text-white border-[#16110d]" : "bg-white text-[#6f665d] border-[#e6e0d6]"
                    }`}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="flex flex-wrap gap-5 pt-2">
            <Toggle checked={srvAvail} onChange={setSrvAvail} label="Service Available" />
            <Toggle checked={srvOnline} onChange={setSrvOnline} label="Enable Online Booking" />
            <Toggle checked={srvTaxable} onChange={setSrvTaxable} label="Taxable" />
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setSrvModal(false)}>Cancel</Button>
            <Button type="submit">{editSrv ? "Save Changes" : "Create Service"}</Button>
          </div>
        </form>
      </Modal>

      {/* Package Modal */}
      <Modal open={pkgModal} onClose={() => setPkgModal(false)} title={editPkg ? "Edit Package" : "Create Service Package"}>
        <form onSubmit={savePkg} className="space-y-4">
          <Input label="Package Name *" value={pkgName} onChange={(e) => setPkgName(e.target.value)} required />
          <Textarea label="Description" value={pkgDesc} onChange={(e) => setPkgDesc(e.target.value)} />
          <div>
            <label className="block text-xs font-semibold text-[#5a5149] mb-2">Included Services (select 2+)</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {state.services.map((s) => {
                const active = pkgServiceIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setPkgServiceIds((prev) => (prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id]))}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs cursor-pointer ${
                      active ? "bg-[#fdf4e8] border-[#c88a38] font-semibold" : "bg-white border-[#ebe5dc]"
                    }`}
                  >
                    <span>{s.name}</span>
                    <span>{formatCurrency(s.price, sym)}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 items-end">
            <Input label={`Package Price (${sym})`} type="number" min={0} value={pkgPrice} onChange={(e) => setPkgPrice(Number(e.target.value))} />
            <div className="p-3 rounded-xl bg-[#ebf6ee] text-xs text-[#256f45]">
              Individual Total: <b>{formatCurrency(pkgIndividualTotal, sym)}</b>
              {pkgIndividualTotal > pkgPrice && (
                <div>Customer Saves: <b>{formatCurrency(pkgIndividualTotal - pkgPrice, sym)}</b></div>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-5">
            <Toggle checked={pkgAvail} onChange={setPkgAvail} label="Active" />
            <Toggle checked={pkgOnline} onChange={setPkgOnline} label="Available Online" />
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setPkgModal(false)}>Cancel</Button>
            <Button type="submit">{editPkg ? "Save Package" : "Create Package"}</Button>
          </div>
        </form>
      </Modal>

      {/* Category Modal */}
      <Modal open={catModal} onClose={() => setCatModal(false)} title={editCat ? "Edit Category" : "Add Service Category"} maxWidth="max-w-md">
        <form onSubmit={saveCat} className="space-y-4">
          <Input label="Category Name *" value={catName} onChange={(e) => setCatName(e.target.value)} required />
          <Textarea label="Description" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
          <Input label="Accent Color" type="color" value={catColor} onChange={(e) => setCatColor(e.target.value)} className="h-11 p-1.5" />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#f0ece5]">
            <Button type="button" variant="secondary" onClick={() => setCatModal(false)}>Cancel</Button>
            <Button type="submit">{editCat ? "Update" : "Create"}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.type}`}
        message={`Remove "${deleteTarget?.label}" permanently?`}
        onConfirm={() => {
          if (!deleteTarget) return;
          if (deleteTarget.type === "service") deleteService(deleteTarget.id);
          if (deleteTarget.type === "package") deletePackage(deleteTarget.id);
          if (deleteTarget.type === "category") deleteServiceCategory(deleteTarget.id);
          toast.success(`Deleted "${deleteTarget.label}"`);
        }}
      />
    </div>
  );
}
