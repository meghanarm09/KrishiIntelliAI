import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';

// Common Components
import Navbar from './components/common/Navbar';
import Footer from './components/common/Footer';
import LoadingSpinner from './components/common/LoadingSpinner';
import ProtectedRoute from './components/common/ProtectedRoute';
import MessagesPage from './pages/MessagesPage';

// Public Pages
import LandingPage from './pages/LandingPage';
import MarketplacePage from './pages/MarketplacePage';
import AIAssistantPage from './pages/AIAssistantPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Farmer Pages
import FarmerDashboard from './pages/farmer/FarmerDashboard';
import MyCropsPage from './pages/farmer/MyCropsPage';
import OffersReceivedPage from './pages/farmer/OffersReceivedPage';
import ProfitCalculatorPage from './pages/farmer/ProfitCalculatorPage';
import FarmerProfilePage from './pages/farmer/FarmerProfilePage';

// Buyer Pages
import BuyerDashboard from './pages/buyer/BuyerDashboard';
import MyBidsPage from './pages/buyer/MyBidsPage';
import BuyerProfilePage from './pages/buyer/BuyerProfilePage';

// Transporter Pages
import TransporterDashboard from './pages/transporter/TransporterDashboard';
import FleetManagementPage from './pages/transporter/FleetManagementPage';
import BookingRequestsPage from './pages/transporter/BookingRequestsPage';
import SharedTripsManagementPage from './pages/transporter/SharedTripsManagementPage';
import TransporterProfilePage from './pages/transporter/TransporterProfilePage';
import TransporterEarningsPage from './pages/transporter/TransporterEarningsPage';

const SharedTransportHubPage = React.lazy(() => import('./pages/SharedTransportHubPage'));
const FarmerTransportPage = React.lazy(() => import('./pages/farmer/FarmerTransportPage'));

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="flex flex-col min-h-screen bg-slate-50 font-sans selection:bg-emerald-100 selection:text-emerald-900">
          <Navbar />
          
          <main className="flex-1">
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/marketplace" element={<MarketplacePage />} />
              <Route
                path="/shared-transport"
                element={
                  <React.Suspense fallback={<LoadingSpinner message="Loading shared trips..." size="large" />}>
                    <SharedTransportHubPage />
                  </React.Suspense>
                }
              />
              <Route path="/ai-assistant" element={<AIAssistantPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Farmer Routes */}
              <Route
                path="/farmer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['farmer']}>
                    <FarmerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/crops"
                element={
                  <ProtectedRoute allowedRoles={['farmer']}>
                    <MyCropsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/offers"
                element={
                  <ProtectedRoute allowedRoles={['farmer']}>
                    <OffersReceivedPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/transport"
                element={
                  <ProtectedRoute allowedRoles={['farmer']}>
                    <React.Suspense fallback={<LoadingSpinner message="Preparing transport booking..." size="large" />}>
                      <FarmerTransportPage />
                    </React.Suspense>
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/calculator"
                element={
                  <ProtectedRoute allowedRoles={['farmer']}>
                    <ProfitCalculatorPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/messages"
                element={
                  <ProtectedRoute allowedRoles={['farmer']}>
                    <MessagesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/farmer/profile"
                element={
                  <ProtectedRoute allowedRoles={['farmer']}>
                    <FarmerProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Buyer Routes */}
              <Route
                path="/buyer/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['buyer']}>
                    <BuyerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/buyer/marketplace"
                element={
                  <ProtectedRoute allowedRoles={['buyer']}>
                    <MarketplacePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/buyer/offers"
                element={
                  <ProtectedRoute allowedRoles={['buyer']}>
                    <MyBidsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/buyer/messages"
                element={
                  <ProtectedRoute allowedRoles={['buyer']}>
                    <MessagesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/buyer/profile"
                element={
                  <ProtectedRoute allowedRoles={['buyer']}>
                    <BuyerProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Transporter Routes */}
              <Route
                path="/transporter/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['transporter']}>
                    <TransporterDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/transporter/vehicles"
                element={
                  <ProtectedRoute allowedRoles={['transporter']}>
                    <FleetManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/transporter/requests"
                element={
                  <ProtectedRoute allowedRoles={['transporter']}>
                    <BookingRequestsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/transporter/shared-trips"
                element={
                  <ProtectedRoute allowedRoles={['transporter']}>
                    <SharedTripsManagementPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/transporter/messages"
                element={
                  <ProtectedRoute allowedRoles={['transporter']}>
                    <MessagesPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/transporter/earnings"
                element={
                  <ProtectedRoute allowedRoles={['transporter']}>
                    <TransporterEarningsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/transporter/profile"
                element={
                  <ProtectedRoute allowedRoles={['transporter']}>
                    <TransporterProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>

          <Footer />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
