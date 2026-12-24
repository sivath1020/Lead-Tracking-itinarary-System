"use client";

import { useState, useEffect, useMemo, Suspense } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, ExternalLink, X } from "lucide-react";
import SearchableMasterSelect from "@/app/components/SearchableMasterSelect";
import { HOTEL_CATEGORIES, filterMasterOptionsByDestination, type MasterEntry } from "@/app/lib/itineraryMasterData";
import { useToast } from "@/app/components/ToastProvider";
import { GROUP_TYPES } from "@/app/lib/groupTypes";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { cleanLeadPhoneInput, leadPhoneHint, leadPhonePattern, limitLeadPhoneInput } from "@/app/lib/leadPhoneInput";
import { getLeadListRouteForRole } from "../../../lib/navigation";

function NewLeadForm() {
  const { success, error: toastError, warning } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const metaLeadId = searchParams.get("metaLeadId");

  const [assignedMetaInfo, setAssignedMetaInfo] = useState<{
    campaignLabel: string;
    formId: string;
    lastThreeDigits: string;
    status: string;
  } | null>(null);
  const [duplicateLead, setDuplicateLead] = useState<{
    id: string;
    lead_number: string;
    status: string;
    customer_name: string;
    phone: string;
    destination: string | null;
    created_at: string;
    branch_name: string | null;
    employee_name: string | null;
    team_leader_name: string | null;
  } | null>(null);
  
  // Basic Info
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  
  const [destination, setDestination] = useState("");
  const [destinationType, setDestinationType] = useState("");
  const [departureCity, setDepartureCity] = useState("");
  const [customerLocation, setCustomerLocation] = useState("");
  const [travelDate, setTravelDate] = useState("");
  const [hotelCategory, setHotelCategory] = useState("");
  const [hotelPreference, setHotelPreference] = useState("");
  const [seasonType, setSeasonType] = useState("");
  const [vehiclePreference, setVehiclePreference] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");
  const [dropLocation, setDropLocation] = useState("");
  const [adults, setAdults] = useState("2");
  const [children, setChildren] = useState("0");
  const [childAges, setChildAges] = useState<string[]>([]);
  
  // Dropdowns
  const [groupType, setGroupType] = useState("");
  const [leadSource, setLeadSource] = useState("");
  const [priority, setPriority] = useState("");
  
  // Assignment
  const [branchId, setBranchId] = useState("");
  const [teamLeaderId, setTeamLeaderId] = useState("");
  const [employeeId, setEmployeeId] = useState("");
  
  // Admin Remark
  const [adminRemark, setAdminRemark] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Dynamic Data
  const [branches, setBranches] = useState<any[]>([]);
  const [teamLeaders, setTeamLeaders] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [masterEntries, setMasterEntries] = useState<MasterEntry[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const newLeadDraftKey = metaLeadId ? `new_lead_draft_${metaLeadId}` : "new_lead_draft";
  const [draftLoaded, setDraftLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(newLeadDraftKey);
      if (raw) {
        const d = JSON.parse(raw);
        if (typeof d.customerName === "string") setCustomerName(d.customerName);
        if (typeof d.phone === "string") setPhone(d.phone);
        if (typeof d.whatsapp === "string") setWhatsapp(d.whatsapp);
        if (typeof d.email === "string") setEmail(d.email);
        if (typeof d.destination === "string") setDestination(d.destination);
        if (typeof d.destinationType === "string") setDestinationType(d.destinationType);
        if (typeof d.departureCity === "string") setDepartureCity(d.departureCity);
        if (typeof d.customerLocation === "string") setCustomerLocation(d.customerLocation);
        if (typeof d.travelDate === "string") setTravelDate(d.travelDate);
        if (typeof d.hotelCategory === "string") setHotelCategory(d.hotelCategory);
        if (typeof d.hotelPreference === "string") setHotelPreference(d.hotelPreference);
        if (typeof d.seasonType === "string") setSeasonType(d.seasonType);
        if (typeof d.vehiclePreference === "string") setVehiclePreference(d.vehiclePreference);
        if (typeof d.pickupLocation === "string") setPickupLocation(d.pickupLocation);
        if (typeof d.dropLocation === "string") setDropLocation(d.dropLocation);
        if (typeof d.adults === "string") setAdults(d.adults);
        if (typeof d.children === "string") setChildren(d.children);
        if (Array.isArray(d.childAges)) setChildAges(d.childAges);
        if (typeof d.groupType === "string") setGroupType(d.groupType);
        if (typeof d.leadSource === "string") setLeadSource(d.leadSource);
        if (typeof d.priority === "string") setPriority(d.priority);
        if (typeof d.branchId === "string") setBranchId(d.branchId);
        if (typeof d.teamLeaderId === "string") setTeamLeaderId(d.teamLeaderId);
        if (typeof d.employeeId === "string") setEmployeeId(d.employeeId);
        if (typeof d.adminRemark === "string") setAdminRemark(d.adminRemark);
      }
    } catch {
      // ignore storage errors
    } finally {
      setDraftLoaded(true);
    }
  }, [newLeadDraftKey]);

  useEffect(() => {
    if (!draftLoaded) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          newLeadDraftKey,
          JSON.stringify({
            customerName,
            phone,
            whatsapp,
            email,
            destination,
            destinationType,
            departureCity,
            customerLocation,
            travelDate,
            hotelCategory,
            hotelPreference,
            seasonType,
            vehiclePreference,
            pickupLocation,
            dropLocation,
            adults,
            children,
            childAges,
            groupType,
            leadSource,
            priority,
            branchId,
            teamLeaderId,
            employeeId,
            adminRemark,
          })
        );
      } catch {
        // ignore storage errors
      }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [
    draftLoaded,
    newLeadDraftKey,
    customerName,
    phone,
    whatsapp,
    email,
    destination,
    destinationType,
    departureCity,
    customerLocation,
    travelDate,
    hotelCategory,
    hotelPreference,
    seasonType,
    vehiclePreference,
    pickupLocation,
    dropLocation,
    adults,
    children,
    childAges,
    groupType,
    leadSource,
    priority,
    branchId,
    teamLeaderId,
    employeeId,
    adminRemark,
  ]);

  // Load Meta Lead info if metaLeadId is provided
  useEffect(() => {
    if (!metaLeadId) return;

    fetch(`/api/unassigned-leads/${metaLeadId}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) {
          warning(data.error);
          return;
        }
        const lead = data.lead;
        if (!lead) return;

        if (lead.status === "ASSIGNED") {
          warning("Notice: This Meta lead has already been assigned.");
        }

        setAssignedMetaInfo({
          campaignLabel: lead.campaign_label || "Meta Ads",
          formId: lead.form_id || "—",
          lastThreeDigits: lead.last_three_digits || "—",
          status: lead.status
        });

        if (lead.customer_name) setCustomerName(lead.customer_name);
        if (lead.phone_number) setPhone(cleanLeadPhoneInput(lead.phone_number));
        if (lead.email) setEmail(lead.email);
        if (lead.destination) setDestination(lead.destination);
        setLeadSource("Meta Ads");

        if (Array.isArray(lead.raw_form_data)) {
          const findVal = (keywords: string[]) => {
            for (const kw of keywords) {
              const f = lead.raw_form_data.find((item: any) => 
                item.name?.toLowerCase().includes(kw) || item.label?.toLowerCase().includes(kw)
              );
              if (f && f.value) return String(f.value).trim();
            }
            return "";
          };

          const whatsappVal = findVal(["whatsapp"]);
          if (whatsappVal) setWhatsapp(cleanLeadPhoneInput(whatsappVal));

          const cityVal = findVal(["departure", "city"]);
          if (cityVal) setDepartureCity(cityVal);

          const adultsVal = findVal(["adult"]);
          if (adultsVal) {
            const num = parseInt(adultsVal.replace(/[^0-9]/g, ""), 10);
            if (!isNaN(num) && num > 0) setAdults(num.toString());
          }

          const childrenVal = findVal(["children", "child"]);
          if (childrenVal) {
            const num = parseInt(childrenVal.replace(/[^0-9]/g, ""), 10);
            if (!isNaN(num) && num >= 0) setChildren(num.toString());
          }
        }
      })
      .catch(console.error);
  }, [metaLeadId]);

  useEffect(() => {
    // Fetch Current User
    fetch("/api/auth/me")
      .then(res => res.json())
      .then(data => {
        if (data && data.role) {
          if (data.role === "EMPLOYEE" || data.role === "FREELANCE") {
            router.push("/dashboard");
            return;
          }
          setCurrentUser(data);
          if (data.role === "TEAM_LEADER" && data.branch_id) {
            setBranchId(data.branch_id);
            // setTeamLeaderId(data.id); // No longer automatically assign Team Leader
          }
        }
      })
      .catch(console.error);

    // Fetch Branches
    fetch("/api/branches")
      .then(res => res.json())
      .then(data => setBranches(Array.isArray(data) ? data : []))
      .catch(console.error);

    // Fetch Master Data (Hotels & Vehicles)
    fetch("/api/itinerary-master-data")
      .then(res => res.json())
      .then(data => setMasterEntries(Array.isArray(data?.entries) ? data.entries : []))
      .catch(console.error);
  }, []);

  const destinationOptions = useMemo(
    () =>
      masterEntries
        .filter((e) => e.kind === "LOCATION" && !e.locationId)
        .sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }))
        .map((e) => ({
          id: e.id,
          name: e.name,
          subtitle: e.description || undefined,
        })),
    [masterEntries],
  );
  const hotelOptions = useMemo(
    () => filterMasterOptionsByDestination(masterEntries, destination, "HOTEL", hotelCategory),
    [masterEntries, destination, hotelCategory],
  );
  const vehicleOptions = useMemo(
    () => filterMasterOptionsByDestination(masterEntries, destination, "TRANSPORT"),
    [masterEntries, destination],
  );

  useEffect(() => {
    if (!branchId) {
      setTeamLeaders([]);
      setEmployees([]);
      setTeamLeaderId("");
      setEmployeeId("");
      return;
    }

    // Fetch Team Leaders & Leads Allocators for selected branch
    fetch(`/api/users?role=TEAM_LEADER,LEADS_ALLOCATOR&branch_id=${branchId}`)
      .then(res => res.json())
      .then(data => {
        const tls = Array.isArray(data) ? data : [];
        setTeamLeaders(tls);
        if (!tls.find(tl => tl.id === teamLeaderId)) {
          setTeamLeaderId("");
        }
      })
      .catch(console.error);

    // Fetch Employees for selected branch
    let url = `/api/users?role=EMPLOYEE,FREELANCE&branch_id=${branchId}`;
    if (currentUser?.role === "TEAM_LEADER") {
       url += `&team_leader_id=${currentUser.id}`;
    }

    fetch(url)
      .then(res => res.json())
      .then(data => {
        const emps = Array.isArray(data) ? data : [];
        setEmployees(emps);
        if (!emps.find(emp => emp.id === employeeId)) {
          setEmployeeId("");
        }
      })
      .catch(console.error);
  }, [branchId]);

  useEffect(() => {
    if (employeeId && employeeId !== "ASSIGN_MYSELF") {
      const selectedTl = teamLeaders.find((tl) => tl.id === teamLeaderId);
      const isSelectedTl = Boolean(teamLeaderId && employeeId === teamLeaderId);
      const validEmps =
        !teamLeaderId || selectedTl?.role === "LEADS_ALLOCATOR"
          ? employees
          : employees.filter((emp) => emp.team_leader_id === teamLeaderId);
      if (!isSelectedTl && !validEmps.find((emp) => emp.id === employeeId)) {
        setEmployeeId("");
      }
    }
  }, [teamLeaderId, employees, teamLeaders, employeeId]);

  useEffect(() => {
    const numChildren = parseInt(children, 10) || 0;
    if (numChildren < 0) {
      setChildAges([]);
      return;
    }
    
    setChildAges(prev => {
      if (prev.length === numChildren) return prev;
      if (prev.length > numChildren) return prev.slice(0, numChildren);
      return [...prev, ...Array(numChildren - prev.length).fill("")];
    });
  }, [children]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate Child Ages
    const numChildren = parseInt(children, 10);
    if (!isNaN(numChildren) && numChildren > 0) {
      for (let i = 0; i < numChildren; i++) {
        if (!childAges[i] || childAges[i].trim() === "") {
          warning(`Please enter the age of Child ${i + 1}.`);
          return;
        }
        const ageNum = parseFloat(childAges[i]);
        if (isNaN(ageNum) || ageNum < 0.5 || ageNum > 100) {
          warning(`Please enter a valid age between 0.5 and 100 for Child ${i + 1}.`);
          return;
        }
        if (ageNum > 4.5 && !Number.isInteger(ageNum)) {
          warning(`Age above 4.5 must be a whole number for Child ${i + 1}.`);
          return;
        }
      }
    }

    await submitLead(false);
  };

  const submitLead = async (allowDuplicate = false) => {
    setIsSubmitting(true);

    const payload = {
      client_name: customerName,
      contact_number: phone,
      whatsapp_number: whatsapp,
      email: email,
      destination: destination,
      destination_type: destinationType,
      departure_city: departureCity,
      customer_location: customerLocation,
      expected_travel_date: travelDate,
      hotel_category: hotelCategory,
      hotel_preference: hotelPreference,
      season_type: seasonType,
      vehicle_preference: vehiclePreference,
      pickup_location: pickupLocation,
      drop_location: dropLocation,
      adults: parseInt(adults, 10) || 1,
      children: parseInt(children, 10) || 0,
      child_ages: childAges.map(age => parseFloat(age) || 0),
      group_type: groupType || null,
      lead_source: leadSource || null,
      priority: priority || null,
      branch_id: branchId || null,
      team_leader_id: teamLeaderId || null,
      employee_id: employeeId || null,
      admin_remark: adminRemark,
      meta_lead_id: metaLeadId || undefined,
      allow_duplicate: allowDuplicate,
    };

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.status === 409 && data?.duplicateLead) {
        setDuplicateLead(data.duplicateLead);
        return;
      }
      if (!res.ok) {
        throw new Error(data.error || "Failed to create lead");
      }

      try {
        localStorage.removeItem(newLeadDraftKey);
      } catch {
        // ignore storage errors
      }
      setDuplicateLead(null);
      success("Lead created successfully");
      router.push("/dashboard/leads/" + data.lead.id);
    } catch (error: any) {
      console.error(error);
      toastError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12">
      {/* Back to Unassigned Leads Button */}
      {metaLeadId && (
        <div>
          <Link
            href="/dashboard/leads/unassigned"
            className="crm-round-control inline-flex items-center gap-2 px-3.5 py-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs md:text-sm font-semibold transition-all shadow-xs hover:border-slate-400 group"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/actions/back-icon.png" alt="" className="h-5 w-5 object-contain transition-transform group-hover:-translate-x-0.5" />
            <span>Back to Unassigned Leads</span>
          </Link>
        </div>
      )}

      <div className="flex justify-between items-center">
        <h1 className="text-[26px] md:text-[30px] font-bold leading-tight tracking-[-0.02em] text-[#081F3A]">Create New Lead</h1>
      </div>

      {assignedMetaInfo && (
        <div className="bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-slate-50 border border-blue-200/80 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[#081F3A] text-[#D9AE32] shadow-xs">
              Campaign: {assignedMetaInfo.campaignLabel}
            </span>
            <span className="text-xs text-slate-600">
              Meta Form ID: <strong className="font-mono text-slate-800 font-semibold">{assignedMetaInfo.formId}</strong>
              {assignedMetaInfo.lastThreeDigits && assignedMetaInfo.lastThreeDigits !== "—" && (
                <span className="ml-1.5 text-blue-700 font-semibold">(#{assignedMetaInfo.lastThreeDigits})</span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-md ${
              assignedMetaInfo.status === "ASSIGNED" 
                ? "bg-amber-100 text-amber-800 border border-amber-200" 
                : "bg-blue-100 text-blue-800 border border-blue-200"
            }`}>
              {assignedMetaInfo.status === "ASSIGNED" ? "⚠️ Already Assigned" : "✨ Assigning Incoming Meta Lead"}
            </span>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Basic Information */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 space-y-4">
          <h3 className="text-[17px] md:text-[20px] font-[650] leading-snug text-[#081F3A] border-b pb-2">Basic Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Lead ID</label>
              <input type="text" disabled value="Auto-generated" className="w-full px-3 py-2 border border-slate-300 rounded-md bg-slate-100 text-slate-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Lead Received Date</label>
              <input type="date" disabled value={new Date().toISOString().split('T')[0]} className="w-full px-3 py-2 border border-slate-300 rounded-md bg-slate-100 text-slate-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Client Name *</label>
              <input type="text" required value={customerName} onChange={e => setCustomerName(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Contact Number *</label>
              <input type="tel" required value={phone} inputMode="tel" pattern={leadPhonePattern} title={leadPhoneHint} onChange={e => setPhone(limitLeadPhoneInput(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">WhatsApp Number</label>
              <input type="tel" value={whatsapp} inputMode="tel" pattern={leadPhonePattern} title={leadPhoneHint} onChange={e => setWhatsapp(limitLeadPhoneInput(e.target.value))} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
        </div>

        {/* Travel Information */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 space-y-4">
          <h3 className="text-[17px] md:text-[20px] font-[650] leading-snug text-[#081F3A] border-b pb-2">Travel Information</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-[2fr_1.5fr_1.5fr] gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Destination</label>
                <SearchableMasterSelect
                  value={destination}
                  onChange={setDestination}
                  options={destinationOptions}
                  placeholder="Enter or search destination (e.g. Goa, Dubai)..."
                  emptyMessage="No matching destinations found"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Destination Type</label>
                <select name="destination_type" value={destinationType} onChange={e => setDestinationType(e.target.value)} className={`w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${!destinationType ? 'text-slate-400' : 'text-slate-900'}`}>
                  <option value="" className="text-slate-400">Select Type</option>
                  <option value="Domestic South" className="text-slate-900">Domestic South</option>
                  <option value="Domestic North" className="text-slate-900">Domestic North</option>
                  <option value="International" className="text-slate-900">International</option>
                  <option value="Asian Country" className="text-slate-900">Asian Country</option>
                  <option value="European Country" className="text-slate-900">European Country</option>
                  <option value="North East" className="text-slate-900">North East</option>
                  <option value="Pilgrim" className="text-slate-900">Pilgrim</option>
                  <option value="Others" className="text-slate-900">Others</option>
                  <option value="Group" className="text-slate-900">Group</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date of Travel</label>
                <input type="date" value={travelDate} onChange={e => setTravelDate(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Departure City</label>
              <input type="text" value={departureCity} onChange={e => setDepartureCity(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Customer Location</label>
              <input type="text" value={customerLocation} onChange={e => setCustomerLocation(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Hotel Category</label>
                <select
                  value={hotelCategory}
                  onChange={(e) => {
                    setHotelCategory(e.target.value);
                    setHotelPreference("");
                  }}
                  className={`w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${!hotelCategory ? "text-slate-400" : "text-slate-900"}`}
                >
                  <option value="" className="text-slate-400">All Categories</option>
                  {HOTEL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat} className="text-slate-900">
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Hotels</label>
                <SearchableMasterSelect
                  value={hotelPreference}
                  onChange={(val) => {
                    setHotelPreference(val);
                    if (!hotelCategory && val) {
                      const matched = hotelOptions.find(
                        (opt) => opt.name.trim().toLowerCase() === val.trim().toLowerCase(),
                      );
                      if (matched?.category) setHotelCategory(matched.category);
                    }
                  }}
                  options={hotelOptions}
                  placeholder="Search or select hotel (A–Z)..."
                  emptyMessage="No matching hotels found"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Season</label>
                <select
                  value={seasonType}
                  onChange={(e) => setSeasonType(e.target.value)}
                  className={`w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${!seasonType ? "text-slate-400" : "text-slate-900"}`}
                >
                  <option value="" className="text-slate-400">Select Season</option>
                  <option value="seasonal" className="text-slate-900">Seasonal</option>
                  <option value="off-season" className="text-slate-900">Unseasonal</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Vehicles</label>
              <SearchableMasterSelect
                value={vehiclePreference}
                onChange={setVehiclePreference}
                options={vehicleOptions}
                placeholder="Search or select vehicle (A–Z)..."
                emptyMessage="No matching vehicles found"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Pick-up Location</label>
              <input
                type="text"
                value={pickupLocation}
                onChange={e => setPickupLocation(e.target.value)}
                placeholder="e.g. Airport / Railway Station / City"
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Drop Location</label>
              <input
                type="text"
                value={dropLocation}
                onChange={e => setDropLocation(e.target.value)}
                placeholder="e.g. Airport / Railway Station / City"
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Adults</label>
              <input type="number" min="1" value={adults} onChange={e => setAdults(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Children</label>
              <input type="number" min="0" value={children} onChange={e => setChildren(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          
          {childAges.length > 0 && (
            <div className="mt-6 pt-4 border-t border-slate-100">
              <h4 className="text-sm font-[600] text-slate-800 mb-3">Children Ages</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {childAges.map((age, index) => (
                  <div key={index}>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Child {index + 1} Age</label>
                    <input 
                      type="number" 
                      min="0.5"
                      max="12"
                      step="any"
                      value={age} 
                      onChange={e => {
                        const newAges = [...childAges];
                        newAges[index] = e.target.value;
                        setChildAges(newAges);
                      }} 
                      className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" 
                      placeholder="Enter age (0.5 to 12)"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Lead Details */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 space-y-4">
          <h3 className="text-[17px] md:text-[20px] font-[650] leading-snug text-[#081F3A] border-b pb-2">Lead Qualification</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Group Type</label>
              <select value={groupType || ""} onChange={e => setGroupType(e.target.value)} className={`w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${!groupType ? 'text-slate-400' : 'text-slate-900'}`}>
                <option value="" className="text-slate-400">Select Group Type</option>
                {GROUP_TYPES.map((type) => <option key={type} className="text-slate-900">{type}</option>)}
                {groupType && !GROUP_TYPES.some((type) => type === groupType) && <option>{groupType}</option>}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Lead Source</label>
              <select value={leadSource || ""} onChange={e => setLeadSource(e.target.value)} className={`w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${!leadSource ? 'text-slate-400' : 'text-slate-900'}`}>
                <option value="" className="text-slate-400">Select Lead Source</option>
                <option value="Meta Ads" className="text-slate-900">Meta Ads</option>
                <option value="Social Media" className="text-slate-900">Social Media</option>
                <option value="Website" className="text-slate-900">Website</option>
                <option value="WhatsApp" className="text-slate-900">WhatsApp</option>
                <option value="Walk-in" className="text-slate-900">Walk-in</option>
                <option value="Referral" className="text-slate-900">Referral</option>
                <option value="Calls" className="text-slate-900">Calls</option>
                <option value="Existing" className="text-slate-900">Existing</option>
                <option value="Own" className="text-slate-900">Own</option>
                <option value="Other" className="text-slate-900">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Lead Priority</label>
              <select value={priority || ""} onChange={e => setPriority(e.target.value)} className={`w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 ${!priority ? 'text-slate-400' : 'text-slate-900'}`}>
                <option value="" className="text-slate-400">Select Lead Priority</option>
                <option value="HIGH" className="text-slate-900">High</option>
                <option value="MEDIUM" className="text-slate-900">Medium</option>
                <option value="LOW" className="text-slate-900">Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Assignment & Remarks */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 space-y-4">
          <h3 className="text-[17px] md:text-[20px] font-[650] leading-snug text-[#081F3A] border-b pb-2">Assignment & Instructions</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Branch *</label>
              <select required value={branchId} disabled={currentUser?.role === "TEAM_LEADER"} onChange={e => setBranchId(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100">
                <option value="" disabled>Select Branch</option>
                {branches.map(b => (
                  <option key={b.id} value={b.id}>{b.branch_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Team Leader / Leads Allocator</label>
              <select value={teamLeaderId} onChange={(e) => { setTeamLeaderId(e.target.value); setEmployeeId(""); }} className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#D9AE32]">
                <option value="">Select Team Leader / Leads Allocator</option>
                {teamLeaders.map(tl => (
                  <option key={tl.id} value={tl.id}>{tl.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Employee</label>
              <select
                value={employeeId}
                disabled={!branchId}
                onChange={(e) => {
                  const nextEmpId = e.target.value;
                  setEmployeeId(nextEmpId);
                  if (!teamLeaderId && nextEmpId && nextEmpId !== "ASSIGN_MYSELF") {
                    const matched = employees.find((emp) => emp.id === nextEmpId);
                    if (matched?.team_leader_id) {
                      setTeamLeaderId(matched.team_leader_id);
                    }
                  }
                }}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-100"
              >
                <option value="ASSIGN_MYSELF" className="font-semibold text-indigo-700 font-medium">Assign Myself</option>
                <option value="">Leave Unassigned</option>
                {teamLeaderId && (() => {
                  const selectedTl = teamLeaders.find((tl) => tl.id === teamLeaderId);
                  if (!selectedTl || employees.some((emp) => emp.id === selectedTl.id)) return null;
                  return (
                    <option key={selectedTl.id} value={selectedTl.id}>
                      {selectedTl.name}
                    </option>
                  );
                })()}
                {employees
                  .filter((emp) => {
                    if (!teamLeaderId) return true;
                    const selectedTl = teamLeaders.find((tl) => tl.id === teamLeaderId);
                    if (selectedTl?.role === "LEADS_ALLOCATOR") return true;
                    return emp.team_leader_id === teamLeaderId;
                  })
                  .map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Admin Remark / Lead Requirement</label>
            <textarea 
              rows={4} 
              value={adminRemark}
              onChange={e => setAdminRemark(e.target.value)}
              placeholder="E.g. Customer is looking for Thailand Bangkok + Pattaya package for 4 adults. Please contact before 5 PM." 
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-end gap-3 pt-4 border-t border-slate-200">
          <button type="button" onClick={() => router.push(getLeadListRouteForRole(currentUser?.role))} className="w-full sm:w-auto px-6 py-3 sm:py-2 border border-slate-300 rounded-md text-slate-700 font-medium hover:bg-slate-50 transition text-center">
            Cancel
          </button>
          <button type="submit" disabled={isSubmitting} className="crm-add-button crm-lead-create w-full hover:bg-blue-700 disabled:opacity-50 sm:w-auto">
            {isSubmitting ? "Creating..." : assignedMetaInfo ? "Assign & Create Lead" : "Create Lead"}
          </button>
        </div>
      </form>

      {duplicateLead && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="duplicate-lead-title"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <h2 id="duplicate-lead-title" className="text-base font-bold text-[#081F3A]">
                    Duplicate Lead Detected
                  </h2>
                  <p className="text-xs text-slate-600">
                    A lead with the same client name and contact number already exists.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDuplicateLead(null)}
                aria-label="Close duplicate lead modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-600"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3 p-5 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
                <div>
                  <span className="block font-semibold uppercase tracking-wider text-slate-500">Lead ID</span>
                  <span className="mt-0.5 block font-bold text-[#081F3A]">{duplicateLead.lead_number}</span>
                </div>
                <div>
                  <span className="block font-semibold uppercase tracking-wider text-slate-500">Status</span>
                  <span className="mt-0.5 inline-block rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
                    {duplicateLead.status}
                  </span>
                </div>
                <div>
                  <span className="block font-semibold uppercase tracking-wider text-slate-500">Name</span>
                  <span className="mt-0.5 block font-semibold text-slate-900">{duplicateLead.customer_name}</span>
                </div>
                <div>
                  <span className="block font-semibold uppercase tracking-wider text-slate-500">Phone</span>
                  <span className="mt-0.5 block font-semibold text-slate-900">{duplicateLead.phone}</span>
                </div>
                <div>
                  <span className="block font-semibold uppercase tracking-wider text-slate-500">Destination</span>
                  <span className="mt-0.5 block font-medium text-slate-800">{duplicateLead.destination || "—"}</span>
                </div>
                <div>
                  <span className="block font-semibold uppercase tracking-wider text-slate-500">Created Date</span>
                  <span className="mt-0.5 block font-medium text-slate-800">
                    {new Date(duplicateLead.created_at).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div>
                  <span className="block font-semibold uppercase tracking-wider text-slate-500">Branch</span>
                  <span className="mt-0.5 block font-medium text-slate-800">{duplicateLead.branch_name || "—"}</span>
                </div>
                <div>
                  <span className="block font-semibold uppercase tracking-wider text-slate-500">Assigned To</span>
                  <span className="mt-0.5 block font-medium text-slate-800">
                    {[
                      duplicateLead.employee_name ? `Emp: ${duplicateLead.employee_name}` : null,
                      duplicateLead.team_leader_name ? `TL: ${duplicateLead.team_leader_name}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Unassigned"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <Link
                  href={`/dashboard/leads/${duplicateLead.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#23528e] hover:underline"
                >
                  View Previous Lead <ExternalLink size={13} />
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setDuplicateLead(null)}
                disabled={isSubmitting}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void submitLead(true)}
                disabled={isSubmitting}
                className="rounded-lg bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {isSubmitting
                  ? "Creating..."
                  : assignedMetaInfo || employeeId || teamLeaderId
                    ? "Assign & Create Anyway"
                    : "Create Lead Anyway"}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

export default function NewLeadPage() {
  return (
    <Suspense fallback={<div className="max-w-4xl mx-auto p-12 text-center text-slate-500">Loading lead assignment form...</div>}>
      <NewLeadForm />
    </Suspense>
  );
}
