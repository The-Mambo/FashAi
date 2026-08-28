# FashAi

AI-powered fashion image generation tool that transforms your photos with stunning style presets.

## ✨ Features

- **Dual Image Input**: Upload your photo and a clothing reference image
- **AI Style Transfer**: Apply professional fashion styles using advanced AI models
- **Multiple Categories**: Choose from Luxury, Professional, Creative, and Lifestyle presets
- **Real-time Preview**: See your transformations instantly
- **Gallery Management**: Save and manage your generated images
- **Mobile-First Design**: Optimized for smartphones and tablets
- **Touch-Friendly Interface**: Large buttons and touch targets
- **Responsive Navigation**: Collapsible mobile menu with user account
- **Adaptive Layout**: Grid system that adapts to screen size
- **Mobile Progress Steps**: Compact progress indicators for small screens
- **Responsive Forms**: Optimized input fields and controls for mobile

## 🖼️ Enhanced Image Gallery

FashAI features a professional image gallery with advanced functionality:

- **Square Aspect Ratio**: Consistent 1:1 grid layout for better visual harmony
- **Full-Size Modal Viewer**: Click any image to view in full resolution
- **Lazy Loading**: Images load only when visible for better performance
- **Status Indicators**: Real-time generation status with color-coded badges
- **Action Overlays**: Hover to reveal download, share, and favorite options
- **Mobile Touch Support**: Touch-friendly interactions and gestures
- **Quality Badges**: HD/4K indicators for image resolution
- **Responsive Grid**: Adaptive layout from 1 to 4 columns based on screen size
- **Metadata Display**: Show generation model, date, and style information

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Backend server running (see Backend Setup below)
- Replicate API key (for AI generation)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/The-Mambo/FashAi.git
   cd FashAi
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your Replicate API token:
   ```env
   VITE_REPLICATE_API_TOKEN=your_replicate_api_token_here
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:5173`

## 🎨 How It Works

1. **Upload Photos**: Add your personal photo and a clothing reference image
2. **Choose Style**: Browse through curated fashion presets (Luxury Yacht, Tennis Club, etc.)
3. **Generate**: AI combines your photo with the selected style
4. **Download**: Save your transformed images

## 🛠️ Tech Stack

- **Frontend**: React 18 + TypeScript
- **Backend**: Node.js + Express + TypeScript
- **Styling**: Tailwind CSS
- **AI Integration**: Replicate API (server-side)
- **Security**: JWT sessions, rate limiting, image validation
- **Build Tool**: Vite
- **Icons**: Lucide React

## 🔒 Security Features

FashAI now includes enterprise-grade security:

- **Server-side API calls**: No more exposed API tokens
- **User authentication**: Secure session management
- **Rate limiting**: Configurable limits per user plan
- **Image validation**: Malware scanning and format validation
- **Secure processing**: All AI calls happen server-side

## ⚡ Performance Features

FashAI includes advanced performance optimization:

- **Intelligent Caching**: 48-hour cache with 1GB capacity for generated images
- **Image Compression**: Automatic optimization before AI processing
- **Memory Management**: Automatic cleanup and monitoring
- **Cache Hit Optimization**: Identical requests served instantly from cache
- **Smart Cleanup**: Automatic removal of expired and least-used entries

## 🎨 Background Generation Features

FashAI now includes a comprehensive background generation system:

- **21 High-Quality Background Templates**: Professional backgrounds across 9 categories
- **Dynamic Background Generation**: Real-time AI generation for any style template
- **Background Categories**: Luxury, Streetwear, Casual, Formal, Seasonal, Cultural, Professional, Creative, Lifestyle
- **Batch Generation**: Generate multiple backgrounds simultaneously
- **Background Caching**: 7-day cache with 2GB capacity for faster loading
- **Quality Control**: Automatic quality scoring and optimization

## 🎨 Advanced Compositing Engine

FashAI includes a sophisticated image compositing system:

- **Advanced Image Analysis**: Person detection, pose estimation, and feature extraction
- **Smart Composition Techniques**: Layering, blending, and AI-enhanced compositing
- **Quality Enhancement**: Automatic color adjustment, lighting preservation, and quality optimization
- **Multi-layer Processing**: Support for complex compositions with multiple clothing items
- **Real-time Validation**: Composition quality scoring and issue detection
- **Performance Optimization**: Intelligent technique selection based on complexity

## 🤖 Smart Model Intelligence

FashAI features advanced AI model selection and optimization:

- **5 AI Models Supported**: Google Nano-Banana, ByteDance Seedream-4, Flux-Dev, SDXL, Flux-Schnell
- **Intelligent Model Selection**: Automatic selection based on user needs and capabilities
- **Performance-Based Routing**: Models chosen based on speed, quality, and cost requirements
- **Plan-Based Optimization**: Different models recommended for Free/Premium/Pro users
- **Real-Time Performance Tracking**: Success rates, processing times, and quality metrics
- **Fallback Strategy**: Automatic fallback to alternative models if primary fails

## ⚡ Batch Processing System

FashAI includes powerful batch processing capabilities:

- **Concurrent Processing**: Process multiple images simultaneously with configurable concurrency
- **Job Management**: Create, monitor, and cancel batch jobs with real-time progress tracking
- **Priority Queues**: High, normal, and low priority processing based on user needs
- **Error Recovery**: Continue processing on individual failures with retry mechanisms
- **Progress Monitoring**: Real-time status updates and estimated completion times
- **Resource Management**: Intelligent memory usage and automatic cleanup of old jobs

## 📊 Comprehensive Monitoring & Error Tracking

FashAI includes enterprise-grade monitoring and error tracking:

- **Real-Time Metrics**: System performance, memory usage, and service health monitoring
- **Error Tracking**: Automatic error logging with context, severity classification, and resolution tracking
- **Alert System**: Configurable alert rules with multiple notification channels (console, email, webhook, Slack)
- **Performance Reports**: Hourly/daily/weekly performance analytics and trend analysis
- **Service Health Checks**: Continuous monitoring of all system components
- **Dashboard API**: Real-time monitoring dashboard with comprehensive system status
- **Historical Data**: 30-day retention of metrics and error logs
- **Alert Management**: Active alert tracking with automatic resolution detection

## 🚀 Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` with your Replicate API token:
   ```env
   REPLICATE_API_TOKEN=your_replicate_api_token_here
   NODE_ENV=development
   PORT=3001
   FRONTEND_URL=http://localhost:5173
   ```

4. **Start the backend server**
   ```bash
   npm run dev
   ```

5. **Verify backend is running**
   Visit: `http://localhost:3001/health`

6. **Check performance metrics**
   - Cache statistics: `http://localhost:3001/api/cache/stats`
   - Memory usage: `http://localhost:3001/api/memory/stats`
   - Background cache stats: `http://localhost:3001/api/backgrounds/cache/stats`
   - API status: `http://localhost:3001/api/status`

7. **Test background generation**
   - Get all templates: `http://localhost:3001/api/backgrounds/templates`
   - Generate background: `POST http://localhost:3001/api/backgrounds/generate/{templateId}`
   - Batch generation: `POST http://localhost:3001/api/backgrounds/generate-batch`

8. **Test batch processing**
   - Create batch job: `POST http://localhost:3001/api/batch/create`
   - Check batch status: `GET http://localhost:3001/api/batch/{jobId}/status`
   - Get batch results: `GET http://localhost:3001/api/batch/{jobId}/result`
   - Cancel batch job: `DELETE http://localhost:3001/api/batch/{jobId}`
   - Batch statistics: `GET http://localhost:3001/api/batch/stats`

9. **Test monitoring & error tracking**
   - System dashboard: `GET http://localhost:3001/api/monitoring/dashboard`
   - Performance metrics: `GET http://localhost:3001/api/monitoring/metrics`
   - Error logs: `GET http://localhost:3001/api/monitoring/errors`
   - Active alerts: `GET http://localhost:3001/api/monitoring/alerts`
   - Service health: `GET http://localhost:3001/api/monitoring/services`

## 📁 Project Structure

```
src/
├── components/          # React components
│   ├── Header.tsx      # App header
│   ├── UploadSection.tsx # Photo upload interface
│   ├── StyleGrid.tsx   # Style selection grid
│   ├── GenerationPanel.tsx # AI generation controls
│   └── ResultsGallery.tsx # Generated images display
├── hooks/              # Custom React hooks
│   └── useGeneration.ts # AI generation logic
├── utils/              # Utility functions
│   └── replicate.ts    # Replicate API integration
├── data/               # Static data
│   └── styleTemplates.ts # Fashion style presets
└── types/              # TypeScript type definitions
    └── index.ts        # Type definitions
```

## 🔧 Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 🌟 Style Categories

### Luxury
- Dubai Penthouse
- Luxury Yacht
- Private Jet

### Professional
- LinkedIn Studio
- Startup Office
- Executive Boardroom

### Creative
- 1950s Film Noir
- Santorini Summer
- Neon Tokyo

### Lifestyle
- Tennis Club
- Polo Grounds
- Aesthetic Café
- Rooftop Vibes

## 🔒 Security Note

Currently, the app uses client-side API calls for demo purposes. For production use, consider moving API calls to a backend server to keep your Replicate API token secure.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Replicate](https://replicate.com) for AI model hosting
- [Pexels](https://pexels.com) for demo images
- [Tailwind CSS](https://tailwindcss.com) for styling

## 📞 Support

If you have any questions or need help, please open an issue on GitHub.
