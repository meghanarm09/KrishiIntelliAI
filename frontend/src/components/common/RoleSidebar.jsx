import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Calculator,
  LogOut,
  MessageSquare,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Sprout,
  Truck,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const navigation = {
  farmer: [
    { label: 'Dashboard', to: '/farmer/dashboard', icon: BarChart3 },
    { label: 'My Crops', to: '/farmer/crops', icon: Sprout },
    { label: 'Offers', to: '/farmer/offers', icon: ShoppingBag },
    { label: 'Messages', to: '/farmer/messages', icon: MessageSquare },
    { label: 'Price Analysis', to: '/ai-assistant', icon: Sparkles },
    { label: 'Profit Calculator', to: '/farmer/calculator', icon: Calculator },
    { label: 'Transport', to: '/farmer/transport', icon: Truck },
    { label: 'Shared Transport', to: '/shared-transport', icon: Package },
    { label: 'Profile', to: '/farmer/profile', icon: UserRound },
  ],
  buyer: [
    { label: 'Dashboard', to: '/buyer/dashboard', icon: BarChart3 },
    { label: 'Marketplace', to: '/buyer/marketplace', icon: Search },
    { label: 'My Offers & Purchases', to: '/buyer/offers', icon: ShoppingBag },
    { label: 'Messages', to: '/buyer/messages', icon: MessageSquare },
    { label: 'Profile', to: '/buyer/profile', icon: UserRound },
  ],
  transporter: [
    { label: 'Dashboard', to: '/transporter/dashboard', icon: BarChart3 },
    { label: 'My Vehicles', to: '/transporter/vehicles', icon: Truck },
    { label: 'Transport Requests & Bookings', to: '/transporter/requests', icon: Package },
    { label: 'Shared Transport', to: '/transporter/shared-trips', icon: Sprout },
    { label: 'Messages', to: '/transporter/messages', icon: MessageSquare },
    { label: 'Earnings', to: '/transporter/earnings', icon: BarChart3 },
    { label: 'Profile', to: '/transporter/profile', icon: UserRound },
  ],
};

const RoleSidebar = () => {
  const { role, user, logout } = useAuth();
  const navigate = useNavigate();

  if (!navigation[role]) return null;

  const handleLogout = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <aside className="w-full shrink-0 border-b border-slate-200 bg-white lg:sticky lg:top-20 lg:h-[calc(100vh-5rem)] lg:w-64 lg:overflow-y-auto lg:border-b-0 lg:border-r">
      <div className="hidden border-b border-slate-100 px-5 py-5 lg:block">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          {role} workspace
        </p>
        <p className="mt-1 truncate text-sm font-bold text-slate-800">{user?.name}</p>
      </div>
      <nav aria-label={`${role} navigation`} className="flex gap-1 overflow-x-auto p-2 lg:block lg:space-y-1 lg:p-3">
        {navigation[role].map(({ label, to, icon: Icon }) => (
          <NavLink
            key={label}
            to={to}
            className={({ isActive }) => `flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors lg:w-full ${
              isActive
                ? 'bg-emerald-50 text-emerald-800'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
        <button
          type="button"
          onClick={handleLogout}
          className="flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-700 transition-colors hover:bg-rose-50 lg:mt-4 lg:w-full"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Logout</span>
        </button>
      </nav>
    </aside>
  );
};

export default RoleSidebar;
