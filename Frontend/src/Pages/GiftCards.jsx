import React, { useState, useEffect } from "react";
import {
  GiftIcon,
  CreditCardIcon,
  PaperAirplaneIcon,
  CheckCircleIcon,
  EnvelopeIcon,
  PlusIcon,
  FunnelIcon,
  ArrowsUpDownIcon,
  TrashIcon,
  ArchiveBoxIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import API_BASE_URL from "../config/api.config.js";
import DashboardLayout from "../Components/Dashboard/DashboardLayout";
import CreateGiftCardModal from "../Components/Dashboard/CreateGiftCardModal";
import { useToast } from "../contexts/ToastContext";
import { useNotifications } from "../contexts/NotificationContext";
import { getCatalogPrice } from "../Data/bookingServices.js";

function GiftCards() {
  const [appointments, setAppointments] = useState([]);
  const [expiringSoon, setExpiringSoon] = useState([]);
  const [remindedCards, setRemindedCards] = useState([]);
  const [showRelances, setShowRelances] = useState(false);
  const [relanceFilter, setRelanceFilter] = useState("todo");
  const [relancePage, setRelancePage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const { showSuccess, showError } = useToast();
  const { refreshNotifications } = useNotifications();
  const [selectedMonth, setSelectedMonth] = useState("");
  const [selectedYear, setSelectedYear] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [sortBy, setSortBy] = useState("status");
  const [showArchives, setShowArchives] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 6;
  const RELANCE_PAGE_SIZE = 5;

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      window.location.href = "/login";
      return;
    }

    fetch(`${API_BASE_URL}/auth/verify`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => res.json())
      .then((data) => {
        if (!data.success) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          window.location.href = "/login";
        } else {
          loadAppointments();
          loadExpiringSoon();
        }
      })
      .catch(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      });
  }, []);

  const loadAppointments = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/appointments`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setAppointments(data.data || []);
      }
    } catch (error) {
      console.error("Erreur lors du chargement des rendez-vous:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadExpiringSoon = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/appointments/gift-cards/expiring-soon`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        setExpiringSoon(data.data || []);
        setRemindedCards(data.reminded || []);
      }
    } catch (error) {
      console.error(
        "Erreur lors du chargement des cartes expirant bientôt:",
        error
      );
    }
  };

  const sendReminder = async (appointmentId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/appointments/${appointmentId}/send-reminder`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        showSuccess("Email de relance envoyé avec succès");
        loadAppointments();
        loadExpiringSoon();
        refreshNotifications();
      } else {
        showError(data.message || "Erreur lors de l'envoi de la relance");
      }
    } catch (error) {
      console.error("Erreur lors de l'envoi de la relance:", error);
      showError("Erreur lors de l'envoi de la relance");
    }
  };

  const markPaymentAsDone = async (appointmentId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/appointments/${appointmentId}/paiement`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ paiementEffectue: true }),
        }
      );

      const data = await response.json();
      if (data.success) {
        loadAppointments();
        showSuccess("Paiement marqué comme effectué");
        refreshNotifications();
      } else {
        showError("Erreur: " + data.message);
      }
    } catch (error) {
      console.error("Erreur lors de la mise à jour du paiement:", error);
      showError("Erreur lors de la mise à jour du paiement");
    }
  };

  const markCarteUtilisee = async (appointmentId) => {
    const confirmed = window.confirm(
      "Marquer cette carte cadeau comme utilisée ? (Le client a utilisé sa carte au salon.)"
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/appointments/${appointmentId}/carte-utilisee`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        loadAppointments();
        loadExpiringSoon();
        showSuccess("Carte cadeau marquée comme utilisée");
      } else {
        showError(data.message || "Erreur lors de la mise à jour");
      }
    } catch (error) {
      console.error("Erreur:", error);
      showError("Erreur lors de la mise à jour");
    }
  };

  const deleteGiftCard = async (appointmentId) => {
    const confirmed = window.confirm(
      "Supprimer définitivement cette carte cadeau ? Cette action est irréversible."
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/appointments/${appointmentId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        loadAppointments();
        loadExpiringSoon();
        showSuccess("Carte cadeau supprimée");
        refreshNotifications();
      } else {
        showError(data.message || "Erreur lors de la suppression");
      }
    } catch (error) {
      console.error("Erreur:", error);
      showError("Erreur lors de la suppression");
    }
  };

  const sendGiftCard = async (appointmentId) => {
    const confirmed = window.confirm(
      "Êtes-vous sûr de vouloir envoyer la carte cadeau au client ?"
    );
    if (!confirmed) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/appointments/${appointmentId}/envoyer-carte-cadeau`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        loadAppointments();
        showSuccess("Carte cadeau envoyée avec succès !");
        refreshNotifications();
      } else {
        showError("Erreur: " + data.message);
      }
    } catch (error) {
      console.error("Erreur lors de l'envoi de la carte cadeau:", error);
      showError("Erreur lors de l'envoi de la carte cadeau");
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const months = [
      "janvier",
      "février",
      "mars",
      "avril",
      "mai",
      "juin",
      "juillet",
      "août",
      "septembre",
      "octobre",
      "novembre",
      "décembre",
    ];
    return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
  };

  // Obtenir les années et mois disponibles
  const getAvailableYearsAndMonths = () => {
    const giftCards = appointments.filter((apt) => apt.carteCadeaux);
    const dates = giftCards.map((gc) => new Date(gc.createdAt));
    const years = [...new Set(dates.map((d) => d.getFullYear()))].sort(
      (a, b) => b - a
    );
    const months = [
      { value: "01", label: "Janvier" },
      { value: "02", label: "Février" },
      { value: "03", label: "Mars" },
      { value: "04", label: "Avril" },
      { value: "05", label: "Mai" },
      { value: "06", label: "Juin" },
      { value: "07", label: "Juillet" },
      { value: "08", label: "Août" },
      { value: "09", label: "Septembre" },
      { value: "10", label: "Octobre" },
      { value: "11", label: "Novembre" },
      { value: "12", label: "Décembre" },
    ];
    return { years, months };
  };

  const { years, months } = getAvailableYearsAndMonths();

  // Filtrer les cartes cadeaux
  const allGiftCards = appointments.filter((apt) => apt.carteCadeaux);
  const archivedCount = allGiftCards.filter((gc) => gc.carteCadeauUtilisee).length;
  const pendingCount = allGiftCards.filter((gc) => !gc.paiementEffectue).length;
  const unusedCount = allGiftCards.filter(
    (gc) => gc.carteCadeauEnvoyee && !gc.carteCadeauUtilisee,
  ).length;
  let giftCards = allGiftCards.filter((gc) =>
    showArchives ? gc.carteCadeauUtilisee : !gc.carteCadeauUtilisee,
  );

  // Appliquer le filtre par mois/année
  if (selectedMonth || selectedYear) {
    giftCards = giftCards.filter((gc) => {
      const date = new Date(gc.createdAt);
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const year = date.getFullYear().toString();

      const monthMatch = !selectedMonth || month === selectedMonth;
      const yearMatch = !selectedYear || year === selectedYear;

      return monthMatch && yearMatch;
    });
  }

  // Filtre par statut
  if (filterStatus) {
    giftCards = giftCards.filter((gc) => {
      if (filterStatus === "pending") return !gc.paiementEffectue;
      if (filterStatus === "paid")
        return gc.paiementEffectue && !gc.carteCadeauEnvoyee;
      if (filterStatus === "sent")
        return (
          gc.carteCadeauEnvoyee &&
          !gc.carteCadeauUtilisee &&
          !gc.relanceEnvoyee
        );
      if (filterStatus === "reminded")
        return gc.relanceEnvoyee && !gc.carteCadeauUtilisee;
      return true;
    });
  }

  // Archive des relances : API prioritaire, sinon dérivée de la liste locale
  const remindedArchive =
    remindedCards.length > 0
      ? remindedCards
      : appointments.filter(
          (a) =>
            a.carteCadeaux && a.relanceEnvoyee && !a.carteCadeauUtilisee
        );

  // Tri
  const statusOrder = (gc) => {
    if (!gc.paiementEffectue) return 0;
    if (!gc.carteCadeauEnvoyee) return 1;
    if (!gc.carteCadeauUtilisee) return 2;
    return 3;
  };

  giftCards = [...giftCards].sort((a, b) => {
    if (sortBy === "status") {
      const diff = statusOrder(a) - statusOrder(b);
      if (diff !== 0) return diff;
      return new Date(b.createdAt) - new Date(a.createdAt);
    }
    if (sortBy === "date-desc")
      return new Date(b.createdAt) - new Date(a.createdAt);
    if (sortBy === "date-asc")
      return new Date(a.createdAt) - new Date(b.createdAt);
    if (sortBy === "name-asc") {
      const nameA = `${a.prenom} ${a.nom}`.toLowerCase();
      const nameB = `${b.prenom} ${b.nom}`.toLowerCase();
      return nameA.localeCompare(nameB);
    }
    if (sortBy === "name-desc") {
      const nameA = `${a.prenom} ${a.nom}`.toLowerCase();
      const nameB = `${b.prenom} ${b.nom}`.toLowerCase();
      return nameB.localeCompare(nameA);
    }
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(giftCards.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedGiftCards = giftCards.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const relanceList =
    relanceFilter === "done" ? remindedArchive : expiringSoon;
  const relanceTotalPages = Math.max(
    1,
    Math.ceil(relanceList.length / RELANCE_PAGE_SIZE),
  );
  const relanceSafePage = Math.min(relancePage, relanceTotalPages);
  const paginatedRelances = relanceList.slice(
    (relanceSafePage - 1) * RELANCE_PAGE_SIZE,
    relanceSafePage * RELANCE_PAGE_SIZE,
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [showArchives, showRelances, filterStatus, selectedMonth, selectedYear, sortBy]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  useEffect(() => {
    setRelancePage(1);
  }, [relanceFilter, showRelances]);

  useEffect(() => {
    if (relancePage > relanceTotalPages) setRelancePage(relanceTotalPages);
  }, [relancePage, relanceTotalPages]);

  const handleCreateSuccess = () => {
    showSuccess("Carte cadeau créée avec succès ! Un email a été envoyé au client.");
    loadAppointments();
    loadExpiringSoon();
    refreshNotifications();
  };

  return (
    <DashboardLayout>
      <CreateGiftCardModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleCreateSuccess}
      />
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <div className="mb-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-[#8b6f6f] mb-2">
                  {showRelances
                    ? "Relances"
                    : showArchives
                      ? "Archives"
                      : "Cartes cadeaux"}
                </h1>
                <p className="text-sm sm:text-base text-gray-600">
                  {showRelances
                    ? "Cartes à relancer et relances déjà envoyées"
                    : showArchives
                      ? "Cartes déjà utilisées, conservées pour éviter toute réutilisation"
                      : "Gérez les demandes de cartes cadeaux"}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    setShowRelances((open) => !open);
                    setShowArchives(false);
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold shadow-lg transition-colors ${
                    showRelances
                      ? "bg-[#8b6f6f] text-white hover:bg-[#7a5f5f]"
                      : "border border-[#8b6f6f]/20 bg-white text-[#8b6f6f] hover:bg-[#fcebeb]"
                  }`}
                >
                  <EnvelopeIcon className="h-5 w-5" />
                  {showRelances
                    ? "Cartes en cours"
                    : `Relance (${expiringSoon.length})`}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowArchives((open) => !open);
                    setShowRelances(false);
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold shadow-lg transition-colors ${
                    showArchives
                      ? "bg-[#8b6f6f] text-white hover:bg-[#7a5f5f]"
                      : "border border-[#8b6f6f]/20 bg-white text-[#8b6f6f] hover:bg-[#fcebeb]"
                  }`}
                >
                  <ArchiveBoxIcon className="h-5 w-5" />
                  {showArchives
                    ? "Cartes en cours"
                    : `Archives (${archivedCount})`}
                </button>
                {!showArchives && !showRelances && (
                  <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#8b6f6f] px-6 py-3 font-semibold text-white shadow-lg transition-colors hover:bg-[#7a5f5f]"
                  >
                    <PlusIcon className="h-5 w-5" />
                    <span className="hidden sm:inline">Nouvelle carte cadeau</span>
                    <span className="sm:hidden">Nouvelle</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Filtres et tri */}
          {!showRelances && (
          <div className="flex flex-wrap items-center gap-4 mb-6 p-4 sm:p-5 bg-white rounded-xl shadow-lg border border-gray-100">
            <div className="flex items-center gap-2 flex-wrap">
              <FunnelIcon className="w-5 h-5 text-[#8b6f6f] shrink-0" />
              <span className="text-sm font-bold text-gray-700 shrink-0">
                Filtres :
              </span>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-[#8b6f6f] focus:ring-1 focus:ring-[#f0cfcf] focus:outline-none text-sm font-medium"
                aria-label="Filtrer par statut"
              >
                <option value="">Tous les statuts</option>
                <option value="pending">En attente de paiement</option>
                <option value="paid">Payées (à envoyer)</option>
                <option value="sent">Envoyées (non utilisées)</option>
                {!showArchives && (
                  <option value="reminded">Relances envoyées</option>
                )}
              </select>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-[#8b6f6f] focus:ring-1 focus:ring-[#f0cfcf] focus:outline-none text-sm"
                aria-label="Filtrer par mois"
              >
                <option value="">Tous les mois</option>
                {months.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-[#8b6f6f] focus:ring-1 focus:ring-[#f0cfcf] focus:outline-none text-sm"
                aria-label="Filtrer par année"
              >
                <option value="">Toutes les années</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2 flex-wrap sm:ml-auto">
              <ArrowsUpDownIcon className="w-5 h-5 text-[#8b6f6f] shrink-0" />
              <span className="text-sm font-bold text-gray-700 shrink-0">
                Trier :
              </span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border-2 border-gray-200 rounded-lg focus:border-[#8b6f6f] focus:ring-1 focus:ring-[#f0cfcf] focus:outline-none text-sm font-medium"
                aria-label="Trier par"
              >
                <option value="status">Par statut (à traiter d'abord)</option>
                <option value="date-desc">Plus récentes d'abord</option>
                <option value="date-asc">Plus anciennes d'abord</option>
                <option value="name-asc">Nom A → Z</option>
                <option value="name-desc">Nom Z → A</option>
              </select>
            </div>
            {(filterStatus || selectedMonth || selectedYear || sortBy !== "status") && (
              <button
                type="button"
                onClick={() => {
                  setFilterStatus("");
                  setSelectedMonth("");
                  setSelectedYear("");
                  setSortBy("status");
                }}
                className="px-4 py-2 text-sm font-semibold text-[#8b6f6f] hover:bg-[#f0cfcf]/30 rounded-lg transition-colors"
              >
                Réinitialiser
              </button>
            )}
          </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-xl p-4 shadow-lg border border-gray-100">
              <p className="text-sm text-gray-600 mb-1">Total</p>
              <p className="text-2xl font-black text-[#8b6f6f]">
                {allGiftCards.length}
              </p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-lg border border-gray-100">
              <p className="text-sm text-gray-600 mb-1">En attente</p>
              <p className="text-2xl font-black text-yellow-600">
                {pendingCount}
              </p>
            </div>
            <div className="bg-white rounded-xl p-4 shadow-lg border border-gray-100">
              <p className="text-sm text-gray-600 mb-1">Non utilisées</p>
              <p className="text-2xl font-black text-blue-600">
                {unusedCount}
              </p>
            </div>
          </div>

          {showRelances && (
            <div className="mb-6 space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    id: "todo",
                    label: "À relancer",
                    count: expiringSoon.length,
                  },
                  {
                    id: "done",
                    label: "Déjà relancées",
                    count: remindedArchive.length,
                  },
                ].map((filter) => (
                  <button
                    key={filter.id}
                    type="button"
                    onClick={() => setRelanceFilter(filter.id)}
                    className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
                      relanceFilter === filter.id
                        ? "bg-[#8b6f6f] text-white"
                        : "border border-gray-200 bg-white text-gray-600 hover:border-[#8b6f6f]/40"
                    }`}
                  >
                    {filter.label}
                    <span className="ml-1.5 opacity-80">({filter.count})</span>
                  </button>
                ))}
              </div>

              {relanceList.length === 0 ? (
                <div
                  className={`rounded-xl border-2 p-6 ${
                    relanceFilter === "todo"
                      ? "border-yellow-200 bg-yellow-50"
                      : "border-emerald-200 bg-emerald-50"
                  }`}
                >
                  <p
                    className={`text-sm font-semibold ${
                      relanceFilter === "todo"
                        ? "text-yellow-800"
                        : "text-emerald-800"
                    }`}
                  >
                    {relanceFilter === "todo"
                      ? "Aucune carte à relancer pour le moment."
                      : "Aucune relance envoyée pour le moment."}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-gray-500">
                    {relanceList.length} carte
                    {relanceList.length > 1 ? "s" : ""} · page {relanceSafePage}{" "}
                    / {relanceTotalPages}
                  </p>
                  {paginatedRelances.map((card) => {
                    const expirationDate = card.expirationDate
                      ? new Date(card.expirationDate)
                      : null;
                    const expirationFormatted = expirationDate
                      ? expirationDate.toLocaleDateString("fr-FR", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })
                      : null;

                    return (
                      <div
                        key={card._id}
                        className={`rounded-xl border bg-white p-4 shadow-sm ${
                          relanceFilter === "todo"
                            ? "border-yellow-200"
                            : "border-emerald-100"
                        }`}
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex-1">
                            <p className="font-semibold text-gray-800">
                              {card.prenom} {card.nom}
                            </p>
                            <p className="text-sm text-gray-600">
                              {card.service}
                              {card.codeCarteCadeau
                                ? ` • Code: ${card.codeCarteCadeau}`
                                : ""}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs">
                              {relanceFilter === "done" && card.dateRelance && (
                                <span className="font-medium text-emerald-700">
                                  Relancée le{" "}
                                  {new Date(card.dateRelance).toLocaleDateString(
                                    "fr-FR",
                                  )}
                                </span>
                              )}
                              {expirationFormatted && (
                                <span
                                  className={
                                    relanceFilter === "todo"
                                      ? "text-yellow-700"
                                      : "text-gray-500"
                                  }
                                >
                                  Expire le {expirationFormatted}
                                  {typeof card.daysUntilExpiration === "number"
                                    ? card.daysUntilExpiration >= 0
                                      ? ` (${card.daysUntilExpiration} j restants)`
                                      : " (expirée)"
                                    : ""}
                                </span>
                              )}
                            </div>
                          </div>
                          {relanceFilter === "todo" && (
                            <button
                              onClick={() => sendReminder(card._id)}
                              className="flex items-center justify-center gap-2 rounded-lg bg-yellow-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-yellow-600"
                            >
                              <EnvelopeIcon className="h-4 w-4" />
                              Envoyer relance
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  {relanceTotalPages > 1 && (
                    <div className="flex flex-col items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-lg sm:flex-row">
                      <button
                        type="button"
                        onClick={() =>
                          setRelancePage((page) => Math.max(1, page - 1))
                        }
                        disabled={relanceSafePage === 1}
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-[#8b6f6f] disabled:opacity-40"
                      >
                        <ChevronLeftIcon className="h-4 w-4" />
                        Précédent
                      </button>
                      <div className="flex flex-wrap items-center justify-center gap-1">
                        {Array.from(
                          { length: relanceTotalPages },
                          (_, index) => index + 1,
                        ).map((page) => (
                          <button
                            key={page}
                            type="button"
                            onClick={() => setRelancePage(page)}
                            className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold ${
                              page === relanceSafePage
                                ? "bg-[#8b6f6f] text-white"
                                : "bg-[#fcebeb] text-[#8b6f6f]"
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setRelancePage((page) =>
                            Math.min(relanceTotalPages, page + 1),
                          )
                        }
                        disabled={relanceSafePage === relanceTotalPages}
                        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-[#8b6f6f] disabled:opacity-40"
                      >
                        Suivant
                        <ChevronRightIcon className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {showRelances ? null : isLoading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Chargement des cartes cadeaux...</p>
          </div>
        ) : giftCards.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl shadow-lg">
            <p className="text-gray-600">
              {showArchives
                ? "Aucune carte utilisée dans les archives"
                : "Aucune carte cadeau pour le moment"}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-gray-500">
              {giftCards.length} carte{giftCards.length > 1 ? "s" : ""} · page{" "}
              {safePage} / {totalPages}
            </p>
            {paginatedGiftCards.map((giftCard) => (
              <div
                key={giftCard._id}
                className="bg-white rounded-2xl p-4 sm:p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300"
              >
                <div className="flex flex-col gap-4">
                  <div className="flex-1">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-[#f0cfcf] rounded-full flex items-center justify-center flex-shrink-0">
                          <GiftIcon className="w-6 h-6 text-[#8b6f6f]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-[#47403B] text-sm sm:text-base">
                            {giftCard.prenom} {giftCard.nom}
                          </p>
                          <p className="text-xs text-gray-500">
                            {giftCard.email} • {giftCard.telephone}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {!giftCard.paiementEffectue && (
                          <span className="px-3 py-1 rounded-full text-xs font-semibold border bg-yellow-100 text-yellow-800 border-yellow-200">
                            Paiement en attente
                          </span>
                        )}
                        {giftCard.paiementEffectue &&
                          !giftCard.carteCadeauEnvoyee && (
                            <span className="px-3 py-1 rounded-full text-xs font-semibold border bg-green-100 text-green-800 border-green-200">
                              Paiement effectué
                            </span>
                          )}
                        {giftCard.carteCadeauEnvoyee && (
                          <span className="px-3 py-1 rounded-full text-xs font-semibold border bg-blue-100 text-blue-800 border-blue-200">
                            Carte envoyée
                          </span>
                        )}
                        {giftCard.relanceEnvoyee && !giftCard.carteCadeauUtilisee && (
                          <span className="px-3 py-1 rounded-full text-xs font-semibold border bg-emerald-100 text-emerald-800 border-emerald-200">
                            Relance envoyée
                          </span>
                        )}
                        {giftCard.carteCadeauUtilisee && (
                          <span className="px-3 py-1 rounded-full text-xs font-semibold border bg-emerald-100 text-emerald-800 border-emerald-200">
                            Carte utilisée
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="mb-3">
                      <p className="text-sm sm:text-base text-gray-700">
                        <span className="font-semibold text-[#8b6f6f]">
                          Service :
                        </span>{" "}
                        {giftCard.service}
                      </p>
                      {(() => {
                        const catalog =
                          giftCard.montantCatalogue ||
                          getCatalogPrice(giftCard.service);
                        const price = giftCard.montant ?? catalog;
                        if (price == null) return null;
                        const onPromo = catalog && price < catalog;
                        return (
                          <p className="mt-1 text-sm text-gray-700">
                            <span className="font-semibold text-[#8b6f6f]">
                              Montant :
                            </span>{" "}
                            {onPromo ? (
                              <>
                                <span className="font-semibold text-[#c97886]">
                                  {price}€
                                </span>
                                <span className="ml-2 text-gray-400 line-through">
                                  {catalog}€
                                </span>
                                {giftCard.remisePourcent ? (
                                  <span className="ml-2 rounded-full bg-[#c97886] px-2 py-0.5 text-[11px] font-semibold text-white">
                                    −{giftCard.remisePourcent} %
                                  </span>
                                ) : null}
                              </>
                            ) : (
                              `${price}€`
                            )}
                          </p>
                        );
                      })()}
                      {giftCard.codeCarteCadeau && (
                        <p className="text-sm text-gray-600 mt-1">
                          <span className="font-semibold">Code :</span>{" "}
                          {giftCard.codeCarteCadeau}
                        </p>
                      )}
                    </div>
                    {giftCard.message && (
                      <p className="text-sm text-gray-600 italic mb-2">
                        "{giftCard.message}"
                      </p>
                    )}
                    <p className="text-xs text-gray-500">
                      Demandée le {formatDate(giftCard.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-4 border-t border-gray-100">
                    {!giftCard.paiementEffectue && (
                      <button
                        onClick={() => markPaymentAsDone(giftCard._id)}
                        className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-green-500 text-white font-semibold hover:bg-green-600 transition-all duration-300 text-sm sm:text-base"
                        title="Marquer le paiement comme effectué"
                      >
                        <CreditCardIcon className="w-5 h-5" />
                        <span className="sm:inline">Paiement effectué</span>
                      </button>
                    )}
                    {giftCard.paiementEffectue &&
                      !giftCard.carteCadeauEnvoyee && (
                        <button
                          onClick={() => sendGiftCard(giftCard._id)}
                          className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-blue-500 text-white font-semibold hover:bg-blue-600 transition-all duration-300 text-sm sm:text-base"
                          title="Envoyer la carte cadeau"
                        >
                          <PaperAirplaneIcon className="w-5 h-5" />
                          <span className="sm:inline">
                            Envoyer la carte cadeau
                          </span>
                        </button>
                      )}
                    {giftCard.carteCadeauEnvoyee && !giftCard.carteCadeauUtilisee && (
                      <button
                        onClick={() => markCarteUtilisee(giftCard._id)}
                        className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-white font-semibold hover:bg-emerald-600 transition-all duration-300 text-sm sm:text-base"
                        title="Le client a utilisé sa carte au salon"
                      >
                        <CheckCircleIcon className="w-5 h-5" />
                        <span className="sm:inline">Carte utilisée</span>
                      </button>
                    )}
                    {giftCard.carteCadeauEnvoyee && giftCard.carteCadeauUtilisee && (
                      <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-sm sm:text-base font-medium">
                        <CheckCircleIcon className="w-5 h-5" />
                        <span>Carte utilisée</span>
                      </div>
                    )}
                    <button
                      onClick={() => deleteGiftCard(giftCard._id)}
                      className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 font-semibold hover:bg-red-100 transition-all duration-300 text-sm sm:text-base"
                      title="Supprimer la carte cadeau"
                    >
                      <TrashIcon className="w-5 h-5" />
                      <span className="sm:inline">Supprimer</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {totalPages > 1 && (
              <div className="flex flex-col items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-lg sm:flex-row">
                <button
                  type="button"
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  disabled={safePage === 1}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-[#8b6f6f] disabled:opacity-40"
                >
                  <ChevronLeftIcon className="h-4 w-4" />
                  Précédent
                </button>
                <div className="flex flex-wrap items-center justify-center gap-1">
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                    (page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold ${
                          page === safePage
                            ? "bg-[#8b6f6f] text-white"
                            : "bg-[#fcebeb] text-[#8b6f6f]"
                        }`}
                      >
                        {page}
                      </button>
                    ),
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  disabled={safePage === totalPages}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-[#8b6f6f] disabled:opacity-40"
                >
                  Suivant
                  <ChevronRightIcon className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default GiftCards;
