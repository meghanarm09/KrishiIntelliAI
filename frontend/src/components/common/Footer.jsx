import React from 'react';
import { Link } from 'react-router-dom';
import { Sprout, Heart, ShieldCheck, Mail, MapPin, Sparkles } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-slate-900 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 mb-12">
          
          {/* Brand & Project Info */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-green-400 flex items-center justify-center text-white shadow-md">
                <Sprout className="w-6 h-6" />
              </div>
              <span className="text-xl font-bold tracking-tight text-white">
                Krishi <span className="text-emerald-400">Intelli</span> AI
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed">
              An intelligent agricultural marketplace designed to empower smallholder farmers through fair price discovery, AI-driven negotiation assistance, and shared transportation pooling.
            </p>
            <div className="inline-flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-emerald-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>MCA Academic Capstone Project</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">Core Platform</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/marketplace" className="hover:text-emerald-400 transition-colors">
                  Explore Fresh Produce
                </Link>
              </li>
              <li>
                <Link to="/shared-transport" className="hover:text-emerald-400 transition-colors">
                  Shared Freight Pooling
                </Link>
              </li>
              <li>
                <Link to="/ai-assistant" className="hover:text-emerald-400 transition-colors">
                  SmartKrishi AI Advisor
                </Link>
              </li>
              <li>
                <Link to="/farmer/calculator" className="hover:text-emerald-400 transition-colors">
                  Profit & Mandi Margin Calculator
                </Link>
              </li>
            </ul>
          </div>

          {/* User Roles */}
          <div>
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">Portals by Role</h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/login" className="hover:text-emerald-400 transition-colors">
                  👨‍🌾 Farmer Dashboard
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-emerald-400 transition-colors">
                  🏢 Wholesaler & Buyer Hub
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-emerald-400 transition-colors">
                  🚚 Transporter & Fleet Portal
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-emerald-400 transition-colors">
                  ✨ Create New Account
                </Link>
              </li>
            </ul>
          </div>

          {/* Technology & Compliance */}
          <div className="space-y-3">
            <h4 className="text-white font-semibold text-sm uppercase tracking-wider mb-4">Tech Architecture</h4>
            <div className="flex flex-wrap gap-2">
              {['React 18', 'Vite', 'Node.js', 'Express', 'MongoDB Atlas', 'Mongoose', 'TailwindCSS', 'Rule-Based AI'].map((tag) => (
                <span key={tag} className="text-xs bg-slate-800 text-slate-300 px-2.5 py-1 rounded border border-slate-700">
                  {tag}
                </span>
              ))}
            </div>
            <div className="pt-2 text-xs text-slate-400 space-y-1">
              <p className="flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Transparent rule-based price modeling
              </p>
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-amber-400" />
                Optimized for Indian agricultural corridors
              </p>
            </div>
          </div>

        </div>

        <div className="pt-8 border-t border-slate-800 text-center sm:flex sm:justify-between sm:items-center text-xs text-slate-500">
          <p>© 2026 Krishi Intelli AI. Built for MCA Academic Project Demonstration.</p>
          <p className="mt-2 sm:mt-0 flex items-center justify-center gap-1">
            Empowering Indian agriculture with intelligent software.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
