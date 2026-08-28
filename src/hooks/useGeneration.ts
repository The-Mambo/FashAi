import { useState, useEffect } from 'react'
import { GenerationRequest, GenerationResult, UploadedImage, StyleTemplate } from '../types'
import { apiClient, AuthResult } from '../services/apiClient'
import { LocalStorage } from '../utils/storage'

export function useGeneration() {
  const [results, setResults] = useState<GenerationResult[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<any>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [sessionInitialized, setSessionInitialized] = useState(false)

  // Initialize session and load saved images on mount
  useEffect(() => {
    const initializeSession = async () => {
      try {
        const success = await apiClient.initialize()
        setIsAuthenticated(success)

        if (success) {
          const currentUser = await apiClient.getCurrentUser()
          setUser(currentUser)
        }
      } catch (err) {
        console.warn('Session initialization failed:', err)
        setIsAuthenticated(false)
      } finally {
        setSessionInitialized(true)
      }
    }

    const loadSavedImages = () => {
      const savedImages = LocalStorage.getGeneratedImages()
      setResults(savedImages)
    }

    initializeSession()
    loadSavedImages()
  }, [])

  const createUserSession = async (email?: string, plan: 'free' | 'premium' | 'pro' = 'free'): Promise<AuthResult> => {
    try {
      console.log('🔐 Creating user session with plan:', plan)
      const authResult = await apiClient.createUser(email, plan)

      console.log('🔐 Auth result:', authResult)

      if (authResult.success) {
        console.log('🔐 Setting authenticated state to true')
        setIsAuthenticated(true)
        setUser(authResult.user)
        console.log('🔐 Authentication state updated:', { isAuthenticated: true, user: authResult.user })
      }

      return authResult
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create user session'
      console.error('❌ createUserSession failed:', errorMessage, err)
      setError(errorMessage)
      return {
        success: false,
        error: errorMessage
      }
    }
  }

  const generateImage = async (request: GenerationRequest) => {
    console.log('🔄 useGeneration.generateImage called with:', {
      hasUserPhoto: !!request.userPhoto,
      clothingItemsCount: request.clothingItems?.length || 0,
      hasStyle: !!request.styleTemplate,
      model: request.model,
      isAuthenticated
    })

    setIsGenerating(true)
    setError(null)

    try {
      // Check if we have an active session
      if (!isAuthenticated) {
        throw new Error('Please authenticate first to generate images')
      }

      console.log('📡 Calling apiClient.generateImage...')
      const result = await apiClient.generateImage(request)
      console.log('📡 apiClient.generateImage completed:', result)

      // Convert the secure result to the standard GenerationResult format
      const standardResult: GenerationResult = {
        id: result.id,
        imageUrl: result.imageUrl,
        status: result.status,
        model: result.model,
        styleUsed: result.styleUsed,
        createdAt: result.createdAt,
      }

      console.log('🔄 Adding result to state:', standardResult)
      setResults(prev => {
        const newResults = [standardResult, ...prev]
        console.log('🔄 New results array length:', newResults.length)
        return newResults
      })

      console.log('💾 Saving to localStorage...')
      LocalStorage.saveGeneratedImage(standardResult)

      console.log('✅ Generation completed successfully')
      return standardResult
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Generation failed'
      console.error('❌ Generation failed:', errorMessage, err)
      setError(errorMessage)
      throw new Error(errorMessage)
    } finally {
      setIsGenerating(false)
      console.log('🔄 setIsGenerating(false) called')
    }
  }

  const deleteResult = (result: GenerationResult) => {
    setResults(prev => prev.filter(r => r.id !== result.id))
    LocalStorage.deleteGeneratedImage(result.id)
  }

  const regenerateImage = async (result: GenerationResult) => {
    // This would need the original request data stored with the result
    // For now, we'll just create a placeholder
    console.log('Regenerate:', result.id)
  }

  const getApiStatus = async () => {
    try {
      return await apiClient.getApiStatus()
    } catch (err) {
      console.error('Failed to get API status:', err)
      return null
    }
  }

  const getSessionInfo = () => {
    return apiClient.getSessionInfo()
  }

  return {
    results,
    isGenerating,
    error,
    user,
    isAuthenticated,
    sessionInitialized,
    createUserSession,
    generateImage,
    deleteResult,
    regenerateImage,
    getApiStatus,
    getSessionInfo,
  }
}
