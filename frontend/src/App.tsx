import { Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { RequireAuth } from './components/RequireAuth'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { WardrobePage } from './pages/WardrobePage'
import { ChatsPage } from './pages/ChatsPage'
import { ChatDetailPage } from './pages/ChatDetailPage'
import { OutfitGeneratorPage } from './pages/OutfitGeneratorPage'
import { LookbookPage } from './pages/LookbookPage'

function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/wardrobe" element={<WardrobePage />} />
          <Route path="/chats" element={<ChatsPage />} />
          <Route path="/chats/:id" element={<ChatDetailPage />} />
          <Route path="/chats/:id/generate" element={<OutfitGeneratorPage />} />
          <Route path="/lookbook" element={<LookbookPage />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App
