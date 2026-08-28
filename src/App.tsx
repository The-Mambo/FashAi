import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { UploadSection } from './components/UploadSection';
import { StyleGrid } from './components/StyleGrid';
import { GenerationPanel } from './components/GenerationPanel';
import { ResultsGallery } from './components/ResultsGallery';
import { LoadingOverlay } from './components/LoadingOverlay';
import { useGeneration } from './hooks/useGeneration';
import { UploadedImage, StyleTemplate, GenerationRequest, ClothingItem } from './types';

function App() {
  const [userPhoto, setUserPhoto] = useState<UploadedImage>();
  const [clothingPhoto, setClothingPhoto] = useState<UploadedImage>(); // Legacy support
  const [clothingItems, setClothingItems] = useState<ClothingItem[]>([]); // New multi-clothing
  const [selectedStyle, setSelectedStyle] = useState<StyleTemplate>();
  const [activeTab, setActiveTab] = useState<'upload' | 'styles' | 'results'>('upload');
  const [showWelcome, setShowWelcome] = useState(false);
  const [isCreatingSession, setIsCreatingSession] = useState(false);

  const {
    results,
    isGenerating,
    error,
    user,
    isAuthenticated,
    sessionInitialized,
    createUserSession,
    generateImage,
    deleteResult,
    getApiStatus,
    getSessionInfo
  } = useGeneration();

  const handleGenerate = async (request: GenerationRequest) => {
    console.log('🎯 App.handleGenerate called with request:', {
      hasUserPhoto: !!request.userPhoto,
      hasClothing: !!(request.clothingPhoto || request.clothingItems?.length),
      hasStyle: !!request.styleTemplate,
      model: request.model
    });

    try {
      console.log('🚀 Calling generateImage from hook...');
      await generateImage(request);
      console.log('✅ Generation completed, switching to results tab');
      setActiveTab('results');
    } catch (err) {
      console.error('❌ Generation failed in App.handleGenerate:', err);
    }
  };

  const resetUploads = () => {
    setUserPhoto(undefined);
    setClothingPhoto(undefined);
    setClothingItems([]);
    setSelectedStyle(undefined);
    setActiveTab('upload');
  };

  // Clothing item management
  const handleClothingAdd = (item: ClothingItem) => {
    setClothingItems(prev => [...prev, item]);
  };

  const handleClothingRemove = (id: string) => {
    setClothingItems(prev => prev.filter(item => item.id !== id));
  };

  const handleClothingReorder = (items: ClothingItem[]) => {
    setClothingItems(items);
  };

  // Auto-advance tabs based on completion
  React.useEffect(() => {
    // Support both legacy single clothing and new multi-clothing
    const hasClothing = clothingPhoto || clothingItems.length > 0;
    if (userPhoto && hasClothing && activeTab === 'upload') {
      setActiveTab('styles');
    }
  }, [userPhoto, clothingPhoto, clothingItems, activeTab]);

  // Show welcome screen if session is not initialized or user is not authenticated
  useEffect(() => {
    if (sessionInitialized && !isAuthenticated) {
      setShowWelcome(true);
    } else if (isAuthenticated) {
      setShowWelcome(false);
    }
  }, [sessionInitialized, isAuthenticated]);

  const handleCreateSession = async (plan: 'free' | 'premium' | 'pro' = 'free') => {
    setIsCreatingSession(true);
    try {
      const result = await createUserSession(undefined, plan);
      if (result.success) {
        setShowWelcome(false);
      } else {
        console.error('Failed to create session:', result.error);
      }
    } catch (err) {
      console.error('Session creation error:', err);
    } finally {
      setIsCreatingSession(false);
    }
  };

  const progress = {
    upload: userPhoto && (clothingPhoto || clothingItems.length > 0) ? 100 :
            (userPhoto || clothingPhoto || clothingItems.length > 0) ? 50 : 0,
    styles: selectedStyle ? 100 : 0,
    generate: results.length > 0 ? 100 : 0,
  };

  // Welcome Screen for new users
  if (showWelcome) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800 flex items-center justify-center p-4">
        <div className="max-w-sm sm:max-w-md w-full">
          <div className="bg-slate-800 rounded-2xl p-6 sm:p-8 border border-slate-700 text-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
              <span className="text-2xl sm:text-3xl">✨</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-white mb-3 sm:mb-4">Welcome to FashAI</h1>
            <p className="text-slate-400 mb-6 sm:mb-8 text-sm sm:text-base">
              Create stunning AI-powered fashion images with your photos and clothing items.
            </p>

            <div className="space-y-3 sm:space-y-4">
              <div className="text-left bg-slate-900 rounded-lg p-3 sm:p-4 border border-slate-700">
                <h3 className="text-white font-medium mb-2 text-sm sm:text-base">Free Plan</h3>
                <p className="text-xs sm:text-sm text-slate-400 mb-3">10 generations per minute</p>
                <button
                  onClick={() => handleCreateSession('free')}
                  disabled={isCreatingSession}
                  className="w-full py-2 px-3 sm:px-4 bg-slate-700 text-white rounded-lg hover:bg-slate-600 transition-colors disabled:opacity-50 text-xs sm:text-sm"
                >
                  {isCreatingSession ? 'Creating...' : 'Get Started Free'}
                </button>
              </div>

              <div className="text-left bg-gradient-to-r from-purple-500 to-pink-500 rounded-lg p-3 sm:p-4">
                <h3 className="text-white font-medium mb-2 text-sm sm:text-base">Premium Plan</h3>
                <p className="text-xs sm:text-sm text-white/80 mb-3">50 generations per minute + priority support</p>
                <button
                  onClick={() => handleCreateSession('premium')}
                  disabled={isCreatingSession}
                  className="w-full py-2 px-3 sm:px-4 bg-white text-purple-600 rounded-lg hover:bg-gray-100 transition-colors font-medium disabled:opacity-50 text-xs sm:text-sm"
                >
                  {isCreatingSession ? 'Creating...' : 'Upgrade to Premium'}
                </button>
              </div>
            </div>

            <p className="text-xs text-slate-500 mt-4 sm:mt-6 px-2">
              By continuing, you agree to our secure processing of your images.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleSignOut = () => {
    // Clear session from API client
    const sessionInfo = getSessionInfo();
    if (sessionInfo.userId && sessionInfo.sessionToken) {
      // Call backend to invalidate session
      fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:3002'}/api/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: sessionInfo.userId,
          sessionToken: sessionInfo.sessionToken,
        }),
      }).catch(console.error);
    }

    // Clear local storage
    localStorage.removeItem('fashai_user_id');
    localStorage.removeItem('fashai_session_token');
    localStorage.removeItem('fashai_session_expires');

    // Reset state
    window.location.reload();
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-800">
      <Header user={user} onSignOut={handleSignOut} />
      <LoadingOverlay isVisible={isGenerating} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Steps */}
        <div className="mb-8 lg:mb-12">
          <div className="flex items-center justify-center space-x-2 sm:space-x-8 mb-6 lg:mb-8">
            {[
              { id: 'upload', label: 'Upload', progress: progress.upload },
              { id: 'styles', label: 'Style', progress: progress.styles },
              { id: 'results', label: 'Generate', progress: progress.generate },
            ].map((step, index) => (
              <div key={step.id} className="flex items-center">
                <div
                  className={`flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full border-2 transition-all cursor-pointer ${
                    activeTab === step.id
                      ? 'bg-purple-500 border-purple-500 text-white'
                      : step.progress === 100
                      ? 'bg-emerald-500 border-emerald-500 text-white'
                      : 'border-slate-600 text-slate-400'
                  }`}
                  onClick={() => setActiveTab(step.id as 'upload' | 'styles' | 'results')}
                >
                  <span className="text-xs sm:text-sm font-medium">
                    {step.progress === 100 && activeTab !== step.id ? '✓' : index + 1}
                  </span>
                </div>
                <span className={`ml-2 sm:ml-3 text-xs sm:text-sm font-medium ${
                  activeTab === step.id ? 'text-white' : 'text-slate-400'
                }`}>
                  {step.label}
                </span>
                {index < 2 && (
                  <div className="w-8 sm:w-16 h-0.5 bg-slate-700 mx-2 sm:mx-4 relative">
                    <div
                      className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-500"
                      style={{ width: `${step.progress}%` }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-8 p-4 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400">
            <p className="font-medium">Generation Error</p>
            <p className="text-sm text-red-300 mt-1">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 lg:gap-8">
          {/* Main Content Area */}
          <div className="lg:col-span-3 order-2 lg:order-1">
            {activeTab === 'upload' && (
              <UploadSection
                userPhoto={userPhoto}
                clothingPhoto={clothingPhoto}
                clothingItems={clothingItems}
                onUserPhotoUpload={setUserPhoto}
                onClothingPhotoUpload={setClothingPhoto}
                onRemoveUserPhoto={() => setUserPhoto(undefined)}
                onRemoveClothingPhoto={() => setClothingPhoto(undefined)}
                onClothingAdd={handleClothingAdd}
                onClothingRemove={handleClothingRemove}
                onClothingReorder={handleClothingReorder}
              />
            )}

            {activeTab === 'styles' && (
              <StyleGrid
                selectedStyle={selectedStyle}
                onStyleSelect={setSelectedStyle}
              />
            )}

            {activeTab === 'results' && (
              <ResultsGallery
                results={results}
                onDelete={deleteResult}
              />
            )}
          </div>

          {/* Generation Panel Sidebar */}
          <div className="lg:col-span-1 order-1 lg:order-2">
            <div className="sticky top-4 lg:top-24 space-y-4 lg:space-y-6">
              <GenerationPanel
                userPhoto={userPhoto}
                clothingPhoto={clothingPhoto}
                clothingItems={clothingItems}
                selectedStyle={selectedStyle}
                onGenerate={handleGenerate}
                isGenerating={isGenerating}
              />

              {/* Quick Actions */}
              <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                <h4 className="text-white font-medium mb-4">Quick Actions</h4>
                <div className="space-y-3">
                  <button
                    onClick={() => setActiveTab('upload')}
                    className="w-full px-4 py-2 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 transition-colors text-sm"
                  >
                    Change Photos
                  </button>
                  <button
                    onClick={() => setActiveTab('styles')}
                    className="w-full px-4 py-2 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 transition-colors text-sm"
                  >
                    Browse Styles
                  </button>
                  <button
                    onClick={resetUploads}
                    className="w-full px-4 py-2 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600 transition-colors text-sm"
                  >
                    Start Over
                  </button>
                </div>
              </div>

              {/* Recent Styles */}
              {results.length > 0 && (
                <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
                  <h4 className="text-white font-medium mb-4">Recent Styles</h4>
                  <div className="space-y-2">
                    {results.slice(0, 3).map((result) => (
                      <div key={result.id} className="flex items-center space-x-3">
                        <img
                          src={result.imageUrl}
                          alt="Recent generation"
                          className="w-12 h-12 object-cover rounded-lg"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-white truncate">{result.styleUsed}</p>
                          <p className="text-xs text-slate-400">{result.createdAt.toLocaleDateString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;