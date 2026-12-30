import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { ToastProvider } from "./contexts/ToastContext";
import { NotificationProvider } from "./contexts/NotificationContext";
import "primereact/resources/themes/lara-light-cyan/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import Home from "./Home";
import About from "./Pages/About";
import Contact from "./Pages/Contact";
import Services from "./Pages/Services";
import Login from "./Pages/Login";
import TableauDeBord from "./Pages/TableauDeBord";
import Clients from "./Pages/Clients";
import GiftCards from "./Pages/GiftCards";
import Agenda from "./Pages/Agenda";
import Comptes from "./Pages/Comptes";
import HeadSpaMobile from "./Pages/HeadSpaMobile";
import HeadSpaMobileDashboard from "./Pages/HeadSpaMobileDashboard";
import GoogleReviewsDashboard from "./Pages/GoogleReviewsDashboard";
import Promotions from "./Pages/Promotions";
import Header from "./Components/Nav/Header";
import Footer from "./Components/Nav/Footer";
import ProtectedRoute from "./Components/ProtectedRoute";
import ScrollToTop from "./Components/ScrollToTop";
import Seo from "./Components/Seo";
import MentionsLegales from "./Pages/MentionsLegales";
import PolitiqueConfidentialite from "./Pages/PolitiqueConfidentialite";
import OriginHeadSpa from "./Pages/OriginHeadSpa";
import CarteCadeau from "./Pages/CarteCadeau";
import Disponibilites from "./Pages/Disponibilites";

function App() {
  return (
    <ToastProvider>
      <NotificationProvider>
        <Router>
          <ScrollToTop />
          <Seo />
          <Routes>
            {/* Routes publiques avec Header et Footer */}
            <Route
              path="/"
              element={
                <>
                  <Header />
                  <Home />
                  <Footer />
                </>
              }
            />
            <Route
              path="/about"
              element={
                <>
                  <Header />
                  <About />
                  <Footer />
                </>
              }
            />
            <Route
              path="/contact"
              element={
                <>
                  <Header />
                  <Contact />
                  <Footer />
                </>
              }
            />
            <Route
              path="/services"
              element={
                <>
                  <Header />
                  <Services />
                  <Footer />
                </>
              }
            />
            <Route
              path="/head-spa-mobile"
              element={
                <>
                  <Header />
                  <HeadSpaMobile />
                  <Footer />
                </>
              }
            />
            <Route
              path="/origin-head-spa"
              element={
                <>
                  <Header />
                  <OriginHeadSpa />
                  <Footer />
                </>
              }
            />
            <Route
            path="/carte-cadeau"
            element={
              <>
                <Header />
                <CarteCadeau />
                <Footer />
              </>
            }
          />
          <Route path="/instagram" element={<Navigate to="/" replace />} />
            <Route
              path="/mentions-legales"
              element={
                <>
                  <Header />
                  <MentionsLegales />
                  <Footer />
                </>
              }
            />
            <Route
              path="/politique-confidentialite"
              element={
                <>
                  <Header />
                  <PolitiqueConfidentialite />
                  <Footer />
                </>
              }
            />
            {/* Route de login (sans Header/Footer) */}
            <Route path="/login" element={<Login />} />
            {/* Routes protégées Dashboard (sans Header/Footer) */}
            <Route
              path="/dashboard/agenda"
              element={
                <ProtectedRoute>
                  <Agenda />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <TableauDeBord />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/cartes-cadeaux"
              element={
                <ProtectedRoute>
                  <GiftCards />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/head-spa-mobile"
              element={
                <ProtectedRoute>
                  <HeadSpaMobileDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/instagram"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route
              path="/dashboard/avis-google"
              element={
                <ProtectedRoute>
                  <GoogleReviewsDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/promotions"
              element={
                <ProtectedRoute>
                  <Promotions />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/clients"
              element={
                <ProtectedRoute>
                  <Clients />
                </ProtectedRoute>
              }
            />
            <Route
              path="/dashboard/comptes"
              element={
                <ProtectedRoute>
                  <Comptes />
                </ProtectedRoute>
              }
            />
          <Route
            path="/dashboard/conges"
            element={<Navigate to="/dashboard/disponibilites" replace />}
          />
          <Route
            path="/dashboard/disponibilites"
            element={
              <ProtectedRoute>
                <Disponibilites />
              </ProtectedRoute>
            }
          />
          </Routes>
        </Router>
      </NotificationProvider>
    </ToastProvider>
  );
}

export default App;
