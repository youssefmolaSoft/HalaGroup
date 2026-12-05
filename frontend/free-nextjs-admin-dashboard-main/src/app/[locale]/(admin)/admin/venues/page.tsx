"use client";

import React, { useEffect, useState, useCallback, useMemo } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "@/context/LanguageContext";
import { getAdminVenues } from "@/lib/api/admin/venues";
import { getAccessToken } from "@/lib/api/auth";
import {
  createVenueAction,
  updateVenueAction,
  deleteVenueAction,
} from "@/actions/venues";
import { Venue, CreateVenuePayload, VenueTranslation } from "@/types/entities";
import { ConfirmModal } from "@/components/ui/modal/ConfirmModal";
import { CustomSelect, CustomSelectOption } from "@/components/form/CustomSelect";

export default function AdminVenuesPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar" || dir === "rtl";

  // Raw Venues List
  const [venues, setVenues] = useState<Venue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [viewVenue, setViewVenue] = useState<Venue | null>(null);
  const [editVenue, setEditVenue] = useState<Venue | null>(null);
  const [activeViewTab, setActiveViewTab] = useState<"ar" | "en" | "tr">("ar");
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock body scroll and close on Escape
  useEffect(() => {
    const isAnyModalOpen = Boolean(viewVenue || editVenue || showAddModal);
    if (!isAnyModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !actionLoading) {
        setViewVenue(null);
        setEditVenue(null);
        setShowAddModal(false);
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [viewVenue, editVenue, showAddModal, actionLoading]);

  // Confirm Modal state
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    variant: "danger" | "warning" | "success" | "primary";
    onConfirm: () => Promise<void>;
  }>({
    isOpen: false,
    title: "",
    message: "",
    variant: "danger",
    onConfirm: async () => {},
  });

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedCity, setSelectedCity] = useState("");

  // Pagination states
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // New / Edit Venue Form State
  const [formWebsiteUrl, setFormWebsiteUrl] = useState("");
  const [formMapUrl, setFormMapUrl] = useState("");
  const [formLatitude, setFormLatitude] = useState("");
  const [formLongitude, setFormLongitude] = useState("");
  const [showManualCoords, setShowManualCoords] = useState(false);
  const [autoLocateLoading, setAutoLocateLoading] = useState(false);
  const [autoLocateMsg, setAutoLocateMsg] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const [formArName, setFormArName] = useState("");
  const [formArAddress, setFormArAddress] = useState("");
  const [formArCity, setFormArCity] = useState("");
  const [formArCountry, setFormArCountry] = useState("");

  const [formEnName, setFormEnName] = useState("");
  const [formEnAddress, setFormEnAddress] = useState("");
  const [formEnCity, setFormEnCity] = useState("");
  const [formEnCountry, setFormEnCountry] = useState("");

  const [formTrName, setFormTrName] = useState("");
  const [formTrAddress, setFormTrAddress] = useState("");
  const [formTrCity, setFormTrCity] = useState("");
  const [formTrCountry, setFormTrCountry] = useState("");

  const fetchVenues = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getAdminVenues(language);
      setVenues(data || []);
    } catch {
      setError(
        isAr ? "فشل تحميل قائمة أماكن المعارض." : "Failed to load venues."
      );
    } finally {
      setLoading(false);
    }
  }, [language, isAr]);

  useEffect(() => {
    fetchVenues();
  }, [fetchVenues]);

  // Extract unique countries from venues for filtering
  const availableCountries = useMemo(() => {
    const countriesSet = new Set<string>();
    venues.forEach((v) => {
      const locTrans = v.translations.find((t) => t.locale === language);
      const country = locTrans?.country || v.country;
      if (country && country.trim()) {
        countriesSet.add(country.trim());
      }
    });
    return Array.from(countriesSet).sort();
  }, [venues, language]);

  // Extract unique cities (optionally filtered by selected country)
  const availableCities = useMemo(() => {
    const citiesSet = new Set<string>();
    venues.forEach((v) => {
      const locTrans = v.translations.find((t) => t.locale === language);
      const country = locTrans?.country || v.country;
      const city = locTrans?.city || v.city;

      if (selectedCountry && country.trim() !== selectedCountry.trim()) {
        return;
      }

      if (city && city.trim()) {
        citiesSet.add(city.trim());
      }
    });
    return Array.from(citiesSet).sort();
  }, [venues, language, selectedCountry]);

  const countryOptions: CustomSelectOption[] = useMemo(() => {
    return [
      { value: "", label: isAr ? "جميع الدول (الكل)" : "All Countries" },
      ...availableCountries.map((c) => ({ value: c, label: c })),
    ];
  }, [availableCountries, isAr]);

  const cityOptions: CustomSelectOption[] = useMemo(() => {
    return [
      { value: "", label: isAr ? "جميع المدن (الكل)" : "All Cities" },
      ...availableCities.map((city) => ({ value: city, label: city })),
    ];
  }, [availableCities, isAr]);

  // Filtered & Searched Venues
  const filteredVenues = useMemo(() => {
    return venues.filter((v) => {
      const locTrans = v.translations.find((t) => t.locale === language);
      const name = (locTrans?.name || v.name || "").toLowerCase();
      const city = (locTrans?.city || v.city || "").toLowerCase();
      const country = (locTrans?.country || v.country || "").toLowerCase();
      const address = (locTrans?.address || v.address || "").toLowerCase();
      const website = (v.websiteUrl || "").toLowerCase();

      // Check all translations for search matching
      const allTransText = v.translations
        .map((t) => `${t.name} ${t.city} ${t.country} ${t.address}`)
        .join(" ")
        .toLowerCase();

      // Country filter
      if (
        selectedCountry &&
        country.trim() !== selectedCountry.toLowerCase().trim()
      ) {
        return false;
      }

      // City filter
      if (
        selectedCity &&
        city.trim() !== selectedCity.toLowerCase().trim()
      ) {
        return false;
      }

      // Search filter
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const matchesCurrent =
          name.includes(query) ||
          city.includes(query) ||
          country.includes(query) ||
          address.includes(query) ||
          website.includes(query);
        const matchesAnyTrans = allTransText.includes(query);

        if (!matchesCurrent && !matchesAnyTrans) {
          return false;
        }
      }

      return true;
    });
  }, [venues, language, selectedCountry, selectedCity, searchQuery]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCountry, selectedCity, pageSize]);

  // Pagination calculation
  const totalCount = filteredVenues.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const validCurrentPage = Math.min(currentPage, totalPages);

  const paginatedVenues = useMemo(() => {
    const startIndex = (validCurrentPage - 1) * pageSize;
    return filteredVenues.slice(startIndex, startIndex + pageSize);
  }, [filteredVenues, validCurrentPage, pageSize]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCountry("");
    setSelectedCity("");
    setCurrentPage(1);
  };

  // Helper to parse coordinates from Google Maps URLs or direct text
  const parseCoordinates = (input: string): { lat: string; lng: string } | null => {
    if (!input) return null;
    const str = input.trim();

    // 1. Direct coordinates: 24.7136, 46.6753 or 24.7136 46.6753
    const directMatch = str.match(
      /^[-+]?([1-8]?\d(\.\d+)?|90(\.0+)?)[,\s]+[-+]?(180(\.0+)?|((1[0-7]\d)|([1-9]?\d))(\.\d+)?)$/
    );
    if (directMatch) {
      const parts = str.split(/[\s,]+/);
      return { lat: parts[0], lng: parts[1] };
    }

    // 2. /@lat,lng
    const atMatch = str.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (atMatch) return { lat: atMatch[1], lng: atMatch[2] };

    // 3. ?q=lat,lng or &q=lat,lng
    const qMatch = str.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (qMatch) return { lat: qMatch[1], lng: qMatch[2] };

    // 4. ?ll=lat,lng or &ll=lat,lng
    const llMatch = str.match(/[?&]ll=(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (llMatch) return { lat: llMatch[1], lng: llMatch[2] };

    // 5. !2d<lng>!3d<lat> (Google Maps embed)
    const embedMatch = str.match(/!2d(-?\d+\.\d+)!3d(-?\d+\.\d+)/);
    if (embedMatch) return { lat: embedMatch[2], lng: embedMatch[1] };

    // 6. !3d<lat>!4d<lng> (Google Maps place)
    const dMatch = str.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (dMatch) return { lat: dMatch[1], lng: dMatch[2] };

    // 7. General pair of decimal coordinates anywhere in string
    const generalMatch = str.match(
      /(-?\d{1,2}\.\d{3,})[,\s]+(-?\d{1,3}\.\d{3,})/
    );
    if (generalMatch) return { lat: generalMatch[1], lng: generalMatch[2] };

    return null;
  };

  const handleMapUrlChange = (val: string) => {
    setFormMapUrl(val);
    const parsed = parseCoordinates(val);
    if (parsed) {
      setFormLatitude(parsed.lat);
      setFormLongitude(parsed.lng);
      setAutoLocateMsg({
        text: isAr
          ? `✓ تم استخراج الإحداثيات بنجاح: (${parsed.lat}, ${parsed.lng})`
          : `✓ Coordinates extracted: (${parsed.lat}, ${parsed.lng})`,
        type: "success",
      });
    }
  };

  const handleOpenGoogleMapsSearch = () => {
    const query = [
      formArName || formEnName,
      formArCity || formEnCity,
      formArCountry || formEnCountry,
    ]
      .filter(Boolean)
      .join(" ");

    if (!query) {
      setError(
        isAr
          ? "يرجى كتابة اسم المكان والمدينة أولاً للبحث في خرائط Google."
          : "Please enter venue name and city first to search."
      );
      return;
    }
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      query
    )}`;
    window.open(url, "_blank");
  };

  const handleAutoLocate = async () => {
    const query = [
      formArName || formEnName,
      formArCity || formEnCity,
      formArCountry || formEnCountry,
    ]
      .filter(Boolean)
      .join(", ");

    if (!query) {
      setAutoLocateMsg({
        text: isAr
          ? "يرجى كتابة الاسم والمدينة لتحديد الموقع تلقائياً."
          : "Please enter name and city.",
        type: "error",
      });
      return;
    }

    setAutoLocateLoading(true);
    setAutoLocateMsg(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          query
        )}&limit=1`,
        { headers: { Accept: "application/json" } }
      );
      const data = await res.json();
      if (data && data.length > 0 && data[0].lat && data[0].lon) {
        const lat = parseFloat(data[0].lat).toFixed(6);
        const lng = parseFloat(data[0].lon).toFixed(6);
        setFormLatitude(lat);
        setFormLongitude(lng);
        setFormMapUrl(`https://maps.google.com/?q=${lat},${lng}`);
        setAutoLocateMsg({
          text: isAr
            ? `✓ تم تحديد الموقع بنجاح: (${lat}, ${lng})`
            : `✓ Location found: (${lat}, ${lng})`,
          type: "success",
        });
      } else {
        // Fallback: search by city & country
        const fallbackQuery = [
          formArCity || formEnCity,
          formArCountry || formEnCountry,
        ]
          .filter(Boolean)
          .join(", ");
        const res2 = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
            fallbackQuery
          )}&limit=1`,
          { headers: { Accept: "application/json" } }
        );
        const data2 = await res2.json();
        if (data2 && data2.length > 0 && data2[0].lat && data2[0].lon) {
          const lat = parseFloat(data2[0].lat).toFixed(6);
          const lng = parseFloat(data2[0].lon).toFixed(6);
          setFormLatitude(lat);
          setFormLongitude(lng);
          setFormMapUrl(`https://maps.google.com/?q=${lat},${lng}`);
          setAutoLocateMsg({
            text: isAr
              ? `✓ تم تحديد إحداثيات المدينة: (${lat}, ${lng})`
              : `✓ City coordinates set: (${lat}, ${lng})`,
            type: "success",
          });
        } else {
          setAutoLocateMsg({
            text: isAr
              ? "تعذر التحديد التلقائي، اضغط 'البحث في خرائط Google' لنسخ الرابط."
              : "Auto-locate failed. Click 'Search on Google Maps' to copy the link.",
            type: "error",
          });
        }
      }
    } catch {
      setAutoLocateMsg({
        text: isAr
          ? "تعذر الاتصال بالخريطة، يمكنك لصق رابط خرائط Google مباشرة."
          : "Could not connect to map service. Paste Google Maps link directly.",
        type: "error",
      });
    } finally {
      setAutoLocateLoading(false);
    }
  };

  // Request browser geolocation permission and get current coordinates
  const handleGetCurrentLocation = () => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      setAutoLocateMsg({
        text: isAr
          ? "متصفحك لا يدعم خاصية تحديد الموقع الجغرافي."
          : "Geolocation is not supported by your browser.",
        type: "error",
      });
      return;
    }

    setAutoLocateLoading(true);
    setAutoLocateMsg({
      text: isAr
        ? "جاري طلب إذن فتح الموقع من المتصفح..."
        : "Requesting location permission from browser...",
      type: "success",
    });

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(6);
        const lng = position.coords.longitude.toFixed(6);
        setFormLatitude(lat);
        setFormLongitude(lng);
        setFormMapUrl(`https://maps.google.com/?q=${lat},${lng}`);
        setAutoLocateLoading(false);
        setAutoLocateMsg({
          text: isAr
            ? `✓ تم فتح الموقع وتحديد الإحداثيات بنجاح: (${lat}, ${lng})`
            : `✓ Location detected: (${lat}, ${lng})`,
          type: "success",
        });
      },
      (err) => {
        setAutoLocateLoading(false);
        let errMsg = isAr
          ? "فشل تحديد الموقع الحالي."
          : "Failed to get current location.";
        if (err.code === err.PERMISSION_DENIED) {
          errMsg = isAr
            ? "تم رفض إذن فتح الموقع في المتصفح. يمكنك لصق رابط الخريطة أو استخدام البحث."
            : "Location permission denied. Please allow location access or paste map link.";
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          errMsg = isAr
            ? "معلومات الموقع غير متوفرة حالياً."
            : "Location information unavailable.";
        } else if (err.code === err.TIMEOUT) {
          errMsg = isAr
            ? "انتهت مهلة طلب الموقع."
            : "Location request timed out.";
        }
        setAutoLocateMsg({ text: errMsg, type: "error" });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  // Open Edit Modal and prefill form
  const handleOpenEdit = (venue: Venue) => {
    setEditVenue(venue);
    setShowManualCoords(false);
    setAutoLocateMsg(null);

    const arT = venue.translations.find((t) => t.locale === "ar");
    const enT = venue.translations.find((t) => t.locale === "en");
    const trT = venue.translations.find((t) => t.locale === "tr");

    setFormWebsiteUrl(venue.websiteUrl || "");
    setFormLatitude(venue.latitude || "");
    setFormLongitude(venue.longitude || "");
    if (venue.latitude && venue.longitude) {
      setFormMapUrl(
        `https://maps.google.com/?q=${venue.latitude},${venue.longitude}`
      );
    } else {
      setFormMapUrl("");
    }

    setFormArName(arT?.name || venue.name || "");
    setFormArAddress(arT?.address || venue.address || "");
    setFormArCity(arT?.city || venue.city || "");
    setFormArCountry(arT?.country || venue.country || "");

    setFormEnName(enT?.name || "");
    setFormEnAddress(enT?.address || "");
    setFormEnCity(enT?.city || "");
    setFormEnCountry(enT?.country || "");

    setFormTrName(trT?.name || "");
    setFormTrAddress(trT?.address || "");
    setFormTrCity(trT?.city || "");
    setFormTrCountry(trT?.country || "");
  };

  // Open Create Modal
  const handleOpenAdd = () => {
    setShowAddModal(true);
    setShowManualCoords(false);
    setAutoLocateMsg(null);

    setFormWebsiteUrl("");
    setFormMapUrl("");
    setFormLatitude("");
    setFormLongitude("");

    setFormArName("");
    setFormArAddress("");
    setFormArCity("");
    setFormArCountry("");

    setFormEnName("");
    setFormEnAddress("");
    setFormEnCity("");
    setFormEnCountry("");

    setFormTrName("");
    setFormTrAddress("");
    setFormTrCity("");
    setFormTrCountry("");
  };

  // Submit Create Venue
  const handleCreateVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formArName.trim() || !formArCity.trim() || !formArCountry.trim()) {
      setError(
        isAr
          ? "الاسم والمدينة والدولة باللغة العربية مطلوبة."
          : "Arabic name, city, and country are required."
      );
      return;
    }

    const translations: VenueTranslation[] = [
      {
        locale: "ar",
        name: formArName.trim(),
        address: formArAddress.trim() || formArCity.trim(),
        city: formArCity.trim(),
        country: formArCountry.trim(),
      },
    ];

    if (formEnName.trim()) {
      translations.push({
        locale: "en",
        name: formEnName.trim(),
        address: formEnAddress.trim() || formEnCity.trim(),
        city: formEnCity.trim() || formArCity.trim(),
        country: formEnCountry.trim() || formArCountry.trim(),
      });
    }

    if (formTrName.trim()) {
      translations.push({
        locale: "tr",
        name: formTrName.trim(),
        address: formTrAddress.trim() || formTrCity.trim(),
        city: formTrCity.trim() || formArCity.trim(),
        country: formTrCountry.trim() || formArCountry.trim(),
      });
    }

    const payload: CreateVenuePayload = {
      websiteUrl: formWebsiteUrl.trim() || undefined,
      latitude: formLatitude.trim() || undefined,
      longitude: formLongitude.trim() || undefined,
      translations,
    };

    setActionLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await createVenueAction(payload, language, getAccessToken() || undefined);
      if (!res.success) {
        setError(
          res.error || (isAr ? "فشل إضافة المكان." : "Failed to create venue.")
        );
      } else {
        setShowAddModal(false);
        setSuccessMsg(
          isAr ? "تمت إضافة المكان بنجاح." : "Venue created successfully."
        );
        fetchVenues();
      }
    } catch {
      setError(isAr ? "حدث خطأ أثناء الإضافة." : "An error occurred.");
    } finally {
      setActionLoading(false);
    }
  };

  // Submit Update Venue
  const handleUpdateVenue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editVenue) return;

    if (!formArName.trim() || !formArCity.trim() || !formArCountry.trim()) {
      setError(
        isAr
          ? "الاسم والمدينة والدولة باللغة العربية مطلوبة."
          : "Arabic name, city, and country are required."
      );
      return;
    }

    const translations: VenueTranslation[] = [
      {
        locale: "ar",
        name: formArName.trim(),
        address: formArAddress.trim() || formArCity.trim(),
        city: formArCity.trim(),
        country: formArCountry.trim(),
      },
    ];

    if (formEnName.trim()) {
      translations.push({
        locale: "en",
        name: formEnName.trim(),
        address: formEnAddress.trim() || formEnCity.trim(),
        city: formEnCity.trim() || formArCity.trim(),
        country: formEnCountry.trim() || formArCountry.trim(),
      });
    }

    if (formTrName.trim()) {
      translations.push({
        locale: "tr",
        name: formTrName.trim(),
        address: formTrAddress.trim() || formTrCity.trim(),
        city: formTrCity.trim() || formArCity.trim(),
        country: formTrCountry.trim() || formArCountry.trim(),
      });
    }

    const payload: CreateVenuePayload = {
      websiteUrl: formWebsiteUrl.trim() || undefined,
      latitude: formLatitude.trim() || undefined,
      longitude: formLongitude.trim() || undefined,
      translations,
    };

    setActionLoading(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await updateVenueAction(editVenue.id, payload, language, getAccessToken() || undefined);
      if (!res.success) {
        setError(
          res.error || (isAr ? "فشل تحديث المكان." : "Failed to update venue.")
        );
      } else {
        setEditVenue(null);
        setSuccessMsg(
          isAr ? "تم تحديث بيانات المكان بنجاح." : "Venue updated successfully."
        );
        fetchVenues();
      }
    } catch {
      setError(isAr ? "حدث خطأ أثناء التحديث." : "An error occurred.");
    } finally {
      setActionLoading(false);
    }
  };

  // Prompt Custom Delete Modal
  const promptDeleteVenue = (id: string, name: string) => {
    setConfirmState({
      isOpen: true,
      title: isAr ? "تأكيد حذف مكان المعرض" : "Confirm Delete Venue",
      message: isAr
        ? `هل أنت متأكد من حذف المكان: "${name}" نهائياً؟ ملاحظة: قد يفشل الحذف إذا كان هناك معارض قائمة مرتبطة بهذا المكان.`
        : `Are you sure you want to permanently delete "${name}"? Note: deletion will fail if there are exhibitions linked to this venue.`,
      confirmText: isAr ? "حذف المكان" : "Delete Venue",
      variant: "danger",
      onConfirm: async () => {
        setActionLoading(true);
        setError(null);
        setSuccessMsg(null);
        try {
          const res = await deleteVenueAction(id, language, getAccessToken() || undefined);
          if (!res.success) {
            setError(
              res.error ||
                (isAr
                  ? "فشل الحذف. قد يكون المكان مرتبطاً بمعارض قائمة."
                  : "Failed to delete venue. It may be linked to active exhibitions.")
            );
          } else {
            setSuccessMsg(
              isAr ? "تم حذف المكان بنجاح." : "Venue deleted successfully."
            );
            fetchVenues();
          }
        } catch {
          setError(
            isAr ? "حدث خطأ غير متوقع أثناء الحذف." : "Failed to delete venue."
          );
        } finally {
          setActionLoading(false);
        }
      },
    });
  };

  const closeConfirm = () => {
    setConfirmState((prev) => ({ ...prev, isOpen: false }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {isAr ? "إدارة أماكن المعارض (Venues)" : "Venues Management"}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {isAr
              ? "مراكز المؤتمرات والمعارض الدولية مع العناوين والترجمات"
              : "Exhibition and convention centers with multi-language details"}
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm shadow-sm transition-colors cursor-pointer"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 4v16m8-8H4"
            />
          </svg>
          <span>{isAr ? "إضافة مكان جديد" : "Add New Venue"}</span>
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5 flex-shrink-0 text-rose-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{error}</span>
          </div>
          <button
            onClick={() => setError(null)}
            className="text-rose-400 hover:text-rose-600 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
          <div className="flex items-center gap-2">
            <svg
              className="w-5 h-5 flex-shrink-0 text-emerald-600"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M5 13l4 4L19 7"
              />
            </svg>
            <span>{successMsg}</span>
          </div>
          <button
            onClick={() => setSuccessMsg(null)}
            className="text-emerald-500 hover:text-emerald-700 text-xs font-bold"
          >
            ✕
          </button>
        </div>
      )}

      {/* 1) الفلتر والبحث (Filter & Search Bar) */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-4 border-b border-gray-100 dark:border-gray-700/60">
          <div className="flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-200">
            <svg
              className="w-4 h-4 text-brand-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
              />
            </svg>
            <span>
              {isAr ? "فلاتر البحث والتصفية" : "Search & Filter Venues"}
            </span>
            <span className="text-xs font-normal text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-0.5 rounded-full">
              {isAr
                ? `${totalCount} مكان متوفر`
                : `${totalCount} venues available`}
            </span>
          </div>

          {(searchQuery || selectedCountry || selectedCity) && (
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-500 hover:text-brand-600 transition-colors"
            >
              <svg
                className="w-3.5 h-3.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
              <span>{isAr ? "إعادة ضبط الفلاتر" : "Reset Filters"}</span>
            </button>
          )}
        </div>

        {/* 3-Column Grid for Search, Country, City */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 1. البحث (Search) */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              {isAr ? "البحث بالاسم أو العنوان" : "Search by Name or Address"}
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 start-0 flex items-center ps-3 pointer-events-none text-gray-400">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isAr
                    ? "ابحث باسم المركز، المدينة، العنوان..."
                    : "Search venue name, city, address..."
                }
                className="w-full ps-9 pe-8 py-2 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute inset-y-0 end-0 flex items-center pe-2.5 text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* 2. فلتر الدولة (Country Filter) */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              {isAr ? "الدولة" : "Country"}
            </label>
            <CustomSelect
              options={countryOptions}
              value={selectedCountry}
              onChange={(val) => {
                setSelectedCountry(val);
                setSelectedCity(""); // reset city when country changes
              }}
              placeholder={isAr ? "جميع الدول (الكل)" : "All Countries"}
              searchable={countryOptions.length > 5}
              searchPlaceholder={isAr ? "ابحث عن الدولة..." : "Search country..."}
            />
          </div>

          {/* 3. فلتر المدينة (City Filter) */}
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              {isAr ? "المدينة" : "City"}
            </label>
            <CustomSelect
              options={cityOptions}
              value={selectedCity}
              onChange={(val) => setSelectedCity(val)}
              placeholder={isAr ? "جميع المدن (الكل)" : "All Cities"}
              searchable={cityOptions.length > 5}
              searchPlaceholder={isAr ? "ابحث عن المدينة..." : "Search city..."}
            />
          </div>
        </div>
      </div>

      {/* Venues Table */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400 font-semibold border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="py-3.5 px-4 text-start">
                  {isAr ? "اسم المكان" : "Venue Name"}
                </th>
                <th className="py-3.5 px-4 text-start">
                  {isAr ? "المدينة والدولة" : "City & Country"}
                </th>
                <th className="py-3.5 px-4 text-start">
                  {isAr ? "العنوان" : "Address"}
                </th>
                <th className="py-3.5 px-4 text-start">
                  {isAr ? "الموقع الإلكتروني" : "Website"}
                </th>
                <th className="py-3.5 px-4 text-start">
                  {isAr ? "اللغات المتوفرة" : "Locales"}
                </th>
                <th className="py-3.5 px-4 text-end">
                  {isAr ? "الإجراءات" : "Actions"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-gray-400">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500"></div>
                    <p className="mt-2 text-xs text-gray-400">
                      {isAr ? "جاري تحميل الأماكن..." : "Loading venues..."}
                    </p>
                  </td>
                </tr>
              ) : paginatedVenues.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-gray-400">
                    <svg
                      className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-2"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                        d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                      />
                    </svg>
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                      {isAr
                        ? "لم يتم العثور على أي أماكن تطابق معايير البحث."
                        : "No venues match the selected filters."}
                    </p>
                    {(searchQuery || selectedCountry || selectedCity) && (
                      <button
                        onClick={resetFilters}
                        className="mt-2 text-xs font-bold text-brand-500 hover:underline"
                      >
                        {isAr ? "إعادة تعيين الفلاتر" : "Reset Filters"}
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                paginatedVenues.map((v) => {
                  const locTrans = v.translations.find(
                    (t) => t.locale === language
                  );
                  const displayName = locTrans?.name || v.name;
                  const displayCity = locTrans?.city || v.city;
                  const displayCountry = locTrans?.country || v.country;
                  const displayAddress = locTrans?.address || v.address;

                  return (
                    <tr
                      key={v.id}
                      className="hover:bg-gray-50/60 dark:hover:bg-gray-750 transition-colors"
                    >
                      <td className="py-4 px-4 font-bold text-gray-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full bg-brand-500 shrink-0"></span>
                          <span>{displayName}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-gray-600 dark:text-gray-300">
                        <div className="flex items-center gap-1.5">
                          <svg
                            className="w-3.5 h-3.5 text-gray-400 shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                          </svg>
                          <span>
                            {displayCity}، {displayCountry}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-gray-500 dark:text-gray-400 text-xs max-w-xs truncate">
                        {displayAddress || "—"}
                      </td>
                      <td className="py-4 px-4">
                        {v.websiteUrl ? (
                          <a
                            href={v.websiteUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-400 hover:underline text-xs"
                          >
                            <span className="max-w-[140px] truncate">
                              {v.websiteUrl.replace(/^https?:\/\//, "")}
                            </span>
                            <svg
                              className="w-3 h-3 shrink-0"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                              />
                            </svg>
                          </a>
                        ) : (
                          <span className="text-gray-400 text-xs">—</span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex gap-1">
                          {v.translations.map((t) => (
                            <span
                              key={t.locale}
                              className="px-1.5 py-0.5 rounded text-[11px] font-bold uppercase bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
                            >
                              {t.locale}
                            </span>
                          ))}
                        </div>
                      </td>
                      {/* 3 & 4) الإجراءات: عرض + تعديل + حذف */}
                      <td className="py-4 px-4 text-end">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {/* 3. زر عرض (View) */}
                          <button
                            onClick={() => {
                              setViewVenue(v);
                              setActiveViewTab(
                                (language as "ar" | "en" | "tr") || "ar"
                              );
                            }}
                            title={isAr ? "عرض التفاصيل" : "View Details"}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 dark:text-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 rounded-lg transition-colors cursor-pointer"
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                              />
                            </svg>
                            <span>{isAr ? "عرض" : "View"}</span>
                          </button>

                          {/* 4. زر تعديل (Edit) */}
                          <button
                            onClick={() => handleOpenEdit(v)}
                            title={isAr ? "تعديل المكان" : "Edit Venue"}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 dark:text-amber-300 dark:bg-amber-950/40 dark:hover:bg-amber-900/40 rounded-lg transition-colors cursor-pointer"
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                            <span>{isAr ? "تعديل" : "Edit"}</span>
                          </button>

                          {/* زر حذف مع ConfirmModal */}
                          <button
                            onClick={() => promptDeleteVenue(v.id, displayName)}
                            disabled={actionLoading}
                            title={isAr ? "حذف المكان" : "Delete Venue"}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                          >
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                            <span>{isAr ? "حذف" : "Delete"}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 5) باجينيشن (Pagination Footer) */}
        {!loading && totalCount > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 border-t border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800">
            {/* Range info and page size */}
            <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
              <div>
                {isAr ? (
                  <>
                    عرض{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {(validCurrentPage - 1) * pageSize + 1}
                    </span>{" "}
                    إلى{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {Math.min(validCurrentPage * pageSize, totalCount)}
                    </span>{" "}
                    من أصل{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {totalCount}
                    </span>{" "}
                    مكان
                  </>
                ) : (
                  <>
                    Showing{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {(validCurrentPage - 1) * pageSize + 1}
                    </span>{" "}
                    to{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {Math.min(validCurrentPage * pageSize, totalCount)}
                    </span>{" "}
                    of{" "}
                    <span className="font-bold text-gray-900 dark:text-white">
                      {totalCount}
                    </span>{" "}
                    venues
                  </>
                )}
              </div>

              {/* Items per page selector */}
              <div className="flex items-center gap-1.5 border-s border-gray-200 dark:border-gray-700 ps-4">
                <span>{isAr ? "عدد العناصر:" : "Per page:"}</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 px-2 py-1 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-brand-500 cursor-pointer"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>

            {/* Pagination Controls */}
            <div className="flex items-center gap-1.5 self-center sm:self-auto">
              {/* Previous */}
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={validCurrentPage <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-xs hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors"
              >
                <svg
                  className="w-3.5 h-3.5 rtl:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
                <span>{isAr ? "السابق" : "Prev"}</span>
              </button>

              {/* Page Number Buttons */}
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (pageNum) => {
                    const isActive = pageNum === validCurrentPage;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`min-w-[32px] h-8 rounded-lg text-xs font-bold transition-colors ${
                          isActive
                            ? "bg-brand-500 text-white shadow-xs"
                            : "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  }
                )}
              </div>

              {/* Next */}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={validCurrentPage >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-xs hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700 transition-colors"
              >
                <span>{isAr ? "التالي" : "Next"}</span>
                <svg
                  className="w-3.5 h-3.5 rtl:rotate-180"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3) نافذة عرض تفاصيل المكان (View Venue Modal) */}
      {mounted && viewVenue && typeof document !== "undefined" && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewVenue(null);
          }}
          className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 overflow-y-auto"
        >
          <div className="bg-white dark:bg-gray-800 rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-gray-200 dark:border-gray-700 max-h-[90vh] overflow-y-auto my-auto relative">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-gray-100 dark:border-gray-700 mb-6 gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                    {isAr ? "تفاصيل مكان المعرض" : "Venue Details"}
                  </span>
                  <div className="flex gap-1">
                    {viewVenue.translations.map((t) => (
                      <span
                        key={t.locale}
                        className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300"
                      >
                        {t.locale}
                      </span>
                    ))}
                  </div>
                </div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  {viewVenue.name}
                </h2>
              </div>
              <button
                onClick={() => setViewVenue(null)}
                className="w-9 h-9 shrink-0 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-500 hover:text-gray-700 dark:hover:text-white transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Quick Overview Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {/* City & Country */}
              <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-750 border border-gray-100 dark:border-gray-700">
                <span className="text-[11px] font-bold text-gray-400 uppercase block mb-1">
                  {isAr ? "المدينة والدولة" : "City & Country"}
                </span>
                <div className="flex items-center gap-2 font-semibold text-gray-800 dark:text-gray-100 text-sm">
                  <svg
                    className="w-4 h-4 text-brand-500 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    />
                  </svg>
                  <span>
                    {viewVenue.city}، {viewVenue.country}
                  </span>
                </div>
              </div>

              {/* Address */}
              <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-750 border border-gray-100 dark:border-gray-700">
                <span className="text-[11px] font-bold text-gray-400 uppercase block mb-1">
                  {isAr ? "العنوان بالتفصيل" : "Detailed Address"}
                </span>
                <p className="text-xs text-gray-700 dark:text-gray-300 line-clamp-2">
                  {viewVenue.address || (isAr ? "غير محدد" : "Not specified")}
                </p>
              </div>

              {/* Website */}
              <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-750 border border-gray-100 dark:border-gray-700">
                <span className="text-[11px] font-bold text-gray-400 uppercase block mb-1">
                  {isAr ? "الموقع الإلكتروني" : "Website URL"}
                </span>
                {viewVenue.websiteUrl ? (
                  <a
                    href={viewVenue.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline truncate max-w-full"
                  >
                    <span className="truncate">{viewVenue.websiteUrl}</span>
                    <svg
                      className="w-3.5 h-3.5 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                      />
                    </svg>
                  </a>
                ) : (
                  <span className="text-xs text-gray-400">
                    {isAr ? "غير متوفر" : "None"}
                  </span>
                )}
              </div>

              {/* Coordinates / Map */}
              <div className="p-3.5 rounded-2xl bg-gray-50 dark:bg-gray-750 border border-gray-100 dark:border-gray-700">
                <span className="text-[11px] font-bold text-gray-400 uppercase block mb-1">
                  {isAr ? "الإحداثيات الجغرافية" : "Map Coordinates"}
                </span>
                {viewVenue.latitude && viewVenue.longitude ? (
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-gray-600 dark:text-gray-300">
                      {viewVenue.latitude}, {viewVenue.longitude}
                    </span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        `${viewVenue.latitude},${viewVenue.longitude}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 dark:text-brand-400 hover:underline"
                    >
                      <span>{isAr ? "خرائط Google" : "Google Maps"}</span>
                      <svg
                        className="w-3 h-3"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M9 5l7 7-7 7"
                        />
                      </svg>
                    </a>
                  </div>
                ) : (
                  <span className="text-xs text-gray-400">
                    {isAr ? "لم تُسجل إحداثيات" : "No coordinates"}
                  </span>
                )}
              </div>
            </div>

            {/* Multilingual Translations Tabs */}
            <div className="border border-gray-100 dark:border-gray-700 rounded-2xl p-4 bg-gray-50/50 dark:bg-gray-750/50">
              <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-200 dark:border-gray-700">
                <span className="text-xs font-bold text-gray-700 dark:text-gray-200">
                  {isAr ? "البيانات بجميع اللغات" : "Multi-language Details"}
                </span>
                <div className="flex gap-1">
                  {(["ar", "en", "tr"] as const).map((loc) => {
                    const hasLocale = viewVenue.translations.some(
                      (t) => t.locale === loc
                    );
                    const isActive = activeViewTab === loc;
                    return (
                      <button
                        key={loc}
                        onClick={() => setActiveViewTab(loc)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                          isActive
                            ? "bg-brand-500 text-white shadow-xs"
                            : hasLocale
                            ? "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-gray-600"
                            : "bg-gray-100 dark:bg-gray-800 text-gray-400 border border-transparent opacity-60"
                        }`}
                      >
                        {loc.toUpperCase()}{" "}
                        {hasLocale ? "✓" : `(${isAr ? "فارغ" : "Empty"})`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tab Content */}
              {(() => {
                const trans = viewVenue.translations.find(
                  (t) => t.locale === activeViewTab
                );
                if (!trans) {
                  return (
                    <div className="py-6 text-center text-xs text-gray-400">
                      {isAr
                        ? `لا توجد ترجمة مدخلة للغة (${activeViewTab.toUpperCase()}) لهذا المكان.`
                        : `No translation entered for (${activeViewTab.toUpperCase()}).`}
                    </div>
                  );
                }
                return (
                  <div className="space-y-3 text-xs">
                    <div>
                      <span className="text-gray-400 block mb-0.5">
                        {isAr ? "الاسم" : "Name"}:
                      </span>
                      <p className="font-bold text-gray-900 dark:text-white text-sm">
                        {trans.name}
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <span className="text-gray-400 block mb-0.5">
                          {isAr ? "المدينة" : "City"}:
                        </span>
                        <p className="font-semibold text-gray-800 dark:text-gray-200">
                          {trans.city}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-400 block mb-0.5">
                          {isAr ? "الدولة" : "Country"}:
                        </span>
                        <p className="font-semibold text-gray-800 dark:text-gray-200">
                          {trans.country}
                        </p>
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-400 block mb-0.5">
                        {isAr ? "العنوان" : "Address"}:
                      </span>
                      <p className="text-gray-700 dark:text-gray-300">
                        {trans.address || "—"}
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-3 pt-6 mt-6 border-t border-gray-100 dark:border-gray-700">
              <button
                onClick={() => setViewVenue(null)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 transition-colors cursor-pointer"
              >
                {isAr ? "إغلاق" : "Close"}
              </button>
              <button
                onClick={() => {
                  const target = viewVenue;
                  setViewVenue(null);
                  handleOpenEdit(target);
                }}
                className="inline-flex items-center gap-1.5 px-5 py-2 bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                <span>{isAr ? "تعديل هذا المكان" : "Edit Venue"}</span>
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 4) نافذة تعديل المكان (Edit Venue Modal) */}
      {mounted && editVenue && typeof document !== "undefined" && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !actionLoading) setEditVenue(null);
          }}
          className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 overflow-y-auto"
        >
          <div className="bg-white dark:bg-gray-800 rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-gray-200 dark:border-gray-700 max-h-[90vh] overflow-y-auto my-auto relative">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-700 mb-6 gap-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400">
                  {isAr ? "تعديل مكان معرض" : "Edit Venue"}
                </span>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                  {editVenue.name}
                </h2>
              </div>
              <button
                onClick={() => setEditVenue(null)}
                className="w-9 h-9 shrink-0 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateVenue} className="space-y-6">
              {/* Arabic Details (Required) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-brand-600 dark:text-brand-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-brand-500"></span>
                    <span>
                      {isAr
                        ? "البيانات باللغة العربية (مطلوب)"
                        : "Arabic Details (Required)"}
                    </span>
                  </h3>
                  <span className="text-[11px] font-bold text-brand-600 bg-brand-50 dark:bg-brand-950/50 px-2 py-0.5 rounded-md">
                    AR
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "الاسم بالعربي *" : "Name (AR) *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formArName}
                      onChange={(e) => setFormArName(e.target.value)}
                      placeholder={
                        isAr
                          ? "مثال: مركز إسطنبول للمعارض"
                          : "e.g. Istanbul Expo Center"
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "المدينة بالعربي *" : "City (AR) *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formArCity}
                      onChange={(e) => setFormArCity(e.target.value)}
                      placeholder={isAr ? "إسطنبول" : "Istanbul"}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "الدولة بالعربي *" : "Country (AR) *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formArCountry}
                      onChange={(e) => setFormArCountry(e.target.value)}
                      placeholder={isAr ? "تركيا" : "Turkey"}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "العنوان بالتفصيل" : "Address (AR)"}
                    </label>
                    <input
                      type="text"
                      value={formArAddress}
                      onChange={(e) => setFormArAddress(e.target.value)}
                      placeholder={
                        isAr ? "بكركوي، إسطنبول" : "Bakirkoy, Istanbul"
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* English Details (Optional) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-gray-700 dark:text-gray-300">
                    {isAr
                      ? "البيانات باللغة الإنجليزية (اختياري)"
                      : "English Details (Optional)"}
                  </h3>
                  <span className="text-[11px] font-bold text-gray-600 bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded-md">
                    EN
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Name (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnName}
                      onChange={(e) => setFormEnName(e.target.value)}
                      placeholder="Istanbul Expo Center"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      City (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnCity}
                      onChange={(e) => setFormEnCity(e.target.value)}
                      placeholder="Istanbul"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Country (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnCountry}
                      onChange={(e) => setFormEnCountry(e.target.value)}
                      placeholder="Turkey"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Address (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnAddress}
                      onChange={(e) => setFormEnAddress(e.target.value)}
                      placeholder="Bakirkoy, Istanbul"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* Turkish Details (Optional) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-gray-700 dark:text-gray-300">
                    {isAr
                      ? "البيانات باللغة التركية (اختياري)"
                      : "Turkish Details (Optional)"}
                  </h3>
                  <span className="text-[11px] font-bold text-gray-600 bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded-md">
                    TR
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      İsim (TR)
                    </label>
                    <input
                      type="text"
                      value={formTrName}
                      onChange={(e) => setFormTrName(e.target.value)}
                      placeholder="İstanbul Fuar Merkezi"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Şehir (TR)
                    </label>
                    <input
                      type="text"
                      value={formTrCity}
                      onChange={(e) => setFormTrCity(e.target.value)}
                      placeholder="İstanbul"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Ülke (TR)
                    </label>
                    <input
                      type="text"
                      value={formTrCountry}
                      onChange={(e) => setFormTrCountry(e.target.value)}
                      placeholder="Türkiye"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Adres (TR)
                    </label>
                    <input
                      type="text"
                      value={formTrAddress}
                      onChange={(e) => setFormTrAddress(e.target.value)}
                      placeholder="Bakırköy, İstanbul"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* الموقع وبيانات الخرائط (Location & Maps) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                    <svg
                      className="w-4 h-4 text-brand-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                    <span>
                      {isAr
                        ? "الموقع الجغرافي والخرائط (Google Maps)"
                        : "Location & Google Maps"}
                    </span>
                  </h3>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    {isAr ? "اختياري" : "Optional"}
                  </span>
                </div>

                {/* 1. رابط الموقع الإلكتروني */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {isAr
                      ? "الموقع الإلكتروني الرسمي للمركز"
                      : "Official Website URL"}
                  </label>
                  <input
                    type="url"
                    value={formWebsiteUrl}
                    onChange={(e) => setFormWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                </div>

                {/* 2. رابط خرائط Google مع الاستخراج التلقائي */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      {isAr
                        ? "رابط خرائط Google أو الإحداثيات (الصق الرابط وسيتم التعرف عليه فوراً)"
                        : "Google Maps Link or Coordinates (Paste here)"}
                    </label>
                    <button
                      type="button"
                      onClick={handleOpenGoogleMapsSearch}
                      className="text-[11px] text-brand-600 dark:text-brand-400 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <svg
                        className="w-3 h-3"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                        />
                      </svg>
                      <span>
                        {isAr ? "البحث في خرائط Google" : "Search in Google Maps"}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={formMapUrl}
                        onChange={(e) => handleMapUrlChange(e.target.value)}
                        placeholder={
                          isAr
                            ? "الصق رابط خرائط Google (مثال: https://maps.google.com/... أو الإحداثيات)"
                            : "Paste Google Maps link (e.g. https://maps.google.com/...)"
                        }
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleGetCurrentLocation}
                        disabled={autoLocateLoading}
                        title={
                          isAr
                            ? "طلب فتح الموقع وتحديد إحداثياتك الحالية فوراً من المتصفح"
                            : "Request location access and use current GPS"
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300 text-xs font-bold border border-brand-200 dark:border-brand-800 transition-colors cursor-pointer"
                      >
                        <svg
                          className="w-3.5 h-3.5 text-brand-500 shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                        <span>{isAr ? "📍 فتح موقعي الحالي" : "📍 My Location"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleAutoLocate}
                        disabled={autoLocateLoading}
                        title={
                          isAr
                            ? "تحديد الإحداثيات تلقائياً بناءً على اسم المركز والمدينة"
                            : "Auto-locate by name & city"
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 text-xs font-bold transition-colors cursor-pointer"
                      >
                        {autoLocateLoading ? (
                          <div className="w-3.5 h-3.5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <svg
                            className="w-3.5 h-3.5 text-brand-500 shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M13 10V3L4 14h7v7l9-11h-7z"
                            />
                          </svg>
                        )}
                        <span>{isAr ? "⚡ تحديد تلقائي" : "Auto-Locate"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Feedback Message */}
                  {autoLocateMsg && (
                    <div
                      className={`mt-2 text-xs font-medium flex items-center gap-1.5 ${
                        autoLocateMsg.type === "success"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      <span>{autoLocateMsg.text}</span>
                    </div>
                  )}

                  {/* Coordinates detected indicator badge */}
                  {formLatitude && formLongitude && (
                    <div className="mt-2.5 p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
                      <div className="flex items-center gap-1.5 font-medium">
                        <svg
                          className="w-4 h-4 text-emerald-600 shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        <span>
                          {isAr ? "تم حفظ الموقع:" : "Location set:"} ({formLatitude},{" "}
                          {formLongitude})
                        </span>
                      </div>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${formLatitude},${formLongitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-bold text-brand-600 hover:underline"
                      >
                        {isAr ? "معاينة على الخريطة ↗" : "Preview on Map ↗"}
                      </a>
                    </div>
                  )}
                </div>

                {/* 3. خيار متقدم منسدل للتعديل اليدوي على خط العرض والطول */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowManualCoords(!showManualCoords)}
                    className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{showManualCoords ? "▲" : "▼"}</span>
                    <span>
                      {isAr
                        ? "إدخال يدوي للأرقام (خط العرض وخط الطول)"
                        : "Manual coordinates (Latitude & Longitude)"}
                    </span>
                  </button>

                  {showManualCoords && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                          {isAr ? "خط العرض (Latitude)" : "Latitude"}
                        </label>
                        <input
                          type="text"
                          value={formLatitude}
                          onChange={(e) => setFormLatitude(e.target.value)}
                          placeholder="40.9833"
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                          {isAr ? "خط الطول (Longitude)" : "Longitude"}
                        </label>
                        <input
                          type="text"
                          value={formLongitude}
                          onChange={(e) => setFormLongitude(e.target.value)}
                          placeholder="28.8167"
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 text-xs font-mono"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setEditVenue(null)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-6 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {actionLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>
                        {isAr ? "جاري الحفظ..." : "Saving..."}
                      </span>
                    </>
                  ) : (
                    <span>
                      {isAr ? "حفظ التعديلات" : "Save Changes"}
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* نافذة إضافة مكان جديد (Add Modal) */}
      {mounted && showAddModal && typeof document !== "undefined" && createPortal(
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !actionLoading) setShowAddModal(false);
          }}
          className="fixed inset-0 z-[999999] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150 overflow-y-auto"
        >
          <div className="bg-white dark:bg-gray-800 rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-gray-200 dark:border-gray-700 max-h-[90vh] overflow-y-auto my-auto relative">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-700 mb-6 gap-3">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-50 text-brand-600 dark:bg-brand-950/50 dark:text-brand-400">
                  {isAr ? "مكان جديد" : "New Venue"}
                </span>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mt-1">
                  {isAr ? "إضافة مكان معرض جديد" : "Add New Venue"}
                </h2>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="w-9 h-9 shrink-0 rounded-full bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 flex items-center justify-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateVenue} className="space-y-6">
              {/* Arabic Details (Required) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-brand-600 dark:text-brand-400 flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-brand-500"></span>
                    <span>
                      {isAr
                        ? "البيانات باللغة العربية (مطلوب)"
                        : "Arabic Details (Required)"}
                    </span>
                  </h3>
                  <span className="text-[11px] font-bold text-brand-600 bg-brand-50 dark:bg-brand-950/50 px-2 py-0.5 rounded-md">
                    AR
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "الاسم بالعربي *" : "Name (AR) *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formArName}
                      onChange={(e) => setFormArName(e.target.value)}
                      placeholder={
                        isAr
                          ? "مثال: مركز إسطنبول للمعارض"
                          : "e.g. Istanbul Expo Center"
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "المدينة بالعربي *" : "City (AR) *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formArCity}
                      onChange={(e) => setFormArCity(e.target.value)}
                      placeholder={isAr ? "إسطنبول" : "Istanbul"}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "الدولة بالعربي *" : "Country (AR) *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={formArCountry}
                      onChange={(e) => setFormArCountry(e.target.value)}
                      placeholder={isAr ? "تركيا" : "Turkey"}
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {isAr ? "العنوان بالتفصيل" : "Address (AR)"}
                    </label>
                    <input
                      type="text"
                      value={formArAddress}
                      onChange={(e) => setFormArAddress(e.target.value)}
                      placeholder={
                        isAr ? "بكركوي، إسطنبول" : "Bakirkoy, Istanbul"
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* English Details (Optional) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-gray-700 dark:text-gray-300">
                    {isAr
                      ? "البيانات باللغة الإنجليزية (اختياري)"
                      : "English Details (Optional)"}
                  </h3>
                  <span className="text-[11px] font-bold text-gray-600 bg-gray-200 dark:bg-gray-600 px-2 py-0.5 rounded-md">
                    EN
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Name (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnName}
                      onChange={(e) => setFormEnName(e.target.value)}
                      placeholder="Istanbul Expo Center"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      City (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnCity}
                      onChange={(e) => setFormEnCity(e.target.value)}
                      placeholder="Istanbul"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Country (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnCountry}
                      onChange={(e) => setFormEnCountry(e.target.value)}
                      placeholder="Turkey"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium mb-1">
                      Address (EN)
                    </label>
                    <input
                      type="text"
                      value={formEnAddress}
                      onChange={(e) => setFormEnAddress(e.target.value)}
                      placeholder="Bakirkoy, Istanbul"
                      className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                    />
                  </div>
                </div>
              </div>

              {/* الموقع وبيانات الخرائط (Location & Maps) */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-750/70 border border-gray-100 dark:border-gray-700 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-gray-800 dark:text-gray-200 flex items-center gap-1.5">
                    <svg
                      className="w-4 h-4 text-brand-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                    <span>
                      {isAr
                        ? "الموقع الجغرافي والخرائط (Google Maps)"
                        : "Location & Google Maps"}
                    </span>
                  </h3>
                  <span className="text-[11px] text-gray-500 dark:text-gray-400">
                    {isAr ? "اختياري" : "Optional"}
                  </span>
                </div>

                {/* 1. رابط الموقع الإلكتروني */}
                <div>
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {isAr
                      ? "الموقع الإلكتروني الرسمي للمركز"
                      : "Official Website URL"}
                  </label>
                  <input
                    type="url"
                    value={formWebsiteUrl}
                    onChange={(e) => setFormWebsiteUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                  />
                </div>

                {/* 2. رابط خرائط Google مع الاستخراج التلقائي */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300">
                      {isAr
                        ? "رابط خرائط Google أو الإحداثيات (الصق الرابط وسيتم التعرف عليه فوراً)"
                        : "Google Maps Link or Coordinates (Paste here)"}
                    </label>
                    <button
                      type="button"
                      onClick={handleOpenGoogleMapsSearch}
                      className="text-[11px] text-brand-600 dark:text-brand-400 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <svg
                        className="w-3 h-3"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                        />
                      </svg>
                      <span>
                        {isAr ? "البحث في خرائط Google" : "Search in Google Maps"}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <input
                        type="text"
                        value={formMapUrl}
                        onChange={(e) => handleMapUrlChange(e.target.value)}
                        placeholder={
                          isAr
                            ? "الصق رابط خرائط Google (مثال: https://maps.google.com/... أو الإحداثيات)"
                            : "Paste Google Maps link (e.g. https://maps.google.com/...)"
                        }
                        className="w-full px-3 py-2 rounded-xl border border-gray-300 dark:border-gray-600 dark:bg-gray-800 text-sm focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                      />
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={handleGetCurrentLocation}
                        disabled={autoLocateLoading}
                        title={
                          isAr
                            ? "طلب فتح الموقع وتحديد إحداثياتك الحالية فوراً من المتصفح"
                            : "Request location access and use current GPS"
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300 text-xs font-bold border border-brand-200 dark:border-brand-800 transition-colors cursor-pointer"
                      >
                        <svg
                          className="w-3.5 h-3.5 text-brand-500 shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                        </svg>
                        <span>{isAr ? "📍 فتح موقعي الحالي" : "📍 My Location"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleAutoLocate}
                        disabled={autoLocateLoading}
                        title={
                          isAr
                            ? "تحديد الإحداثيات تلقائياً بناءً على اسم المركز والمدينة"
                            : "Auto-locate by name & city"
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200 text-xs font-bold transition-colors cursor-pointer"
                      >
                        {autoLocateLoading ? (
                          <div className="w-3.5 h-3.5 border-2 border-brand-500 border-t-transparent rounded-full animate-spin"></div>
                        ) : (
                          <svg
                            className="w-3.5 h-3.5 text-brand-500 shrink-0"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M13 10V3L4 14h7v7l9-11h-7z"
                            />
                          </svg>
                        )}
                        <span>{isAr ? "⚡ تحديد تلقائي" : "Auto-Locate"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Feedback Message */}
                  {autoLocateMsg && (
                    <div
                      className={`mt-2 text-xs font-medium flex items-center gap-1.5 ${
                        autoLocateMsg.type === "success"
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      <span>{autoLocateMsg.text}</span>
                    </div>
                  )}

                  {/* Coordinates detected indicator badge */}
                  {formLatitude && formLongitude && (
                    <div className="mt-2.5 p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
                      <div className="flex items-center gap-1.5 font-medium">
                        <svg
                          className="w-4 h-4 text-emerald-600 shrink-0"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        <span>
                          {isAr ? "تم حفظ الموقع:" : "Location set:"} ({formLatitude},{" "}
                          {formLongitude})
                        </span>
                      </div>
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${formLatitude},${formLongitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-bold text-brand-600 hover:underline"
                      >
                        {isAr ? "معاينة على الخريطة ↗" : "Preview on Map ↗"}
                      </a>
                    </div>
                  )}
                </div>

                {/* 3. خيار متقدم منسدل للتعديل اليدوي على خط العرض والطول */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowManualCoords(!showManualCoords)}
                    className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{showManualCoords ? "▲" : "▼"}</span>
                    <span>
                      {isAr
                        ? "إدخال يدوي للأرقام (خط العرض وخط الطول)"
                        : "Manual coordinates (Latitude & Longitude)"}
                    </span>
                  </button>

                  {showManualCoords && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3 p-3 bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700">
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                          {isAr ? "خط العرض (Latitude)" : "Latitude"}
                        </label>
                        <input
                          type="text"
                          value={formLatitude}
                          onChange={(e) => setFormLatitude(e.target.value)}
                          placeholder="40.9833"
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 text-xs font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-gray-600 dark:text-gray-400 mb-1">
                          {isAr ? "خط الطول (Longitude)" : "Longitude"}
                        </label>
                        <input
                          type="text"
                          value={formLongitude}
                          onChange={(e) => setFormLongitude(e.target.value)}
                          placeholder="28.8167"
                          className="w-full px-3 py-1.5 rounded-lg border border-gray-300 dark:border-gray-600 dark:bg-gray-700 text-xs font-mono"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-xl text-sm font-semibold hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-6 py-2 bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  {actionLoading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>
                        {isAr ? "جاري الإضافة..." : "Adding..."}
                      </span>
                    </>
                  ) : (
                    <span>
                      {isAr ? "إضافة المكان" : "Add Venue"}
                    </span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Custom Confirmation Popup Modal */}
      <ConfirmModal
        isOpen={confirmState.isOpen}
        onClose={closeConfirm}
        onConfirm={async () => {
          await confirmState.onConfirm();
          closeConfirm();
        }}
        title={confirmState.title}
        message={confirmState.message}
        confirmText={confirmState.confirmText}
        cancelText={isAr ? "إلغاء" : "Cancel"}
        variant={confirmState.variant}
        loading={actionLoading}
      />
    </div>
  );
}
