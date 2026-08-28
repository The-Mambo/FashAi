// Jest setup file for FashAI
import 'jest-environment-jsdom';

// Mock window.matchMedia for components that use media queries
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock IntersectionObserver
global.IntersectionObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  disconnect: jest.fn(),
  unobserve: jest.fn(),
}));

// Mock ResizeObserver
global.ResizeObserver = jest.fn().mockImplementation(() => ({
  observe: jest.fn(),
  disconnect: jest.fn(),
  unobserve: jest.fn(),
}));

// Mock fetch for API calls
global.fetch = jest.fn();

// Mock URL.createObjectURL
global.URL.createObjectURL = jest.fn(() => 'mock-object-url');

// Mock URL.revokeObjectURL
global.URL.revokeObjectURL = jest.fn();

// Mock console methods for cleaner test output
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeAll(() => {
  console.error = (...args) => {
    // Only show errors that are not from expected test failures
    if (typeof args[0] === 'string' && args[0].includes('Warning:')) {
      return;
    }
    originalConsoleError(...args);
  };

  console.warn = (...args) => {
    // Suppress React warnings in tests
    if (typeof args[0] === 'string' && (
      args[0].includes('Warning:') ||
      args[0].includes('ReactDOM.render is deprecated') ||
      args[0].includes('act')
    )) {
      return;
    }
    originalConsoleWarn(...args);
  };
});

afterAll(() => {
  console.error = originalConsoleError;
  console.warn = originalConsoleWarn;
});

// Global test utilities
global.testUtils = {
  // Create mock file
  createMockFile: (name, type = 'image/jpeg', size = 1024) => {
    return new File(['x'.repeat(size)], name, { type });
  },

  // Create mock image base64
  createMockBase64Image: (width = 100, height = 100, color = '#FF6B6B') => {
    // Create a simple canvas and convert to base64
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);

    return canvas.toDataURL('image/jpeg');
  },

  // Wait for next tick
  waitForNextTick: () => new Promise(resolve => setTimeout(resolve, 0)),

  // Wait for a specific time
  waitFor: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
};

// Mock environment variables
process.env.REACT_APP_API_URL = 'http://localhost:3001';
process.env.NODE_ENV = 'test';

// Cleanup after each test
afterEach(() => {
  jest.clearAllMocks();
});
