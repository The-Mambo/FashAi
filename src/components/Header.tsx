import React, { useState } from 'react';
import { Camera, Sparkles, User, Settings, LogOut, Crown, Zap, Menu, X } from 'lucide-react';

interface HeaderProps {
  user?: any;
  onSignOut?: () => void;
  onShowSettings?: () => void;
}

export function Header({ user, onSignOut, onShowSettings }: HeaderProps) {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const getPlanIcon = (plan: string) => {
    switch (plan) {
      case 'premium':
      case 'pro':
        return <Crown className="h-4 w-4 text-amber-400" />;
      default:
        return <Zap className="h-4 w-4 text-slate-400" />;
    }
  };

  const getPlanLabel = (plan: string) => {
    switch (plan) {
      case 'premium':
        return 'Premium';
      case 'pro':
        return 'Pro';
      default:
        return 'Free';
    }
  };

  const getRateLimit = (plan: string) => {
    switch (plan) {
      case 'premium':
      case 'pro':
        return '50/min';
      default:
        return '10/min';
    }
  };

  return (
    <header className="bg-slate-900/95 backdrop-blur-sm border-b border-slate-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-white">FashAI</h1>
          </div>

          <nav className="hidden md:flex items-center space-x-8">
            <a href="#" className="text-slate-300 hover:text-white transition-colors">Gallery</a>
            <a href="#" className="text-slate-300 hover:text-white transition-colors">Templates</a>
            <a href="#" className="text-slate-300 hover:text-white transition-colors">Pricing</a>
          </nav>

          {/* Mobile menu button */}
          <button
            onClick={() => setShowMobileMenu(!showMobileMenu)}
            className="md:hidden p-2 text-slate-300 hover:text-white"
          >
            {showMobileMenu ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <div className="flex items-center space-x-4">
            {user && (
              <div className="hidden sm:flex items-center space-x-2 px-3 py-1 bg-slate-800 rounded-full">
                {getPlanIcon(user.plan)}
                <span className="text-sm text-slate-300">
                  {getRateLimit(user.plan)}
                </span>
              </div>
            )}

            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="p-2 bg-slate-800 rounded-full hover:bg-slate-700 transition-colors"
              >
                <User className="h-5 w-5 text-slate-300" />
              </button>

              {showUserMenu && user && (
                <div className="absolute right-0 mt-2 w-64 bg-slate-800 rounded-lg border border-slate-700 shadow-xl z-50">
                  <div className="p-4 border-b border-slate-700">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                        <User className="h-5 w-5 text-white" />
                      </div>
                      <div>
                        <p className="text-white font-medium">User {user.id.slice(0, 8)}...</p>
                        <p className="text-slate-400 text-sm flex items-center space-x-2">
                          {getPlanIcon(user.plan)}
                          <span>{getPlanLabel(user.plan)} Plan</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-2">
                    <button
                      onClick={() => {
                        onShowSettings?.();
                        setShowUserMenu(false);
                      }}
                      className="w-full flex items-center space-x-3 px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                    >
                      <Settings className="h-4 w-4" />
                      <span>Settings</span>
                    </button>

                    <button
                      onClick={() => {
                        onSignOut?.();
                        setShowUserMenu(false);
                      }}
                      className="w-full flex items-center space-x-3 px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}

              {showUserMenu && !user && (
                <div className="absolute right-0 mt-2 w-48 bg-slate-800 rounded-lg border border-slate-700 shadow-xl z-50">
                  <div className="p-4">
                    <p className="text-slate-300 text-sm text-center">
                      Not authenticated
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {showMobileMenu && (
        <div className="md:hidden absolute top-16 left-0 right-0 bg-slate-800 border-b border-slate-700 z-50">
          <div className="px-4 py-4 space-y-3">
            <a
              href="#"
              className="block text-slate-300 hover:text-white transition-colors py-2"
              onClick={() => setShowMobileMenu(false)}
            >
              Gallery
            </a>
            <a
              href="#"
              className="block text-slate-300 hover:text-white transition-colors py-2"
              onClick={() => setShowMobileMenu(false)}
            >
              Templates
            </a>
            <a
              href="#"
              className="block text-slate-300 hover:text-white transition-colors py-2"
              onClick={() => setShowMobileMenu(false)}
            >
              Pricing
            </a>
            {user && (
              <div className="border-t border-slate-700 pt-3 mt-3">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                    <User className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <p className="text-white text-sm font-medium">User {user.id.slice(0, 8)}...</p>
                    <p className="text-slate-400 text-xs flex items-center space-x-2">
                      {getPlanIcon(user.plan)}
                      <span>{getPlanLabel(user.plan)} Plan</span>
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    onShowSettings?.();
                    setShowMobileMenu(false);
                  }}
                  className="w-full flex items-center space-x-3 px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors mb-2"
                >
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </button>
                <button
                  onClick={() => {
                    onSignOut?.();
                    setShowMobileMenu(false);
                  }}
                  className="w-full flex items-center space-x-3 px-3 py-2 text-slate-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* User menu backdrop */}
      {showUserMenu && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowUserMenu(false)}
        />
      )}

      {/* Mobile menu backdrop */}
      {showMobileMenu && (
        <div
          className="fixed inset-0 z-40 bg-black bg-opacity-50"
          onClick={() => setShowMobileMenu(false)}
        />
      )}
    </header>
  );
}