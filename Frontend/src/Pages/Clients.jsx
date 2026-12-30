import React, { useState, useEffect, useCallback } from "react";
import {
  PencilIcon,
  UserIcon,
  EnvelopeIcon,
  PhoneIcon,
  CalendarIcon,
  XMarkIcon,
  CheckIcon,
  SparklesIcon,
  XCircleIcon,
  TrashIcon,
  MagnifyingGlassIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@heroicons/react/24/outline";
import DashboardLayout from "../Components/Dashboard/DashboardLayout";
import API_BASE_URL from "../config/api.config.js";
import { useToast } from "../contexts/ToastContext";

function Clients() {
  const [clients, setClients] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedClient, setSelectedClient] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [clientSoinsModal, setClientSoinsModal] = useState(null);
  const { showSuccess, showError } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [letterFilter, setLetterFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 6;

  const [editForm, setEditForm] = useState({
    allergies: "",
    notes: "",
    preferences: "",
    autresInfos: "",
  });

  const loadClients = useCallback(async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/clients`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setClients(data.data || []);
      }
    } catch (error) {
      console.error("Erreur lors du chargement des clients:", error);
      showError("Erreur lors du chargement des clients");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!clientSoinsModal && !isEditing) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (clientSoinsModal) setClientSoinsModal(null);
      else handleCancel();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [clientSoinsModal, isEditing]);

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
          loadClients();
        }
      })
      .catch(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        window.location.href = "/login";
      });
  }, [loadClients]);

  const handleEditClick = (client) => {
    setSelectedClient(client);
    setEditForm({
      allergies: client.allergies || "",
      notes: client.notes || "",
      preferences: client.preferences || "",
      autresInfos: client.autresInfos || "",
    });
    setIsEditing(true);
  };

  const handleSave = async () => {
    try {
      const token = localStorage.getItem("token");
      const clientData = {
        email: selectedClient.email,
        nom: selectedClient.nom,
        prenom: selectedClient.prenom,
        telephone: selectedClient.telephone,
        allergies: editForm.allergies,
        notes: editForm.notes,
        preferences: editForm.preferences,
        autresInfos: editForm.autresInfos,
      };

      const response = await fetch(`${API_BASE_URL}/clients`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(clientData),
      });

      const data = await response.json();
      if (data.success) {
        showSuccess("Client enregistré");
        setIsEditing(false);
        setSelectedClient(null);
        loadClients();
      } else {
        showError(data.message || "Erreur lors de l'enregistrement");
      }
    } catch (error) {
      console.error("Erreur:", error);
      showError("Erreur lors de l'enregistrement");
    }
  };

  const handleDeleteClient = async (client) => {
    const name = `${client.prenom || ""} ${client.nom || ""}`.trim() || client.email;
    const confirmed = window.confirm(
      `Supprimer le client « ${name} » ?\n\nCela supprimera aussi tous ses rendez-vous et cartes cadeaux. Cette action est irréversible.`
    );
    if (!confirmed) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/clients/${encodeURIComponent(client.email)}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        showSuccess("Client supprimé");
        setClientSoinsModal(null);
        setIsEditing(false);
        setSelectedClient(null);
        loadClients();
      } else {
        showError(data.message || "Erreur lors de la suppression");
      }
    } catch (error) {
      console.error("Erreur:", error);
      showError("Erreur lors de la suppression");
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setSelectedClient(null);
    setEditForm({
      allergies: "",
      notes: "",
      preferences: "",
      autresInfos: "",
    });
  };

  // Récapitulatif des soins uniques (service -> nombre de fois)
  const getSoinsSummary = (appointments) => {
    if (!appointments || appointments.length === 0) return [];
    const countByService = {};
    appointments.forEach((apt) => {
      if (apt.status === "cancelled" || apt.status === "no_show") return;
      if (apt.carteCadeaux) {
        const label = "Carte cadeaux";
        countByService[label] = (countByService[label] || 0) + 1;
      } else if (apt.service) {
        countByService[apt.service] = (countByService[apt.service] || 0) + 1;
      }
    });
    return Object.entries(countByService).map(([service, count]) => ({
      service,
      count,
    }));
  };

  const updateAppointmentStatus = async (appointmentId, status) => {
    const token = localStorage.getItem("token");
    const response = await fetch(
      `${API_BASE_URL}/appointments/${appointmentId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      },
    );
    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || "Impossible de mettre à jour le rendez-vous");
    }
    return data.data;
  };

  const markAppointmentNoShow = async (apt) => {
    if (!apt?._id) return;
    const nextStatus = apt.status === "no_show" ? "pending" : "no_show";
    const confirmed = window.confirm(
      nextStatus === "no_show"
        ? apt.status === "cancelled"
          ? "Ce rendez-vous est marqué annulé. Le passer en non honoré ? Aucun email ne sera envoyé."
          : "Marquer ce rendez-vous comme non honoré ?"
        : "Retirer l’indication « non honoré » ?",
    );
    if (!confirmed) return;
    try {
      const updated = await updateAppointmentStatus(apt._id, nextStatus);
      showSuccess(
        nextStatus === "no_show"
          ? "Rendez-vous marqué comme non honoré"
          : "Indication retirée",
      );
      await loadClients();
      setClientSoinsModal((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          appointments: (prev.appointments || []).map((item) =>
            item._id === apt._id ? { ...item, status: updated.status } : item,
          ),
        };
      });
    } catch (error) {
      showError(error.message || "Impossible de mettre à jour le rendez-vous");
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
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

  const getStatusMeta = (status) => {
    if (status === "completed") {
      return { label: "Effectué", className: "bg-blue-100 text-blue-800" };
    }
    if (status === "cancelled") {
      return { label: "Annulé", className: "bg-red-100 text-red-800" };
    }
    if (status === "no_show") {
      return { label: "Non honoré", className: "bg-amber-100 text-amber-900" };
    }
    if (status === "confirmed") {
      return { label: "Confirmé", className: "bg-emerald-100 text-emerald-800" };
    }
    return { label: "En attente", className: "bg-gray-200 text-gray-700" };
  };

  const clientInitials = (client) => {
    const first = String(client?.prenom || "").trim().charAt(0);
    const last = String(client?.nom || "").trim().charAt(0);
    return `${first}${last}`.toUpperCase() || "?";
  };

  const normalizeText = (value) =>
    String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const clientLetter = (client) => {
    const lastName = (client.nom || "").trim();
    const firstLetter =
      lastName.length > 0 ? lastName.charAt(0).toUpperCase() : "#";
    const normalizedLetter = firstLetter
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    return /[A-Z]/.test(normalizedLetter) ? normalizedLetter : "#";
  };

  const filteredClients = clients.filter((client) => {
    const search = normalizeText(searchTerm).trim();
    if (!search) return true;
    const fullName = normalizeText(`${client.prenom} ${client.nom}`);
    const reverseName = normalizeText(`${client.nom} ${client.prenom}`);
    const email = normalizeText(client.email);
    const phone = String(client.telephone || "").replace(/\s/g, "");
    const searchDigits = searchTerm.replace(/\s/g, "");
    return (
      fullName.includes(search) ||
      reverseName.includes(search) ||
      email.includes(search) ||
      (searchDigits && phone.includes(searchDigits))
    );
  });

  const availableLetters = [
    ...new Set(filteredClients.map((client) => clientLetter(client))),
  ].sort();

  const letterFilteredClients = letterFilter
    ? filteredClients.filter((client) => clientLetter(client) === letterFilter)
    : filteredClients;

  const sortedClients = [...letterFilteredClients].sort((a, b) => {
    const lastNameA = (a.nom || "").toLowerCase();
    const lastNameB = (b.nom || "").toLowerCase();
    if (lastNameA !== lastNameB) {
      return lastNameA.localeCompare(lastNameB, "fr");
    }
    return (a.prenom || "")
      .toLowerCase()
      .localeCompare((b.prenom || "").toLowerCase(), "fr");
  });

  const totalPages = Math.max(1, Math.ceil(sortedClients.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedClients = sortedClients.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const organizeClientsByLastName = (clientsList) => {
    const grouped = {};
    clientsList.forEach((client) => {
      const letter = clientLetter(client);
      if (!grouped[letter]) grouped[letter] = [];
      grouped[letter].push(client);
    });
    return grouped;
  };

  const clientsByLetter =
    paginatedClients.length > 0
      ? organizeClientsByLastName(paginatedClients)
      : {};
  const letters = Object.keys(clientsByLetter).sort();

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, letterFilter]);

  useEffect(() => {
    if (currentPage > totalPages) setCurrentPage(totalPages);
  }, [currentPage, totalPages]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [safePage, searchTerm, letterFilter]);

  return (
    <DashboardLayout>
      {/* Modal Soins du client */}
      {clientSoinsModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#2f2826]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={() => setClientSoinsModal(null)}
        >
          <div
            className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-[2rem]"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="client-soins-title"
          >
            <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#f0cfcf] via-[#e8b8be] to-[#c97886] px-5 py-4 sm:px-7 sm:py-6">
              <div
                className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/20"
                aria-hidden
              />
              <div className="relative flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-sm font-black text-white">
                    {clientInitials(clientSoinsModal)}
                  </div>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">
                      <SparklesIcon className="h-3.5 w-3.5 shrink-0" />
                      Fiche cliente
                    </p>
                    <h3
                      id="client-soins-title"
                      className="mt-1 break-words text-xl font-black leading-tight text-white sm:text-2xl"
                    >
                      Soins de {clientSoinsModal.prenom} {clientSoinsModal.nom}
                    </h3>
                    {(clientSoinsModal.appointments || []).some(
                      (apt) => apt.status === "no_show",
                    ) && (
                      <p className="mt-1.5 text-xs font-semibold text-white/95 sm:text-sm">
                        Non honoré
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setClientSoinsModal(null)}
                  className="shrink-0 rounded-xl bg-white/20 p-2 text-white transition hover:bg-white/30"
                  aria-label="Fermer"
                >
                  <XMarkIcon className="h-5 w-5 sm:h-6 sm:w-6" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:px-7 sm:py-6">
              <div className="grid gap-2 rounded-2xl bg-[#fff7f7] p-3 sm:grid-cols-2 sm:p-4">
                <div className="flex min-w-0 items-start gap-2 text-sm text-gray-700">
                  <EnvelopeIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#8b6f6f]" />
                  <span className="break-all">{clientSoinsModal.email}</span>
                </div>
                <div className="flex min-w-0 items-start gap-2 text-sm text-gray-700">
                  <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#8b6f6f]" />
                  <span>{clientSoinsModal.telephone || "Téléphone non renseigné"}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  <CalendarIcon className="h-4 w-4 shrink-0 text-[#8b6f6f]" />
                  <span>
                    {clientSoinsModal.totalAppointments ||
                      (clientSoinsModal.appointments || []).length}{" "}
                    rendez-vous
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setClientSoinsModal(null);
                      handleEditClick(clientSoinsModal);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#8b6f6f] px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <PencilIcon className="h-3.5 w-3.5" />
                    Modifier
                  </button>
                  {(clientSoinsModal.allergies ||
                    clientSoinsModal.notes ||
                    clientSoinsModal.preferences ||
                    clientSoinsModal.autresInfos) && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#8b6f6f]">
                      Notes enregistrées
                    </span>
                  )}
                </div>
              </div>

              {(clientSoinsModal.allergies ||
                clientSoinsModal.notes ||
                clientSoinsModal.preferences ||
                clientSoinsModal.autresInfos) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {clientSoinsModal.allergies && (
                    <div className="rounded-2xl border border-red-100 bg-red-50/70 p-3">
                      <p className="text-xs font-bold uppercase tracking-wide text-red-700">
                        Allergies
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                        {clientSoinsModal.allergies}
                      </p>
                    </div>
                  )}
                  {clientSoinsModal.preferences && (
                    <div className="rounded-2xl border border-[#f0cfcf] bg-[#fcebeb]/70 p-3">
                      <p className="text-xs font-bold uppercase tracking-wide text-[#8b6f6f]">
                        Préférences
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                        {clientSoinsModal.preferences}
                      </p>
                    </div>
                  )}
                  {clientSoinsModal.notes && (
                    <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-3">
                      <p className="text-xs font-bold uppercase tracking-wide text-amber-800">
                        Notes
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                        {clientSoinsModal.notes}
                      </p>
                    </div>
                  )}
                  {clientSoinsModal.autresInfos && (
                    <div className="rounded-2xl border border-gray-200 bg-gray-50 p-3">
                      <p className="text-xs font-bold uppercase tracking-wide text-gray-600">
                        Autres informations
                      </p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                        {clientSoinsModal.autresInfos}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {clientSoinsModal.appointments &&
              clientSoinsModal.appointments.length > 0 ? (
                <>
                  {getSoinsSummary(clientSoinsModal.appointments).length > 0 && (
                    <div className="rounded-2xl bg-[#fcebeb] p-4">
                      <p className="mb-3 text-sm font-bold text-[#8b6f6f]">
                        Soins choisis
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {getSoinsSummary(clientSoinsModal.appointments).map(
                          ({ service, count }) => (
                            <span
                              key={service}
                              className="inline-flex max-w-full items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm text-gray-700 shadow-sm"
                            >
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#8b6f6f]" />
                              <span className="min-w-0 break-words">{service}</span>
                              {count > 1 && (
                                <span className="shrink-0 text-xs text-gray-500">
                                  {count} fois
                                </span>
                              )}
                            </span>
                          ),
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="mb-3 text-sm font-bold text-[#8b6f6f]">
                      Historique des rendez-vous
                    </p>
                    <div className="space-y-3">
                      {clientSoinsModal.appointments.map((apt) => {
                        const statusMeta = getStatusMeta(apt.status);
                        return (
                          <div
                            key={apt._id || `${apt.date}-${apt.heure}-${apt.service}`}
                            className="rounded-2xl border border-gray-100 bg-[#fffafa] p-3 sm:p-4"
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div className="min-w-0">
                                {apt.carteCadeaux ? (
                                  <>
                                    <p className="break-words font-semibold text-gray-800">
                                      Carte cadeaux
                                    </p>
                                    {apt.service && (
                                      <p className="mt-0.5 break-words text-sm text-gray-600">
                                        {apt.service}
                                      </p>
                                    )}
                                  </>
                                ) : (
                                  <p className="break-words font-semibold text-gray-800">
                                    {apt.service}
                                  </p>
                                )}
                                <p className="mt-1 text-xs text-gray-500">
                                  {apt.date
                                    ? formatDate(apt.date)
                                    : formatDate(apt.createdAt)}
                                  {apt.heure && ` à ${apt.heure}`}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {apt.carteCadeaux && (
                                  <span
                                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                      apt.carteCadeauUtilisee
                                        ? "bg-emerald-100 text-emerald-800"
                                        : apt.carteCadeauEnvoyee
                                          ? "bg-blue-100 text-blue-800"
                                          : "bg-yellow-100 text-yellow-800"
                                    }`}
                                  >
                                    {apt.carteCadeauUtilisee
                                      ? "Carte utilisée"
                                      : apt.carteCadeauEnvoyee
                                        ? "Carte envoyée"
                                        : "En attente"}
                                  </span>
                                )}
                                {apt.status && !apt.carteCadeaux && (
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${statusMeta.className}`}
                                  >
                                    {apt.status === "cancelled" && (
                                      <XCircleIcon
                                        className="h-3.5 w-3.5 shrink-0"
                                        aria-hidden
                                      />
                                    )}
                                    {statusMeta.label}
                                  </span>
                                )}
                                {!apt.carteCadeaux &&
                                  apt._id &&
                                  apt.status !== "completed" && (
                                    <button
                                      type="button"
                                      onClick={() => markAppointmentNoShow(apt)}
                                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                                        apt.status === "no_show"
                                          ? "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                          : "bg-amber-50 text-amber-900 hover:bg-amber-100"
                                      }`}
                                    >
                                      {apt.status === "no_show"
                                        ? "Retirer"
                                        : "Non honoré"}
                                    </button>
                                  )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <p className="py-8 text-center text-gray-600">
                  Aucun rendez-vous pour le moment.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal d'édition */}
      {isEditing && selectedClient && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#2f2826]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={handleCancel}
        >
          <div
            className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-2xl sm:max-h-[90vh] sm:rounded-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 bg-gradient-to-br from-[#f0cfcf] via-[#e8b8be] to-[#c97886] p-4 sm:p-6">
              <h3 className="min-w-0 text-xl font-black leading-tight text-white sm:text-2xl">
                Modifier les informations
              </h3>
              <button
                onClick={handleCancel}
                className="shrink-0 rounded-lg bg-white/20 p-2 text-white transition-colors hover:bg-white/30"
                aria-label="Fermer"
              >
                <XMarkIcon className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
              <div>
                <h4 className="text-lg font-bold text-[#8b6f6f] mb-4">
                  {selectedClient.prenom} {selectedClient.nom}
                </h4>
                <div className="space-y-2 text-sm text-gray-600">
                  <p>
                    <span className="font-semibold">Email :</span>{" "}
                    {selectedClient.email}
                  </p>
                  <p>
                    <span className="font-semibold">Téléphone :</span>{" "}
                    {selectedClient.telephone || "Non renseigné"}
                  </p>
                  <p>
                    <span className="font-semibold">Total rendez-vous :</span>{" "}
                    {selectedClient.totalAppointments || 0}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Allergies
                </label>
                <textarea
                  value={editForm.allergies}
                  onChange={(e) =>
                    setEditForm({ ...editForm, allergies: e.target.value })
                  }
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#8b6f6f] focus:outline-none resize-none"
                  rows="3"
                  placeholder="Indiquez les allergies du client..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={editForm.notes}
                  onChange={(e) =>
                    setEditForm({ ...editForm, notes: e.target.value })
                  }
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#8b6f6f] focus:outline-none resize-none"
                  rows="4"
                  placeholder="Notes sur le client..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Préférences
                </label>
                <textarea
                  value={editForm.preferences}
                  onChange={(e) =>
                    setEditForm({ ...editForm, preferences: e.target.value })
                  }
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#8b6f6f] focus:outline-none resize-none"
                  rows="3"
                  placeholder="Préférences du client..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Autres informations
                </label>
                <textarea
                  value={editForm.autresInfos}
                  onChange={(e) =>
                    setEditForm({ ...editForm, autresInfos: e.target.value })
                  }
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:border-[#8b6f6f] focus:outline-none resize-none"
                  rows="3"
                  placeholder="Autres informations importantes..."
                />
              </div>

              <div className="flex flex-col gap-3 pt-4 sm:flex-row">
                <button
                  onClick={handleSave}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#8b6f6f] px-6 py-3 font-semibold text-white transition-colors hover:bg-[#7a5f5f]"
                >
                  <CheckIcon className="h-5 w-5" />
                  Enregistrer
                </button>
                <button
                  onClick={handleCancel}
                  className="flex-1 rounded-xl bg-gray-200 px-6 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-300"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="w-full">
        <div className="mb-6">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-[#8b6f6f] mb-2">
            Suivi clients
          </h1>
          <p className="text-sm sm:text-base text-gray-600">
            Gérez le suivi de vos clients et leurs rendez-vous
          </p>
        </div>

        {/* Barre de recherche */}
        <div className="mb-4">
          <div className="relative">
            <MagnifyingGlassIcon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#8b6f6f]" />
            <input
              type="search"
              placeholder="Rechercher un nom, un email ou un téléphone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border-2 border-gray-200 py-3 pl-12 pr-4 focus:border-[#8b6f6f] focus:outline-none"
            />
          </div>
        </div>

        {!isLoading && clients.length > 0 && (
          <div className="mb-6 space-y-3">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setLetterFilter("")}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  letterFilter === ""
                    ? "bg-[#8b6f6f] text-white"
                    : "bg-white text-[#8b6f6f] shadow-sm"
                }`}
              >
                Tous
              </button>
              {availableLetters.map((letter) => (
                <button
                  key={letter}
                  type="button"
                  onClick={() =>
                    setLetterFilter((current) =>
                      current === letter ? "" : letter,
                    )
                  }
                  className={`h-8 min-w-8 rounded-lg px-2 text-xs font-semibold ${
                    letterFilter === letter
                      ? "bg-[#8b6f6f] text-white"
                      : "bg-white text-[#8b6f6f] shadow-sm"
                  }`}
                >
                  {letter}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-gray-500">
                {sortedClients.length} client
                {sortedClients.length > 1 ? "s" : ""}
                {searchTerm || letterFilter ? " trouvé" : ""}
                {sortedClients.length > 1 && (searchTerm || letterFilter)
                  ? "s"
                  : ""}
                {" · "}
                page {safePage} / {totalPages}
              </p>
              {totalPages > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.max(1, page - 1))
                    }
                    disabled={safePage === 1}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#8b6f6f] disabled:opacity-40"
                  >
                    <ChevronLeftIcon className="h-4 w-4" />
                    Précédent
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.min(totalPages, page + 1))
                    }
                    disabled={safePage === totalPages}
                    className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#8b6f6f] disabled:opacity-40"
                  >
                    Suivant
                    <ChevronRightIcon className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Chargement des clients...</p>
          </div>
        ) : sortedClients.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 shadow-lg border border-gray-100 text-center">
            <p className="text-gray-600 text-lg">
              {searchTerm || letterFilter
                ? "Aucun client trouvé pour cette recherche"
                : "Aucun client pour le moment"}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {letters.map((letter) => (
              <div key={letter} className="space-y-3">
                {/* En-tête de lettre */}
                <div className="sticky top-0 z-10 bg-gradient-to-r from-[#8b6f6f] to-[#7a5f5f] text-white px-4 py-1.5 rounded-xl shadow-lg">
                  <h2 className="text-xl font-black">{letter}</h2>
                </div>

                {/* Clients de cette lettre */}
                <div className="space-y-3">
                  {clientsByLetter[letter].map((client) => (
                    <div
                      key={client.email}
                      onClick={() => setClientSoinsModal(client)}
                      className="cursor-pointer overflow-hidden rounded-xl border border-gray-100 bg-white p-4 shadow-md transition-all duration-300 hover:shadow-lg sm:p-5"
                    >
                      <div className="flex flex-col gap-4">
                        {/* Informations principales */}
                        <div className="flex-1">
                          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="flex min-w-0 items-start gap-3">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#8b6f6f]/10">
                                <UserIcon className="h-5 w-5 text-[#8b6f6f]" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h3 className="break-words text-lg font-black text-[#47403B]">
                                  <span className="font-bold">
                                    {client.nom || "Sans nom"}
                                  </span>{" "}
                                  {client.prenom}
                                </h3>
                                <div className="mt-1.5 flex flex-col gap-1.5 text-xs text-gray-600 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                                  <div className="flex min-w-0 items-start gap-1">
                                    <EnvelopeIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                    <span className="break-all">
                                      {client.email}
                                    </span>
                                  </div>
                                  {client.telephone && (
                                    <div className="flex items-center gap-1">
                                      <PhoneIcon className="h-3.5 w-3.5 shrink-0" />
                                      <span>{client.telephone}</span>
                                    </div>
                                  )}
                                  <div className="flex flex-wrap items-center gap-2">
                                    <div className="flex items-center gap-1">
                                      <CalendarIcon className="h-3.5 w-3.5 shrink-0" />
                                      <span>
                                        {client.totalAppointments || 0}{" "}
                                        rendez-vous
                                      </span>
                                    </div>
                                    {(client.appointments || []).some(
                                      (apt) => apt.status === "no_show",
                                    ) && (
                                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                                        Non honoré
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEditClick(client);
                                }}
                                className="flex items-center justify-center gap-1.5 rounded-lg bg-[#8b6f6f] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7a5f5f] sm:py-1.5"
                              >
                                <PencilIcon className="h-3.5 w-3.5" />
                                Modifier
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteClient(client);
                                }}
                                className="flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 sm:py-1.5"
                              >
                                <TrashIcon className="h-3.5 w-3.5" />
                                Supprimer
                              </button>
                            </div>
                          </div>

                          {/* Informations supplémentaires */}
                          {(client.allergies ||
                            client.notes ||
                            client.preferences ||
                            client.autresInfos) && (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 pt-3 border-t border-gray-100">
                              {client.allergies && (
                                <div>
                                  <p className="text-xs font-semibold text-gray-500 mb-0.5">
                                    Allergies
                                  </p>
                                  <p className="text-xs text-gray-700 line-clamp-2">
                                    {client.allergies}
                                  </p>
                                </div>
                              )}
                              {client.preferences && (
                                <div>
                                  <p className="text-xs font-semibold text-gray-500 mb-0.5">
                                    Préférences
                                  </p>
                                  <p className="text-xs text-gray-700 line-clamp-2">
                                    {client.preferences}
                                  </p>
                                </div>
                              )}
                              {client.notes && (
                                <div>
                                  <p className="text-xs font-semibold text-gray-500 mb-0.5">
                                    Notes
                                  </p>
                                  <p className="text-xs text-gray-700 line-clamp-2">
                                    {client.notes}
                                  </p>
                                </div>
                              )}
                              {client.autresInfos && (
                                <div>
                                  <p className="text-xs font-semibold text-gray-500 mb-0.5">
                                    Autres informations
                                  </p>
                                  <p className="text-xs text-gray-700 line-clamp-2">
                                    {client.autresInfos}
                                  </p>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Historique des rendez-vous */}
                          {client.appointments &&
                            client.appointments.length > 0 && (
                              <div className="mt-3 pt-3 border-t border-gray-100">
                                <p className="text-xs font-semibold text-gray-500 mb-1.5">
                                  Derniers rendez-vous
                                </p>
                                <div className="space-y-2">
                                  {client.appointments
                                    .slice(0, 3)
                                    .map((apt, idx) => (
                                      <div
                                        key={apt._id || idx}
                                        className="flex items-start gap-2 text-xs text-gray-600"
                                      >
                                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8b6f6f]" />
                                        <div className="min-w-0 flex-1">
                                          {apt.carteCadeaux ? (
                                            <p className="break-words">
                                              Carte cadeaux ·{" "}
                                              {formatDate(apt.createdAt)}
                                            </p>
                                          ) : (
                                            <>
                                              <p className="break-words font-medium text-gray-700">
                                                {apt.service}
                                              </p>
                                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                                                <span>
                                                  {formatDate(apt.date)} à{" "}
                                                  {apt.heure}
                                                </span>
                                                {(apt.status === "no_show" ||
                                                  apt.status ===
                                                    "cancelled") && (
                                                  <span
                                                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                                      apt.status === "no_show"
                                                        ? "bg-amber-100 text-amber-900"
                                                        : "bg-red-100 text-red-800"
                                                    }`}
                                                  >
                                                    {apt.status === "no_show"
                                                      ? "Non honoré"
                                                      : "Annulé"}
                                                  </span>
                                                )}
                                              </div>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    ))}
                                  {client.appointments.length > 3 && (
                                    <p className="mt-1 text-xs text-gray-500">
                                      +{client.appointments.length - 3} autre(s)
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}
                        </div>
                      </div>
                    </div>
                  ))}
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

export default Clients;
