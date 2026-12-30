import React, { useState, useEffect } from "react";
import API_BASE_URL from "../config/api.config.js";
import DashboardLayout from "../Components/Dashboard/DashboardLayout";
import Calendar from "../Components/Dashboard/Calendar";
import AppointmentModal from "../Components/Dashboard/AppointmentModal";
import CreateAppointmentModal from "../Components/Dashboard/CreateAppointmentModal";
import { useToast } from "../contexts/ToastContext";
import { useNotifications } from "../contexts/NotificationContext";
import { PlusIcon } from "@heroicons/react/24/outline";

function Agenda() {
  const [appointments, setAppointments] = useState([]);
  const [closures, setClosures] = useState([]);
  const [openDays, setOpenDays] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedAppointment, setSelectedAppointment] = useState(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const { showSuccess, showError } = useToast();
  const { refreshNotifications } = useNotifications();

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
          loadClosures();
          loadOpenDays();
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
      showError("Erreur lors du chargement des rendez-vous");
    } finally {
      setIsLoading(false);
    }
  };

  const loadClosures = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/closures`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) {
        setClosures(
          (data.data || []).filter((c) => c.kind === "head_spa_mobile"),
        );
      }
    } catch (err) {
      console.error("Erreur chargement Head Spa Mobile:", err);
    }
  };

  const loadOpenDays = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/availability`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (data.success) setOpenDays(data.data || []);
    } catch (err) {
      console.error("Erreur chargement disponibilités:", err);
    }
  };

  const handleDeleteAppointment = async (appointmentId) => {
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
        showSuccess(
          "Rendez-vous supprimé avec succès. Le client a reçu un email d'annulation."
        );
        setSelectedAppointment(null);
        loadAppointments();
        refreshNotifications();
      } else {
        showError(data.message || "Erreur lors de la suppression");
      }
    } catch (error) {
      console.error("Erreur lors de la suppression:", error);
      showError("Erreur lors de la suppression du rendez-vous");
    }
  };

  const handleSendFollowUp = async (appointmentId) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/appointments/${appointmentId}/send-followup`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();
      if (data.success) {
        showSuccess("Email de suivi envoyé avec succès au client");
        setSelectedAppointment(null);
        loadAppointments();
        refreshNotifications();
      } else {
        showError(data.message || "Erreur lors de l'envoi de l'email de suivi");
      }
    } catch (error) {
      console.error("Erreur lors de l'envoi de l'email de suivi:", error);
      showError("Erreur lors de l'envoi de l'email de suivi");
    }
  };

  const handleUpdateStatus = async (appointmentId, newStatus) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/appointments/${appointmentId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status: newStatus }),
        }
      );

      const data = await response.json();
      if (data.success) {
        const statusMessages = {
          confirmed: "Rendez-vous confirmé avec succès",
          cancelled: "Rendez-vous annulé",
          pending: "Statut remis en attente",
          completed: "Séance marquée comme effectuée",
          no_show: "Rendez-vous marqué comme non honoré",
        };
        showSuccess(statusMessages[newStatus] || "Statut mis à jour");
        loadAppointments();
        refreshNotifications();
        // Mettre à jour le rendez-vous sélectionné avec le nouveau statut
        if (selectedAppointment && selectedAppointment._id === appointmentId) {
          setSelectedAppointment({ ...selectedAppointment, status: newStatus });
        }
      } else {
        showError(data.message || "Erreur lors de la mise à jour du statut");
      }
    } catch (error) {
      console.error("Erreur lors de la mise à jour du statut:", error);
      showError("Erreur lors de la mise à jour du statut");
    }
  };

  const handleUpdateMoyenPaiement = async (appointmentId, moyenPaiement) => {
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
          body: JSON.stringify({
            moyenPaiement: moyenPaiement || null,
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        showSuccess(
          data.giftCardMarked
            ? data.message
            : "Moyen de paiement mis à jour"
        );
        setSelectedAppointment((prev) =>
          prev && prev._id === appointmentId
            ? {
                ...prev,
                moyenPaiement: data.data.moyenPaiement ?? null,
                paiementEffectue: data.data.paiementEffectue,
                codeCarteCadeau: data.data.codeCarteCadeau ?? prev.codeCarteCadeau,
              }
            : prev,
        );
        setAppointments((prev) =>
          prev.map((apt) =>
            apt._id === appointmentId
              ? {
                  ...apt,
                  moyenPaiement: data.data.moyenPaiement ?? null,
                  paiementEffectue: data.data.paiementEffectue,
                }
              : apt
          )
        );
      } else {
        showError(data.message || "Erreur lors de la mise à jour du paiement");
      }
    } catch (error) {
      console.error("Erreur lors de la mise à jour du paiement:", error);
      showError("Erreur lors de la mise à jour du paiement");
    }
  };

  const handleUpdateCodeCarteCadeau = async (appointmentId, codeCarteCadeau) => {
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
          body: JSON.stringify({
            moyenPaiement: codeCarteCadeau ? "carte_cadeaux" : undefined,
            codeCarteCadeau: codeCarteCadeau || null,
          }),
        }
      );

      const data = await response.json();
      if (data.success) {
        showSuccess(
          data.giftCardMarked
            ? data.message
            : "Code carte cadeau mis à jour"
        );
        setSelectedAppointment((prev) =>
          prev && prev._id === appointmentId
            ? {
                ...prev,
                moyenPaiement: data.data.moyenPaiement ?? prev.moyenPaiement,
                paiementEffectue: data.data.paiementEffectue,
                codeCarteCadeau: data.data.codeCarteCadeau ?? null,
              }
            : prev,
        );
        setAppointments((prev) =>
          prev.map((apt) =>
            apt._id === appointmentId
              ? {
                  ...apt,
                  moyenPaiement: data.data.moyenPaiement ?? apt.moyenPaiement,
                  paiementEffectue: data.data.paiementEffectue,
                  codeCarteCadeau: data.data.codeCarteCadeau ?? null,
                }
              : apt
          )
        );
        return true;
      }
      showError(data.message || "Erreur lors de la mise à jour du code");
      return false;
    } catch (error) {
      console.error("Erreur lors de la mise à jour du code carte cadeau:", error);
      showError("Erreur lors de la mise à jour du code");
      return false;
    }
  };

  const handleCreateSuccess = () => {
    showSuccess("Rendez-vous créé avec succès !");
    loadAppointments();
    refreshNotifications();
  };

  const handleRescheduleAppointment = async (appointmentId, date, heure) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/appointments/${appointmentId}/reschedule`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ date, heure }),
        },
      );

      const data = await response.json();
      if (data.success) {
        showSuccess(
          data.emailSent
            ? "Rendez-vous reprogrammé — email envoyé à la cliente"
            : data.message || "Rendez-vous reprogrammé",
        );
        setAppointments((prev) =>
          prev.map((apt) => (apt._id === appointmentId ? data.data : apt)),
        );
        if (selectedAppointment && selectedAppointment._id === appointmentId) {
          setSelectedAppointment(data.data);
        }
        refreshNotifications();
      } else {
        showError(data.message || "Erreur lors de la reprogrammation");
      }
    } catch (error) {
      console.error("Erreur lors de la reprogrammation:", error);
      showError("Erreur lors de la reprogrammation");
    }
  };

  const handleSaveNotes = async (appointmentId, notes) => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/appointments/${appointmentId}/notes`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ notes }),
        },
      );
      const data = await response.json();
      if (data.success) {
        const savedNotes =
          data.data?.notes !== undefined ? data.data.notes : notes;
        showSuccess("Note enregistrée");
        setAppointments((prev) =>
          prev.map((apt) =>
            String(apt._id) === String(appointmentId)
              ? { ...apt, ...(data.data || {}), notes: savedNotes }
              : apt,
          ),
        );
        if (
          selectedAppointment &&
          String(selectedAppointment._id) === String(appointmentId)
        ) {
          setSelectedAppointment((prev) => ({
            ...prev,
            ...(data.data || {}),
            notes: savedNotes,
          }));
        }
        return true;
      }
      showError(data.message || "Impossible d’enregistrer la note");
      return false;
    } catch (error) {
      console.error("Erreur note rendez-vous:", error);
      showError("Impossible d’enregistrer la note");
      return false;
    }
  };

  return (
    <DashboardLayout>
      {selectedAppointment && (
        <AppointmentModal
          appointment={selectedAppointment}
          onClose={() => setSelectedAppointment(null)}
          onDelete={handleDeleteAppointment}
          onSendFollowUp={handleSendFollowUp}
          onUpdateStatus={handleUpdateStatus}
          onUpdateMoyenPaiement={handleUpdateMoyenPaiement}
          onUpdateCodeCarteCadeau={handleUpdateCodeCarteCadeau}
          onReschedule={handleRescheduleAppointment}
          onSaveNotes={handleSaveNotes}
        />
      )}
      <CreateAppointmentModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={handleCreateSuccess}
      />
      <div className="w-full">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="mb-1 text-2xl font-black text-[#8b6f6f] sm:mb-2 sm:text-4xl md:text-5xl">
              Agenda
            </h1>
            <p className="text-sm text-gray-600 sm:text-base">
              Visualisez tous vos rendez-vous sur le calendrier
            </p>
          </div>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#8b6f6f] px-5 py-3 font-semibold text-white shadow-lg transition-colors hover:bg-[#7a5f5f] sm:w-auto sm:px-6"
          >
            <PlusIcon className="h-5 w-5" />
            Nouveau rendez-vous
          </button>
        </div>

        {isLoading ? (
          <div className="text-center py-12">
            <p className="text-gray-600">Chargement de l'agenda...</p>
          </div>
        ) : (
          <Calendar
            appointments={appointments}
            closures={closures}
            openDays={openDays}
            onAppointmentClick={setSelectedAppointment}
          />
        )}
      </div>
    </DashboardLayout>
  );
}

export default Agenda;
